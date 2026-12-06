import React, { useState } from 'react';
import { MapPin, MessageCircle, Phone, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { StoreMap } from '../components/StoreMap';

export const AboutPage: React.FC = () => {
  const { storeSettings, setPage } = useStore();
  return (
    <div className="bg-white">
      <section className="bg-[#F4F8FC] border-b border-[#DCE7F3]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
          <p className="text-xs font-semibold text-[#0284C7]">About Us</p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold text-[#0C1E35]">
            {storeSettings.storeName} — Puttur
          </h1>
          <p className="mt-3 text-base text-[#425466] leading-relaxed max-w-2xl">
            {storeSettings.tagline} Located on Kapu Street in Puttur, Andhra Pradesh (517583), Food
            Basket is a local grocery store and neighborhood supermarket serving everyday household
            grocery needs — from fresh produce and grains to dairy, snacks, cooking essentials, and
            home care.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#F4F8FC] border border-[#DCE7F3] rounded-2xl p-6 sm:p-7">
            <p className="font-mono text-xs font-semibold text-[#0284C7]">01 · Location &amp; Listing</p>
            <h2 className="mt-1 font-display text-xl font-bold text-[#0C1E35]">Store Details</h2>
            <p className="mt-3 text-sm text-[#425466] leading-relaxed">
              Address: {storeSettings.address}
              <br />
              Phone &amp; WhatsApp: <span className="font-mono text-[#0C1E35]">{storeSettings.phone}</span>
              <br />
              Google Listing: <span className="font-mono text-[#0C1E35]">{storeSettings.googleRating.toFixed(1)}/5</span> ({storeSettings.googleReviewCount}{' '}
              reviews)
            </p>
          </div>

          <div className="bg-[#F4F8FC] border border-[#DCE7F3] rounded-2xl p-6 sm:p-7">
            <p className="font-mono text-xs font-semibold text-[#0284C7]">02 · Store Governance</p>
            <h2 className="mt-1 font-display text-xl font-bold text-[#0C1E35]">Transparent Operations</h2>
            <p className="mt-3 text-sm text-[#425466] leading-relaxed">
              Inventory, daily prices, store opening hours, and delivery or pickup availability are
              managed directly by Food Basket administrators so customers only see accurate, up-to-date
              information.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setPage('catalog')}
            className="px-6 py-3 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
          >
            Browse groceries
          </button>
          <button
            type="button"
            onClick={() => setPage('contact')}
            className="px-6 py-3 text-sm font-semibold text-[#0C1E35] bg-white border border-[#D1D5DB] hover:bg-[#F4F8FC] rounded-xl transition-colors"
          >
            Contact store
          </button>
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { storeSettings, user, submitReview, setAuthModalOpen } = useStore();
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const whatsappNumber = storeSettings.whatsapp.replace(/[^0-9]/g, '');

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (message.trim().length < 3) return;
    setSubmitting(true);
    try {
      await submitReview('store', rating, message);
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F4F8FC]">
      <section className="bg-white border-b border-[#DCE7F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <p className="text-xs font-semibold text-[#0284C7]">Contact &amp; Support</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0C1E35]">
            Reach Food Basket, Puttur
          </h1>
          <p className="mt-1.5 text-sm text-[#425466] max-w-2xl">
            Questions about product availability, bulk orders, or pickup hours? Call or message us
            directly on WhatsApp.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#DCE7F3] rounded-2xl p-6 space-y-5 text-sm shadow-2xs">
              <div className="flex items-start gap-3.5">
                <MapPin className="w-4 h-4 text-[#0284C7] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-[#0C1E35]">Store Address</p>
                  <p className="mt-0.5 text-[#425466]">{storeSettings.address}</p>
                </div>
              </div>
              <div className="pt-4 border-t border-[#F1F5F9] flex items-start gap-3.5">
                <Phone className="w-4 h-4 text-[#0284C7] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-[#0C1E35]">Phone</p>
                  <a
                    href={`tel:${storeSettings.phone.replace(/\s+/g, '')}`}
                    className="mt-0.5 inline-block font-mono text-[#0284C7] font-medium hover:underline"
                  >
                    {storeSettings.phone}
                  </a>
                </div>
              </div>
              <div className="pt-4 border-t border-[#F1F5F9] flex items-start gap-3.5">
                <MessageCircle className="w-4 h-4 text-[#0284C7] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-[#0C1E35]">WhatsApp</p>
                  <a
                    href={`https://wa.me/${whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-block font-mono text-[#0284C7] font-medium hover:underline"
                  >
                    {storeSettings.whatsapp}
                  </a>
                </div>
              </div>
            </div>

            <form
              onSubmit={(e) => void handleFeedback(e)}
              className="bg-white border border-[#DCE7F3] rounded-2xl p-6 space-y-4 shadow-2xs"
            >
              <h2 className="font-display text-lg font-bold text-[#0C1E35]">
                Leave a Store Review or Feedback
              </h2>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    aria-label={`Rate ${s} stars`}
                    className="p-0.5"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        s <= rating ? 'fill-[#F97316] text-[#EA580C]' : 'text-[#CBD5E1]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                required
                minLength={3}
                maxLength={800}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your feedback or question for Food Basket..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
              >
                {user ? (submitting ? 'Sending...' : 'Submit feedback') : 'Sign in to submit feedback'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7">
            <StoreMap />
          </div>
        </div>
      </div>
    </div>
  );
};

export const PrivacyPolicyPage: React.FC = () => {
  const { storeSettings } = useStore();
  return (
    <div className="bg-[#F4F8FC]">
      <section className="bg-white border-b border-[#DCE7F3]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <p className="text-xs font-semibold text-[#0284C7]">Legal &amp; Privacy</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0C1E35]">
            Privacy Policy
          </h1>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="bg-white border border-[#DCE7F3] rounded-2xl p-6 sm:p-10 space-y-6 text-sm text-[#425466] leading-relaxed shadow-2xs">
          <p>
            {storeSettings.storeName} (Kapu Street, Puttur, Andhra Pradesh 517583) collects only the
            account, phone, and delivery address details you provide to fulfill your grocery orders and
            send order status notifications.
          </p>
          <section className="pt-4 border-t border-[#F1F5F9] space-y-2">
            <h2 className="font-display text-lg font-bold text-[#0C1E35]">
              Data Access &amp; Protection
            </h2>
            <p>
              Personal account profiles, saved addresses, carts, and order histories are stored in Cloud
              Firestore with role-based access rules restricting visibility to the account owner and
              authorized Food Basket administrators.
            </p>
          </section>
          <section className="pt-4 border-t border-[#F1F5F9] space-y-2">
            <h2 className="font-display text-lg font-bold text-[#0C1E35]">
              Google Maps Platform
            </h2>
            <p>
              Our Store Locator integrates Google Maps Platform features. Use of Google Maps features on
              this site is subject to the{' '}
              <a
                href="https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0284C7] font-medium underline"
              >
                Google Privacy Policy
              </a>
              .
            </p>
          </section>
          <section className="pt-4 border-t border-[#F1F5F9] space-y-2">
            <h2 className="font-display text-lg font-bold text-[#0C1E35]">
              Contact for Privacy Inquiries
            </h2>
            <p>
              To request data correction or deletion, contact {storeSettings.storeName} at{' '}
              <span className="font-mono text-[#0C1E35]">{storeSettings.phone}</span>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export const TermsPage: React.FC = () => {
  const { storeSettings } = useStore();
  return (
    <div className="bg-[#F4F8FC]">
      <section className="bg-white border-b border-[#DCE7F3]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <p className="text-xs font-semibold text-[#0284C7]">Legal &amp; Terms</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0C1E35]">
            Terms &amp; Conditions
          </h1>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="bg-white border border-[#DCE7F3] rounded-2xl p-6 sm:p-10 space-y-6 text-sm text-[#425466] leading-relaxed shadow-2xs">
          <p>
            By browsing or placing orders through the {storeSettings.storeName} online grocery platform,
            you agree to the following store terms.
          </p>
          <section className="pt-4 border-t border-[#F1F5F9] space-y-2">
            <h2 className="font-display text-lg font-bold text-[#0C1E35]">
              Pricing, Stock &amp; Fulfillment
            </h2>
            <p>
              Product availability, prices, discounts, minimum order amounts, opening hours, and local
              delivery or pickup eligibility are configured by Food Basket management and confirmed per
              order. Sample catalog items are labelled accordingly until replaced by live store stock.
            </p>
          </section>
          <section className="pt-4 border-t border-[#F1F5F9] space-y-2">
            <h2 className="font-display text-lg font-bold text-[#0C1E35]">
              Cancellations &amp; Payments
            </h2>
            <p>
              Customers may cancel eligible orders while in &ldquo;Order Placed&rdquo; or &ldquo;Confirmed&rdquo; status.
              Online card/UPI payments via Razorpay are verified strictly on the server before marking an
              order paid.
            </p>
          </section>
          <section className="pt-4 border-t border-[#F1F5F9] space-y-2">
            <h2 className="font-display text-lg font-bold text-[#0C1E35]">
              Google Maps End User Terms
            </h2>
            <p>
              By using the interactive store map on this website, you are bound by the{' '}
              <a
                href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0284C7] font-medium underline"
              >
                Google Maps/Google Earth Additional Terms of Service
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
