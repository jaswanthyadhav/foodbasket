import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Heart, Minus, Plus, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, formatTimestamp, getEffectivePrice } from '../types/store';
import { ProductMedia } from '../components/ProductMedia';
import { ProductCard } from '../components/ProductCard';

export const ProductDetailPage: React.FC = () => {
  const {
    selectedProductId,
    products,
    categories,
    reviews,
    wishlist,
    user,
    setPage,
    openCategory,
    addToCart,
    toggleWishlist,
    submitReview,
    setAuthModalOpen,
  } = useStore();

  const product = products.find((p) => p.id === selectedProductId) || products[0];
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setActiveImageIdx(0);
    setQuantity(1);
  }, [product?.id]);

  // Dynamic SEO Title & Schema.org Product JSON-LD
  useEffect(() => {
    if (!product) return;
    const cleanName = product.name.replace(/\s*\(Sample\)$/i, '');
    document.title = `${cleanName} – Food Basket Puttur`;

    const scriptId = 'product-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: cleanName,
      brand: { '@type': 'Brand', name: product.brand },
      description: product.description || `${cleanName} available at Food Basket, Puttur.`,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: getEffectivePrice(product),
        availability:
          product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      },
    });

    return () => {
      document.title = 'Food Basket – Puttur Online Supermarket | Fresh Choices. Everyday Convenience.';
      script?.remove();
    };
  }, [product]);

  const productReviews = useMemo(
    () => (product ? reviews.filter((r) => r.productId === product.id) : []),
    [product, reviews],
  );

  const avgRating = useMemo(() => {
    if (productReviews.length === 0) return null;
    const sum = productReviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / productReviews.length).toFixed(1);
  }, [productReviews]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
      .slice(0, 3);
  }, [product, products]);

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <p className="text-sm text-[#425466]">Product not found.</p>
        <button
          type="button"
          onClick={() => setPage('catalog')}
          className="mt-4 px-5 py-2.5 text-sm font-semibold text-white bg-[#0284C7] rounded-xl"
        >
          Back to catalog
        </button>
      </div>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = effectivePrice < product.price;
  const cleanName = product.name.replace(/\s*\(Sample\)$/i, '');
  const isWishlisted = wishlist.includes(product.id);
  const images = product.images.length > 0 ? product.images : [''];

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (comment.trim().length < 3) return;
    setSubmitting(true);
    try {
      await submitReview(product.id, rating, comment);
      setComment('');
      setRating(5);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#64748B] mb-8">
          <button
            type="button"
            onClick={() => setPage('catalog')}
            className="inline-flex items-center gap-1.5 font-medium hover:text-[#0C1E35] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Catalog</span>
          </button>
          {category && (
            <>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => openCategory(category.id)}
                className="hover:text-[#0C1E35] transition-colors"
              >
                {category.name}
              </button>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className="text-[#0C1E35] font-medium truncate">{cleanName}</span>
        </nav>

        {/* Contiguous Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Sticky Gallery Left */}
          <div className="lg:col-span-6 space-y-3 lg:sticky lg:top-24">
            <div className="rounded-3xl overflow-hidden border border-[#DCE7F3] bg-[#F4F8FC]">
              <ProductMedia
                src={images[activeImageIdx]}
                alt={cleanName}
                categoryId={product.categoryId}
                aspectClass="aspect-[4/3]"
              />
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`rounded-xl overflow-hidden border-2 transition-colors ${
                      activeImageIdx === idx ? 'border-[#0284C7]' : 'border-[#DCE7F3]'
                    }`}
                  >
                    <ProductMedia
                      src={img}
                      alt={`${cleanName} view ${idx + 1}`}
                      categoryId={product.categoryId}
                      aspectClass="aspect-[4/3]"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sticky Purchase Studio Card Right */}
          <div className="lg:col-span-6 bg-[#F4F8FC] border border-[#DCE7F3] rounded-3xl p-7 sm:p-9 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                <span className="font-semibold text-[#0284C7]">{product.brand}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Pack: {product.unitValue} {product.unit}
                </span>
                {avgRating && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#0C1E35] font-medium tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#F97316] text-[#EA580C]" />
                      {avgRating} ({productReviews.length})
                    </span>
                  </>
                )}
              </div>

              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#0C1E35] leading-tight">
                {cleanName}
              </h1>

              {product.isSample && (
                <p className="mt-3 text-xs text-[#9A3412] bg-[#FFF7ED] border border-[#FED7AA] rounded-xl px-3.5 py-2.5">
                  Sample catalog entry — pricing and stock are demonstration placeholders editable by Food Basket management in Admin.
                </p>
              )}
            </div>

            <div className="py-5 border-y border-[#DCE7F3] space-y-2">
              <div className="flex items-baseline gap-3 font-mono tabular-nums">
                <span className="text-3xl font-bold text-[#0C1E35]">
                  {formatINR(effectivePrice)}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-base text-[#94A3B8] line-through">
                      {formatINR(product.price)}
                    </span>
                    <span className="text-sm font-semibold text-[#EA580C]">
                      Save {formatINR(product.price - effectivePrice)}
                    </span>
                  </>
                )}
              </div>
              <p
                className={`text-sm font-semibold ${
                  product.stock <= 0
                    ? 'text-red-600'
                    : product.stock <= 5
                      ? 'text-[#EA580C]'
                      : 'text-[#0284C7]'
                }`}
              >
                {product.stock <= 0
                  ? 'Currently out of stock'
                  : product.stock <= 5
                    ? `Low stock — only ${product.stock} left`
                    : `In stock (${product.stock} available)`}
              </p>
            </div>

            {/* Quantity & Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center border border-[#D1D5DB] bg-white rounded-xl overflow-hidden">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-11 h-11 flex items-center justify-center text-[#0C1E35] hover:bg-[#F4F8FC]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-mono text-sm font-bold tabular-nums text-[#0C1E35]">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="w-11 h-11 flex items-center justify-center text-[#0C1E35] hover:bg-[#F4F8FC]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => void addToCart(product.id, quantity)}
                className="flex-1 min-w-[180px] h-11 px-6 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shadow-xs"
              >
                {product.stock > 0
                  ? `Add to cart · ${formatINR(effectivePrice * quantity)}`
                  : 'Out of stock'}
              </button>

              <button
                type="button"
                onClick={() => void toggleWishlist(product.id)}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                className={`h-11 px-4 rounded-xl border inline-flex items-center gap-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isWishlisted
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-[#D1D5DB] bg-white text-[#0C1E35] hover:bg-[#F1F5F9]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600 text-rose-600' : ''}`} />
                <span>{isWishlisted ? 'Saved' : 'Save'}</span>
              </button>
            </div>

            <div className="space-y-2 pt-2">
              <h2 className="font-display text-lg font-bold text-[#0C1E35]">Product Details</h2>
              <p className="text-sm text-[#425466] leading-relaxed">
                {product.description || 'Quality everyday grocery item stocked by Food Basket, Puttur.'}
              </p>
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <section className="mt-16 pt-12 border-t border-[#DCE7F3] grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 bg-[#F4F8FC] border border-[#DCE7F3] rounded-2xl p-6 sm:p-7">
            <h2 className="font-display text-2xl font-bold text-[#0C1E35]">Customer Reviews</h2>
            <p className="mt-1 text-sm text-[#425466]">
              Share your experience with this item for fellow shoppers in Puttur.
            </p>

            <form onSubmit={(e) => void handleReviewSubmit(e)} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#0C1E35] mb-1.5">Your Rating</label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} out of 5`}
                      className="p-1"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= rating ? 'fill-[#F97316] text-[#EA580C]' : 'text-[#CBD5E1]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0C1E35] mb-1.5">Review</label>
                <textarea
                  rows={3}
                  required
                  minLength={3}
                  maxLength={800}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="How was the quality, freshness, or packaging?"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors disabled:opacity-60"
              >
                {user ? (submitting ? 'Submitting...' : 'Post review') : 'Sign in to post review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7">
            {productReviews.length === 0 ? (
              <div className="bg-[#F4F8FC] border border-[#DCE7F3] rounded-2xl p-10 text-center">
                <p className="font-display text-lg font-bold text-[#0C1E35]">No product reviews yet</p>
                <p className="mt-1 text-xs text-[#64748B]">Be the first to review {cleanName}.</p>
              </div>
            ) : (
              <div className="bg-white border border-[#DCE7F3] rounded-2xl divide-y divide-[#F1F5F9] px-6">
                {productReviews.map((rev) => (
                  <article key={rev.id} className="py-5">
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-sm font-semibold text-[#0C1E35]">{rev.authorName}</p>
                      <span className="text-xs text-[#64748B] tabular-nums">
                        {formatTimestamp(rev.createdAt)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= rev.rating ? 'fill-[#F97316] text-[#EA580C]' : 'text-[#CBD5E1]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-sm text-[#425466] leading-relaxed">{rev.comment}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#DCE7F3]">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0C1E35]">
              Related Groceries
            </h2>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
