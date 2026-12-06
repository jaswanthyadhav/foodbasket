import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  MessageSquare,
  Send,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, getEffectivePrice } from '../types/store';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  recommendedProductIds?: string[];
  suggestedFollowUps?: string[];
}

interface ShoppingListMatch {
  requestedText: string;
  productId: string | null;
  quantity: number;
  matchStatus: 'matched' | 'alternative' | 'unavailable';
  note: string;
  unitPrice: number;
  lineTotal: number;
}

const SAMPLE_LIST_PRESETS = [
  {
    label: 'Weekly South Indian Pantry',
    text: '5kg Sona Masoori rice\n1kg Toor dal\n1L sunflower oil\n1kg tomatoes\n1kg onions\n200g filter coffee\n1L fresh milk',
  },
  {
    label: 'Quick Sambar & Rice Basket',
    text: 'toor dal, tomatoes, red onions, turmeric powder, red chilli powder, rice',
  },
];

const ASSISTANT_STARTERS = [
  'Suggest everyday cooking essentials under ₹500',
  'What items do you have in stock for South Indian filter coffee & breakfast?',
  'Are Malabar parathas in stock? If not, recommend an available alternative.',
];

export const AssistantPage: React.FC = () => {
  const { products, categories, addToCart, openProduct, setCartDrawerOpen, showToast } = useStore();
  const [tab, setTab] = useState<'list' | 'chat'>('list');

  // Smart Shopping List state
  const [listText, setListText] = useState('');
  const [listLoading, setListLoading] = useState(false);
  const [listSummary, setListSummary] = useState('');
  const [listMatches, setListMatches] = useState<ShoppingListMatch[]>([]);
  const [listError, setListError] = useState('');

  // AI Grocery Assistant chat state
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Hello! I am Food Basket’s grocery assistant. Ask me about available products, plan a basket for your ₹ budget, or check alternatives for out-of-stock items. Every recommendation uses live store inventory.',
      suggestedFollowUps: ASSISTANT_STARTERS,
    },
  ]);

  const catalogPayload = useMemo(() => {
    const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));
    return products.map((p) => ({
      id: p.id,
      name: p.name,
      brand: p.brand,
      categoryName: catMap[p.categoryId] || '',
      price: p.price,
      discountedPrice: p.discountedPrice,
      unit: p.unit,
      unitValue: p.unitValue,
      stock: p.stock,
      isSample: p.isSample,
      description: p.description?.slice(0, 300),
    }));
  }, [categories, products]);

  const productById = useMemo(
    () => Object.fromEntries(products.map((p) => [p.id, p])),
    [products],
  );

  // Match Shopping List
  const handleMatchList = async (overrideText?: string) => {
    const text = (overrideText ?? listText).trim();
    if (text.length < 2) {
      setListError('Please type or paste at least one grocery item.');
      return;
    }
    setListError('');
    setListLoading(true);
    try {
      const res = await fetch('/api/ai/shopping-list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listText: text,
          catalog: catalogPayload,
        }),
      });
      const data = (await res.json()) as {
        summary?: string;
        matches?: ShoppingListMatch[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not match shopping list.');
      }
      setListSummary(data.summary || '');
      setListMatches(data.matches || []);
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Smart Shopping List failed.');
    } finally {
      setListLoading(false);
    }
  };

  const matchedEstimatedTotal = useMemo(
    () =>
      listMatches.reduce((sum, m) => {
        if (!m.productId || m.matchStatus === 'unavailable') return sum;
        const prod = productById[m.productId];
        if (!prod || prod.stock <= 0) return sum;
        return sum + getEffectivePrice(prod) * m.quantity;
      }, 0),
    [listMatches, productById],
  );

  const handleAddAllMatched = async () => {
    const addable = listMatches.filter(
      (m) => m.productId && m.matchStatus !== 'unavailable' && (productById[m.productId]?.stock ?? 0) > 0,
    );
    if (addable.length === 0) {
      showToast('No in-stock matched products to add.', 'info');
      return;
    }
    for (const item of addable) {
      if (item.productId) {
        await addToCart(item.productId, item.quantity);
      }
    }
    setCartDrawerOpen(true);
  };

  // Send Assistant Message
  const handleSendChat = async (promptText?: string) => {
    const text = (promptText ?? chatInput).trim();
    if (!text || chatLoading) return;
    setChatInput('');
    setChatError('');

    const nextHistory: ChatMessage[] = [...messages, { role: 'user', text }];
    setMessages(nextHistory);
    setChatLoading(true);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          catalog: catalogPayload,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        recommendedProductIds?: string[];
        suggestedFollowUps?: string[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'AI Assistant could not respond.');
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply || 'Here are the matching items from Food Basket.',
          recommendedProductIds: data.recommendedProductIds || [],
          suggestedFollowUps: data.suggestedFollowUps || [],
        },
      ]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Assistant request failed.');
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="bg-[#F4F8FC] min-h-[calc(100vh-4rem)]">
      {/* Clean Light Header */}
      <section className="bg-gradient-to-r from-[#EBF5FF] via-[#F4FAFF] to-white border-b border-[#DCE7F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-[#0284C7]">
              Gemini-Powered Grocery Tools
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0C1E35]">
              Smart Shopping List &amp; Grocery Assistant
            </h1>
            <p className="mt-1.5 text-sm text-[#425466] max-w-2xl">
              Strictly grounded in live Food Basket inventory — real stock levels and exact ₹ prices only.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#F4F8FC] border border-[#DCE7F3] rounded-xl self-start">
            <button
              type="button"
              onClick={() => setTab('list')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                tab === 'list'
                  ? 'bg-[#0284C7] text-white shadow-2xs'
                  : 'text-[#425466] hover:text-[#0C1E35]'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>Smart Shopping List</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('chat')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                tab === 'chat'
                  ? 'bg-[#0284C7] text-white shadow-2xs'
                  : 'text-[#425466] hover:text-[#0C1E35]'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>AI Grocery Assistant</span>
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {tab === 'list' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Input Column */}
            <div className="lg:col-span-5 bg-white border border-[#DCE7F3] rounded-2xl p-6 space-y-5 shadow-2xs">
              <div className="space-y-2">
                <label
                  htmlFor="shopping-list-input"
                  className="block font-display text-lg font-bold text-[#0C1E35]"
                >
                  Enter your grocery list
                </label>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Write items one per line or comma-separated — Telugu &amp; South Indian terms like pappu, biyyam, or haldi work too.
                </p>
                <textarea
                  id="shopping-list-input"
                  rows={8}
                  value={listText}
                  onChange={(e) => setListText(e.target.value)}
                  placeholder={'5kg Sona Masoori rice\n1kg toor dal\n1L sunflower oil\n2 packs milk\nfilter coffee powder'}
                  className="w-full p-4 text-sm bg-[#F4F8FC] border border-[#D1D5DB] rounded-xl focus:outline-none focus:bg-white focus:border-[#0284C7]"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {SAMPLE_LIST_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setListText(preset.text);
                      void handleMatchList(preset.text);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0284C7] bg-[#F0F9FF] border border-[#BAE6FD] hover:bg-[#E0F2FE] rounded-lg transition-colors"
                  >
                    Try: {preset.label}
                  </button>
                ))}
              </div>

              {listError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {listError}
                </div>
              )}

              <button
                type="button"
                disabled={listLoading}
                onClick={() => void handleMatchList()}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors disabled:opacity-60 shadow-xs"
              >
                <Sparkles className="w-4 h-4" />
                <span>{listLoading ? 'Matching against live inventory...' : 'Match with Food Basket Catalog'}</span>
              </button>
            </div>

            {/* Results Column */}
            <div className="lg:col-span-7 bg-white border border-[#DCE7F3] rounded-2xl p-6 space-y-5 shadow-2xs">
              {listMatches.length === 0 ? (
                <div className="py-16 px-6 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center mx-auto">
                    <ClipboardList className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#0C1E35]">
                    Matched items &amp; estimate will appear here
                  </h2>
                  <p className="text-xs text-[#64748B] max-w-sm mx-auto leading-relaxed">
                    Enter your household grocery list on the left to check availability, estimated ₹ total, and add everything to your cart in one click.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#DCE7F3]">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0C1E35]">
                        Matched Grocery Cart
                      </h2>
                      {listSummary && <p className="mt-0.5 text-xs text-[#425466]">{listSummary}</p>}
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <p className="text-xs text-[#64748B]">Estimated total</p>
                      <p className="text-2xl font-bold text-[#0284C7]">
                        {formatINR(matchedEstimatedTotal)}
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-[#F1F5F9]">
                    {listMatches.map((match, idx) => {
                      const product = match.productId ? productById[match.productId] : null;
                      const unitPrice = product ? getEffectivePrice(product) : 0;
                      const available = Boolean(product && product.stock > 0 && match.matchStatus !== 'unavailable');
                      return (
                        <div key={`${match.requestedText}-${idx}`} className="py-3.5 first:pt-0 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-xs text-[#64748B]">
                              Requested: <span className="text-[#0C1E35] font-medium">{match.requestedText}</span>
                            </p>
                            {product ? (
                              <button
                                type="button"
                                onClick={() => openProduct(product.id)}
                                className="mt-0.5 text-sm font-semibold text-[#0C1E35] hover:text-[#0284C7] text-left transition-colors"
                              >
                                {product.name.replace(/\s*\(Sample\)$/i, '')} · {product.unitValue} {product.unit}
                              </button>
                            ) : (
                              <p className="mt-0.5 text-sm font-semibold text-red-600">
                                Not available in catalog
                              </p>
                            )}
                            <p
                              className={`mt-0.5 text-xs ${
                                match.matchStatus === 'matched'
                                  ? 'text-[#0284C7]'
                                  : match.matchStatus === 'alternative'
                                    ? 'text-[#EA580C]'
                                    : 'text-red-600'
                              }`}
                            >
                              {match.matchStatus === 'matched'
                                ? 'Available'
                                : match.matchStatus === 'alternative'
                                  ? 'Suggested alternative'
                                  : 'Unavailable'}{' '}
                              · {match.note}
                            </p>
                          </div>

                          {available && product && (
                            <div className="flex items-center gap-3 shrink-0">
                              <input
                                type="number"
                                min={1}
                                max={Math.min(20, product.stock)}
                                value={match.quantity}
                                aria-label={`Quantity for ${product.name}`}
                                onChange={(e) => {
                                  const q = Math.max(1, Math.min(product.stock, Number(e.target.value) || 1));
                                  setListMatches((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, quantity: q } : item)),
                                  );
                                }}
                                className="w-16 px-2 py-1.5 text-xs font-mono text-center bg-[#F4F8FC] border border-[#D1D5DB] rounded-lg"
                              />
                              <span className="w-20 text-right font-mono text-sm font-bold tabular-nums text-[#0C1E35]">
                                {formatINR(unitPrice * match.quantity)}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-4 border-t border-[#DCE7F3] flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                      <CheckCircle2 className="w-4 h-4 text-[#0284C7]" />
                      Prices verified directly from live catalog
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleAddAllMatched()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl whitespace-nowrap transition-colors shadow-xs"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>Add matched items to cart</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          /* AI Grocery Assistant Chat */
          <div className="max-w-4xl mx-auto border border-[#DCE7F3] rounded-2xl bg-white overflow-hidden flex flex-col shadow-2xs">
            <div className="p-6 space-y-5 max-h-[540px] overflow-y-auto">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#0284C7] text-white'
                        : 'bg-[#F4F8FC] border border-[#DCE7F3] text-[#0C1E35]'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.recommendedProductIds && msg.recommendedProductIds.length > 0 && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl">
                      {msg.recommendedProductIds.map((pid) => {
                        const prod = productById[pid];
                        if (!prod) return null;
                        const price = getEffectivePrice(prod);
                        return (
                          <div
                            key={pid}
                            className="p-3.5 rounded-xl border border-[#DCE7F3] bg-white flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => openProduct(prod.id)}
                                className="text-sm font-semibold text-[#0C1E35] hover:text-[#0284C7] truncate block max-w-full text-left"
                              >
                                {prod.name.replace(/\s*\(Sample\)$/i, '')}
                              </button>
                              <p className="text-xs text-[#64748B]">
                                {prod.unitValue} {prod.unit} ·{' '}
                                <span className="font-mono font-bold text-[#0C1E35]">
                                  {formatINR(price)}
                                </span>{' '}
                                · {prod.stock > 0 ? 'In stock' : 'Out of stock'}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={prod.stock <= 0}
                              onClick={() => void addToCart(prod.id, 1)}
                              className="px-3.5 py-1.5 text-xs font-semibold text-[#0284C7] bg-[#F0F9FF] border border-[#BAE6FD] hover:bg-[#0284C7] hover:text-white rounded-lg whitespace-nowrap shrink-0 disabled:opacity-40 transition-colors"
                            >
                              + Add
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && idx === messages.length - 1 && (
                    <div className="mt-3 flex flex-wrap gap-2 max-w-2xl">
                      {msg.suggestedFollowUps.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => void handleSendChat(q)}
                          className="px-3 py-1.5 text-xs font-medium text-[#0284C7] bg-[#F0F9FF] border border-[#BAE6FD] hover:bg-[#E0F2FE] rounded-lg text-left transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {chatLoading && (
                <div className="text-xs text-[#64748B] animate-pulse">
                  Checking Food Basket catalog...
                </div>
              )}
              {chatError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {chatError}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendChat();
              }}
              className="p-4 border-t border-[#DCE7F3] bg-[#F4F8FC] flex gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about prices, stock, budget baskets, or alternatives..."
                className="flex-1 px-4 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
