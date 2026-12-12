import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  KeyRound,
  LogOut,
  Mail,
  ShieldCheck,
  Trash2,
  UserCircle2,
  X,
} from 'lucide-react';
import { PAYMENT_STATUS_META, getStatusLabel } from '../data/catalog.ts';
import {
  deleteCurrentAccount,
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from '../lib/firebase.ts';
import type { BookingOrder } from '../types/fixbyte.ts';
import { formatINR } from '../utils/pricing.ts';

interface AuthModalProps {
  open: boolean;
  currentUserEmail: string | null;
  currentUserDisplayName: string | null;
  orders: BookingOrder[];
  onClose: () => void;
  onSignOut: () => Promise<void>;
  onOpenOrders: () => void;
  onBookNew: () => void;
}

type AuthMode = 'login' | 'register' | 'reset';
type ProfileTab = 'orders' | 'profile';

export function AuthModal({
  open,
  currentUserEmail,
  currentUserDisplayName,
  orders,
  onClose,
  onSignOut,
  onOpenOrders,
  onBookNew,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [profileTab, setProfileTab] = useState<ProfileTab>('orders');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!open) return null;

  const activeOrdersCount = orders.filter(
    (o) => !['delivered', 'cancelled', 'refunded'].includes(o.projectStatus),
  ).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim().includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'reset') {
        await sendPasswordReset(email);
        setInfo('Password reset link sent to your email if an account exists.');
      } else if (mode === 'register') {
        if (displayName.trim().length < 2) {
          setError('Please enter your full name.');
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          return;
        }
        await registerWithEmail({ displayName, email, password });
        setInfo('Account created! You can view your profile and live order status right here.');
      } else {
        if (password.length < 6) {
          setError('Please enter your password (minimum 6 characters).');
          return;
        }
        await signInWithEmail({ email, password });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not yet enabled in Firebase Console. Please use Continue with Google below or enable Email/Password in Firebase Auth.',
        );
      } else if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
        setError('Invalid email or password. Please check your credentials.');
      } else if (msg.includes('email-already-in-use')) {
        setError('An account with this email already exists. Try signing in instead.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch {
      setError('Google sign-in was cancelled or blocked by popup settings.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setError('');
    setBusy(true);
    try {
      await deleteCurrentAccount();
      setConfirmDelete(false);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Account deletion failed.';
      if (msg.includes('requires-recent-login')) {
        setError('For security, please sign out and sign back in before deleting your account.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-mono font-bold text-blue-700">FIXBYTE INDIA CUSTOMER HUB</p>
            <h2 id="auth-modal-title" className="text-lg font-extrabold text-slate-900 mt-0.5">
              {currentUserEmail
                ? currentUserDisplayName || 'My Profile & Order Status'
                : mode === 'register'
                  ? 'Register Customer Account'
                  : mode === 'reset'
                    ? 'Reset Your Password'
                    : 'Customer Email Login'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{info}</span>
            </div>
          )}

          {currentUserEmail ? (
            <div className="space-y-4">
              {/* Customer Profile Card */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                    <UserCircle2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {currentUserDisplayName || currentUserEmail.split('@')[0]}
                    </p>
                    <p className="text-xs font-mono text-slate-600 truncate">{currentUserEmail}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[11px] text-slate-500">Active Orders</p>
                  <p className="text-base font-extrabold font-mono text-blue-700 tabular-nums">
                    {activeOrdersCount}
                  </p>
                </div>
              </div>

              {/* Tabs: Order Status vs Profile & Security */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setProfileTab('orders')}
                  className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    profileTab === 'orders'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>My Order Status ({orders.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProfileTab('profile')}
                  className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    profileTab === 'profile'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Profile &amp; Security</span>
                </button>
              </div>

              {profileTab === 'orders' ? (
                <div className="space-y-3">
                  {orders.length === 0 ? (
                    <div className="p-6 rounded-xl border border-slate-200 text-center space-y-2.5">
                      <p className="text-sm font-bold text-slate-900">No Orders Placed Yet</p>
                      <p className="text-xs text-slate-600">
                        Configure your Website, Software, or Android App package to see live order
                        tracking right here.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onBookNew();
                        }}
                        className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
                      >
                        Book a Service
                      </button>
                    </div>
                  ) : (
                    <>
                      <ul className="space-y-2.5 max-h-64 overflow-y-auto pr-0.5">
                        {orders.slice(0, 6).map((order) => (
                          <li
                            key={order.id}
                            className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[11px] font-mono font-bold text-blue-700">
                                  {order.orderCode} · {order.serviceName}
                                </p>
                                <p className="text-xs font-bold text-slate-900 truncate">
                                  {order.projectName}
                                </p>
                              </div>
                              <p className="text-xs font-extrabold font-mono text-slate-900 tabular-nums shrink-0">
                                {order.estimatedTotal > 0
                                  ? `${formatINR(order.estimatedTotal)}${order.isCustomQuote ? '+' : ''}`
                                  : 'Custom'}
                              </p>
                            </div>
                            <div className="flex items-center justify-between gap-2 text-[11px] pt-1 border-t border-slate-100">
                              <span className="font-semibold text-blue-700">
                                Status: {getStatusLabel(order.projectStatus)}
                              </span>
                              <span className="text-slate-600">
                                Payment: <strong>{PAYMENT_STATUS_META[order.paymentStatus].label}</strong>
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenOrders();
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Open Full Order Tracking &amp; Payments</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      setError('');
                      try {
                        await sendPasswordReset(currentUserEmail);
                        setInfo(`Password reset link sent to ${currentUserEmail}.`);
                      } catch (err) {
                        setError(
                          err instanceof Error ? err.message : 'Could not send reset email.',
                        );
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                    <span>Send Password Reset Email</span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onSignOut();
                        onClose();
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>

                  <div className="pt-3 border-t border-slate-200 space-y-2.5">
                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="w-full py-2.5 px-4 rounded-xl border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>Delete My Account</span>
                      </button>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-2.5">
                        <p className="text-xs font-semibold text-rose-900">
                          Confirm permanent account deletion? This removes your customer login
                          account.
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteAccount()}
                            className="flex-1 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
                          >
                            Yes, Delete Account
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-600">
                Sign in or register with your email to view your customer profile, save projects,
                and track live order status directly from the top bar.
              </p>

              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
                {(
                  [
                    { id: 'login', label: 'Email Login' },
                    { id: 'register', label: 'Register' },
                    { id: 'reset', label: 'Forgot' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setMode(tab.id);
                      setError('');
                      setInfo('');
                    }}
                    className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                      mode === tab.id ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'register' && (
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                  />
                )}

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                />

                {mode !== 'reset' && (
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (min. 6 characters)"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                  />
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {busy
                      ? 'Please wait...'
                      : mode === 'register'
                        ? 'Create Customer Account'
                        : mode === 'reset'
                          ? 'Send Reset Link'
                          : 'Sign In with Email'}
                  </span>
                </button>
              </form>

              <div className="relative text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <span className="relative bg-white px-2 text-[11px] text-slate-500">or</span>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogle()}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:border-blue-400 hover:text-blue-700 cursor-pointer"
              >
                Continue with Google
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
