import React from 'react';
import { Heart, Minus, Plus, ShoppingCart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, getEffectivePrice, type Product } from '../types/store';
import { ProductMedia } from './ProductMedia';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { cart, wishlist, addToCart, updateCartQuantity, toggleWishlist, openProduct } = useStore();

  const cartItem = cart.find((c) => c.productId === product.id);
  const isWishlisted = wishlist.includes(product.id);
  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = effectivePrice < product.price;
  const savings = hasDiscount ? product.price - effectivePrice : 0;
  const discountPct = hasDiscount
    ? Math.round((savings / product.price) * 100)
    : 0;

  const cleanName = product.name.replace(/\s*\(Sample\)$/i, '');

  return (
    <article className="group bg-white border border-[#DCE7F3] rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7DD3FC] hover:shadow-[0_10px_24px_rgba(2,132,199,0.09)]">
      {/* Crisp Retail Photo Stage */}
      <div className="relative bg-white border-b border-[#F0F5FA]">
        <button
          type="button"
          onClick={() => openProduct(product.id)}
          className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0284C7]"
          aria-label={`View ${cleanName}`}
        >
          <ProductMedia
            src={product.images[0]}
            alt={`${cleanName} — ${product.brand}`}
            categoryId={product.categoryId}
            aspectClass="aspect-[4/3]"
          />
        </button>

        {/* Classic Supermarket Discount Ribbon */}
        {hasDiscount && discountPct > 0 && (
          <span className="absolute top-0 left-0 bg-[#EA580C] text-white text-[11px] font-bold tracking-tight px-2.5 py-1 rounded-br-xl tabular-nums shadow-xs">
            {discountPct}% OFF
          </span>
        )}

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={() => void toggleWishlist(product.id)}
          aria-label={isWishlisted ? `Remove ${cleanName} from wishlist` : `Save ${cleanName} to wishlist`}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 backdrop-blur-xs border border-[#DCE7F3] flex items-center justify-center text-[#64748B] hover:text-rose-600 transition-colors shadow-2xs"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600 text-rose-600' : ''}`} />
        </button>
      </div>

      {/* Supermarket Retail Metadata & Buy Block */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
          <span className="truncate font-medium uppercase tracking-wide">{product.brand}</span>
          <span className="font-mono font-semibold text-[#0C1E35] whitespace-nowrap shrink-0">
            {product.unitValue} {product.unit}
          </span>
        </div>

        <button
          type="button"
          onClick={() => openProduct(product.id)}
          className="mt-1 text-left font-display font-semibold text-sm sm:text-[15px] leading-snug text-[#0C1E35] hover:text-[#0284C7] transition-colors line-clamp-2 min-h-[2.6em]"
        >
          {cleanName}
        </button>

        {/* Quiet Availability & Sample Note */}
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium">
          <span
            className={
              product.stock <= 0
                ? 'text-red-600'
                : product.stock <= 5
                  ? 'text-[#EA580C]'
                  : 'text-[#0284C7]'
            }
          >
            {product.stock <= 0
              ? 'Out of stock'
              : product.stock <= 5
                ? `Only ${product.stock} left`
                : 'In stock'}
          </span>
          {product.isSample && (
            <>
              <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
              <span className="text-[#64748B]">Sample</span>
            </>
          )}
        </div>

        {/* Price + Full-Width E-Commerce Add to Cart Control */}
        <div className="mt-auto pt-3 space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
              <span className="text-base sm:text-lg font-bold text-[#0C1E35]">
                {formatINR(effectivePrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-[#94A3B8] line-through">
                  {formatINR(product.price)}
                </span>
              )}
            </div>
            {hasDiscount && savings > 0 && (
              <span className="text-[11px] font-semibold text-[#EA580C] font-mono tabular-nums whitespace-nowrap">
                Save {formatINR(savings)}
              </span>
            )}
          </div>

          {product.stock <= 0 ? (
            <button
              type="button"
              disabled
              className="w-full py-2 text-xs font-semibold text-[#94A3B8] bg-[#F4F8FC] border border-[#DCE7F3] rounded-xl cursor-not-allowed min-h-[38px]"
            >
              Out of Stock
            </button>
          ) : cartItem ? (
            <div className="w-full flex items-center justify-between bg-[#0284C7] text-white rounded-xl overflow-hidden min-h-[38px] shadow-[0_2px_6px_rgba(2,132,199,0.22)]">
              <button
                type="button"
                aria-label={`Decrease quantity of ${cleanName}`}
                onClick={() => void updateCartQuantity(product.id, cartItem.quantity - 1)}
                className="w-10 h-[38px] flex items-center justify-center hover:bg-[#0369A1] transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-sm font-mono font-bold tabular-nums">
                {cartItem.quantity} in cart
              </span>
              <button
                type="button"
                aria-label={`Increase quantity of ${cleanName}`}
                onClick={() => void updateCartQuantity(product.id, cartItem.quantity + 1)}
                className="w-10 h-[38px] flex items-center justify-center hover:bg-[#0369A1] transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void addToCart(product.id, 1)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs sm:text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors duration-150 min-h-[38px] shadow-[0_2px_6px_rgba(2,132,199,0.18)]"
            >
              <ShoppingCart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Add to Cart</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
