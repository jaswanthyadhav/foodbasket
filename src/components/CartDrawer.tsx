import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, getEffectivePrice } from '../types/store';
import { ProductMedia } from './ProductMedia';

export const CartDrawer: React.FC = () => {
  const {
    cartDrawerOpen,
    setCartDrawerOpen,
    cart,
    products,
    cartSubtotal,
    cartSavings,
    storeSettings,
    updateCartQuantity,
    removeFromCart,
    setPage,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const lineItems = cart
    .map((entry) => {
      const product = products.find((p) => p.id === entry.productId);
      return product ? { entry, product } : null;
    })
    .filter((x): x is { entry: (typeof cart)[number]; product: (typeof products)[number] } => x !== null);

  const handleCheckout = () => {
    setCartDrawerOpen(false);
    setPage('checkout');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <button
        type="button"
        aria-label="Close cart"
        onClick={() => setCartDrawerOpen(false)}
        className="fixed inset-0 bg-[#0C1E35]/40 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-[#DCE7F3] shadow-2xl">
        <div className="px-6 py-5 bg-white flex items-center justify-between border-b border-[#DCE7F3]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0C1E35]">Your Cart</h2>
              <p className="text-xs text-[#64748B]">
                {lineItems.length} {lineItems.length === 1 ? 'item' : 'items'} selected
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart drawer"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#64748B] hover:bg-[#F4F8FC] hover:text-[#0C1E35]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {lineItems.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#F0F9FF] flex items-center justify-center text-[#0284C7] mb-4">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <h3 className="font-display text-xl font-bold text-[#0C1E35]">Your cart is empty</h3>
            <p className="mt-2 text-sm text-[#425466] max-w-xs leading-relaxed">
              Browse daily groceries or paste your list into Smart List to fill your cart in seconds.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  setPage('catalog');
                }}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl whitespace-nowrap shrink-0 transition-colors"
              >
                Browse groceries
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  setPage('assistant');
                }}
                className="px-4 py-2.5 text-sm font-medium text-[#0C1E35] bg-white border border-[#DCE7F3] hover:bg-[#F4F8FC] rounded-xl whitespace-nowrap shrink-0"
              >
                Open Smart List
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5F9] px-6 bg-white">
              {lineItems.map(({ entry, product }) => {
                const unitPrice = getEffectivePrice(product);
                const cleanName = product.name.replace(/\s*\(Sample\)$/i, '');
                return (
                  <div key={product.id} className="py-4 flex gap-3.5">
                    <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-[#DCE7F3]">
                      <ProductMedia
                        src={product.images[0]}
                        alt={cleanName}
                        categoryId={product.categoryId}
                        aspectClass="aspect-square"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-display text-sm font-semibold text-[#0C1E35] truncate">{cleanName}</p>
                      <p className="text-xs text-[#64748B]">
                        {product.unitValue} {product.unit} ·{' '}
                        <span className="font-mono tabular-nums">{formatINR(unitPrice)}</span>
                      </p>
                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#DCE7F3] rounded-lg overflow-hidden bg-[#F4F8FC]">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => void updateCartQuantity(product.id, entry.quantity - 1)}
                            className="w-8 h-8 flex items-center justify-center text-[#0C1E35] hover:bg-[#DCE7F3]/60"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-mono font-semibold tabular-nums">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => void updateCartQuantity(product.id, entry.quantity + 1)}
                            className="w-8 h-8 flex items-center justify-center text-[#0C1E35] hover:bg-[#DCE7F3]/60"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-sm font-mono font-bold tabular-nums text-[#0C1E35]">
                            {formatINR(unitPrice * entry.quantity)}
                          </span>
                          <button
                            type="button"
                            aria-label={`Remove ${cleanName}`}
                            onClick={() => void removeFromCart(product.id)}
                            className="text-[#94A3B8] hover:text-red-600 p-1 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[#DCE7F3] bg-[#F4F8FC] px-6 py-5 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#425466]">Subtotal</span>
                <span className="font-mono font-bold tabular-nums text-[#0C1E35]">
                  {formatINR(cartSubtotal)}
                </span>
              </div>
              {cartSavings > 0 && (
                <div className="flex items-center justify-between text-xs font-semibold text-[#EA580C]">
                  <span>You save on MRP</span>
                  <span className="font-mono tabular-nums">-{formatINR(cartSavings)}</span>
                </div>
              )}
              <p className="text-xs text-[#64748B]">
                {storeSettings.policiesConfigured
                  ? storeSettings.deliveryEnabled
                    ? storeSettings.freeDeliveryThreshold > 0 &&
                      cartSubtotal >= storeSettings.freeDeliveryThreshold
                      ? 'Qualifies for free local delivery.'
                      : `Delivery charge (${formatINR(storeSettings.deliveryCharge)}) and coupons calculated at checkout.`
                    : 'Store pickup & coupons calculated at checkout.'
                  : 'Fulfillment options and delivery fees are configured by Food Basket in Admin Settings.'}
              </p>

              <div className="pt-1 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    setPage('cart');
                  }}
                  className="px-4 py-2.5 text-sm font-semibold text-[#0C1E35] bg-white border border-[#DCE7F3] hover:bg-[#F1F5F9] rounded-xl whitespace-nowrap shrink-0 transition-colors"
                >
                  View cart
                </button>
                <button
                  type="button"
                  onClick={handleCheckout}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors whitespace-nowrap shadow-xs"
                >
                  <span>Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
