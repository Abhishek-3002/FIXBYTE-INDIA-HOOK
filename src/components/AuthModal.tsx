import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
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
  FIREBASE_AUTH_SETTINGS_URL,
  deleteCurrentAccount,
  formatFirebaseAuthError,
  getFirebaseErrorCode,
  isUnauthorizedDomainError,
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from '../lib/firebase.ts';
import type { BookingOrder } from '../types/fixbyte.ts';
import { browserLoginCustomer, browserRegisterCustomer } from '../utils/browserAuth.ts';
import { formatINR } from '../utils/pricing.ts';

export interface LocalCustomerUser {
  uid: string;
  email: string;
  displayName: string;
  provider: 'local_email';
}

interface AuthModalProps {
  open: boolean;
  currentUserEmail: string | null;
  currentUserDisplayName: string | null;
  isLocalEmailSession: boolean;
  orders: BookingOrder[];
  onClose: () => void;
  onLocalAuthSuccess: (token: string, user: LocalCustomerUser) => void;
  onDeleteLocalAccount: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenOrders: () => void;
  onBookNew: () => void;
}

type AuthMode = 'login' | 'register' | 'reset';
type ProfileTab = 'orders' | 'profile';

let firebaseEmailProviderDisabled = false;

function GoogleGIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function AuthModal({
  open,
  currentUserEmail,
  currentUserDisplayName,
  isLocalEmailSession,
  orders,
  onClose,
  onLocalAuthSuccess,
  onDeleteLocalAccount,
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
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [info, setInfo] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (open) {
      setError('');
      setUnauthorizedHost(null);
      setInfo('');
      setConfirmDelete(false);
      if (!currentUserEmail) {
        setMode('login');
        setProfileTab('orders');
        setPassword('');
      }
    }
  }, [open, currentUserEmail]);

  if (!open) return null;

  const activeOrdersCount = orders.filter(
    (o) => !['delivered', 'cancelled', 'refunded'].includes(o.projectStatus),
  ).length;

  const handleLocalFallback = async (kind: 'register' | 'login') => {
    const endpoint =
      kind === 'register' ? '/api/customer-auth/register' : '/api/customer-auth/login';
    const payload =
      kind === 'register'
        ? { displayName: displayName.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

    let useBrowserFallback = false;
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.status === 404 || !contentType.includes('application/json')) {
        useBrowserFallback = true;
      } else {
        const data = (await res.json()) as {
          token?: string;
          user?: LocalCustomerUser;
          error?: string;
        };
        if (!res.ok || !data.token || !data.user) {
          throw new Error(data.error || 'Could not authenticate with email and password.');
        }
        onLocalAuthSuccess(data.token, data.user);
        setInfo(
          kind === 'register'
            ? 'Account created! You can view your profile and live order status right here.'
            : 'Signed in successfully!',
        );
        return;
      }
    } catch (netErr) {
      if (netErr instanceof TypeError) {
        useBrowserFallback = true;
      } else {
        throw netErr;
      }
    }

    if (useBrowserFallback) {
      const result =
        kind === 'register'
          ? await browserRegisterCustomer({ displayName, email, password })
          : await browserLoginCustomer({ email, password });
      onLocalAuthSuccess(result.token, result.user);
      setInfo(
        kind === 'register'
          ? 'Account created! You can view your profile and live order status right here.'
          : 'Signed in successfully!',
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setUnauthorizedHost(null);
    setInfo('');
    if (!email.trim().includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'register' && displayName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (mode !== 'reset' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'reset') {
        if (firebaseEmailProviderDisabled) {
          setInfo(
            'Use "Continue with Google" above for instant one-click access, or contact FIXBYTE INDIA support on 7357204736 for email account help.',
          );
          return;
        }
        try {
          await sendPasswordReset(email);
          setInfo('Password reset link sent to your email if an account exists.');
        } catch (resetErr) {
          const code = getFirebaseErrorCode(resetErr);
          if (code === 'auth/operation-not-allowed') {
            firebaseEmailProviderDisabled = true;
            setInfo(
              'Use "Continue with Google" above for instant one-click access, or contact FIXBYTE INDIA support on 7357204736 for email account help.',
            );
          } else {
            throw resetErr;
          }
        }
      } else if (mode === 'register') {
        if (firebaseEmailProviderDisabled) {
          await handleLocalFallback('register');
          return;
        }
        try {
          await registerWithEmail({ displayName, email, password });
          setInfo('Account created! You can view your profile and live order status right here.');
        } catch (fbErr) {
          if (getFirebaseErrorCode(fbErr) === 'auth/operation-not-allowed') {
            firebaseEmailProviderDisabled = true;
            await handleLocalFallback('register');
          } else {
            throw fbErr;
          }
        }
      } else {
        if (firebaseEmailProviderDisabled) {
          await handleLocalFallback('login');
          return;
        }
        try {
          await signInWithEmail({ email, password });
          setInfo('Signed in successfully!');
        } catch (fbErr) {
          const code = getFirebaseErrorCode(fbErr);
          if (code === 'auth/operation-not-allowed' || code === 'auth/invalid-credential') {
            if (code === 'auth/operation-not-allowed') {
              firebaseEmailProviderDisabled = true;
            }
            try {
              await handleLocalFallback('login');
            } catch (localErr) {
              if (code === 'auth/operation-not-allowed') {
                throw localErr;
              }
              throw fbErr;
            }
          } else {
            throw fbErr;
          }
        }
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setUnauthorizedHost(null);
    setInfo('');
    setBusy(true);
    try {
      await signInWithGoogle();
      setInfo('Signed in with Google!');
    } catch (err) {
      if (isUnauthorizedDomainError(err) && typeof window !== 'undefined') {
        setUnauthorizedHost(window.location.hostname);
      }
      setError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const copyDomain = async () => {
    if (!unauthorizedHost) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHost);
      setCopiedDomain(true);
      setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDeleteAccount = async () => {
    setError('');
    setBusy(true);
    try {
      if (isLocalEmailSession) {
        await onDeleteLocalAccount();
      } else {
        await deleteCurrentAccount();
      }
      setConfirmDelete(false);
      onClose();
    } catch (err) {
      setError(formatFirebaseAuthError(err));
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
                  ? 'Create Customer Account'
                  : mode === 'reset'
                    ? 'Reset Your Password'
                    : 'Customer Sign In'}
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
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-2.5"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
              {unauthorizedHost && (
                <div className="pt-2 border-t border-rose-200/80 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copyDomain()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-rose-300 text-[11px] font-semibold text-rose-900 hover:bg-rose-100 cursor-pointer"
                  >
                    {copiedDomain ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedDomain ? 'Copied!' : `Copy ${unauthorizedHost}`}</span>
                  </button>
                  <a
                    href={FIREBASE_AUTH_SETTINGS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-700 text-white text-[11px] font-semibold hover:bg-blue-800"
                  >
                    <span>Add in Firebase Authorized Domains</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              )}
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
                                Payment:{' '}
                                <strong>{PAYMENT_STATUS_META[order.paymentStatus].label}</strong>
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
                  {!isLocalEmailSession && (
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
                          setError(formatFirebaseAuthError(err));
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="w-full py-2.5 px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4" aria-hidden="true" />
                      <span>Send Password Reset Email</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busy}
                    data-testid="auth-signout-btn"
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
                Sign in with Google for instant cloud sync, or register with your email and password
                to view your customer profile and live order status.
              </p>

              {/* Primary Firebase Google Sign-In CTA */}
              <button
                type="button"
                disabled={busy}
                data-testid="auth-google-btn"
                onClick={() => void handleGoogle()}
                className="w-full py-2.5 px-4 rounded-xl border-2 border-blue-200 bg-blue-50/60 text-slate-900 text-sm font-bold hover:border-blue-500 hover:bg-blue-50 disabled:opacity-60 flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <GoogleGIcon />
                <span>{busy ? 'Opening Google Sign-In...' : 'Continue with Google'}</span>
              </button>

              <div className="relative text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <span className="relative bg-white px-2.5 text-[11px] text-slate-500">
                  or continue with email &amp; password
                </span>
              </div>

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
                    data-testid={`auth-tab-${tab.id}`}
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
                    data-testid="auth-name-input"
                    placeholder="Full Name"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                )}

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  data-testid="auth-email-input"
                  placeholder="Email Address"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                />

                {mode !== 'reset' && (
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    data-testid="auth-password-input"
                    placeholder="Password (min. 6 characters)"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                )}

                <button
                  type="submit"
                  disabled={busy}
                  data-testid="auth-submit-btn"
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
