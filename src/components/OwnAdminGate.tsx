import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { OWNER_ADMIN_EMAIL } from '../data/catalog.ts';
import {
  FIREBASE_AUTH_SETTINGS_URL,
  auth,
  formatFirebaseAuthError,
  getCurrentUserIdToken,
  isUnauthorizedDomainError,
  signInWithGoogle,
} from '../lib/firebase.ts';
import {
  browserConfirmOwnSetup,
  browserGetOwnStatus,
  browserInitOwnSetup,
  browserLoginOwnStep1,
  browserLoginOwnStep2,
  browserLoginOwnViaVerifiedGoogle,
  browserResetOwnVault,
} from '../utils/browserAuth.ts';

interface OwnAdminGateProps {
  onAuthenticated: (token: string, email: string) => void;
  onExitToHome: () => void;
}

interface OwnStatusResponse {
  ownerEmail: string;
  isConfigured: boolean;
  envLocked: boolean;
  requiresTotpSetup: boolean;
}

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

export function OwnAdminGate({ onAuthenticated, onExitToHome }: OwnAdminGateProps) {
  const [status, setStatus] = useState<OwnStatusResponse | null>(null);
  const [browserMode, setBrowserMode] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [info, setInfo] = useState('');

  // Step 1 form state
  const [email, setEmail] = useState(OWNER_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Step 2 (Login) challenge state
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');

  // First-time setup Step 2 (Google Authenticator QR pairing) state
  const [pendingSetup, setPendingSetup] = useState<{
    pendingToken: string;
    qrDataUrl: string;
    manualSecret: string;
    otpauthUri: string;
  } | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const loadOwnStatus = async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/own/status');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('STATIC_HOST');
      }
      const data = (await res.json()) as OwnStatusResponse;
      setBrowserMode(false);
      setStatus(data);
      setEmail(data.ownerEmail || OWNER_ADMIN_EMAIL);
    } catch {
      // Static host (e.g. Vercel without Express backend): use Web Crypto RFC 6238 TOTP mode seamlessly
      const localStatus = browserGetOwnStatus();
      setBrowserMode(true);
      setStatus(localStatus);
      setEmail(localStatus.ownerEmail || OWNER_ADMIN_EMAIL);
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    void loadOwnStatus();
  }, []);

  const handleSetupInit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setUnauthorizedHost(null);
    setInfo('');
    if (email.trim().toLowerCase() !== OWNER_ADMIN_EMAIL.toLowerCase()) {
      setError(`Access restricted exclusively to ${OWNER_ADMIN_EMAIL}.`);
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      if (browserMode) {
        const setup = await browserInitOwnSetup(email.trim(), password);
        setPendingSetup(setup);
        setTotpCode('');
        return;
      }

      const res = await fetch('/api/own/setup/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as {
        pendingToken?: string;
        qrDataUrl?: string;
        manualSecret?: string;
        otpauthUri?: string;
        error?: string;
      };
      if (!res.ok || !data.pendingToken || !data.qrDataUrl || !data.manualSecret) {
        setError(data.error || 'Could not initialize owner 2-step setup.');
        return;
      }
      setPendingSetup({
        pendingToken: data.pendingToken,
        qrDataUrl: data.qrDataUrl,
        manualSecret: data.manualSecret,
        otpauthUri: data.otpauthUri || '',
      });
      setTotpCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error while initializing 2-step setup.');
    } finally {
      setBusy(false);
    }
  };

  const handleSetupConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingSetup) return;
    setError('');
    setInfo('');
    const cleanedCode = totpCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanedCode)) {
      setError('Enter the 6-digit code shown in Google Authenticator.');
      return;
    }

    setBusy(true);
    try {
      if (browserMode) {
        const result = await browserConfirmOwnSetup(pendingSetup.pendingToken, cleanedCode);
        onAuthenticated(result.adminToken, result.email);
        return;
      }

      const res = await fetch('/api/own/setup/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pendingToken: pendingSetup.pendingToken,
          totpCode: cleanedCode,
        }),
      });
      const data = (await res.json()) as {
        adminToken?: string;
        email?: string;
        error?: string;
      };
      if (!res.ok || !data.adminToken) {
        setError(data.error || 'Invalid Google Authenticator code. Please try again.');
        return;
      }
      onAuthenticated(data.adminToken, data.email || OWNER_ADMIN_EMAIL);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Network error while verifying Google Authenticator code.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleLoginStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setUnauthorizedHost(null);
    setInfo('');
    if (email.trim().toLowerCase() !== OWNER_ADMIN_EMAIL.toLowerCase()) {
      setError(`Unauthorized email. Only ${OWNER_ADMIN_EMAIL} is permitted.`);
      return;
    }
    if (!password) {
      setError('Please enter your owner email password.');
      return;
    }

    setBusy(true);
    try {
      if (browserMode) {
        const result = await browserLoginOwnStep1(email.trim(), password);
        setChallengeToken(result.challengeToken);
        setTotpCode('');
        return;
      }

      const res = await fetch('/api/own/login/step1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as {
        challengeToken?: string;
        error?: string;
      };
      if (!res.ok || !data.challengeToken) {
        setError(data.error || 'Step 1 verification failed.');
        return;
      }
      setChallengeToken(data.challengeToken);
      setTotpCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error during Step 1 verification.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoginStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeToken) return;
    setError('');
    setInfo('');
    const cleanedCode = totpCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanedCode)) {
      setError('Enter the 6-digit code from Google Authenticator.');
      return;
    }

    setBusy(true);
    try {
      if (browserMode) {
        const result = await browserLoginOwnStep2(challengeToken, cleanedCode);
        onAuthenticated(result.adminToken, result.email);
        return;
      }

      const res = await fetch('/api/own/login/step2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeToken,
          totpCode: cleanedCode,
        }),
      });
      const data = (await res.json()) as {
        adminToken?: string;
        email?: string;
        error?: string;
      };
      if (!res.ok || !data.adminToken) {
        setError(data.error || 'Google Authenticator code verification failed.');
        return;
      }
      onAuthenticated(data.adminToken, data.email || OWNER_ADMIN_EMAIL);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Network error during Step 2 Google Authenticator check.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleOwnerVerify = async () => {
    setError('');
    setUnauthorizedHost(null);
    setInfo('');
    setBusy(true);
    try {
      await signInWithGoogle();
      if (browserMode) {
        const signedEmail = auth.currentUser?.email || '';
        if (!auth.currentUser?.emailVerified || !signedEmail) {
          setError('Google account verification did not return a verified email.');
          return;
        }
        const res = browserLoginOwnViaVerifiedGoogle(signedEmail);
        if (res.authenticated && res.adminToken) {
          onAuthenticated(res.adminToken, res.email);
          return;
        }
        if (res.requiresTotp && res.challengeToken) {
          setChallengeToken(res.challengeToken);
          setTotpCode('');
          setInfo('Google Owner account verified. Enter your 6-digit Google Authenticator code.');
        }
        return;
      }

      const idToken = await getCurrentUserIdToken(true);
      if (!idToken) {
        setError('Google sign-in completed, but no ID token was returned. Please retry.');
        return;
      }
      const res = await fetch('/api/own/login/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        requiresTotp?: boolean;
        adminToken?: string;
        challengeToken?: string;
        email?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Owner Google verification failed.');
        return;
      }
      if (data.authenticated && data.adminToken) {
        onAuthenticated(data.adminToken, data.email || OWNER_ADMIN_EMAIL);
        return;
      }
      if (data.requiresTotp && data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setTotpCode('');
        setInfo('Google Owner account verified. Enter your 6-digit Google Authenticator code.');
      }
    } catch (err) {
      if (isUnauthorizedDomainError(err) && typeof window !== 'undefined') {
        setUnauthorizedHost(window.location.hostname);
      }
      setError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleResetVault = async () => {
    setError('');
    setUnauthorizedHost(null);
    setInfo('');
    setBusy(true);
    try {
      if (browserMode) {
        browserResetOwnVault();
        setChallengeToken(null);
        setPendingSetup(null);
        setPassword('');
        setConfirmPassword('');
        setTotpCode('');
        setInfo('Owner 2FA reset complete. Set a new password and pair Google Authenticator below.');
        await loadOwnStatus();
        return;
      }

      await signInWithGoogle();
      const idToken = await getCurrentUserIdToken(true);
      if (!idToken) {
        setError('Could not retrieve Google verification token.');
        return;
      }
      const res = await fetch('/api/own/reset-vault', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = (await res.json()) as { reset?: boolean; error?: string };
      if (!res.ok || !data.reset) {
        setError(data.error || 'Could not reset Owner 2FA settings.');
        return;
      }
      setChallengeToken(null);
      setPendingSetup(null);
      setPassword('');
      setConfirmPassword('');
      setTotpCode('');
      setInfo('Owner 2FA reset complete. Set a new password and pair Google Authenticator below.');
      await loadOwnStatus();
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

  const copySecret = async () => {
    if (!pendingSetup?.manualSecret) return;
    try {
      await navigator.clipboard.writeText(pendingSetup.manualSecret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section className="py-10 pb-20 max-w-md mx-auto">
      <div className="mb-4">
        <button
          type="button"
          onClick={onExitToHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to FIXBYTE INDIA</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-mono font-bold text-blue-700 tracking-wide">
              OWN · 2-STEP PROTECTED ACCESS
            </p>
            <h1 className="text-lg font-extrabold text-slate-900 mt-0.5">
              {status && !status.isConfigured
                ? 'One-Time Owner 2FA Setup'
                : challengeToken
                  ? 'Step 2: Google Authenticator'
                  : 'Step 1: Owner Email & Password'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Locked exclusively to{' '}
              <span className="font-mono font-semibold text-slate-700">{OWNER_ADMIN_EMAIL}</span>
            </p>
          </div>
        </div>

        {/* 2-Step Progress Strip */}
        <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold">
          <div
            className={`px-3 py-2 rounded-lg border flex items-center gap-1.5 ${
              challengeToken || pendingSetup
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-blue-50 border-blue-200 text-blue-800'
            }`}
          >
            {challengeToken || pendingSetup ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>1. Email &amp; Password</span>
          </div>
          <div
            className={`px-3 py-2 rounded-lg border flex items-center gap-1.5 ${
              challengeToken || pendingSetup
                ? 'bg-blue-50 border-blue-200 text-blue-800'
                : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>2. Google Auth 2FA</span>
          </div>
        </div>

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

        {loadingStatus ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Checking owner verification status...
          </div>
        ) : status && !status.isConfigured ? (
          /* FIRST-TIME SETUP FLOW */
          !pendingSetup ? (
            <div className="space-y-4">
              <form onSubmit={handleSetupInit} className="space-y-3.5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                  Set your owner password for{' '}
                  <strong className="font-mono">{OWNER_ADMIN_EMAIL}</strong>, then scan the QR code
                  in <strong>Google Authenticator</strong> to activate 2-step verification.
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-800">Authorized Owner Email</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    data-testid="own-email-input"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 font-mono text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-800">Owner Password (min 8 chars)</span>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    data-testid="own-password-input"
                    placeholder="Enter strong owner password"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-800">Confirm Owner Password</span>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    data-testid="own-confirm-password-input"
                    placeholder="Re-enter password"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  data-testid="own-setup-continue-btn"
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {busy
                    ? 'Generating Google Authenticator QR...'
                    : 'Continue to Google Authenticator QR'}
                </button>
              </form>

              <div className="relative text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <span className="relative bg-white px-2.5 text-[11px] text-slate-500">
                  or verify instantly with owner Google account
                </span>
              </div>

              <button
                type="button"
                disabled={busy}
                data-testid="own-google-verify-btn"
                onClick={() => void handleGoogleOwnerVerify()}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:border-blue-500 hover:text-blue-700 disabled:opacity-60 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <GoogleGIcon />
                <span>Verify with Google (Owner Account)</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSetupConfirm} className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col items-center text-center space-y-3">
                <p className="text-xs font-semibold text-slate-900">
                  Scan with Google Authenticator App
                </p>
                <img
                  src={pendingSetup.qrDataUrl}
                  alt={`Google Authenticator QR for ${OWNER_ADMIN_EMAIL}`}
                  className="w-44 h-44 rounded-lg border border-slate-200 bg-white p-1.5"
                />
                <div className="w-full space-y-1 text-left">
                  <p className="text-[11px] text-slate-500">
                    Or enter setup key manually (Account:{' '}
                    <span className="font-mono">{OWNER_ADMIN_EMAIL}</span>):
                  </p>
                  <div className="flex items-center gap-1.5">
                    <code
                      data-testid="own-manual-secret"
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-mono text-[11px] text-slate-900 break-all"
                    >
                      {pendingSetup.manualSecret}
                    </code>
                    <button
                      type="button"
                      onClick={() => void copySecret()}
                      aria-label="Copy setup key"
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-blue-400 cursor-pointer"
                    >
                      {copiedSecret ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-800">
                  Enter 6-Digit Google Authenticator Code
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  data-testid="own-totp-input"
                  placeholder="000000"
                  className="w-full h-11 px-4 rounded-xl border border-slate-300 font-mono text-center text-lg tracking-[0.35em] text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </label>

              <button
                type="submit"
                disabled={busy || totpCode.length !== 6}
                data-testid="own-verify-btn"
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{busy ? 'Verifying...' : 'Activate 2FA & Unlock Admin Desk'}</span>
              </button>
            </form>
          )
        ) : !challengeToken ? (
          /* CONFIGURED LOGIN: STEP 1 (EMAIL + PASSWORD OR GOOGLE OWNER VERIFY) */
          <div className="space-y-4">
            <form onSubmit={handleLoginStep1} className="space-y-3.5">
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-800">Owner Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  data-testid="own-email-input"
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 font-mono text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-800">Owner Password</span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  data-testid="own-password-input"
                  placeholder="Enter your owner password"
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </label>

              <button
                type="submit"
                disabled={busy}
                data-testid="own-step1-btn"
                className="w-full py-2.5 px-4 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {busy ? 'Verifying Password...' : 'Verify Step 1 · Continue to Google Auth'}
              </button>
            </form>

            <div className="relative text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <span className="relative bg-white px-2.5 text-[11px] text-slate-500">or</span>
            </div>

            <button
              type="button"
              disabled={busy}
              data-testid="own-google-verify-btn"
              onClick={() => void handleGoogleOwnerVerify()}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:border-blue-500 hover:text-blue-700 disabled:opacity-60 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <GoogleGIcon />
              <span>Verify Step 1 with Google (Owner Account)</span>
            </button>

            {!status?.envLocked && (
              <button
                type="button"
                disabled={busy}
                data-testid="own-reset-vault-btn"
                onClick={() => void handleGoogleResetVault()}
                className="w-full py-2 px-3 rounded-xl text-[11px] font-semibold text-slate-500 hover:text-blue-700 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Forgot password or lost Authenticator? Reset via Owner Google Sign-In</span>
              </button>
            )}
          </div>
        ) : (
          /* CONFIGURED LOGIN: STEP 2 (GOOGLE AUTHENTICATOR 6-DIGIT TOTP) */
          <form onSubmit={handleLoginStep2} className="space-y-4">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                Step 1 verified for <strong className="font-mono">{OWNER_ADMIN_EMAIL}</strong>. Open{' '}
                <strong>Google Authenticator</strong> and enter the live 6-digit code.
              </span>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-800">
                Google Authenticator 6-Digit Code
              </span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                data-testid="own-totp-input"
                placeholder="000000"
                className="w-full h-11 px-4 rounded-xl border border-slate-300 font-mono text-center text-lg tracking-[0.35em] text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setChallengeToken(null);
                  setTotpCode('');
                  setError('');
                }}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={busy || totpCode.length !== 6}
                data-testid="own-verify-btn"
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{busy ? 'Verifying 2FA...' : 'Verify & Open Admin Desk'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
