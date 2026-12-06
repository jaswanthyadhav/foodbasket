import React, { useState } from 'react';
import { Bell, Heart, LogOut, MapPin, Plus, ShieldCheck, Trash2, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatTimestamp } from '../types/store';
import { ProductCard } from '../components/ProductCard';

interface AccountWishlistPageProps {
  initialTab?: 'profile' | 'wishlist' | 'notifications';
}

export const AccountWishlistPage: React.FC<AccountWishlistPageProps> = ({
  initialTab = 'profile',
}) => {
  const {
    user,
    userProfile,
    isAdmin,
    products,
    wishlist,
    addresses,
    notifications,
    setPage,
    setAuthModalOpen,
    signOutUser,
    saveAddress,
    deleteAddress,
    markNotificationRead,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'profile' | 'wishlist' | 'notifications'>(initialTab);
  const [addingAddr, setAddingAddr] = useState(false);
  const [label, setLabel] = useState('Home');
  const [fullName, setFullName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('517583');

  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleSaveAddr = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAddress({
      label,
      fullName,
      phone,
      addressLine,
      landmark,
      pincode,
      isDefault: addresses.length === 0,
    });
    setAddingAddr(false);
    setAddressLine('');
    setLandmark('');
  };

  return (
    <div className="bg-[#F4F8FC] min-h-[calc(100vh-4rem)]">
      {/* Crisp Light Header */}
      <section className="bg-white border-b border-[#DCE7F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-[#0284C7]">Customer Hub</p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0C1E35]">
              {activeTab === 'wishlist'
                ? 'Saved Wishlist'
                : activeTab === 'notifications'
                  ? 'Order Alerts'
                  : 'My Account'}
            </h1>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F4F8FC] border border-[#DCE7F3] rounded-xl self-start">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap transition-colors ${
                activeTab === 'profile'
                  ? 'bg-[#0284C7] text-white shadow-2xs'
                  : 'text-[#425466] hover:text-[#0C1E35]'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Profile &amp; Addresses</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('wishlist')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap transition-colors ${
                activeTab === 'wishlist'
                  ? 'bg-[#0284C7] text-white shadow-2xs'
                  : 'text-[#425466] hover:text-[#0C1E35]'
              }`}
            >
              <Heart className="w-4 h-4" />
              <span>Wishlist ({wishlistedProducts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap transition-colors ${
                activeTab === 'notifications'
                  ? 'bg-[#0284C7] text-white shadow-2xs'
                  : 'text-[#425466] hover:text-[#0C1E35]'
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>Alerts{unreadCount > 0 ? ` (${unreadCount})` : ''}</span>
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeTab === 'wishlist' ? (
          <div>
            {wishlistedProducts.length === 0 ? (
              <div className="max-w-xl mx-auto p-12 rounded-3xl border border-[#DCE7F3] bg-white text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center mx-auto">
                  <Heart className="w-5 h-5" />
                </div>
                <h2 className="font-display text-xl font-bold text-[#0C1E35]">
                  No saved items yet
                </h2>
                <p className="text-sm text-[#425466]">
                  Tap the heart icon on any grocery item to save it for quick repeat shopping.
                </p>
                <button
                  type="button"
                  onClick={() => setPage('catalog')}
                  className="mt-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
                >
                  Explore catalog
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {wishlistedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        ) : !user ? (
          <div className="max-w-lg mx-auto p-10 rounded-3xl border border-[#DCE7F3] bg-white text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center mx-auto">
              <User className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0C1E35]">
              Sign in to manage your account
            </h2>
            <p className="text-sm text-[#425466]">
              Save Puttur delivery addresses, view order alerts, and sync your cart across devices.
            </p>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
            >
              Sign in / Register
            </button>
          </div>
        ) : activeTab === 'notifications' ? (
          <div className="max-w-3xl space-y-3">
            {notifications.length === 0 ? (
              <div className="p-10 rounded-2xl border border-[#DCE7F3] bg-white text-center text-sm text-[#425466]">
                No notifications yet. Order updates from Food Basket will appear here automatically.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-5 rounded-2xl border flex items-start justify-between gap-4 ${
                    n.read ? 'border-[#DCE7F3] bg-white' : 'border-[#BAE6FD] bg-[#F0F9FF]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0C1E35]">{n.title}</p>
                    <p className="mt-1 text-xs text-[#425466] leading-relaxed">{n.message}</p>
                    <p className="mt-2 text-[11px] font-mono text-[#64748B] tabular-nums">
                      {formatTimestamp(n.createdAt)}
                    </p>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(n.id)}
                      className="text-xs font-semibold text-[#0284C7] hover:underline whitespace-nowrap shrink-0"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Clean Crisp White Profile Card */}
            <div className="lg:col-span-5 bg-white border border-[#DCE7F3] rounded-2xl p-6 sm:p-7 space-y-6 shadow-2xs">
              <div>
                <p className="text-xs font-semibold text-[#0284C7]">
                  {isAdmin ? 'Store Administrator' : 'Food Basket Customer'}
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-bold text-[#0C1E35]">
                  {userProfile?.displayName || user.displayName || 'Customer'}
                </h2>
                <p className="mt-0.5 text-sm text-[#425466]">{user.email}</p>
                <p className="mt-3 text-xs text-[#64748B]">
                  Account status:{' '}
                  <span className="text-[#0284C7] font-semibold">
                    {user.emailVerified ? 'Verified email' : 'Email verification pending'}
                  </span>
                </p>
              </div>

              <div className="pt-5 border-t border-[#DCE7F3] flex flex-wrap gap-3">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setPage('admin')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Open Admin Dashboard</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPage('orders')}
                  className="px-4 py-2.5 text-xs font-semibold text-[#0C1E35] bg-[#F4F8FC] border border-[#D1D5DB] hover:bg-[#F1F5F9] rounded-xl transition-colors"
                >
                  View My Orders
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-xl transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>

            {/* Saved Delivery Addresses */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#0C1E35]">
                  Saved Delivery Addresses
                </h2>
                <button
                  type="button"
                  onClick={() => setAddingAddr((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0284C7] bg-[#F0F9FF] border border-[#BAE6FD] hover:bg-[#E0F2FE] rounded-xl transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add address</span>
                </button>
              </div>

              {addingAddr && (
                <form
                  onSubmit={(e) => void handleSaveAddr(e)}
                  className="p-6 rounded-2xl border border-[#DCE7F3] bg-white space-y-3 shadow-2xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="Label (Home / Office)"
                      className="px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                    />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Recipient Full Name"
                      className="px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                    />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone Number"
                      className="px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                    />
                    <input
                      type="text"
                      required
                      pattern="[0-9]{6}"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="Pincode (517583)"
                      className="px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder="Door No., Street Name, Locality"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                  />
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Landmark (Optional)"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                  />
                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
                    >
                      Save address
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingAddr(false)}
                      className="px-4 py-2.5 text-xs font-medium text-[#425466] border border-[#DCE7F3] hover:bg-[#F4F8FC] rounded-xl"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {addresses.length === 0 ? (
                <div className="p-8 rounded-2xl border border-[#DCE7F3] bg-white text-sm text-[#64748B]">
                  No saved addresses yet. Add your Puttur address for faster checkout.
                </div>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="p-5 rounded-2xl border border-[#DCE7F3] bg-white flex items-start justify-between gap-4 shadow-2xs"
                    >
                      <div className="flex items-start gap-3">
                        <MapPin className="w-4 h-4 text-[#0284C7] shrink-0 mt-1" />
                        <div className="text-sm">
                          <p className="font-semibold text-[#0C1E35]">
                            {addr.label} · {addr.fullName}
                          </p>
                          <p className="text-xs text-[#425466] mt-1">
                            {addr.addressLine}
                            {addr.landmark ? `, ${addr.landmark}` : ''} — {addr.pincode}
                          </p>
                          <p className="text-xs font-mono text-[#64748B] mt-1">{addr.phone}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete ${addr.label} address`}
                        onClick={() => void deleteAddress(addr.id)}
                        className="text-[#94A3B8] hover:text-red-600 p-1.5 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
