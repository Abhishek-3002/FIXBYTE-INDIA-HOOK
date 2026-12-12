import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  ExternalLink,
  Phone,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { BRAND_CONTACT } from '../data/catalog.ts';
import type { BookingOrder } from '../types/fixbyte.ts';
import { formatINR } from '../utils/pricing.ts';
import { buildUpiPaymentUri } from '../utils/upiQr.ts';

interface UpiQrCardProps {
  order?: BookingOrder;
  amountInr?: number;
  orderCode?: string;
  compact?: boolean;
}

export function UpiQrCard({
  order,
  amountInr,
  orderCode,
  compact = false,
}: UpiQrCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedField, setCopiedField] = useState<'upiId' | 'upiNumber' | null>(null);

  const effectiveAmount =
    typeof amountInr === 'number'
      ? amountInr
      : order
        ? order.isCustomQuote
          ? 0
          : order.estimatedTotal
        : 0;
  const effectiveCode = orderCode ?? order?.orderCode ?? 'FIXBYTE-ORDER';

  const upiUri = buildUpiPaymentUri({
    amountInr: effectiveAmount,
    orderCode: effectiveCode,
    note: `FIXBYTE INDIA ${effectiveCode}`,
  });

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: compact ? 164 : 196,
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

  const handleCopy = async (field: 'upiId' | 'upiNumber', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setCopiedField(null);
    }
  };

  return (
    <div
      data-testid="official-upi-qr-card"
      className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row items-center gap-4"
    >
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

      <div className="space-y-2.5 text-center sm:text-left min-w-0 flex-1">
        <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-bold text-slate-900">
          <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
          <span>
            Official FIXBYTE INDIA Online UPI
            {effectiveAmount > 0 ? ` (${formatINR(effectiveAmount)})` : ''}
          </span>
        </div>

        {/* UPI ID Row */}
        <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
          <span className="text-[11px] font-medium text-slate-500">UPI ID:</span>
          <code className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-mono text-xs font-bold text-slate-900">
            {BRAND_CONTACT.upiId}
          </code>
          <button
            type="button"
            onClick={() => void handleCopy('upiId', BRAND_CONTACT.upiId)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
          >
            {copiedField === 'upiId' ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy ID</span>
              </>
            )}
          </button>
        </div>

        {/* UPI Mobile Number Row */}
        <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
          <span className="text-[11px] font-medium text-slate-500 inline-flex items-center gap-1">
            <Phone className="w-3 h-3 text-blue-700" aria-hidden="true" />
            <span>UPI Number:</span>
          </span>
          <code
            data-testid="official-upi-number"
            className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 font-mono text-xs font-bold text-blue-900"
          >
            {BRAND_CONTACT.upiNumber}
          </code>
          <button
            type="button"
            onClick={() => void handleCopy('upiNumber', BRAND_CONTACT.upiNumber)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
          >
            {copiedField === 'upiNumber' ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy No.</span>
              </>
            )}
          </button>
        </div>

        <p className="text-[11px] text-slate-600 leading-relaxed">
          Scan QR or pay via Google Pay, PhonePe, Paytm, or BHIM to{' '}
          <strong className="font-mono text-slate-900">{BRAND_CONTACT.upiNumber}</strong> (
          <strong className="font-mono text-slate-900">{BRAND_CONTACT.upiId}</strong>). Mention{' '}
          <strong className="font-mono text-slate-900">{effectiveCode}</strong> in remarks and
          submit your 12-digit UTR in My Projects for verification.
        </p>

        <div className="pt-0.5 flex items-center justify-center sm:justify-start">
          <a
            href={upiUri}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 underline underline-offset-4"
          >
            <span>Open in UPI App</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
