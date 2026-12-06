import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getEffectivePrice } from '../types/store';
import { ProductCard } from '../components/ProductCard';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount' | 'name';

export const CatalogPage: React.FC = () => {
  const {
    categories,
    products,
    selectedCategoryId,
    openCategory,
    globalSearch,
    setGlobalSearch,
    catalogLoaded,
    showToast,
  } = useStore();

  const [queryText, setQueryText] = useState(globalSearch);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [offersOnly, setOffersOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(0);

  // Smart Search (Gemini) state
  const [smartLoading, setSmartLoading] = useState(false);
  const [smartIntent, setSmartIntent] = useState<string | null>(null);
  const [smartMatchedIds, setSmartMatchedIds] = useState<string[] | null>(null);

  useEffect(() => {
    setQueryText(globalSearch);
  }, [globalSearch]);

  const handleSmartSearch = async () => {
    const trimmed = queryText.trim();
    if (!trimmed) {
      showToast('Enter a search phrase or dish name first.', 'info');
      return;
    }
    setSmartLoading(true);
    try {
      const catById = Object.fromEntries(categories.map((c) => [c.id, c.name]));
      const res = await fetch('/api/ai/smart-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmed,
          catalog: products.map((p) => ({
            id: p.id,
            name: p.name,
            brand: p.brand,
            categoryName: catById[p.categoryId] || '',
            price: p.price,
            discountedPrice: p.discountedPrice,
            unit: p.unit,
            unitValue: p.unitValue,
            stock: p.stock,
            isSample: p.isSample,
            description: p.description?.slice(0, 300),
          })),
        }),
      });
      const data = (await res.json()) as {
        interpretedIntent?: string;
        matchedProductIds?: string[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Smart search failed.');
      }
      setSmartIntent(data.interpretedIntent || trimmed);
      setSmartMatchedIds(data.matchedProductIds || []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to run Smart Search.', 'error');
    } finally {
      setSmartLoading(false);
    }
  };

  const clearSmartSearch = () => {
    setSmartIntent(null);
    setSmartMatchedIds(null);
  };

  const resetAllFilters = () => {
    setQueryText('');
    setGlobalSearch('');
    setInStockOnly(false);
    setOffersOnly(false);
    setMaxPrice(0);
    setSortBy('featured');
    openCategory(null);
    clearSmartSearch();
  };

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (smartMatchedIds !== null) {
      const orderMap: Record<string, number> = {};
      smartMatchedIds.forEach((id, idx) => {
        orderMap[id] = idx;
      });
      list = list
        .filter((p) => idInSmart(p.id, orderMap))
        .sort((a, b) => orderMap[a.id] - orderMap[b.id]);
    } else {
      const q = queryText.trim().toLowerCase();
      if (q) {
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            (p.description || '').toLowerCase().includes(q) ||
            (p.tags || []).some((t) => t.toLowerCase().includes(q)),
        );
      }
    }

    if (selectedCategoryId) {
      list = list.filter((p) => p.categoryId === selectedCategoryId);
    }
    if (inStockOnly) {
      list = list.filter((p) => p.stock > 0);
    }
    if (offersOnly) {
      list = list.filter(
        (p) => typeof p.discountedPrice === 'number' && p.discountedPrice < p.price,
      );
    }
    if (maxPrice > 0) {
      list = list.filter((p) => getEffectivePrice(p) <= maxPrice);
    }

    if (smartMatchedIds === null) {
      switch (sortBy) {
        case 'price-asc':
          list.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
          break;
        case 'price-desc':
          list.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
          break;
        case 'discount':
          list.sort((a, b) => {
            const da = (a.price - getEffectivePrice(a)) / a.price;
            const db = (b.price - getEffectivePrice(b)) / b.price;
            return db - da;
          });
          break;
        case 'name':
          list.sort((a, b) => a.name.localeCompare(b.name));
          break;
        case 'featured':
        default:
          list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
          break;
      }
    }
    return list;
  }, [
    inStockOnly,
    maxPrice,
    offersOnly,
    products,
    queryText,
    selectedCategoryId,
    smartMatchedIds,
    sortBy,
  ]);

  const activeCategory = categories.find((c) => c.id === selectedCategoryId);
  const hasActiveFilters = Boolean(
    selectedCategoryId || inStockOnly || offersOnly || maxPrice > 0 || queryText.trim() || smartIntent,
  );

  return (
    <div className="bg-[#F4F8FC] min-h-[calc(100vh-4rem)]">
      {/* Top Marketplace Search & Breadcrumb Bar */}
      <section className="bg-white border-b border-[#DCE7F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0284C7]">
                Food Basket Supermarket / {activeCategory ? activeCategory.name : 'All Aisles'}
              </p>
              <h1 className="mt-0.5 font-display text-2xl sm:text-3xl font-bold text-[#0C1E35]">
                {activeCategory ? activeCategory.name : 'All Groceries'}
              </h1>
            </div>

            <div className="w-full lg:w-[520px] space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={queryText}
                    onChange={(e) => {
                      setQueryText(e.target.value);
                      setGlobalSearch(e.target.value);
                      if (smartMatchedIds !== null) clearSmartSearch();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleSmartSearch();
                      }
                    }}
                    placeholder='Search groceries or dishes like "sambar items", "biyyam", "coffee"...'
                    className="w-full pl-10 pr-3 py-2.5 text-sm bg-[#F4F8FC] text-[#0C1E35] placeholder:text-[#64748B] border border-[#BAE6FD] rounded-xl focus:bg-white focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/15"
                  />
                </div>
                <button
                  type="button"
                  disabled={smartLoading}
                  onClick={() => void handleSmartSearch()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{smartLoading ? 'Matching...' : 'Smart Search'}</span>
                </button>
              </div>

              {smartIntent && (
                <div className="flex items-center justify-between gap-2 text-xs text-[#0C1E35] bg-[#F0F9FF] border border-[#BAE6FD] rounded-xl px-3.5 py-2">
                  <span>
                    Smart Search matched: <strong className="font-semibold text-[#0284C7]">{smartIntent}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={clearSmartSearch}
                    className="inline-flex items-center gap-1 font-medium text-[#425466] hover:text-[#0C1E35] shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main E-Commerce Layout: Sticky Left Filter Sidebar + 4-Column Product Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Filter Sidebar (3 cols) */}
          <aside className="lg:col-span-3 lg:sticky lg:top-20 bg-white border border-[#DCE7F3] rounded-2xl p-4 sm:p-5 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF4FA]">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0C1E35]">
                <SlidersHorizontal className="w-4 h-4 text-[#0284C7]" />
                <span>Filters</span>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {/* Category List */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
                Categories
              </p>
              <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
                <button
                  type="button"
                  onClick={() => openCategory(null)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 text-xs sm:text-sm rounded-xl transition-colors whitespace-nowrap shrink-0 lg:w-full text-left ${
                    !selectedCategoryId
                      ? 'bg-[#F0F9FF] text-[#0284C7] font-semibold border border-[#BAE6FD]'
                      : 'text-[#425466] hover:bg-[#F4F8FC] hover:text-[#0C1E35] border border-transparent'
                  }`}
                >
                  <span>All Groceries</span>
                  <span className="font-mono text-xs tabular-nums opacity-75">{products.length}</span>
                </button>
                {categories.map((cat) => {
                  const cnt = products.filter((p) => p.categoryId === cat.id).length;
                  const active = selectedCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => openCategory(cat.id)}
                      className={`flex items-center justify-between gap-2 px-3 py-2 text-xs sm:text-sm rounded-xl transition-colors whitespace-nowrap shrink-0 lg:w-full text-left ${
                        active
                          ? 'bg-[#F0F9FF] text-[#0284C7] font-semibold border border-[#BAE6FD]'
                          : 'text-[#425466] hover:bg-[#F4F8FC] hover:text-[#0C1E35] border border-transparent'
                      }`}
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="font-mono text-xs tabular-nums opacity-75">{cnt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price Brackets */}
            <div className="pt-4 border-t border-[#EEF4FA]">
              <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
                Price Range
              </p>
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
                {[
                  { label: 'Any Price', val: 0 },
                  { label: 'Under ₹100', val: 100 },
                  { label: 'Under ₹200', val: 200 },
                  { label: 'Under ₹400', val: 400 },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setMaxPrice(opt.val)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg text-left transition-colors ${
                      maxPrice === opt.val
                        ? 'bg-[#0284C7] text-white font-semibold'
                        : 'bg-[#F4F8FC] text-[#425466] hover:bg-[#E0F2FE] hover:text-[#0C1E35]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Availability & Offers */}
            <div className="pt-4 border-t border-[#EEF4FA] space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Availability &amp; Deals
              </p>
              <label className="flex items-center gap-2.5 text-sm text-[#0C1E35] cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="rounded border-[#CBD5E1] accent-[#0284C7]"
                />
                <span>In stock only</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-[#0C1E35] cursor-pointer">
                <input
                  type="checkbox"
                  checked={offersOnly}
                  onChange={(e) => setOffersOnly(e.target.checked)}
                  className="rounded border-[#CBD5E1] accent-[#0284C7]"
                />
                <span>Discounted offers only</span>
              </label>
            </div>
          </aside>

          {/* Right Product Grid Column (9 cols) */}
          <div className="lg:col-span-9 space-y-4">
            {/* Result Count & Sort Toolbar */}
            <div className="bg-white border border-[#DCE7F3] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#425466]">
                Showing{' '}
                <strong className="font-mono text-[#0C1E35] tabular-nums">
                  {filteredProducts.length}
                </strong>{' '}
                {filteredProducts.length === 1 ? 'grocery item' : 'grocery items'}
                {activeCategory ? ` in ${activeCategory.name}` : ''}
              </p>

              <div className="flex items-center gap-2">
                <label htmlFor="catalog-sort" className="text-xs text-[#64748B]">
                  Sort by:
                </label>
                <select
                  id="catalog-sort"
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="border border-[#DCE7F3] rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium bg-[#F4F8FC] text-[#0C1E35] focus:outline-none focus:border-[#0284C7]"
                >
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="discount">Biggest Savings</option>
                  <option value="name">Name: A to Z</option>
                </select>
              </div>
            </div>

            {/* Product Grid */}
            {!catalogLoaded && products.length === 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <div key={n} className="bg-white border border-[#DCE7F3] rounded-2xl overflow-hidden animate-pulse">
                    <div className="aspect-[4/3] bg-[#E6F4FE]" />
                    <div className="p-4 space-y-2.5">
                      <div className="h-3 w-20 bg-[#EEF4FA] rounded" />
                      <div className="h-4 w-36 bg-[#EEF4FA] rounded" />
                      <div className="h-9 w-full bg-[#EEF4FA] rounded-xl" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white border border-[#DCE7F3] rounded-2xl p-12 text-center">
                <h2 className="font-display text-xl font-bold text-[#0C1E35]">
                  No matching groceries found
                </h2>
                <p className="mt-2 text-sm text-[#425466] max-w-md mx-auto">
                  Try clearing your filters or click Smart Search to match natural phrases and alternate spellings.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
                >
                  Reset all filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

function idInSmart(id: string, orderMap: Record<string, number>): boolean {
  return Object.prototype.hasOwnProperty.call(orderMap, id);
}
