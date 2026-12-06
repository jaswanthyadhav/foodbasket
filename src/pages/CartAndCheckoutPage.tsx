import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  formatINR,
  getEffectivePrice,
  type Coupon,
  type FulfillmentType,
  type PaymentMethod,
} from '../types/store';
import { ProductMedia } from '../components/ProductMedia';

interface CartAndCheckoutPageProps {
  mode: 'cart' | 'checkout';
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const CartAndCheckoutPage: React.FC<CartAndCheckoutPageProps> = ({ mode }) => {
  const {
    cart,
    products,
    coupons,
    addresses,
    storeSettings,
    paymentConfig,
    cartSubtotal,
    cartSavings,
    user,
    isAdmin,
    setPage,
    setAuthModalOpen,
    updateCartQuantity,
    removeFromCart,
    saveAddress,
    placeOrder,
    showToast,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState('');

  // Checkout state
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>(
    storeSettings.deliveryEnabled ? 'delivery' : 'pickup',
  );
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('517583');
  const [saveNewAddress, setSaveNewAddress] = useState(true);
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [upiRef, setUpiRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  const showRazorpay = Boolean(paymentConfig.razorpayConfigured && storeSettings.razorpayEnabled);

  useEffect(() => {
    if (storeSettings.deliveryEnabled && !storeSettings.pickupEnabled) {
      setFulfillmentType('delivery');
    } else if (!storeSettings.deliveryEnabled && storeSettings.pickupEnabled) {
      setFulfillmentType('pickup');
    }
  }, [storeSettings.deliveryEnabled, storeSettings.pickupEnabled]);

  useEffect(() => {
    if (user?.displayName && !customerName) {
      setCustomerName(user.displayName);
    }
  }, [user, customerName]);

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find((a) => a.isDefault) || addresses[0];
      setSelectedAddressId(def.id);
      setCustomerName(def.fullName);
      setCustomerPhone(def.phone);
      setDeliveryAddress(def.addressLine);
      setLandmark(def.landmark || '');
      setPincode(def.pincode);
    }
  }, [addresses, selectedAddressId]);

  useEffect(() => {
    if (paymentMethod === 'razorpay' && !showRazorpay) {
      setPaymentMethod(storeSettings.codEnabled ? 'cod' : 'upi');
    }
  }, [paymentMethod, showRazorpay, storeSettings.codEnabled]);

  const lineItems = useMemo(
    () =>
      cart
        .map((entry) => {
          const product = products.find((p) => p.id === entry.productId);
          return product ? { entry, product } : null;
        })
        .filter(
          (x): x is { entry: (typeof cart)[number]; product: (typeof products)[number] } =>
            x !== null,
        ),
    [cart, products],
  );

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (cartSubtotal < appliedCoupon.minOrderAmount) return 0;
    let raw =
      appliedCoupon.discountType === 'percent'
        ? (cartSubtotal * appliedCoupon.discountValue) / 100
        : appliedCoupon.discountValue;
    if (appliedCoupon.maxDiscount && appliedCoupon.maxDiscount > 0) {
      raw = Math.min(raw, appliedCoupon.maxDiscount);
    }
    return Math.min(cartSubtotal, Math.round(raw * 100) / 100);
  }, [appliedCoupon, cartSubtotal]);

  const deliveryCharge = useMemo(() => {
    if (fulfillmentType !== 'delivery' || !storeSettings.deliveryEnabled) return 0;
    if (
      storeSettings.freeDeliveryThreshold > 0 &&
      cartSubtotal >= storeSettings.freeDeliveryThreshold
    ) {
      return 0;
    }
    return Math.max(0, storeSettings.deliveryCharge);
  }, [
    cartSubtotal,
    fulfillmentType,
    storeSettings.deliveryCharge,
    storeSettings.deliveryEnabled,
    storeSettings.freeDeliveryThreshold,
  ]);

  const finalTotal = Math.max(
    0,
    Math.round((cartSubtotal - discountAmount + deliveryCharge) * 100) / 100,
  );

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const found = coupons.find((c) => c.code.toUpperCase() === code && c.isActive);
    if (!found) {
      setCouponError('Invalid or inactive coupon code.');
      setAppliedCoupon(null);
      return;
    }
    if (cartSubtotal < found.minOrderAmount) {
      setCouponError(`Minimum subtotal of ${formatINR(found.minOrderAmount)} required for ${found.code}.`);
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon(found);
    showToast(`Coupon ${found.code} applied!`, 'success');
  };

  const hasEnabledFulfillment =
    storeSettings.policiesConfigured && (storeSettings.deliveryEnabled || storeSettings.pickupEnabled);

  const meetsMinimumOrder =
    storeSettings.minOrderAmount <= 0 || cartSubtotal >= storeSettings.minOrderAmount;

  const whatsappNumber = storeSettings.whatsapp.replace(/[^0-9]/g, '');
  const whatsappOrderText = encodeURIComponent(
    `Hello Food Basket Puttur, I would like to inquire about ordering:\n` +
      lineItems
        .map(
          ({ entry, product }) =>
            `- ${product.name.replace(/\s*\(Sample\)$/i, '')} (${product.unitValue} ${product.unit}) x ${entry.quantity}`,
        )
        .join('\n') +
      `\nEstimated subtotal: ${formatINR(cartSubtotal)}`,
  );

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');

    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!user.emailVerified) {
      setCheckoutError('Please verify your email address (or sign in with Google) before placing an order.');
      return;
    }
    if (!hasEnabledFulfillment) {
      setCheckoutError('Online ordering is awaiting store fulfillment settings from the store owner.');
      return;
    }
    if (!meetsMinimumOrder) {
      setCheckoutError(
        `Minimum order amount configured by Food Basket is ${formatINR(storeSettings.minOrderAmount)}.`,
      );
      return;
    }
    if (customerName.trim().length < 2 || customerPhone.trim().length < 8) {
      setCheckoutError('Please provide your full name and valid phone number.');
      return;
    }
    if (fulfillmentType === 'delivery') {
      if (deliveryAddress.trim().length < 5) {
        setCheckoutError('Please enter your complete delivery address.');
        return;
      }
      if (!/^[0-9]{6}$/.test(pincode.trim())) {
        setCheckoutError('Please enter a valid 6-digit pincode (e.g., 517583).');
        return;
      }
    }
    if (paymentMethod === 'upi' && upiRef.trim().length > 0 && upiRef.trim().length < 6) {
      setCheckoutError('Please enter a valid UPI UTR / reference ID (or leave blank to pay on confirmation).');
      return;
    }

    setSubmitting(true);
    try {
      if (fulfillmentType === 'delivery' && saveNewAddress && !selectedAddressId) {
        await saveAddress({
          label: 'Home',
          fullName: customerName.trim(),
          phone: customerPhone.trim(),
          addressLine: deliveryAddress.trim(),
          landmark: landmark.trim(),
          pincode: pincode.trim(),
          isDefault: addresses.length === 0,
        });
      }

      if (paymentMethod === 'razorpay') {
        if (!showRazorpay) {
          throw new Error('Razorpay is not enabled for this store.');
        }
        const scriptReady = await loadRazorpayScript();
        if (!scriptReady || !window.Razorpay) {
          throw new Error('Could not load Razorpay Checkout SDK. Please use COD or UPI.');
        }

        const orderRes = await fetch('/api/payments/razorpay/order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amountInRupees: finalTotal,
            receipt: `FB_${Date.now()}`,
            customerName: customerName.trim(),
          }),
        });
        const orderData = (await orderRes.json()) as {
          orderId?: string;
          amount?: number;
          currency?: string;
          keyId?: string;
          error?: string;
        };
        if (!orderRes.ok || !orderData.orderId || !orderData.keyId) {
          throw new Error(orderData.error || 'Could not initialize Razorpay payment.');
        }

        await new Promise<void>((resolve, reject) => {
          const rzp = new window.Razorpay!({
            key: orderData.keyId,
            amount: orderData.amount,
            currency: orderData.currency || 'INR',
            name: storeSettings.storeName,
            description: 'Food Basket Puttur Grocery Order',
            order_id: orderData.orderId,
            prefill: {
              name: customerName.trim(),
              email: user.email || undefined,
              contact: customerPhone.trim(),
            },
            theme: { color: '#0284C7' },
            modal: {
              ondismiss: () => reject(new Error('Payment window closed before completion.')),
            },
            handler: async (response: {
              razorpay_order_id: string;
              razorpay_payment_id: string;
              razorpay_signature: string;
            }) => {
              try {
                const verifyRes = await fetch('/api/payments/razorpay/verify', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(response),
                });
                const verifyData = (await verifyRes.json()) as {
                  verified?: boolean;
                  paymentRef?: string;
                  error?: string;
                };
                if (!verifyRes.ok || !verifyData.verified || !verifyData.paymentRef) {
                  reject(new Error(verifyData.error || 'Server payment verification failed.'));
                  return;
                }

                await placeOrder({
                  customerName,
                  customerPhone,
                  fulfillmentType,
                  deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress : undefined,
                  landmark: fulfillmentType === 'delivery' ? landmark : undefined,
                  pincode: fulfillmentType === 'delivery' ? pincode : undefined,
                  couponCode: appliedCoupon?.code,
                  discountAmount,
                  deliveryCharge,
                  paymentMethod: 'razorpay',
                  paymentStatus: 'verified',
                  paymentRef: verifyData.paymentRef,
                  notes,
                });
                resolve();
              } catch (err) {
                reject(err);
              }
            },
          });
          rzp.open();
        });

        setPage('orders');
        return;
      }

      // COD or UPI Order
      await placeOrder({
        customerName,
        customerPhone,
        fulfillmentType,
        deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress : undefined,
        landmark: fulfillmentType === 'delivery' ? landmark : undefined,
        pincode: fulfillmentType === 'delivery' ? pincode : undefined,
        couponCode: appliedCoupon?.code,
        discountAmount,
        deliveryCharge,
        paymentMethod,
        paymentStatus: 'pending',
        paymentRef: paymentMethod === 'upi' && upiRef.trim() ? `UPI:${upiRef.trim()}` : undefined,
        notes,
      });
      setPage('orders');
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (lineItems.length === 0) {
    return (
      <div className="bg-white">
        <section className="bg-[#F4F8FC] border-b border-[#DCE7F3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            <p className="text-xs font-semibold text-[#0284C7]">Food Basket · Puttur</p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0C1E35]">
              {mode === 'checkout' ? 'Checkout' : 'Shopping Cart'}
            </h1>
          </div>
        </section>

        <div className="max-w-xl mx-auto px-4 py-16">
          <div className="bg-[#F4F8FC] border border-[#DCE7F3] rounded-3xl p-10 sm:p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#F0F9FF] flex items-center justify-center text-[#0284C7] mx-auto mb-5">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0C1E35]">
              Your shopping cart is empty
            </h2>
            <p className="mt-2 text-sm text-[#425466] max-w-md mx-auto">
              Add groceries from our catalog or use Smart Shopping List to match your household list in seconds.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setPage('catalog')}
                className="px-6 py-3 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
              >
                Browse catalog
              </button>
              <button
                type="button"
                onClick={() => setPage('assistant')}
                className="px-6 py-3 text-sm font-semibold text-[#0C1E35] bg-white border border-[#D1D5DB] hover:bg-[#F1F5F9] rounded-xl transition-colors"
              >
                Open Smart List
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F4F8FC] min-h-[calc(100vh-4rem)]">
      {/* Crisp Light Header */}
      <section className="bg-white border-b border-[#DCE7F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => setPage(mode === 'checkout' ? 'cart' : 'catalog')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#0C1E35] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{mode === 'checkout' ? 'Back to cart' : 'Continue shopping'}</span>
            </button>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#0C1E35]">
              {mode === 'checkout' ? 'Checkout' : 'Shopping Cart'}
            </h1>
          </div>
          <div className="text-left sm:text-right font-mono tabular-nums">
            <p className="text-xs text-[#64748B]">
              {lineItems.length} {lineItems.length === 1 ? 'item' : 'items'} in cart
            </p>
            <p className="mt-0.5 text-2xl font-bold text-[#0284C7]">{formatINR(finalTotal)}</p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            {mode === 'cart' ? (
              <div className="bg-white border border-[#DCE7F3] rounded-2xl divide-y divide-[#F1F5F9] overflow-hidden shadow-2xs">
                {lineItems.map(({ entry, product }) => {
                  const unitPrice = getEffectivePrice(product);
                  const cleanName = product.name.replace(/\s*\(Sample\)$/i, '');
                  return (
                    <div key={product.id} className="p-5 sm:p-6 flex gap-4 sm:gap-5">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-[#DCE7F3] shrink-0">
                        <ProductMedia
                          src={product.images[0]}
                          alt={cleanName}
                          categoryId={product.categoryId}
                          aspectClass="aspect-square"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs text-[#64748B]">
                              {product.brand} · {product.unitValue} {product.unit}
                            </p>
                            <h2 className="mt-0.5 font-display text-base sm:text-lg font-bold text-[#0C1E35]">
                              {cleanName}
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => void removeFromCart(product.id)}
                            aria-label={`Remove ${cleanName}`}
                            className="text-[#94A3B8] hover:text-red-600 p-1.5 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-4">
                          <div className="inline-flex items-center bg-[#F4F8FC] border border-[#DCE7F3] rounded-xl overflow-hidden">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => void updateCartQuantity(product.id, entry.quantity - 1)}
                              className="w-9 h-9 flex items-center justify-center text-[#0C1E35] hover:bg-[#DCE7F3]/60 transition-colors"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-9 text-center text-sm font-mono font-bold tabular-nums text-[#0C1E35]">
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => void updateCartQuantity(product.id, entry.quantity + 1)}
                              className="w-9 h-9 flex items-center justify-center text-[#0C1E35] hover:bg-[#DCE7F3]/60 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="text-right font-mono tabular-nums">
                            <p className="text-base font-bold text-[#0C1E35]">
                              {formatINR(unitPrice * entry.quantity)}
                            </p>
                            <p className="text-xs text-[#64748B]">{formatINR(unitPrice)} each</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <form id="checkout-form" onSubmit={(e) => void handleCheckoutSubmit(e)} className="space-y-6">
                {/* Guided Unconfigured Fulfillment Notice */}
                {!hasEnabledFulfillment && (
                  <div className="p-6 rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] space-y-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
                      <div className="space-y-1 text-sm">
                        <p className="font-display text-base font-bold text-[#0C1E35]">
                          Store fulfillment policies are not configured yet
                        </p>
                        <p className="text-[#425466] leading-relaxed">
                          Food Basket only displays delivery and store-pickup options after the store
                          owner configures hours, minimum order, and delivery fees in Admin Settings.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3 pt-1">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setPage('admin')}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Configure Store Settings in Admin</span>
                        </button>
                      )}
                      <a
                        href={`https://wa.me/${whatsappNumber}?text=${whatsappOrderText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#0C1E35] bg-white border border-[#FED7AA] hover:bg-[#FFEDD5] rounded-xl transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#0284C7]" />
                        <span>Send Cart via WhatsApp ({storeSettings.whatsapp})</span>
                      </a>
                    </div>
                  </div>
                )}

                {/* Sign-in Prompt */}
                {!user && (
                  <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#DCE7F3] flex flex-wrap items-center justify-between gap-4 shadow-2xs">
                    <div>
                      <p className="font-display text-base font-bold text-[#0C1E35]">
                        Sign in required to place order
                      </p>
                      <p className="mt-0.5 text-xs text-[#425466]">
                        Sign in with Google or email so you can track order status and access receipts.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAuthModalOpen(true)}
                      className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl whitespace-nowrap shrink-0 transition-colors"
                    >
                      Sign in
                    </button>
                  </div>
                )}

                {/* Fulfillment Selector */}
                {hasEnabledFulfillment && (
                  <section className="bg-white border border-[#DCE7F3] rounded-2xl p-6 space-y-4 shadow-2xs">
                    <h2 className="font-display text-lg font-bold text-[#0C1E35]">
                      1. Fulfillment Method
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {storeSettings.deliveryEnabled && (
                        <button
                          type="button"
                          onClick={() => setFulfillmentType('delivery')}
                          className={`p-4 rounded-xl border text-left transition-colors ${
                            fulfillmentType === 'delivery'
                              ? 'border-[#0284C7] bg-[#F0F9FF]'
                              : 'border-[#DCE7F3] bg-white hover:border-[#CBD5E1]'
                          }`}
                        >
                          <p className="text-sm font-semibold text-[#0C1E35]">Local Delivery</p>
                          <p className="mt-1 text-xs text-[#425466]">
                            {storeSettings.freeDeliveryThreshold > 0 &&
                            cartSubtotal >= storeSettings.freeDeliveryThreshold
                              ? 'Free delivery unlocked'
                              : storeSettings.deliveryCharge > 0
                                ? `Delivery fee: ${formatINR(storeSettings.deliveryCharge)}`
                                : 'No extra delivery charge'}
                          </p>
                        </button>
                      )}

                      {storeSettings.pickupEnabled && (
                        <button
                          type="button"
                          onClick={() => setFulfillmentType('pickup')}
                          className={`p-4 rounded-xl border text-left transition-colors ${
                            fulfillmentType === 'pickup'
                              ? 'border-[#0284C7] bg-[#F0F9FF]'
                              : 'border-[#DCE7F3] bg-white hover:border-[#CBD5E1]'
                          }`}
                        >
                          <p className="text-sm font-semibold text-[#0C1E35]">Store Pickup</p>
                          <p className="mt-1 text-xs text-[#425466]">
                            Collect from Kapu Street, Puttur (₹0 fee)
                          </p>
                        </button>
                      )}
                    </div>
                  </section>
                )}

                {/* Customer & Delivery Details */}
                <section className="bg-white border border-[#DCE7F3] rounded-2xl p-6 space-y-5 shadow-2xs">
                  <h2 className="font-display text-lg font-bold text-[#0C1E35]">
                    2. Customer &amp; {fulfillmentType === 'delivery' ? 'Delivery' : 'Pickup'} Details
                  </h2>

                  {fulfillmentType === 'delivery' && addresses.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="text-xs font-medium text-[#64748B]">Saved addresses</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {addresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => {
                              setSelectedAddressId(addr.id);
                              setCustomerName(addr.fullName);
                              setCustomerPhone(addr.phone);
                              setDeliveryAddress(addr.addressLine);
                              setLandmark(addr.landmark || '');
                              setPincode(addr.pincode);
                            }}
                            className={`p-3.5 rounded-xl border text-left text-xs transition-colors ${
                              selectedAddressId === addr.id
                                ? 'border-[#0284C7] bg-[#F0F9FF]'
                                : 'border-[#DCE7F3] hover:bg-[#F4F8FC]'
                            }`}
                          >
                            <p className="font-semibold text-[#0C1E35]">{addr.label}</p>
                            <p className="mt-0.5 text-[#425466] line-clamp-2">
                              {addr.addressLine}, {addr.pincode}
                            </p>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAddressId('');
                            setDeliveryAddress('');
                            setLandmark('');
                          }}
                          className={`p-3.5 rounded-xl border text-left text-xs flex items-center gap-2 transition-colors ${
                            selectedAddressId === ''
                              ? 'border-[#0284C7] bg-[#F0F9FF]'
                              : 'border-[#DCE7F3] hover:bg-[#F4F8FC]'
                          }`}
                        >
                          <MapPin className="w-4 h-4 text-[#0284C7]" />
                          <span className="font-medium text-[#0C1E35]">Use a new address</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#0C1E35] mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#0C1E35] mb-1.5">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        minLength={8}
                        maxLength={24}
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                      />
                    </div>
                  </div>

                  {fulfillmentType === 'delivery' ? (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-[#0C1E35] mb-1.5">
                          Delivery Address (House No., Street, Area) *
                        </label>
                        <textarea
                          rows={2}
                          required
                          minLength={4}
                          maxLength={300}
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="Door No., Street Name, Puttur"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-[#0C1E35] mb-1.5">
                            Landmark
                          </label>
                          <input
                            type="text"
                            maxLength={160}
                            value={landmark}
                            onChange={(e) => setLandmark(e.target.value)}
                            placeholder="Near Kapu Street / Temple"
                            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#0C1E35] mb-1.5">
                            Pincode *
                          </label>
                          <input
                            type="text"
                            required
                            pattern="[0-9]{6}"
                            maxLength={6}
                            value={pincode}
                            onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, ''))}
                            placeholder="517583"
                            className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                          />
                        </div>
                      </div>

                      {user && !selectedAddressId && (
                        <label className="inline-flex items-center gap-2 text-xs text-[#425466]">
                          <input
                            type="checkbox"
                            checked={saveNewAddress}
                            onChange={(e) => setSaveNewAddress(e.target.checked)}
                            className="rounded border-[#CBD5E1] accent-[#0284C7]"
                          />
                          <span>Save this address to my account for future orders</span>
                        </label>
                      )}
                    </>
                  ) : (
                    <div className="p-4 rounded-xl bg-[#F4F8FC] border border-[#DCE7F3] text-xs text-[#425466]">
                      <p className="font-semibold text-[#0C1E35]">Pickup Store Address</p>
                      <p className="mt-1">{storeSettings.address}</p>
                      <p className="mt-1 font-mono">Store contact: {storeSettings.phone}</p>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#0C1E35] mb-1.5">
                      Order Notes (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={400}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="E.g. Call upon arrival, prefer firm tomatoes..."
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>
                </section>

                {/* Payment Method */}
                <section className="bg-white border border-[#DCE7F3] rounded-2xl p-6 space-y-4 shadow-2xs">
                  <h2 className="font-display text-lg font-bold text-[#0C1E35]">
                    3. Payment Method
                  </h2>

                  <div className="space-y-3">
                    {storeSettings.codEnabled && (
                      <label
                        className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                          paymentMethod === 'cod'
                            ? 'border-[#0284C7] bg-[#F0F9FF]'
                            : 'border-[#DCE7F3] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === 'cod'}
                          onChange={() => setPaymentMethod('cod')}
                          className="mt-1 accent-[#0284C7]"
                        />
                        <div>
                          <p className="text-sm font-semibold text-[#0C1E35]">Cash on Delivery / Pay at Store</p>
                          <p className="text-xs text-[#425466] mt-0.5">
                            Pay {formatINR(finalTotal)} in cash when you receive your groceries.
                          </p>
                        </div>
                      </label>
                    )}

                    {storeSettings.upiEnabled && (
                      <div
                        className={`p-4 rounded-xl border transition-colors ${
                          paymentMethod === 'upi'
                            ? 'border-[#0284C7] bg-[#F0F9FF]'
                            : 'border-[#DCE7F3] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={paymentMethod === 'upi'}
                            onChange={() => setPaymentMethod('upi')}
                            className="mt-1 accent-[#0284C7]"
                          />
                          <div>
                            <p className="text-sm font-semibold text-[#0C1E35]">UPI Payment</p>
                            <p className="text-xs text-[#425466] mt-0.5">
                              Pay via GPay, PhonePe, or Paytm. Store staff verifies payment before dispatch.
                            </p>
                          </div>
                        </label>
                        {paymentMethod === 'upi' && (
                          <div className="mt-3 pl-7 space-y-2.5">
                            {storeSettings.upiId ? (
                              <p className="text-xs text-[#0C1E35]">
                                Store UPI ID:{' '}
                                <span className="font-mono font-semibold">{storeSettings.upiId}</span>
                              </p>
                            ) : (
                              <p className="text-xs text-[#425466]">
                                Store UPI ID will be shared on WhatsApp/call ({storeSettings.phone}) upon confirmation.
                              </p>
                            )}
                            <input
                              type="text"
                              maxLength={80}
                              value={upiRef}
                              onChange={(e) => setUpiRef(e.target.value)}
                              placeholder="Optional: Enter 12-digit UPI UTR / Transaction ID"
                              className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0284C7]"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {showRazorpay && (
                      <label
                        className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                          paymentMethod === 'razorpay'
                            ? 'border-[#0284C7] bg-[#F0F9FF]'
                            : 'border-[#DCE7F3] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === 'razorpay'}
                          onChange={() => setPaymentMethod('razorpay')}
                          className="mt-1 accent-[#0284C7]"
                        />
                        <div>
                          <p className="text-sm font-semibold text-[#0C1E35] inline-flex items-center gap-1.5">
                            <CreditCard className="w-4 h-4 text-[#0284C7]" />
                            <span>Razorpay Online Payment ({paymentConfig.mode} mode)</span>
                          </p>
                          <p className="text-xs text-[#425466] mt-0.5">
                            Cards, Netbanking, and UPI verified cryptographically on the server.
                          </p>
                        </div>
                      </label>
                    )}
                  </div>
                </section>

                {checkoutError && (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
                    {checkoutError}
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Right Column: Order Summary & Coupon */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#DCE7F3] rounded-2xl p-6 space-y-5 shadow-sm">
            <h2 className="font-display text-lg font-bold text-[#0C1E35]">Order Summary</h2>

            {/* Coupon Form */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label htmlFor="coupon-code" className="block text-xs font-medium text-[#425466]">
                Have a coupon code?
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="coupon-code"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="E.g. WELCOME50"
                    className="w-full pl-9 pr-3 py-2.5 text-xs font-mono uppercase bg-[#F4F8FC] border border-[#D1D5DB] rounded-xl focus:outline-none focus:bg-white focus:border-[#0284C7]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 text-xs font-semibold text-[#0C1E35] bg-[#F4F8FC] border border-[#D1D5DB] hover:border-[#0284C7] hover:text-[#0284C7] rounded-xl whitespace-nowrap shrink-0 transition-colors"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="text-xs text-red-600">{couponError}</p>}
              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-[#0284C7] bg-[#F0F9FF] border border-[#BAE6FD] rounded-xl px-3 py-2">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {appliedCoupon.code} applied (-{formatINR(discountAmount)})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput('');
                    }}
                    className="underline text-[#425466] hover:text-[#0C1E35]"
                  >
                    Remove
                  </button>
                </div>
              )}
            </form>

            {/* Totals Breakdown */}
            <div className="pt-4 border-t border-[#DCE7F3] space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#425466]">Items subtotal ({lineItems.length})</span>
                <span className="font-mono tabular-nums text-[#0C1E35]">{formatINR(cartSubtotal)}</span>
              </div>
              {cartSavings > 0 && (
                <div className="flex justify-between text-xs font-semibold text-[#EA580C]">
                  <span>MRP savings</span>
                  <span className="font-mono tabular-nums">-{formatINR(cartSavings)}</span>
                </div>
              )}
              {discountAmount > 0 && (
                <div className="flex justify-between text-xs font-semibold text-[#0284C7]">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span className="font-mono tabular-nums">-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#425466]">
                  {fulfillmentType === 'pickup' ? 'Store pickup' : 'Delivery charge'}
                </span>
                <span className="font-mono tabular-nums text-[#0C1E35]">
                  {deliveryCharge > 0 ? formatINR(deliveryCharge) : '₹0'}
                </span>
              </div>

              <div className="pt-3.5 border-t border-[#DCE7F3] flex justify-between items-baseline">
                <span className="font-display text-base font-bold text-[#0C1E35]">
                  Total payable
                </span>
                <span className="font-mono text-2xl font-bold tabular-nums text-[#0C1E35]">
                  {formatINR(finalTotal)}
                </span>
              </div>
            </div>

            {storeSettings.minOrderAmount > 0 && !meetsMinimumOrder && (
              <p className="text-xs text-[#9A3412] bg-[#FFF7ED] border border-[#FED7AA] rounded-xl p-3">
                Add {formatINR(storeSettings.minOrderAmount - cartSubtotal)} more to meet Food
                Basket&apos;s minimum order amount of {formatINR(storeSettings.minOrderAmount)}.
              </p>
            )}

            {mode === 'cart' ? (
              <button
                type="button"
                onClick={() => setPage('checkout')}
                className="w-full py-3.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors shadow-xs"
              >
                Proceed to checkout
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting || !hasEnabledFulfillment || !meetsMinimumOrder}
                className="w-full py-3.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
              >
                {submitting
                  ? 'Processing order...'
                  : paymentMethod === 'razorpay'
                    ? `Pay ${formatINR(finalTotal)} securely`
                    : `Place order · ${formatINR(finalTotal)}`}
              </button>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};
