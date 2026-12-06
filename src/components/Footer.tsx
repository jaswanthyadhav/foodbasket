import React from 'react';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { storeSettings, setPage, isAdmin, user, setAuthModalOpen } = useStore();
  const whatsappNumber = storeSettings.whatsapp.replace(/[^0-9]/g, '');

  return (
    <footer className="bg-[#0B1F3A] text-[#CBD5E1] border-t border-[#1D3557] mt-16 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <svg viewBox="0 0 32 32" className="w-8 h-8 shrink-0" fill="none" aria-hidden="true">
                <rect width="32" height="32" rx="9" fill="#0284C7" />
                <path
                  d="M8.5 14.5H23.5L21.5 23H10.5L8.5 14.5Z"
                  stroke="#FFFFFF"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <path
                  d="M12.5 14.5L15 9.5M19.5 14.5L17 9.5"
                  stroke="#BAE6FD"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                {storeSettings.storeName}
              </h2>
            </div>
            <p className="text-sm font-medium text-[#38BDF8]">
              {storeSettings.tagline}
            </p>
            <p className="text-sm text-[#94A3B8] max-w-md leading-relaxed">
              Your neighborhood supermarket on Kapu Street serving households across Puttur, Andhra Pradesh.
            </p>
            <p className="text-xs text-[#94A3B8] leading-relaxed pt-1">
              {storeSettings.address}
              <br />
              Phone &amp; WhatsApp:{' '}
              <a
                href={`tel:${storeSettings.phone.replace(/\s+/g, '')}`}
                className="font-mono text-white hover:text-[#38BDF8] transition-colors"
              >
                {storeSettings.phone}
              </a>
            </p>
          </div>

          <div className="md:col-span-3 space-y-3.5 text-sm">
            <p className="font-display text-sm font-semibold text-white">Shop &amp; Tools</p>
            <ul className="space-y-2.5 text-[#94A3B8]">
              <li>
                <button type="button" onClick={() => setPage('catalog')} className="hover:text-white transition-colors">
                  Browse Groceries
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setPage('assistant')} className="hover:text-white transition-colors">
                  Smart Shopping List &amp; AI Assistant
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setPage('wishlist')} className="hover:text-white transition-colors">
                  Saved Wishlist
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setPage('orders')} className="hover:text-white transition-colors">
                  Track Orders
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3.5 text-sm">
            <p className="font-display text-sm font-semibold text-white">Store &amp; Policies</p>
            <ul className="space-y-2.5 text-[#94A3B8]">
              <li>
                <button type="button" onClick={() => setPage('about')} className="hover:text-white transition-colors">
                  About Food Basket
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setPage('contact')} className="hover:text-white transition-colors">
                  Contact &amp; Support
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setPage('privacy')} className="hover:text-white transition-colors">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setPage('terms')} className="hover:text-white transition-colors">
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  WhatsApp Store
                </a>
              </li>
              {isAdmin ? (
                <li>
                  <button
                    type="button"
                    onClick={() => setPage('admin')}
                    className="font-semibold text-[#38BDF8] hover:text-white transition-colors"
                  >
                    Admin Dashboard
                  </button>
                </li>
              ) : !user ? (
                <li>
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="hover:text-white transition-colors"
                  >
                    Sign In
                  </button>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#1D3557] flex flex-wrap items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <p>© {new Date().getFullYear()} {storeSettings.storeName}, Kapu Street, Puttur, Andhra Pradesh.</p>
          <p className="tabular-nums">
            Google Rating: <span className="text-white font-semibold">{storeSettings.googleRating.toFixed(1)}/5</span> ({storeSettings.googleReviewCount} reviews)
          </p>
        </div>
      </div>
    </footer>
  );
};
