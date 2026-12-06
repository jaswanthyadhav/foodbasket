import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  Settings,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { GOOGLE_REVIEW_HIGHLIGHTS, HERO_IMAGE } from '../data/seedCatalog';
import { formatINR, getEffectivePrice } from '../types/store';
import { ProductCard } from '../components/ProductCard';
import { ProductMedia } from '../components/ProductMedia';
import { StoreMap } from '../components/StoreMap';

type ShowcaseTab = 'featured' | 'bestsellers' | 'offers' | 'recent';

export const HomePage: React.FC = () => {
  const {
    storeSettings,
    categories,
    products,
    reviews,
    cart,
    isAdmin,
    user,
    setPage,
    openCategory,
    openProduct,
    addToCart,
    updateCartQuantity,
    setGlobalSearch,
    setAuthModalOpen,
  } = useStore();

  const [heroSearch, setHeroSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('featured');

  const suggestions = useMemo(() => {
    const q = heroSearch.trim().toLowerCase();
    if (q.length < 2) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(q)),
      )
      .slice(0, 6);
  }, [heroSearch, products]);

  // Top discounted in-stock products for the above-the-fold Today's Deals panel & Deals shelf
  const discountedProducts = useMemo(() => {
    return products
      .filter(
        (p) =>
          p.stock > 0 &&
          typeof p.discountedPrice === 'number' &&
          p.discountedPrice < p.price,
      )
      .sort((a, b) => {
        const da = (a.price - getEffectivePrice(a)) / a.price;
        const db = (b.price - getEffectivePrice(b)) / b.price;
        return db - da;
      });
  }, [products]);

  const spotlightDeals = useMemo(() => discountedProducts.slice(0, 2), [discountedProducts]);
  const dealsShelf = useMemo(() => discountedProducts.slice(0, 8), [discountedProducts]);

  const showcaseProducts = useMemo(() => {
    switch (activeTab) {
      case 'featured':
        return products.filter((p) => p.isFeatured).slice(0, 8);
      case 'bestsellers':
        return products.filter((p) => p.isBestSeller).slice(0, 8);
      case 'offers':
        return discountedProducts.slice(0, 8);
      case 'recent':
        return [...products].slice(-8).reverse();
      default:
        return products.slice(0, 8);
    }
  }, [activeTab, discountedProducts, products]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalSearch(heroSearch.trim());
    setSearchFocused(false);
    setPage('catalog');
  };

  const whatsappNumber = storeSettings.whatsapp.replace(/[^0-9]/g, '');
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    'Hello Food Basket Puttur, I would like to inquire about groceries.',
  )}`;

  const configuredHours = Object.entries(storeSettings.openingHours || {}).filter(
    ([, val]) => Boolean(val && val.trim().length > 0),
  );

  return (
    <div className="bg-[#F4F8FC]">
      {/* Slim Store Notice Strip (Admin Promo OR Guided Setup) */}
      {storeSettings.promoBannerActive && storeSettings.promoBannerText ? (
        <div className="bg-[#0284C7] text-white px-4 py-2 text-center text-xs sm:text-sm font-medium">
          {storeSettings.promoBannerText}
        </div>
      ) : !storeSettings.policiesConfigured ? (
        <div className="bg-[#FFF7ED] text-[#9A3412] border-b border-[#FED7AA] px-4 py-2">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <p>
              Delivery hours, minimum order, and delivery fees are pending owner setup in Admin.
              {!isAdmin && ' Message Food Basket on WhatsApp for live availability.'}
            </p>
            {isAdmin ? (
              <button
                type="button"
                onClick={() => setPage('admin')}
                className="inline-flex items-center gap-1 font-semibold text-[#0284C7] hover:underline whitespace-nowrap shrink-0"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Configure Store Settings</span>
              </button>
            ) : (
              <div className="flex items-center gap-4 shrink-0">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0284C7] hover:underline whitespace-nowrap"
                >
                  WhatsApp Store
                </a>
                {!user && (
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="text-[#9A3412] hover:text-[#0C1E35] underline whitespace-nowrap"
                  >
                    Owner Sign-In
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* E-Commerce Supermarket Search & Quick Aisle Bar */}
      <section className="bg-white border-b border-[#DCE7F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            {/* Store Location Chip */}
            <div className="flex items-center gap-2 text-xs text-[#425466] shrink-0">
              <MapPin className="w-4 h-4 text-[#0284C7] shrink-0" />
              <div className="leading-tight">
                <span className="font-semibold text-[#0C1E35] block">Kapu Street, Puttur</span>
                <span className="text-[11px] text-[#64748B]">Andhra Pradesh 517583</span>
              </div>
            </div>

            {/* Wide Supermarket Product Search Bar */}
            <div className="relative flex-1">
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center bg-[#F4F8FC] border border-[#BAE6FD] rounded-xl overflow-hidden focus-within:bg-white focus-within:border-[#0284C7] focus-within:ring-2 focus-within:ring-[#0284C7]/15 transition-all"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={heroSearch}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Search Sona Masoori rice, toor dal, milk, ghee, tomatoes, coffee..."
                    aria-label="Search groceries"
                    className="w-full pl-10 pr-3 py-2.5 text-sm bg-transparent text-[#0C1E35] placeholder:text-[#64748B] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] transition-colors whitespace-nowrap shrink-0"
                >
                  Search
                </button>
              </form>

              {searchFocused && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#DCE7F3] rounded-2xl shadow-xl overflow-hidden z-30">
                  {suggestions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onMouseDown={() => openProduct(item.id)}
                      className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F0F9FF] transition-colors border-b last:border-b-0 border-[#EEF4FA]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#DCE7F3] shrink-0">
                          <ProductMedia
                            src={item.images[0]}
                            alt={item.name}
                            categoryId={item.categoryId}
                            aspectClass="aspect-square"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display text-sm font-semibold text-[#0C1E35] truncate">
                            {item.name.replace(/\s*\(Sample\)$/i, '')}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {item.brand} · {item.unitValue} {item.unit}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-mono font-bold tabular-nums text-[#0284C7] shrink-0">
                        {formatINR(getEffectivePrice(item))}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Smart List Quick Button */}
            <button
              type="button"
              onClick={() => setPage('assistant')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0284C7] bg-[#F0F9FF] border border-[#BAE6FD] hover:bg-[#E0F2FE] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>Smart Grocery List</span>
            </button>
          </div>

          {/* 1-Click Horizontal Aisle Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pt-1 border-t border-[#F0F5FA]">
            <button
              type="button"
              onClick={() => openCategory(null)}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0C1E35] hover:bg-[#0284C7] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              All Aisles ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => openCategory(cat.id)}
                className="px-3 py-1.5 text-xs font-medium text-[#425466] hover:text-[#0284C7] hover:bg-[#F0F9FF] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        {/* Above-the-Fold Supermarket Campaign Banner + Today's Top Deals Buy Box */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Primary Clear Sky Blue Retail Banner (8 cols) */}
          <div className="lg:col-span-8 rounded-2xl overflow-hidden bg-gradient-to-r from-[#0284C7] via-[#0369A1] to-[#0B1F3A] text-white grid grid-cols-1 sm:grid-cols-12 items-stretch shadow-[0_10px_28px_rgba(2,132,199,0.18)]">
            <div className="sm:col-span-6 p-6 sm:p-8 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#BAE6FD]">
                Food Basket Supermarket · Puttur
              </p>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl lg:text-[2.1rem] font-extrabold leading-tight tracking-tight">
                {storeSettings.tagline}
              </h1>
              <p className="mt-2.5 text-xs sm:text-sm text-[#E0F2FE] leading-relaxed">
                Shop fresh farm vegetables, Sona Masoori rice, cold-pressed oils, dairy, and daily household staples online directly from Kapu Street.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => openCategory(null)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-bold text-[#0C1E35] bg-white hover:bg-[#F0F9FF] rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <span>Shop All Groceries</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('offers');
                    document.getElementById('storefront-shelves')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>Today&apos;s Offers</span>
                </button>
              </div>
            </div>

            <div className="sm:col-span-6 relative min-h-[210px] sm:min-h-full">
              <img
                src={HERO_IMAGE}
                alt="Fresh vegetables, grains, cooking oil, and pantry staples from Food Basket Puttur"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Right Live "Today's Best Deals" Instant-Buy Card (4 cols) */}
          <div className="lg:col-span-4 bg-white border border-[#DCE7F3] rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-[0_2px_8px_rgba(12,30,53,0.04)]">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EEF4FA]">
              <h2 className="font-display text-base font-bold text-[#0C1E35]">
                Today&apos;s Top Deals
              </h2>
              <button
                type="button"
                onClick={() => openCategory(null)}
                className="text-xs font-semibold text-[#0284C7] hover:underline whitespace-nowrap"
              >
                See all →
              </button>
            </div>

            <div className="divide-y divide-[#EEF4FA] flex-1 flex flex-col justify-center">
              {spotlightDeals.map((item) => {
                const eff = getEffectivePrice(item);
                const pct = Math.round(((item.price - eff) / item.price) * 100);
                const clean = item.name.replace(/\s*\(Sample\)$/i, '');
                const inCart = cart.find((c) => c.productId === item.id);
                return (
                  <div key={item.id} className="py-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openProduct(item.id)}
                      className="w-16 h-16 rounded-xl overflow-hidden border border-[#DCE7F3] shrink-0 bg-white"
                    >
                      <ProductMedia
                        src={item.images[0]}
                        alt={clean}
                        categoryId={item.categoryId}
                        aspectClass="aspect-square"
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-[#EA580C] tabular-nums">
                        {pct}% OFF · {item.unitValue} {item.unit}
                      </p>
                      <button
                        type="button"
                        onClick={() => openProduct(item.id)}
                        className="text-left font-display text-sm font-semibold text-[#0C1E35] hover:text-[#0284C7] line-clamp-1"
                      >
                        {clean}
                      </button>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                          <span className="text-sm font-bold text-[#0C1E35]">{formatINR(eff)}</span>
                          <span className="text-[11px] text-[#94A3B8] line-through">
                            {formatINR(item.price)}
                          </span>
                        </div>
                        {inCart ? (
                          <div className="inline-flex items-center bg-[#0284C7] text-white rounded-lg overflow-hidden">
                            <button
                              type="button"
                              aria-label={`Decrease ${clean}`}
                              onClick={() => void updateCartQuantity(item.id, inCart.quantity - 1)}
                              className="w-6 h-7 flex items-center justify-center hover:bg-[#0369A1]"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-5 text-center text-xs font-mono font-bold tabular-nums">
                              {inCart.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase ${clean}`}
                              onClick={() => void updateCartQuantity(item.id, inCart.quantity + 1)}
                              className="w-6 h-7 flex items-center justify-center hover:bg-[#0369A1]"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void addToCart(item.id, 1)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors whitespace-nowrap"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2.5 border-t border-[#EEF4FA] flex items-center justify-between text-[11px] text-[#64748B]">
              <span>Use code <strong className="font-mono text-[#0C1E35]">WELCOME50</strong> in cart</span>
              <span className="font-mono text-[#0284C7] font-semibold">₹50 OFF</span>
            </div>
          </div>
        </section>

        {/* Shop by Category — Compact 8-Aisle Visual Supermarket Row */}
        <section className="bg-white border border-[#DCE7F3] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#0C1E35]">
                Shop by Category
              </h2>
              <p className="text-xs text-[#64748B]">Browse all 8 supermarket aisles</p>
            </div>
            <button
              type="button"
              onClick={() => openCategory(null)}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#0284C7] hover:text-[#0369A1] whitespace-nowrap shrink-0"
            >
              <span>View all</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {categories.map((cat) => {
              const count = products.filter((p) => p.categoryId === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => openCategory(cat.id)}
                  className="group bg-[#F4F8FC] hover:bg-[#E0F2FE]/60 border border-[#DCE7F3] hover:border-[#7DD3FC] rounded-xl p-2.5 text-center transition-all duration-150 flex flex-col items-center"
                >
                  <div className="w-full rounded-lg overflow-hidden bg-white border border-[#EEF4FA]">
                    <ProductMedia
                      src={cat.imageUrl}
                      alt={cat.name}
                      categoryId={cat.id}
                      aspectClass="aspect-square"
                    />
                  </div>
                  <h3 className="mt-2 font-display text-xs font-bold text-[#0C1E35] group-hover:text-[#0284C7] leading-tight line-clamp-2">
                    {cat.name}
                  </h3>
                  <span className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                    {count} {count === 1 ? 'item' : 'items'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Shelf 1: Best Offers & Value Deals (Dense 4-Column Supermarket Grid) */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0C1E35]">
                Best Deals &amp; Everyday Savings
              </h2>
              <p className="text-xs sm:text-sm text-[#425466]">
                Discounted groceries synced live with Food Basket stock
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCategory(null)}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#0284C7] hover:text-[#0369A1] whitespace-nowrap shrink-0"
            >
              <span>Shop all deals</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {dealsShelf.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Shelf 2: Tabbed Supermarket Collections (4-Column Grid) */}
        <section id="storefront-shelves" className="bg-white border border-[#DCE7F3] rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#EEF4FA]">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0C1E35]">
                Explore Food Basket Shelves
              </h2>
              <p className="text-xs sm:text-sm text-[#425466]">
                Switch collections or jump straight into the full catalog. Sample items are labelled until edited in Admin.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Product collections"
              className="inline-flex items-center gap-1 p-1 bg-[#F4F8FC] border border-[#DCE7F3] rounded-xl overflow-x-auto max-w-full self-start"
            >
              {(
                [
                  ['featured', 'Featured'],
                  ['bestsellers', 'Best Sellers'],
                  ['offers', 'Special Offers'],
                  ['recent', 'New Arrivals'],
                ] as Array<[ShowcaseTab, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={activeTab === key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === key
                      ? 'bg-[#0284C7] text-white shadow-2xs'
                      : 'text-[#425466] hover:text-[#0C1E35] hover:bg-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {showcaseProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => openCategory(null)}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors shadow-xs"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Browse Full Catalog ({products.length} items)</span>
            </button>
          </div>
        </section>

        {/* Compact Smart Shopping List Retail Banner */}
        <section className="rounded-2xl bg-gradient-to-r from-[#E6F4FE] via-[#F0F9FF] to-white border border-[#BAE6FD] p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-[#0284C7]">Smart Shopping Assistant</p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0C1E35]">
              Have a monthly grocery list? Paste it and fill your basket in seconds.
            </h2>
            <p className="text-sm text-[#425466]">
              Matches your items strictly against live Food Basket Puttur inventory, calculates your estimated rupee total, and adds matching products to cart in one click.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPage('assistant')}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <Sparkles className="w-4 h-4" />
            <span>Open Smart List</span>
          </button>
        </section>

        {/* Compact Store Location, Verified Google Reviews & Interactive Map */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Store Info & Verified Reviews (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-[#DCE7F3] rounded-2xl p-6 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#0284C7]">Visit Our Supermarket</p>
                <h2 className="mt-0.5 font-display text-xl font-bold text-[#0C1E35]">
                  {storeSettings.storeName}, Puttur
                </h2>
              </div>

              <div className="divide-y divide-[#EEF4FA] text-xs sm:text-sm text-[#425466]">
                <div className="py-3 first:pt-0 flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                  <span>{storeSettings.address}</span>
                </div>
                <div className="py-3 flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#0284C7] shrink-0" />
                  <span className="font-mono tabular-nums text-[#0C1E35] font-medium">
                    {storeSettings.phone}
                  </span>
                </div>
                <div className="py-3 last:pb-0 flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                  <div className="flex-1">
                    {storeSettings.policiesConfigured && configuredHours.length > 0 ? (
                      <dl className="space-y-1 text-xs">
                        {configuredHours.map(([day, hours]) => (
                          <div key={day} className="flex justify-between gap-3">
                            <dt className="capitalize text-[#64748B]">{day}</dt>
                            <dd className="font-mono tabular-nums text-[#0C1E35]">{hours}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="text-xs leading-relaxed">
                        Store hours are configurable by the owner in Admin Settings. Call or WhatsApp to confirm today&apos;s hours.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href={`tel:${storeSettings.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0C1E35] hover:bg-[#1E293B] rounded-xl transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Store</span>
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Compact Verified Google Rating & Reviews */}
            <div className="bg-white border border-[#DCE7F3] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#EEF4FA]">
                <div>
                  <p className="text-xs font-semibold text-[#0284C7]">Google Reviews</p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-display text-2xl font-extrabold tabular-nums text-[#0C1E35]">
                      {storeSettings.googleRating.toFixed(1)}
                    </span>
                    <div className="flex items-center gap-0.5" aria-label="3.4 out of 5 stars">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= Math.round(storeSettings.googleRating)
                              ? 'fill-[#F97316] text-[#EA580C]'
                              : 'text-[#CBD5E1]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <span className="text-xs text-[#64748B] tabular-nums">
                  {storeSettings.googleReviewCount} reviews
                </span>
              </div>

              <div className="space-y-2.5">
                {GOOGLE_REVIEW_HIGHLIGHTS.map((rev) => (
                  <blockquote
                    key={rev.id}
                    className="p-3 rounded-xl bg-[#F4F8FC] border border-[#EEF4FA] text-xs"
                  >
                    <p className="text-[#0C1E35] font-medium">“{rev.quote}”</p>
                    <footer className="mt-1 text-[11px] text-[#64748B]">{rev.source}</footer>
                  </blockquote>
                ))}
                {reviews.slice(0, 1).map((rev) => (
                  <blockquote
                    key={rev.id}
                    className="p-3 rounded-xl bg-[#F4F8FC] border border-[#EEF4FA] text-xs"
                  >
                    <p className="text-[#0C1E35] font-medium">“{rev.comment}”</p>
                    <footer className="mt-1 text-[11px] text-[#64748B]">
                      {rev.authorName} · {rev.rating}/5
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Interactive Store Map (7 cols) */}
          <div className="lg:col-span-7 bg-white border border-[#DCE7F3] rounded-2xl p-4 sm:p-5">
            <StoreMap />
          </div>
        </section>
      </div>
    </div>
  );
};
