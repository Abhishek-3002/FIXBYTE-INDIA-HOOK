import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, ExternalLink, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  BRAND_CONTACT,
  PAYMENT_METHOD_DETAILS,
  PAYMENT_STATUS_META,
} from '../data/catalog.ts';
import type { PaymentMethod, PaymentRecord, PaymentStatus } from '../types/fixbyte.ts';
import { formatINR } from '../utils/pricing.ts';
import { buildGeneralWhatsAppUrl } from '../utils/whatsapp.ts';

interface PaymentsSectionProps {
  payments: PaymentRecord[];
  loading: boolean;
  onGoToOrders: () => void;
}

function StatusCell({ status }: { status: PaymentStatus }) {
  const meta = PAYMENT_STATUS_META[status];
  const color =
    meta.tone === 'emerald'
      ? 'text-emerald-700'
      : meta.tone === 'blue'
        ? 'text-blue-700'
        : meta.tone === 'rose'
          ? 'text-rose-700'
          : 'text-amber-700';

  const Icon =
    meta.tone === 'emerald'
      ? CheckCircle2
      : meta.tone === 'rose'
        ? ShieldAlert
        : Clock;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function PaymentsSection({
  payments,
  loading,
  onGoToOrders,
}: PaymentsSectionProps) {
  const [gatewayMode, setGatewayMode] = useState<'test' | 'live' | 'unconfigured'>('unconfigured');

  useEffect(() => {
    let active = true;
    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((d: { mode?: 'test' | 'live' | 'unconfigured' }) => {
        if (active && d.mode) setGatewayMode(d.mode);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const verifiedTotal = payments
    .filter((p) => p.status === 'verified')
    .reduce((acc, p) => acc + p.amount, 0);

  const awaitingCount = payments.filter(
    (p) => p.status === 'pending_verification' || p.status === 'verification_submitted',
  ).length;

  return (
    <section className="py-8 pb-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Payments &amp; Verification History
          </h1>
          <p className="mt-1 text-sm sm:text-base text-slate-600">
            Razorpay server-verified online checkout, official static UPI QR ({BRAND_CONTACT.upiId}
            ), and Cash payment records.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToOrders}
          className="px-4 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          Pay or Submit UTR on an Order
        </button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Verified Payments Total</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-emerald-700 tabular-nums">
            {formatINR(verifiedTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Razorpay signature verified or Admin confirmed
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Awaiting Verification</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-blue-700 tabular-nums">
            {awaitingCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            UPI QR &amp; Cash references are never auto-marked paid
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Official UPI QR &amp; Gateway Mode</p>
          <p className="mt-1 text-xl font-extrabold font-mono text-slate-900 tabular-nums">
            {BRAND_CONTACT.upiId}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Razorpay Gateway:{' '}
            <strong className="text-slate-900">
              {gatewayMode === 'live'
                ? 'Live Mode'
                : gatewayMode === 'test'
                  ? 'Test Mode'
                  : 'Server Keys Pending'}
            </strong>
          </p>
        </div>
      </div>

      {/* Payment History Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="text-base font-bold text-slate-900">Payment History</h2>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {payments.length} record{payments.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-11 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : payments.length === 0 ? (
          <div className="p-10 text-center space-y-2.5">
            <p className="text-base font-semibold text-slate-900">
              No payment records submitted yet
            </p>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Open My Orders to scan the official {BRAND_CONTACT.upiId} UPI QR code, initiate
              Razorpay checkout, or log a Cash receipt reference.
            </p>
            <button
              type="button"
              onClick={onGoToOrders}
              className="mt-2 inline-flex items-center justify-center px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
            >
              Go to My Orders
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5 whitespace-nowrap">Order / Payment ID</th>
                  <th className="py-3 px-4">Project &amp; Customer</th>
                  <th className="py-3 px-4 whitespace-nowrap">Method</th>
                  <th className="py-3 px-4 whitespace-nowrap">Ref / Razorpay ID</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Amount (INR)</th>
                  <th className="py-3 px-4 whitespace-nowrap">Verification Status</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {payments.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <p className="font-mono text-xs font-semibold text-blue-700">
                        {record.orderCode}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">{record.id}</p>
                    </td>
                    <td className="py-3.5 px-4 max-w-[230px]">
                      <p className="text-slate-900 font-medium truncate">{record.projectName}</p>
                      <p className="text-xs text-slate-500 truncate">{record.customerName}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {PAYMENT_METHOD_DETAILS[record.paymentMethod].shortLabel}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-800 whitespace-nowrap">
                      <p>{record.referenceNumber}</p>
                      {record.razorpayOrderId && (
                        <p className="text-[10px] text-slate-500">{record.razorpayOrderId}</p>
                      )}
                      {record.screenshotLabel && (
                        <p className="text-[10px] text-blue-700">Proof: {record.screenshotLabel}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {record.amount > 0 ? formatINR(record.amount) : 'Custom'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusCell status={record.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(record.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Official Payment Options & Verification Policy */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-blue-700" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">
            Official Payment Modes &amp; Verification Policy
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(['razorpay', 'upi', 'cash'] as PaymentMethod[]).map((mode) => {
            const detail = PAYMENT_METHOD_DETAILS[mode];
            return (
              <div
                key={mode}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-slate-900">{detail.label}</h3>
                  <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4 leading-relaxed">
                    {detail.instructions.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
                <p className="text-[11px] font-medium text-amber-800 pt-3 border-t border-slate-100">
                  {detail.verificationNote}
                </p>
              </div>
            );
          })}
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <span>
            Need to share a payment screenshot or confirm UPI QR transfer to {BRAND_CONTACT.upiId}?
            Message our accounts desk directly on WhatsApp.
          </span>
          <a
            href={buildGeneralWhatsAppUrl(
              'Hello FIXBYTE INDIA, I need assistance with payment verification for my project.',
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
          >
            <span>WhatsApp Payment Desk ({BRAND_CONTACT.primaryPhone})</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
