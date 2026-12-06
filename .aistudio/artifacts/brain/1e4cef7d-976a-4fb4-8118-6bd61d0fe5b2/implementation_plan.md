# Food Basket — Full-Stack Online Grocery Platform (Puttur, AP)

A production-oriented, full-stack online grocery e-commerce platform for **Food Basket** (Kapu Street, Puttur, Andhra Pradesh 517583), combining a responsive mobile-first customer storefront, real-time Cloud Firestore persistence, role-based Admin Dashboard, server-verified payments, interactive store map, and a catalog-grounded Gemini AI shopping assistant.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Your Phase 1 preferences are locked into this plan, alongside a few runtime integration notes for your review before we start building.

- **Confirmed Decision 1 — Sample Catalog Seeding**: Cloud Firestore will be initialized with clearly labelled sample grocery items across all 8 categories (editable or removable in Admin), never presented as invented live store inventory or pricing.
- **Confirmed Decision 2 — Unconfigured Store Policies**: Opening hours, delivery availability, delivery fees, and minimum order thresholds will never be fabricated. Until configured by the store owner in Admin, the storefront shows a clean, guided Admin Setup Banner and directs shoppers only to fulfillment options explicitly enabled in Store Settings.
- **Confirmed Decision 3 — Checkout Payment Modes**: Cash on Delivery (COD) and UPI checkout are active immediately; Razorpay stays hidden in checkout until test/live merchant keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`) are added in Settings > Secrets and enabled in Store Settings. The complete server-side Razorpay order-creation and HMAC-SHA256 verification flow is built and ready to unlock automatically.
- **Platform & Runtime Alignment**: Because this environment runs a full-stack React + Vite + Express TypeScript server on port 3000 (with Firebase Firestore already provisioned), all backend endpoints, server-side Gemini calls, Razorpay signature verification, and validation run on the Express server alongside the responsive React SPA with full SEO and Schema.org product metadata.
- **Interactive Maps & External Credentials**:
  - **Google Maps Platform**: Once you approve this plan, an enablement prompt will appear so we can render an interactive Google Map with an Advanced Marker at Kapu Street, Puttur.
  - **Authentication**: Google Sign-In works immediately via Firebase Auth; Email/Password sign-in UI is also wired up and includes brief guidance on enabling the Email/Password provider in the Firebase Console. The signed-in owner email (`jashugaming940@gmail.com`) is bootstrapped as the initial Admin role.

---

## 1. Overview & Core Concept

- **What It Does**: Enables local shoppers in Puttur to browse categorized groceries, filter and sort by price or availability, build a persistent cart and wishlist, apply coupons, place and track orders in real time, and use an AI Grocery Assistant & Smart Shopping List Matcher strictly grounded in actual Firestore catalog items. Gives the Food Basket owner a dedicated, role-protected Admin Dashboard to manage inventory, categories, orders, invoices, customers, coupons, and store settings.
- **Target Audience & Context**:
  - *Customers*: Households in Puttur, Andhra Pradesh shopping predominantly on smartphones, plus desktop browsers, looking for quick everyday grocery ordering with WhatsApp and phone support (`+91 96769 36362`).
  - *Store Owner / Admin*: Food Basket management updating daily stock, prices, discounts, opening hours, delivery charges, and live order fulfillment statuses.
- **Key Value**: Replaces manual phone/WhatsApp-only ordering with an authentic, fast Indian supermarket storefront backed by real persistent data, strict server-side verification, and zero-hallucination AI list matching.

---

## 2. User Experience & Visual Design

### Key User Flows
1. **Storefront Discovery & Smart Search**: Shoppers land on a crisp Food Basket homepage featuring a 3-zone top bar (Food Basket wordmark, clean navigation links, single Cart/Account action), an editorial fresh-grocery hero with instant natural-language/suggestion search, the 8-category quick-browse grid, a unified curated catalog showcase (Featured, Best Sellers, Special Offers, Recently Added switchable via segmented tabs without visual clutter), a "Why Shop with Food Basket" proof section paired with the real Google Rating (`3.4/5 · 12 Reviews`) & customer review module, and the Puttur Store Location section with interactive Google Map, click-to-call, and WhatsApp links.
2. **Catalog & Product Detail Page (PDP)**: Full filtering by category, stock availability, price range, and sort order (price, discount, newest), plus Gemini-powered Smart Search for typos and natural phrases (e.g., *"items for sambar"*). Clicking any product opens a contiguous PDP with multi-image gallery, unit/weight, MRP vs. discounted price, stock indicator, quantity stepper, wishlist toggle, customer reviews & ratings, and related products from the same category.
3. **Persistent Cart, Coupons & Checkout**: Slide-over cart drawer and full checkout view backed by Firestore (`users/{uid}/cartItems` for signed-in users, synced seamlessly on login). Supports coupon validation, automatic subtotal & admin-configured delivery fee calculation, saved delivery addresses (Name, Phone, Address, Landmark, Pincode), fulfillment selector showing only Admin-enabled Delivery or Pickup modes, and payment selection (COD, UPI reference flow, and server-verified Razorpay once keys are configured).
4. **Live Order Tracking & Account**: Customers view order history, itemized receipts, printable summaries, live 6-stage progress tracker (`Order Placed` → `Confirmed` → `Preparing` → `Ready for Pickup / Out for Delivery` → `Delivered` / `Cancelled`), and one-click cancellation for eligible early-stage orders, alongside Wishlist, saved Addresses, Notifications, About Us, Contact/Support, Privacy Policy, and Terms pages.
5. **AI Grocery Assistant & Smart Shopping List**: Accessible from the main workspace toolbar and dedicated view:
   - *AI Grocery Assistant*: Conversational advisor answering product availability questions, budget-based baskets (e.g., *"₹500 weekly essentials"*), and in-stock alternatives strictly from live catalog records.
   - *Smart Shopping List*: Paste or type a freeform list (e.g., *"2 kg sona masoori rice, 1L sunflower oil, toor dal, milk"*), match each line against available Firestore products with live estimated total, swap alternatives, and add all matched items to the cart in one click.
6. **Role-Protected Admin Dashboard**: Dedicated sidebar workspace (`Analytics`, `Products`, `Categories`, `Orders`, `Customers`, `Coupons`, `Store Settings`) available exclusively to verified Admin accounts:
   - Real-time KPIs in tabular numerals (Total Sales, Total/Pending/Completed Orders, Total Customers, Daily/Monthly Revenue chart, Best-Selling & Low-Stock alerts).
   - Full CRUD for products (with image URL or safe base64/upload preview validation, stock, price, discount, unit, sample flag), categories, and coupons.
   - Order console to accept/reject orders, advance order statuses, inspect payment verification state, manage cancellations, and print clean tax/order invoices.
   - Store Settings editor for contact details, address, day-by-day opening hours, delivery & pickup toggles, minimum order amount, delivery charge, UPI ID / payment settings, and promotional banner text.

### Visual Identity & Theme
- **Aesthetic Direction**: Modern, calm Indian supermarket commerce — fresh botanical confidence rather than noisy flash-sale clutter. Clean editorial photography, spacious cards, hairline borders, and zero pill-badge spam.
- **Color Palette (60-30-10 Discipline)**:
  - `--background`: `#FFFFFF` (60% crisp neutral canvas)
  - `--surface-subtle`: `#F4F8F5` (30% light botanical tint for alternating sections, category tiles, and product image stages)
  - `--surface-border`: `#E2EAE4` (hairline 1px borders; no nested cards-within-cards)
  - `--primary`: `#15803D` / `#166534` (10% fresh supermarket forest/leaf green reserved for primary CTAs, active tabs, and focus rings)
  - `--ink-primary`: `#111814` and `--ink-muted`: `#526058` (WCAG AA compliant contrast)
  - Semantic states always paired with explicit text labels: Emerald (Delivered/In Stock), Amber (Preparing/Low Stock), Crimson (Cancelled/Out of Stock).
- **Typography & Hierarchy**:
  - *Display & Brand*: `Bricolage Grotesque` (warm, distinctive modern grotesque for headlines, wordmark, and section headers; `text-wrap: balance`).
  - *Body & UI*: `Plus Jakarta Sans` (high legibility at 13px–16px for Indian grocery names, weights, and mobile navigation).
  - *Prices, Stock & Metrics*: `JetBrains Mono` / `tabular-nums` so `₹` figures, quantities, and invoice columns align cleanly.
- **Visual Assets**: High-resolution studio grocery photography generated in a single curated batch (Hero grocery spread + signature category/product editorial shots) paired with clean fallback surfaces so zero broken images ever occur.
- **Interactive Feedback & Motion**: Lightweight compositor-only transitions (`≤200ms`), skeleton loaders matching card/table geometry, clear empty states, accessible error boundaries, mobile bottom navigation respecting the 15% sticky height cap, and subtle confirmation toasts.

---

## 3. Key Product Decisions & Trade-Offs

- **Cloud Firestore + Real-Time Listeners vs. SQL/ORM**:
  - *Chosen Approach*: Provisioned Cloud Firestore paired with hardened Firestore Security Rules (`firestore.rules`) and a synchronized `firebase-blueprint.json` schema.
  - *Why*: Delivers instant real-time updates for cart syncing, live order status tracking, and Admin inventory changes without polling, and integrates natively with Firebase Auth.
  - *Alternatives Considered*: PostgreSQL/Prisma would add separate DB migration overhead when Firestore is already provisioned and explicitly requested as an option.
- **Strict Grounding for Gemini AI (`gemini-4-hydrogen`)**:
  - *Chosen Approach*: Server-side Express proxy routes receive the shopper's query or shopping list alongside the active product catalog snapshot, instruct `gemini-4-hydrogen` with structured JSON schemas (`responseSchema`) to reference *only* real product IDs/prices/stock from the catalog, and cross-validate every returned product ID against live data before rendering "Add to Cart" actions.
  - *Why*: Guarantees zero hallucinated prices, weights, or unavailable inventory while keeping `GEMINI_API_KEY` strictly on the server.
- **Server-Side Payment & Order Verification**:
  - *Chosen Approach*: Online payment creation (`/api/payments/razorpay/order`) and signature verification (`/api/payments/razorpay/verify`) run strictly on the Express backend using Node `crypto` HMAC-SHA256 against `process.env.RAZORPAY_KEY_SECRET`, plus server-side total recalculation and coupon validation before marking any online order paid.
  - *Why*: Ensures a customer can never forge a paid status from the browser, while cleanly hiding Razorpay in the UI until merchant keys are configured.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System Architecture Diagram

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                     CLIENT (React 19 + TypeScript + Tailwind v4)           │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌──────────────────┐  │
│  │  Customer Storefront │  │  Cart, Checkout &    │  │  Admin Dashboard │  │
│  │  • Hero & Search     │  │  Order Tracking      │  │  • Analytics KPI │  │
│  │  • Catalog & PDP     │  │  • Wishlist & Profile│  │  • Products/Cats │  │
│  │  • AI Assistant/List │  │  • Google Map &      │  │  • Orders/Print  │  │
│  │  • Static/SEO Pages  │  │    WhatsApp Contact  │  │  • Store Settings│  │
│  └──────────┬───────────┘  └──────────┬───────────┘  └────────┬─────────┘  │
│             └─────────────────────────┼───────────────────────┘            │
│                                       ▼                                    │
│        ┌──────────────────────────────────────────────────────────┐        │
│        │  App Contexts: FirebaseAuth + Live Firestore Store +     │        │
│        │  Cart/Wishlist Sync + Notifications + ErrorBoundary      │        │
│        └─────────────┬─────────────────────────────┬──────────────┘        │
└──────────────────────┼─────────────────────────────┼───────────────────────┘
                       │ Firebase Web SDK            │ HTTPS /api/* JSON
                       │ (Rules-Enforced ABAC)       │ (Rate-Limited)
                       ▼                             ▼
┌─────────────────────────────────────┐ ┌────────────────────────────────────┐
│    CLOUD FIRESTORE & FIREBASE AUTH  │ │   EXPRESS BACKEND (Port 3000)      │
│  • admins/{uid} (Role Authority)    │ │  • /api/ai/assistant               │
│  • users/{uid} (+ addresses, cart,  │ │  • /api/ai/smart-search            │
│    wishlist subcollections)         │ │  • /api/ai/shopping-list           │
│  • categories/{catId}               │ │  • /api/payments/config            │
│  • products/{prodId} (+ reviews)    │ │  • /api/payments/razorpay/order    │
│  • orders/{orderId} (+ items)       │ │  • /api/payments/razorpay/verify   │
│  • coupons/{code}                   │ │  • /api/health                     │
│  • storeSettings/main               │ │    └─► Google GenAI SDK (Server)   │
│  • notifications/{notifId}          │ │    └─► Razorpay HMAC Crypto        │
└─────────────────────────────────────┘ └────────────────────────────────────┘
```

### Data Model & Relationships
- **Categories & Products**: Every product references a `categoryId`, stores MRP, optional discounted price, unit (`kg`, `g`, `litre`, `packet`, `piece`), stock count, image URLs, flags (`isFeatured`, `isBestSeller`, `isSample`), and aggregate rating stats; customer reviews live in a validated subcollection/collection linked to `productId` and `userId`.
- **Users, Carts, Wishlists & Addresses**: User PII (`email`, `phone`, `addresses`) is isolated to owner-or-admin access only. Shopping cart items, saved addresses, and wishlists persist under each user's isolated path and synchronize immediately upon sign-in.
- **Orders, Order Items & Payments**: Orders record itemized snapshots (product ID, title, unit price, quantity), customer delivery details, fulfillment method (`delivery` or `pickup`), coupon applied, payment method (`cod`, `upi`, `razorpay`), payment verification status (`pending`, `verified`, `failed`, `refunded`), and 6-stage lifecycle status. Terminal statuses (`delivered`, `cancelled`) are locked against customer tampering while remaining auditable by Admin.
- **Coupons, Notifications & StoreSettings**: Single canonical `storeSettings/main` document controls store contact info, Kapu Street address, configurable weekly opening hours, delivery/pickup availability, minimum order, delivery charge, payment toggles, and promotional banner—seeded strictly with verified Food Basket Puttur facts and marked `policiesConfigured: false` until the owner saves their own settings.

### Security Safeguards
- **Secrets & API Boundaries**: `GEMINI_API_KEY`, `RAZORPAY_KEY_ID`, and `RAZORPAY_KEY_SECRET` stay strictly on the Express server via `process.env` (documented in `.env.example` without secrets) and are never sent to browser bundles.
- **Database Access & Input Validation**: Cloud Firestore security rules follow zero-trust ABAC (default-deny catch-all, strict field allowlists and string/array size limits, immutable owner/timestamp checks, verified-email admin authority, and ESLint security-rules validation before deployment).
- **Protected Server Routes & Payment Integrity**: Express `/api/*` routes enforce request schema validation, payload limits, rate limiting, and server-side HMAC-SHA256 verification before any Razorpay payment is accepted; dynamic links block unsafe schemes and React bindings prevent HTML injection.

### Interactive Component & State Mapping
- **Storefront Navigation & Search**: Top bar routes seamlessly across Home, Catalog, Smart List, Orders, About/Contact, and (when signed in as Admin) Admin Dashboard; search bar provides live catalog autocomplete plus one-click Gemini Smart Search.
- **Product Card & PDP**: Clicking Add to Cart updates Firestore + local cart state immediately with quantity stepper controls and toast confirmation; Wishlist heart toggles persisted favorites; Review form validates rating/comment and recalculates display averages.
- **Checkout & Order Tracker**: Validates required fields against live `storeSettings` (minimum order, enabled fulfillment mode), calculates coupon discount + delivery charge, verifies payment flow, creates the Firestore order atomically, clears the cart, and opens the live 6-stage Order Confirmation & Tracking view.
- **Admin Console**: Live Firestore subscriptions power Analytics KPIs, low-stock lists, Product/Category/Coupon forms with instant validation, Order status dropdowns + printable invoice modal, Customer directory with per-customer order drawer, and Store Settings form that immediately updates the live storefront and clears the setup banner.
