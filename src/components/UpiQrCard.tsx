import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { BRAND_CONTACT } from '../data/catalog.ts';
import type { BookingOrder } from '../types/fixbyte.ts';
import { formatINR } from '../utils/pricing.ts';
import { buildUpiPaymentUri } from '../utils/upiQr.ts';

interface RazorpayConfigInfo {
  razorpayEnabled: boolean;
  mode: 'test' | 'live' | 'unconfigured';
  keyId: string | null;
  upiId: string;
}

interface UpiQrCardProps {
  order: BookingOrder;
  onRazorpayVerified?: (payload: {
    order: BookingOrder;
    razorpayOrderId: string;
    razorpayPaymentId: string;
  }) => Promise<void>;
  compact?: boolean;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (res: unknown) => void) => void;
    };
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function UpiQrCard({ order, onRazorpayVerified, compact = false }: UpiQrCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [config, setConfig] = useState<RazorpayConfigInfo | null>(null);
  const [rzpBusy, setRzpBusy] = useState(false);
  const [rzpError, setRzpError] = useState('');
  const [rzpSuccess, setRzpSuccess] = useState('');

  const upiUri = buildUpiPaymentUri({
    amountInr: order.isCustomQuote ? 0 : order.estimatedTotal,
    orderCode: order.orderCode,
    note: `FIXBYTE INDIA ${order.orderCode}`,
  });

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: compact ? 168 : 204,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error('QR generation failed:', err);
      });
    return () => {
      active = false;
    };
  }, [upiUri, compact]);

  useEffect(() => {
    let active = true;
    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((data: RazorpayConfigInfo) => {
        if (active) setConfig(data);
      })
      .catch(() => {
        if (active) {
          setConfig({
            razorpayEnabled: false,
            mode: 'unconfigured',
            keyId: null,
            upiId: BRAND_CONTACT.upiId,
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(BRAND_CONTACT.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handlePayWithRazorpay = async () => {
    setRzpError('');
    setRzpSuccess('');

    if (order.isCustomQuote || order.estimatedTotal <= 0) {
      setRzpError(
        'Custom quotation orders require a finalized INR amount from Admin before online checkout.',
      );
      return;
    }

    setRzpBusy(true);
    try {
      const createRes = await fetch('/api/payments/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          orderCode: order.orderCode,
          amountInr: order.estimatedTotal,
          customerName: order.customerName,
        }),
      });

      const createData = (await createRes.json()) as {
        error?: string;
        keyId?: string;
        razorpayOrderId?: string;
        amountPaise?: number;
        currency?: string;
      };

      if (!createRes.ok || !createData.razorpayOrderId || !createData.keyId) {
        setRzpError(
          createData.error ||
            'Razorpay server credentials are not configured yet. Please use the official UPI QR (8000540156@YBL) below.',
        );
        return;
      }

      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !window.Razorpay) {
        setRzpError('Could not load Razorpay Checkout script. Please check your connection.');
        return;
      }

      const razorpay = new window.Razorpay({
        key: createData.keyId,
        amount: createData.amountPaise,
        currency: createData.currency || 'INR',
        name: BRAND_CONTACT.brandName,
        description: `${order.orderCode} · ${order.projectName}`,
        order_id: createData.razorpayOrderId,
        prefill: {
          name: order.customerName,
          contact: `+91${order.mobile}`,
        },
        theme: { color: '#1d4ed8' },
        handler: async (response: {
          razorpay_order_id?: string;
          razorpay_payment_id?: string;
          razorpay_signature?: string;
        }) => {
          try {
            const verifyRes = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderId: order.id,
                orderCode: order.orderCode,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verifyData = (await verifyRes.json()) as {
              verified?: boolean;
              error?: string;
              razorpayOrderId?: string;
              razorpayPaymentId?: string;
            };

            if (!verifyRes.ok || !verifyData.verified) {
              setRzpError(
                verifyData.error || 'Server-side Razorpay signature verification failed.',
              );
              return;
            }

            if (onRazorpayVerified && verifyData.razorpayOrderId && verifyData.razorpayPaymentId) {
              await onRazorpayVerified({
                order,
                razorpayOrderId: verifyData.razorpayOrderId,
                razorpayPaymentId: verifyData.razorpayPaymentId,
              });
            }
            setRzpSuccess(
              `Razorpay payment verified on server (ID: ${verifyData.razorpayPaymentId}).`,
            );
          } catch {
            setRzpError('Could not complete server verification. Contact 7357204736.');
          }
        },
      });

      razorpay.on('payment.failed', () => {
        setRzpError('Razorpay payment did not complete. You can retry or pay via UPI QR.');
      });

      razorpay.open();
    } catch {
      setRzpError('Unable to initialize Razorpay checkout right now.');
    } finally {
      setRzpBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Razorpay Server-Verified Online Checkout */}
      {order.paymentMethod === 'razorpay' && order.paymentStatus !== 'verified' && (
        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CreditCard className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-slate-900">Razorpay Online Checkout</p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Server-created INR order with HMAC-SHA256 signature &amp; webhook verification.
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono text-slate-500 shrink-0">
              {config?.mode === 'live'
                ? 'Live Mode'
                : config?.mode === 'test'
                  ? 'Test Mode'
                  : 'Keys Pending'}
            </span>
          </div>

          {rzpError && (
            <div
              role="alert"
              className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{rzpError}</span>
            </div>
          )}

          {rzpSuccess && (
            <div
              role="status"
              className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{rzpSuccess}</span>
            </div>
          )}

          <button
            type="button"
            disabled={rzpBusy}
            onClick={() => void handlePayWithRazorpay()}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {rzpBusy
              ? 'Creating Secure Razorpay Order...'
              : order.isCustomQuote
                ? 'Awaiting Final Quote Amount'
                : `Pay ${formatINR(order.estimatedTotal)} via Razorpay`}
          </button>
        </div>
      )}

      {/* Official Static UPI QR Payment Box (8000540156@YBL) */}
      <div className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
        <div className="shrink-0 p-2 rounded-xl border border-slate-200 bg-white">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`FIXBYTE INDIA official UPI QR code for ${BRAND_CONTACT.upiId}`}
              className={compact ? 'w-32 h-32' : 'w-40 h-40'}
            />
          ) : (
            <div
              className={`${compact ? 'w-32 h-32' : 'w-40 h-40'} flex flex-col items-center justify-center bg-slate-50 text-slate-400 text-xs`}
            >
              <QrCode className="w-8 h-8 mb-1" aria-hidden="true" />
              <span>Generating QR</span>
            </div>
          )}
        </div>

        <div className="space-y-2 text-center sm:text-left min-w-0 flex-1">
          <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-bold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            <span>Official FIXBYTE INDIA UPI QR</span>
          </div>

          <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
            <code className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-mono text-xs font-bold text-slate-900">
              {BRAND_CONTACT.upiId}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyUpi()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy UPI ID</span>
                </>
              )}
            </button>
          </div>

          <p className="text-[11px] text-slate-600 leading-relaxed">
            Scan with Google Pay, PhonePe, Paytm, or BHIM. Include Order ID{' '}
            <strong className="font-mono text-slate-900">{order.orderCode}</strong> in remarks, then
            submit your UTR below for manual Admin verification.
          </p>
        </div>
      </div>
    </div>
  );
}
