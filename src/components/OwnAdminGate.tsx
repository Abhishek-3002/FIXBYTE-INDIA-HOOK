import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Lock,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { OWNER_ADMIN_EMAIL } from '../data/catalog.ts';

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

export function OwnAdminGate({ onAuthenticated, onExitToHome }: OwnAdminGateProps) {
  const [status, setStatus] = useState<OwnStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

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

  useEffect(() => {
    let cancelled = false;
    fetch('/api/own/status')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Status check failed'))))
      .then((data: OwnStatusResponse) => {
        if (!cancelled) {
          setStatus(data);
          setEmail(data.ownerEmail || OWNER_ADMIN_EMAIL);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Could not connect to verification service. Please refresh.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingStatus(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSetupInit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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
    } catch {
      setError('Network error while initializing 2-step setup.');
    } finally {
      setBusy(false);
    }
  };

  const handleSetupConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingSetup) return;
    setError('');
    const cleanedCode = totpCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanedCode)) {
      setError('Enter the 6-digit code shown in Google Authenticator.');
      return;
    }

    setBusy(true);
    try {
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
    } catch {
      setError('Network error while verifying Google Authenticator code.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoginStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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
    } catch {
      setError('Network error during Step 1 verification.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoginStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeToken) return;
    setError('');
    const cleanedCode = totpCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanedCode)) {
      setError('Enter the 6-digit code from Google Authenticator.');
      return;
    }

    setBusy(true);
    try {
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
    } catch {
      setError('Network error during Step 2 Google Authenticator check.');
    } finally {
      setBusy(false);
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
              Locked exclusively to <span className="font-mono font-semibold text-slate-700">{OWNER_ADMIN_EMAIL}</span>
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
            className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {loadingStatus ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Checking owner verification status...
          </div>
        ) : status && !status.isConfigured ? (
          /* FIRST-TIME SETUP FLOW */
          !pendingSetup ? (
            <form onSubmit={handleSetupInit} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                Set your owner password for <strong className="font-mono">{OWNER_ADMIN_EMAIL}</strong>,
                then scan the QR code in <strong>Google Authenticator</strong> to permanently activate
                2-step verification.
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
                {busy ? 'Generating Google Authenticator QR...' : 'Continue to Google Authenticator QR'}
              </button>
            </form>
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
                    Or enter setup key manually (Account: <span className="font-mono">{OWNER_ADMIN_EMAIL}</span>):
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
          /* CONFIGURED LOGIN: STEP 1 (EMAIL + PASSWORD) */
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
        ) : (
          /* CONFIGURED LOGIN: STEP 2 (GOOGLE AUTHENTICATOR 6-DIGIT TOTP) */
          <form onSubmit={handleLoginStep2} className="space-y-4">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                Step 1 verified for <strong className="font-mono">{OWNER_ADMIN_EMAIL}</strong>.
                Open <strong>Google Authenticator</strong> and enter the live 6-digit code.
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
