import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// --- Shared Server-Side Gemini Client ---
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// --- Zod Validation Schemas ---
const CatalogSnapshotItemSchema = z.object({
  id: z.string().min(1).max(128),
  name: z.string().min(1).max(140),
  brand: z.string().max(80),
  categoryName: z.string().max(80).optional(),
  price: z.number().nonnegative(),
  discountedPrice: z.number().nonnegative().optional(),
  unit: z.string().max(30),
  unitValue: z.string().max(30),
  stock: z.number().int().nonnegative(),
  isSample: z.boolean().optional(),
  description: z.string().max(400).optional(),
});

const AssistantRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1500),
      }),
    )
    .max(12)
    .default([]),
  catalog: z.array(CatalogSnapshotItemSchema).max(200),
});

const SmartSearchRequestSchema = z.object({
  query: z.string().trim().min(1).max(250),
  catalog: z.array(CatalogSnapshotItemSchema).max(200),
});

const ShoppingListRequestSchema = z.object({
  listText: z.string().trim().min(2).max(2000),
  catalog: z.array(CatalogSnapshotItemSchema).max(200),
});

const RazorpayOrderSchema = z.object({
  amountInRupees: z.number().positive().max(500000),
  receipt: z.string().min(3).max(40).regex(/^[a-zA-Z0-9_-]+$/),
  customerName: z.string().min(2).max(120).optional(),
});

const RazorpayVerifySchema = z.object({
  razorpay_order_id: z.string().min(5).max(100),
  razorpay_payment_id: z.string().min(5).max(100),
  razorpay_signature: z.string().min(10).max(200),
});

type CatalogItem = z.infer<typeof CatalogSnapshotItemSchema>;

function formatCatalogForPrompt(catalog: CatalogItem[]): string {
  if (catalog.length === 0) {
    return 'CATALOG IS CURRENTLY EMPTY. Do not invent any products, prices, or stock.';
  }
  return catalog
    .map((p) => {
      const effectivePrice =
        typeof p.discountedPrice === 'number' && p.discountedPrice > 0 && p.discountedPrice < p.price
          ? p.discountedPrice
          : p.price;
      const status = p.stock > 0 ? `In stock (${p.stock})` : 'OUT OF STOCK';
      return `- ID:${p.id} | ${p.name} (${p.brand}) | ${p.unitValue} ${p.unit} | ₹${effectivePrice} (MRP ₹${p.price}) | ${status}${p.categoryName ? ` | ${p.categoryName}` : ''}`;
    })
    .join('\n');
}

function getEffectivePrice(p: CatalogItem): number {
  if (typeof p.discountedPrice === 'number' && p.discountedPrice > 0 && p.discountedPrice < p.price) {
    return p.discountedPrice;
  }
  return p.price;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  // Basic security headers compatible with iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many AI requests. Please wait a moment and try again.' },
  });

  const paymentLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many payment requests. Please wait a moment and try again.' },
  });

  // --- Health Check ---
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      store: 'Food Basket, Puttur',
      timestamp: new Date().toISOString(),
    });
  });

  // --- Payment Configuration Status (Never exposes secrets) ---
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
    const razorpayConfigured = Boolean(keyId && keySecret);
    res.json({
      razorpayConfigured,
      razorpayKeyId: razorpayConfigured ? keyId : null,
      mode: razorpayConfigured ? (keyId.startsWith('rzp_test_') ? 'test' : 'live') : 'unconfigured',
    });
  });

  // --- Razorpay Order Creation (Server-side only) ---
  app.post('/api/payments/razorpay/order', paymentLimiter, async (req: Request, res: Response) => {
    const parsed = RazorpayOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid payment order payload.', details: parsed.error.flatten() });
      return;
    }

    const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
    if (!keyId || !keySecret) {
      res.status(503).json({
        error: 'Razorpay credentials are not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings > Secrets.',
      });
      return;
    }

    try {
      const amountPaise = Math.round(parsed.data.amountInRupees * 100);
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: parsed.data.receipt,
          notes: {
            store: 'Food Basket Puttur',
            customerName: parsed.data.customerName || 'Customer',
          },
        }),
      });

      const rzpData = (await rzpRes.json()) as Record<string, unknown>;
      if (!rzpRes.ok) {
        res.status(502).json({
          error: 'Unable to create Razorpay payment order.',
          gatewayMessage: typeof rzpData?.error === 'object' ? (rzpData.error as { description?: string }).description : undefined,
        });
        return;
      }

      res.json({
        orderId: rzpData.id,
        amount: rzpData.amount,
        currency: rzpData.currency,
        keyId,
      });
    } catch (err) {
      console.error('Razorpay order error:', err);
      res.status(500).json({ error: 'Payment gateway request failed. Please try COD or UPI.' });
    }
  });

  // --- Razorpay Signature Verification (Server-side HMAC-SHA256) ---
  app.post('/api/payments/razorpay/verify', paymentLimiter, (req: Request, res: Response) => {
    const parsed = RazorpayVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ verified: false, error: 'Invalid payment verification parameters.' });
      return;
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
    if (!keySecret) {
      res.status(503).json({ verified: false, error: 'Razorpay verification secret is not configured.' });
      return;
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf8');
    const providedBuf = Buffer.from(razorpay_signature, 'utf8');
    const isValid =
      expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!isValid) {
      res.status(400).json({
        verified: false,
        error: 'Payment signature verification failed. Order will not be marked as paid.',
      });
      return;
    }

    res.json({
      verified: true,
      paymentRef: `${razorpay_order_id}:${razorpay_payment_id}`,
      verifiedAt: new Date().toISOString(),
    });
  });

  // --- Gemini AI Grocery Assistant (Strictly Grounded in Live Catalog) ---
  app.post('/api/ai/assistant', aiLimiter, async (req: Request, res: Response) => {
    const parsed = AssistantRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid assistant request.' });
      return;
    }

    const { message, history, catalog } = parsed.data;
    const validIds = new Set(catalog.map((p) => p.id));

    try {
      const ai = getGeminiClient();
      const historyText = history
        .map((h) => `${h.role === 'user' ? 'Customer' : 'Assistant'}: ${h.text}`)
        .join('\n');

      const prompt = [
        'LIVE STORE CATALOG (ONLY SOURCE OF TRUTH):',
        formatCatalogForPrompt(catalog),
        '',
        historyText ? `CONVERSATION HISTORY:\n${historyText}\n` : '',
        `CUSTOMER QUESTION: ${message}`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are the helpful grocery shopping assistant for Food Basket supermarket on Kapu Street, Puttur, Andhra Pradesh. ' +
            'STRICT RULES: ' +
            '1) ONLY mention products, prices (in ₹), pack sizes, and stock levels that exist verbatim in the LIVE STORE CATALOG provided. ' +
            '2) NEVER invent products, discounts, opening hours, delivery guarantees, or prices. ' +
            '3) If an item requested by the customer is out of stock or missing, clearly say so and suggest an in-stock alternative from the catalog if one fits. ' +
            '4) When recommending for a budget, ensure the sum of recommended items stays within the requested ₹ budget. ' +
            '5) Keep responses warm, concise (2-5 short sentences), and practical for Indian household grocery shopping.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Helpful natural-language answer grounded strictly in the provided catalog.',
              },
              recommendedProductIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Exact IDs from the provided catalog that match the customer request (max 6).',
              },
              suggestedFollowUps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2-3 short follow-up prompt ideas for the shopper.',
              },
            },
            required: ['reply', 'recommendedProductIds', 'suggestedFollowUps'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const data = JSON.parse(raw) as {
        reply?: string;
        recommendedProductIds?: string[];
        suggestedFollowUps?: string[];
      };

      const verifiedIds = (data.recommendedProductIds || [])
        .filter((id) => validIds.has(id))
        .slice(0, 6);

      res.json({
        reply: data.reply || 'Here are the closest matches currently in our Food Basket catalog.',
        recommendedProductIds: verifiedIds,
        suggestedFollowUps: (data.suggestedFollowUps || []).slice(0, 3),
      });
    } catch (err) {
      console.error('Gemini assistant error:', err);
      const errMsg = err instanceof Error ? err.message : 'AI assistant is temporarily unavailable.';
      res.status(502).json({ error: errMsg });
    }
  });

  // --- Gemini AI Smart Search ---
  app.post('/api/ai/smart-search', aiLimiter, async (req: Request, res: Response) => {
    const parsed = SmartSearchRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid search request.' });
      return;
    }

    const { query, catalog } = parsed.data;
    const validIds = new Set(catalog.map((p) => p.id));

    try {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `CATALOG:\n${formatCatalogForPrompt(catalog)}\n\nUSER SEARCH QUERY: "${query}"`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are a smart grocery search engine for an Indian supermarket (Food Basket, Puttur). ' +
            'Understand natural language, Telugu/South Indian grocery terms (e.g. pappu, biyyam, sambar, dosa, chai), misspellings, and dish ingredients. ' +
            'Return ONLY exact product IDs from the provided CATALOG ordered by relevance. Never invent product IDs.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              interpretedIntent: {
                type: Type.STRING,
                description: 'Short plain-English summary of what the shopper is looking for.',
              },
              matchedProductIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Exact matching product IDs from the catalog, best matches first.',
              },
            },
            required: ['interpretedIntent', 'matchedProductIds'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const data = JSON.parse(raw) as {
        interpretedIntent?: string;
        matchedProductIds?: string[];
      };

      res.json({
        interpretedIntent: data.interpretedIntent || query,
        matchedProductIds: (data.matchedProductIds || []).filter((id) => validIds.has(id)),
      });
    } catch (err) {
      console.error('Gemini smart search error:', err);
      const errMsg = err instanceof Error ? err.message : 'Smart search is temporarily unavailable.';
      res.status(502).json({ error: errMsg });
    }
  });

  // --- Gemini AI Smart Shopping List Matcher ---
  app.post('/api/ai/shopping-list', aiLimiter, async (req: Request, res: Response) => {
    const parsed = ShoppingListRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid shopping list.' });
      return;
    }

    const { listText, catalog } = parsed.data;
    const catalogById = new Map<string, CatalogItem>(catalog.map((p) => [p.id, p]));

    try {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `LIVE CATALOG:\n${formatCatalogForPrompt(catalog)}\n\nCUSTOMER SHOPPING LIST:\n${listText}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Parse every grocery item in the CUSTOMER SHOPPING LIST and match each line to the best available item in the LIVE CATALOG. ' +
            'RULES: ' +
            '1) Prefer in-stock items (stock > 0). ' +
            '2) If an exact item is out of stock or not carried, either suggest an in-stock alternative with matchStatus="alternative" or set productId="" and matchStatus="unavailable". ' +
            '3) Calculate a practical integer quantity (1..20) based on the requested amount and the catalog pack size. ' +
            '4) NEVER invent product IDs or prices.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'Brief 1-sentence summary of matched and unmatched items.',
              },
              matches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    requestedText: { type: Type.STRING },
                    productId: { type: Type.STRING },
                    quantity: { type: Type.INTEGER },
                    matchStatus: { type: Type.STRING },
                    note: { type: Type.STRING },
                  },
                  required: ['requestedText', 'productId', 'quantity', 'matchStatus', 'note'],
                },
              },
            },
            required: ['summary', 'matches'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const data = JSON.parse(raw) as {
        summary?: string;
        matches?: Array<{
          requestedText: string;
          productId: string;
          quantity: number;
          matchStatus: string;
          note: string;
        }>;
      };

      let estimatedTotal = 0;
      const verifiedMatches = (data.matches || []).map((m) => {
        const product = m.productId ? catalogById.get(m.productId) : undefined;
        const safeQty = Math.max(1, Math.min(20, Math.round(Number(m.quantity) || 1)));
        if (!product) {
          return {
            requestedText: m.requestedText,
            productId: null,
            quantity: safeQty,
            matchStatus: 'unavailable' as const,
            note: m.note || 'Not currently in catalog',
            unitPrice: 0,
            lineTotal: 0,
          };
        }
        const inStock = product.stock > 0;
        const unitPrice = getEffectivePrice(product);
        const boundedQty = inStock ? Math.min(safeQty, product.stock) : 0;
        const lineTotal = inStock ? unitPrice * boundedQty : 0;
        estimatedTotal += lineTotal;
        const status = !inStock
          ? ('unavailable' as const)
          : m.matchStatus === 'alternative'
            ? ('alternative' as const)
            : ('matched' as const);

        return {
          requestedText: m.requestedText,
          productId: product.id,
          quantity: inStock ? boundedQty : safeQty,
          matchStatus: status,
          note: !inStock ? 'Currently out of stock' : m.note || 'Available in store',
          unitPrice,
          lineTotal,
        };
      });

      res.json({
        summary: data.summary || 'Matched your shopping list against current Food Basket inventory.',
        matches: verifiedMatches,
        estimatedTotal: Math.round(estimatedTotal * 100) / 100,
      });
    } catch (err) {
      console.error('Gemini shopping list error:', err);
      const errMsg = err instanceof Error ? err.message : 'Smart Shopping List is temporarily unavailable.';
      res.status(502).json({ error: errMsg });
    }
  });

  // --- Vite Dev Middleware or Static Production Build ---
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Food Basket server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
