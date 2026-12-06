import React, { useState } from 'react';
import { Lock, Mail, User as UserIcon, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, signInWithGoogle, signInWithEmail, signUpWithEmail } =
    useStore();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!authModalOpen) return null;

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        if (name.trim().length < 2) {
          setError('Please enter your full name.');
          setLoading(false);
          return;
        }
        await signUpWithEmail(name, email, password);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('operation-not-allowed') || msg.includes('configuration-not-found')) {
        setError(
          'Email/Password sign-in is not yet enabled in the Firebase Console. Use Google Sign-In above, or enable Email/Password under Firebase Console > Authentication > Sign-in method.',
        );
      } else {
        setError(msg.replace('Firebase: ', ''));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print" role="dialog" aria-modal="true" aria-label="Sign in to Food Basket">
      <button
        type="button"
        aria-label="Close sign in dialog"
        onClick={() => setAuthModalOpen(false)}
        className="fixed inset-0 bg-[#0C1E35]/45 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-md bg-white border border-[#DCE7F3] rounded-2xl overflow-hidden shadow-2xl">
        {/* Clean Bright Header */}
        <div className="bg-[#F4F8FC] px-6 sm:px-8 py-6 flex items-start justify-between gap-4 border-b border-[#DCE7F3]">
          <div>
            <p className="text-xs font-semibold text-[#0284C7]">Food Basket · Puttur</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#0C1E35]">
              {mode === 'signin' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="mt-1 text-xs text-[#425466] leading-relaxed">
              Sync your cart, save Puttur addresses, track orders, and access Admin tools if authorized.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            aria-label="Close"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#64748B] hover:bg-[#DCE7F3]/60 hover:text-[#0C1E35] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {/* Primary Google Sign-In */}
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGoogle()}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-[#0C1E35] bg-white border border-[#D1D5DB] hover:bg-[#F4F8FC] rounded-xl transition-colors disabled:opacity-60 shadow-2xs"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-[#DCE7F3]" />
            <span className="text-xs text-[#64748B]">or use email &amp; password</span>
            <div className="flex-1 h-px bg-[#DCE7F3]" />
          </div>

          {/* Segmented Mode Switch */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F8FC] border border-[#DCE7F3] rounded-xl mb-4">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'signin' ? 'bg-white text-[#0C1E35] shadow-xs' : 'text-[#64748B] hover:text-[#0C1E35]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'signup' ? 'bg-white text-[#0C1E35] shadow-xs' : 'text-[#64748B] hover:text-[#0C1E35]'
              }`}
            >
              Create account
            </button>
          </div>

          <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-[#0C1E35] mb-1">Full name</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ravi Kumar"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#0C1E35] mb-1">Email address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0C1E35] mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:border-[#0284C7]"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors disabled:opacity-60"
            >
              {loading ? 'Please wait...' : mode === 'signin' ? 'Sign in with email' : 'Create account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
