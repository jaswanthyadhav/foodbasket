import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { PageView } from '../types/store';

export const Navbar: React.FC = () => {
  const { page, setPage, cartCount, setCartDrawerOpen, user, isAdmin, setAuthModalOpen } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks: Array<{ label: string; target: PageView }> = [
    { label: 'Shop', target: 'catalog' },
    { label: 'Smart List', target: 'assistant' },
    { label: 'Orders', target: 'orders' },
    { label: 'Contact', target: 'contact' },
    ...(isAdmin
      ? [{ label: 'Admin', target: 'admin' as PageView }]
      : [{ label: 'Account', target: 'account' as PageView }]),
  ];

  const handleNav = (target: PageView) => {
    setMobileMenuOpen(false);
    if ((target === 'orders' || target === 'account') && !user) {
      setAuthModalOpen(true);
      return;
    }
    setPage(target);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DCE7F3] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => setPage('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0284C7] rounded-lg"
        >
          <svg
            viewBox="0 0 32 32"
            className="w-8 h-8 shrink-0"
            fill="none"
            aria-hidden="true"
          >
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
          <span className="font-display text-xl font-bold tracking-tight text-[#0C1E35]">
            Food Basket
          </span>
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navLinks.map((item) => {
            const active = page === item.target;
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => handleNav(item.target)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors duration-150 ${
                  active
                    ? 'text-[#0284C7] border-[#0284C7] font-semibold'
                    : 'text-[#425466] border-transparent hover:text-[#0C1E35] hover:border-[#BAE6FD]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[40px] shadow-[0_2px_8px_rgba(2,132,199,0.22)]"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Cart</span>
            <span className="font-mono tabular-nums text-xs bg-white/20 text-white px-1.5 py-0.5 rounded-md font-semibold">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#DCE7F3] text-[#0C1E35] hover:bg-[#F4F8FC]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#DCE7F3] bg-white px-4 py-3 space-y-1 shadow-lg">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#0C1E35] rounded-xl hover:bg-[#F4F8FC]"
          >
            Home
          </button>
          {navLinks.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => handleNav(item.target)}
              className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-xl ${
                page === item.target
                  ? 'bg-[#F0F9FF] text-[#0284C7] font-semibold'
                  : 'text-[#425466] hover:bg-[#F4F8FC] hover:text-[#0C1E35]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('wishlist')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#425466] rounded-xl hover:bg-[#F4F8FC] hover:text-[#0C1E35]"
          >
            Wishlist
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNav('account')}
              className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#425466] rounded-xl hover:bg-[#F4F8FC] hover:text-[#0C1E35]"
            >
              My Account
            </button>
          )}
          <div className="pt-2 border-t border-[#DCE7F3]">
            {user ? (
              <button
                type="button"
                onClick={() => handleNav('account')}
                className="block w-full text-left px-3 py-2 text-xs text-[#64748B]"
              >
                Signed in as {user.displayName || user.email}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAuthModalOpen(true);
                }}
                className="w-full py-2.5 text-sm font-semibold text-[#0284C7] bg-[#F0F9FF] border border-[#BAE6FD] rounded-xl hover:bg-[#E0F2FE]"
              >
                Sign in / Register
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
