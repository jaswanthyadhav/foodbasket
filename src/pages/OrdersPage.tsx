import React, { useState } from 'react';
import { Check, Package, Printer, XCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, formatTimestamp, type Order, type OrderStatus } from '../types/store';

const TRACKING_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'placed', label: 'Order Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready_or_out', label: 'Ready / Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

function getStepIndex(status: OrderStatus): number {
  const idx = TRACKING_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

export const OrdersPage: React.FC = () => {
  const { user, orders, storeSettings, setPage, setAuthModalOpen, cancelCustomerOrder } = useStore();
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  if (!user) {
    return (
      <div className="bg-white">
        <section className="bg-[#F4F8FC] border-b border-[#DCE7F3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            <p className="text-xs font-semibold text-[#0284C7]">Order Tracking</p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0C1E35]">
              My Orders
            </h1>
          </div>
        </section>

        <div className="max-w-xl mx-auto px-4 py-16">
          <div className="bg-[#F4F8FC] border border-[#DCE7F3] rounded-3xl p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center mx-auto">
              <Package className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0C1E35]">
              Sign in to track your orders
            </h2>
            <p className="text-sm text-[#425466]">
              View your complete Food Basket order history, live packing status, and printable receipts.
            </p>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="mt-2 px-6 py-3 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
            >
              Sign in
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeOrder: Order | undefined =
    orders.find((o) => o.id === selectedOrderId) || orders[0];

  const handleConfirmCancel = async (orderId: string) => {
    await cancelCustomerOrder(orderId, cancelReason || 'Cancelled by customer');
    setCancellingId(null);
    setCancelReason('');
  };

  return (
    <div className="bg-[#F4F8FC] min-h-[calc(100vh-4rem)]">
      {/* Crisp Light Header */}
      <section className="bg-white border-b border-[#DCE7F3] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#0284C7]">Order Tracking</p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0C1E35]">
              My Orders
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setPage('catalog')}
            className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
          >
            Shop more groceries
          </button>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {orders.length === 0 ? (
          <div className="max-w-xl mx-auto p-12 rounded-3xl border border-[#DCE7F3] bg-white text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center mx-auto">
              <Package className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#0C1E35]">No orders yet</h2>
            <p className="text-sm text-[#425466]">
              Once you place an order with Food Basket, you can track every step right here.
            </p>
            <button
              type="button"
              onClick={() => setPage('catalog')}
              className="mt-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
            >
              Browse groceries
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Order List */}
            <div className="lg:col-span-4 space-y-3 no-print">
              {orders.map((ord) => {
                const selected = activeOrder?.id === ord.id;
                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => setSelectedOrderId(ord.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                      selected
                        ? 'border-[#0284C7] bg-[#F0F9FF]/70 shadow-2xs'
                        : 'border-[#DCE7F3] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-[#0C1E35]">
                        {ord.orderNumber}
                      </span>
                      <span className="font-mono text-sm font-bold tabular-nums text-[#0C1E35]">
                        {formatINR(ord.totalAmount)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                      {formatTimestamp(ord.createdAt)} · {ord.items.length}{' '}
                      {ord.items.length === 1 ? 'item' : 'items'}
                    </p>
                    <p
                      className={`mt-2 text-xs font-semibold capitalize ${
                        ord.status === 'cancelled'
                          ? 'text-red-600'
                          : ord.status === 'delivered'
                            ? 'text-[#0284C7]'
                            : 'text-[#EA580C]'
                      }`}
                    >
                      {ord.status === 'ready_or_out'
                        ? ord.fulfillmentType === 'pickup'
                          ? 'Ready for Pickup'
                          : 'Out for Delivery'
                        : ord.status.replace('_', ' ')}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Order Details & Live Tracker */}
            {activeOrder && (
              <div className="lg:col-span-8 bg-white border border-[#DCE7F3] rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xs">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#DCE7F3]">
                  <div>
                    <p className="text-xs text-[#64748B]">
                      {storeSettings.storeName} · {formatTimestamp(activeOrder.createdAt)}
                    </p>
                    <h2 className="mt-1 font-mono text-2xl font-bold text-[#0C1E35]">
                      {activeOrder.orderNumber}
                    </h2>
                    <p className="mt-1.5 text-xs text-[#425466]">
                      Fulfillment:{' '}
                      <span className="font-semibold text-[#0C1E35] capitalize">
                        {activeOrder.fulfillmentType === 'pickup' ? 'Store Pickup' : 'Local Delivery'}
                      </span>{' '}
                      · Payment:{' '}
                      <span className="font-semibold text-[#0C1E35] uppercase">
                        {activeOrder.paymentMethod}
                      </span>{' '}
                      ({activeOrder.paymentStatus})
                    </p>
                  </div>

                  <div className="flex items-center gap-2 no-print">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0C1E35] bg-[#F4F8FC] border border-[#D1D5DB] hover:bg-[#F1F5F9] rounded-xl transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>Print Receipt</span>
                    </button>
                    {['placed', 'confirmed'].includes(activeOrder.status) && (
                      <button
                        type="button"
                        onClick={() => setCancellingId(activeOrder.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50 rounded-xl transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel Order</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Cancel Confirmation */}
                {cancellingId === activeOrder.id && (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-3 no-print">
                    <p className="text-sm font-semibold text-red-900">
                      Cancel order {activeOrder.orderNumber}?
                    </p>
                    <input
                      type="text"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Optional reason for cancellation"
                      className="w-full px-3 py-2 text-xs bg-white border border-red-200 rounded-lg"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleConfirmCancel(activeOrder.id)}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
                      >
                        Confirm cancellation
                      </button>
                      <button
                        type="button"
                        onClick={() => setCancellingId(null)}
                        className="px-3.5 py-2 text-xs font-medium text-[#0C1E35] bg-white border border-[#DCE7F3] rounded-lg"
                      >
                        Keep order
                      </button>
                    </div>
                  </div>
                )}

                {/* Live 5-Stage Progress Tracker */}
                {activeOrder.status === 'cancelled' ? (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900">
                    <p className="font-semibold">Order Cancelled</p>
                    {activeOrder.cancelReason && (
                      <p className="mt-1 text-xs text-red-800">Reason: {activeOrder.cancelReason}</p>
                    )}
                  </div>
                ) : (
                  <div className="py-2">
                    <div className="grid grid-cols-5 gap-2">
                      {TRACKING_STEPS.map((step, idx) => {
                        const currentIdx = getStepIndex(activeOrder.status);
                        const completed = idx <= currentIdx;
                        const label =
                          step.key === 'ready_or_out'
                            ? activeOrder.fulfillmentType === 'pickup'
                              ? 'Ready for Pickup'
                              : 'Out for Delivery'
                            : step.label;
                        return (
                          <div key={step.key} className="flex flex-col items-center text-center">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border ${
                                completed
                                  ? 'bg-[#0284C7] border-[#0284C7] text-white'
                                  : 'bg-[#F4F8FC] border-[#D1D5DB] text-[#64748B]'
                              }`}
                            >
                              {completed ? <Check className="w-4 h-4" /> : idx + 1}
                            </div>
                            <span
                              className={`mt-2 text-[11px] leading-tight ${
                                completed ? 'font-semibold text-[#0C1E35]' : 'text-[#64748B]'
                              }`}
                            >
                              {label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Customer & Delivery Snapshot */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#F4F8FC] p-4 rounded-xl border border-[#DCE7F3]">
                  <div>
                    <p className="font-semibold text-[#0C1E35]">Customer</p>
                    <p className="mt-1 text-[#425466]">{activeOrder.customerName}</p>
                    <p className="font-mono text-[#425466]">{activeOrder.customerPhone}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#0C1E35]">
                      {activeOrder.fulfillmentType === 'pickup' ? 'Pickup Store' : 'Delivery Address'}
                    </p>
                    <p className="mt-1 text-[#425466]">
                      {activeOrder.fulfillmentType === 'pickup'
                        ? storeSettings.address
                        : `${activeOrder.deliveryAddress || ''}${
                            activeOrder.landmark ? `, ${activeOrder.landmark}` : ''
                          }${activeOrder.pincode ? ` - ${activeOrder.pincode}` : ''}`}
                    </p>
                  </div>
                </div>

                {/* Itemized Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#DCE7F3] text-left text-xs text-[#64748B]">
                        <th className="py-2.5 font-semibold">Item</th>
                        <th className="py-2.5 font-semibold text-right">Qty</th>
                        <th className="py-2.5 font-semibold text-right">Unit Price</th>
                        <th className="py-2.5 font-semibold text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {activeOrder.items.map((item, idx) => (
                        <tr key={`${item.productId}-${idx}`}>
                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-[#0C1E35]">
                              {item.name.replace(/\s*\(Sample\)$/i, '')}
                            </p>
                            <p className="text-xs text-[#64748B]">
                              {item.brand} · {item.unitLabel}
                            </p>
                          </td>
                          <td className="py-3.5 text-right font-mono tabular-nums text-[#0C1E35]">
                            {item.quantity}
                          </td>
                          <td className="py-3.5 text-right font-mono tabular-nums text-[#425466]">
                            {formatINR(item.unitPrice)}
                          </td>
                          <td className="py-3.5 text-right font-mono font-bold tabular-nums text-[#0C1E35]">
                            {formatINR(item.lineTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pt-4 border-t border-[#DCE7F3] space-y-2 text-sm max-w-xs ml-auto">
                  <div className="flex justify-between">
                    <span className="text-[#425466]">Subtotal</span>
                    <span className="font-mono tabular-nums text-[#0C1E35]">
                      {formatINR(activeOrder.subtotal)}
                    </span>
                  </div>
                  {activeOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-[#0284C7] font-semibold">
                      <span>Discount {activeOrder.couponCode ? `(${activeOrder.couponCode})` : ''}</span>
                      <span className="font-mono tabular-nums">-{formatINR(activeOrder.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#425466]">Delivery</span>
                    <span className="font-mono tabular-nums text-[#0C1E35]">
                      {formatINR(activeOrder.deliveryCharge)}
                    </span>
                  </div>
                  <div className="pt-2.5 border-t border-[#DCE7F3] flex justify-between font-bold text-base text-[#0C1E35]">
                    <span className="font-display">Total</span>
                    <span className="font-mono tabular-nums">{formatINR(activeOrder.totalAmount)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
