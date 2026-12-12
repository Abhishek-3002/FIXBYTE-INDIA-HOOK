import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileText,
  Gift,
  LogIn,
  LogOut,
  MessageSquarePlus,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import {
  BRAND_CONTACT,
  PAYMENT_METHOD_DETAILS,
  PAYMENT_STATUS_META,
  PROJECT_STATUS_STEPS,
  SEPARATE_QUOTE_ADDONS,
  getFunctionById,
  getStatusLabel,
} from '../data/catalog.ts';
import type {
  BookingOrder,
  PaymentStatus,
  ProjectStatus,
} from '../types/fixbyte.ts';
import { formatINR } from '../utils/pricing.ts';
import { validatePaymentReference } from '../utils/validation.ts';
import { buildOrderWhatsAppUrl } from '../utils/whatsapp.ts';
import { UpiQrCard } from './UpiQrCard.tsx';

interface OrdersSectionProps {
  orders: BookingOrder[];
  loading: boolean;
  userEmail: string | null;
  userDisplayName: string | null;
  isAdmin: boolean;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onBookNew: () => void;
  onOpenMaya: () => void;
  onSubmitPaymentReference: (
    order: BookingOrder,
    referenceNumber: string,
    notes: string,
    screenshotLabel?: string,
  ) => Promise<void>;
  onAddRevisionRequest: (orderId: string, message: string) => void;
  onAddReview: (payload: {
    customerName: string;
    serviceName: string;
    rating: number;
    comment: string;
  }) => void;
}

type OrderFilter = 'all' | 'active' | 'completed';

const LINEAR_LIFECYCLE_KEYS: ProjectStatus[] = [
  'request_received',
  'under_review',
  'confirmed',
  'advance_pending',
  'work_started',
  'in_progress',
  'review',
  'revision',
  'completed',
  'delivered',
];

function PaymentStatusIndicator({ status }: { status: PaymentStatus }) {
  const meta = PAYMENT_STATUS_META[status];
  const colorClass =
    meta.tone === 'emerald'
      ? 'text-emerald-700'
      : meta.tone === 'blue'
        ? 'text-blue-700'
        : meta.tone === 'rose'
          ? 'text-rose-700'
          : 'text-amber-700';

  const Icon =
    meta.tone === 'emerald'
      ? ShieldCheck
      : meta.tone === 'rose'
        ? ShieldAlert
        : Clock;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${colorClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function OrdersSection({
  orders,
  loading,
  userEmail,
  userDisplayName,
  isAdmin,
  authBusy,
  onSignIn,
  onSignOut,
  onBookNew,
  onOpenMaya,
  onSubmitPaymentReference,
  onAddRevisionRequest,
  onAddReview,
}: OrdersSectionProps) {
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(orders[0]?.id ?? null);
  const [referenceInputs, setReferenceInputs] = useState<Record<string, string>>({});
  const [referenceNotes, setReferenceNotes] = useState<Record<string, string>>({});
  const [screenshotInputs, setScreenshotInputs] = useState<Record<string, string>>({});
  const [referenceErrors, setReferenceErrors] = useState<Record<string, string>>({});
  const [submittingOrderId, setSubmittingOrderId] = useState<string | null>(null);
  const [revisionInputs, setRevisionInputs] = useState<Record<string, string>>({});
  const [invoiceOrder, setInvoiceOrder] = useState<BookingOrder | null>(null);
  const [reviewOrder, setReviewOrder] = useState<BookingOrder | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewThanks, setReviewThanks] = useState(false);

  const referralCode = userEmail
    ? `FB-${userEmail.slice(0, 4).toUpperCase().replace(/[^A-Z0-9]/g, 'X')}26`
    : 'FIXBYTE10';

  const filteredOrders = orders.filter((order) => {
    if (filter === 'active') {
      return !['delivered', 'cancelled', 'refunded'].includes(order.projectStatus);
    }
    if (filter === 'completed') {
      return ['completed', 'delivered', 'cancelled', 'refunded'].includes(order.projectStatus);
    }
    return true;
  });

  const handleReferenceSubmit = async (e: React.FormEvent, order: BookingOrder) => {
    e.preventDefault();
    const rawRef = referenceInputs[order.id] ?? '';
    const check = validatePaymentReference(rawRef);
    if (!check.valid) {
      setReferenceErrors((prev) => ({
        ...prev,
        [order.id]: check.error ?? 'Invalid payment reference.',
      }));
      return;
    }

    setReferenceErrors((prev) => ({ ...prev, [order.id]: '' }));
    setSubmittingOrderId(order.id);
    try {
      await onSubmitPaymentReference(
        order,
        check.cleaned,
        referenceNotes[order.id]?.trim() ||
          `Submitted ${PAYMENT_METHOD_DETAILS[order.paymentMethod].shortLabel} reference for manual admin verification.`,
        screenshotInputs[order.id]?.trim() || undefined,
      );
      setReferenceInputs((prev) => ({ ...prev, [order.id]: '' }));
      setReferenceNotes((prev) => ({ ...prev, [order.id]: '' }));
      setScreenshotInputs((prev) => ({ ...prev, [order.id]: '' }));
    } catch (err) {
      console.error('Failed to submit reference:', err);
      setReferenceErrors((prev) => ({
        ...prev,
        [order.id]: 'Could not submit payment reference right now. Please try again.',
      }));
    } finally {
      setSubmittingOrderId(null);
    }
  };

  return (
    <section className="py-8 pb-16 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            My Projects &amp; Order Tracking
          </h1>
          <p className="mt-1 text-sm sm:text-base text-slate-600">
            Track 12-stage project progress, pay online via official UPI QR ({BRAND_CONTACT.upiId})
            or UPI Number ({BRAND_CONTACT.upiNumber}), submit UTR references, request revisions, and
            download invoices.
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-3 shrink-0">
          {userEmail ? (
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 truncate">
                  {userDisplayName || userEmail}
                </p>
                <p className="text-slate-500 truncate">
                  {isAdmin ? 'Verified Admin Account' : 'Cloud Sync Active'}
                </p>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-700 font-medium whitespace-nowrap cursor-pointer"
              >
                Account
              </button>
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:text-slate-900 hover:border-slate-300 font-medium whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="open-auth-modal-btn"
              onClick={onSignIn}
              disabled={authBusy}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 text-xs font-semibold hover:bg-blue-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{authBusy ? 'Signing In...' : 'Sign In / Register'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onBookNew}
            className="px-4 py-2.5 rounded-xl bg-blue-700 text-white text-xs sm:text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            New Order Request
          </button>
        </div>
      </div>

      {/* Customer Referral & Admin Shortcut Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <Gift className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-bold text-slate-900">Your Referral &amp; Offer Code</p>
              <p className="text-slate-600 truncate">
                Share with a business owner for 10% off eligible software or app estimates.
              </p>
            </div>
          </div>
          <code className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 font-mono font-bold text-blue-700 shrink-0">
            {referralCode}
          </code>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-4 text-xs">
          <div className="min-w-0">
            <p className="font-bold text-slate-900">Order Review &amp; Assistance</p>
            <p className="text-slate-600">
              New requests show Request Received until reviewed and confirmed by FIXBYTE INDIA.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMaya}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-800 font-semibold hover:border-blue-400 hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ask Maya Help
          </button>
        </div>
      </div>

      {/* Segmented Filter Controls */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div
          role="tablist"
          aria-label="Filter orders by status"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit"
        >
          {(
            [
              { id: 'all', label: `All Orders (${orders.length})` },
              {
                id: 'active',
                label: `Active (${orders.filter((o) => !['delivered', 'cancelled', 'refunded'].includes(o.projectStatus)).length})`,
              },
              {
                id: 'completed',
                label: `Closed (${orders.filter((o) => ['completed', 'delivered', 'cancelled', 'refunded'].includes(o.projectStatus)).length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((skeleton) => (
            <div
              key={skeleton}
              className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <h2 className="text-lg font-bold text-slate-900">No orders in this view yet</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Configure your software, Android app, or creative service to submit your first order
            request.
          </p>
          <button
            type="button"
            onClick={onBookNew}
            className="mt-2 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors cursor-pointer"
          >
            Create Your First Order Request
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order) => {
            const isExpanded = expandedOrderId === order.id;
            const isCancelledOrRefunded =
              order.projectStatus === 'cancelled' || order.projectStatus === 'refunded';
            const linearStepIdx = LINEAR_LIFECYCLE_KEYS.indexOf(order.projectStatus);
            const canSubmitRef =
              !isCancelledOrRefunded &&
              order.paymentStatus !== 'verified' &&
              order.paymentStatus !== 'verification_submitted';

            return (
              <article
                key={order.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                {/* Order Summary Row */}
                <div className="p-5 sm:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-blue-700">
                          {order.orderCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{order.serviceName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {new Date(order.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                        {order.projectName}
                      </h2>
                    </div>

                    <div className="sm:text-right space-y-1 shrink-0">
                      <p className="text-xl font-extrabold font-mono text-slate-900 tabular-nums">
                        {order.estimatedTotal > 0
                          ? `${formatINR(order.estimatedTotal)}${order.isCustomQuote ? '+' : ''}`
                          : 'Custom Quote'}
                      </p>
                      <PaymentStatusIndicator status={order.paymentStatus} />
                    </div>
                  </div>

                  {/* 12-Status Lifecycle Progress */}
                  <div className="pt-2 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <p className="font-semibold text-slate-700">
                        Order Status:{' '}
                        <span
                          className={
                            isCancelledOrRefunded
                              ? 'text-rose-700'
                              : order.projectStatus === 'confirmed' ||
                                  order.projectStatus === 'delivered'
                                ? 'text-emerald-700'
                                : 'text-blue-700'
                          }
                        >
                          {getStatusLabel(order.projectStatus)}
                        </span>
                      </p>
                      <span className="text-[11px] text-slate-500">
                        {PROJECT_STATUS_STEPS.find((s) => s.key === order.projectStatus)
                          ?.description ?? ''}
                      </span>
                    </div>

                    {isCancelledOrRefunded ? (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
                        Order status is currently {getStatusLabel(order.projectStatus)}. Contact{' '}
                        {BRAND_CONTACT.primaryPhone} for any assistance.
                      </div>
                    ) : (
                      <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {LINEAR_LIFECYCLE_KEYS.map((stepKey, index) => {
                          const completed = index < linearStepIdx;
                          const active = index === linearStepIdx;
                          return (
                            <li
                              key={stepKey}
                              className={`px-2.5 py-2 rounded-lg border text-[11px] ${
                                active
                                  ? 'border-blue-600 bg-blue-50/70 text-blue-900 font-semibold'
                                  : completed
                                    ? 'border-slate-200 bg-slate-50 text-slate-800'
                                    : 'border-slate-100 bg-white text-slate-400'
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono shrink-0 ${
                                    completed || active
                                      ? 'bg-blue-700 text-white'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {completed ? (
                                    <Check className="w-2.5 h-2.5" aria-hidden="true" />
                                  ) : (
                                    index + 1
                                  )}
                                </span>
                                <span className="truncate">{getStatusLabel(stepKey)}</span>
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span>
                        Payment Mode:{' '}
                        <strong className="text-slate-900">
                          {PAYMENT_METHOD_DETAILS[order.paymentMethod].shortLabel}
                        </strong>
                      </span>
                      {order.paymentReference && (
                        <span>
                          Ref:{' '}
                          <strong className="font-mono text-slate-900">
                            {order.paymentReference}
                          </strong>
                        </span>
                      )}
                      <span>
                        Customer: <strong className="text-slate-900">{order.customerName}</strong>
                      </span>
                      {(order.address || order.pincode) && (
                        <span>
                          Location:{' '}
                          <strong className="text-slate-900">
                            {[order.address, order.pincode].filter(Boolean).join(' — ')}
                          </strong>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(order)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-blue-700 cursor-pointer whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Invoice / Receipt</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setReviewOrder(order);
                          setReviewThanks(false);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-blue-700 cursor-pointer whitespace-nowrap"
                      >
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Review</span>
                      </button>

                      <a
                        href={buildOrderWhatsAppUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
                      >
                        <span>WhatsApp</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>

                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:text-slate-900 whitespace-nowrap cursor-pointer"
                      >
                        <span>{isExpanded ? 'Hide Details' : 'Pay & Details'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Details, Online UPI QR, & Revisions */}
                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/70 p-5 sm:p-6 space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Left Column: Scope & Revision Requests */}
                      <div className="space-y-5">
                        <div>
                          <h3 className="text-xs font-semibold text-slate-900">
                            Project Requirements
                          </h3>
                          <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                            {order.requirements}
                          </p>
                        </div>

                        {order.selectedFunctions.length > 0 && (
                          <div>
                            <h3 className="text-xs font-semibold text-slate-900">
                              Selected Standard Functions ({order.selectedFunctions.length})
                            </h3>
                            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                              {order.selectedFunctions
                                .map((id) => getFunctionById(id)?.label ?? id)
                                .join(' · ')}
                            </p>
                          </div>
                        )}

                        {order.separateQuoteAddons.length > 0 && (
                          <div>
                            <h3 className="text-xs font-semibold text-slate-900">
                              Separate Quotation Add-ons
                            </h3>
                            <p className="mt-1 text-xs text-slate-600">
                              {order.separateQuoteAddons
                                .map(
                                  (id) =>
                                    SEPARATE_QUOTE_ADDONS.find((a) => a.id === id)?.label ?? id,
                                )
                                .join(' · ')}
                            </p>
                          </div>
                        )}

                        {/* Revision Requests */}
                        <div className="pt-4 border-t border-slate-200 space-y-3">
                          <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                            <MessageSquarePlus
                              className="w-3.5 h-3.5 text-blue-700"
                              aria-hidden="true"
                            />
                            <span>Revision Requests ({order.revisions?.length ?? 0})</span>
                          </h3>
                          {order.revisions && order.revisions.length > 0 && (
                            <ul className="space-y-2">
                              {order.revisions.map((rev) => (
                                <li
                                  key={rev.id}
                                  className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 flex items-center justify-between gap-2"
                                >
                                  <span>{rev.message}</span>
                                  <span className="font-mono text-[10px] uppercase text-blue-700 shrink-0">
                                    {rev.status}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={revisionInputs[order.id] ?? ''}
                              onChange={(e) =>
                                setRevisionInputs((p) => ({ ...p, [order.id]: e.target.value }))
                              }
                              placeholder="Request a refinement or screen adjustment..."
                              className="flex-1 h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const msg = (revisionInputs[order.id] ?? '').trim();
                                if (msg.length < 4) return;
                                onAddRevisionRequest(order.id, msg);
                                setRevisionInputs((p) => ({ ...p, [order.id]: '' }));
                              }}
                              className="px-3 h-9 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700 cursor-pointer whitespace-nowrap"
                            >
                              Add Note
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Right Column: Official UPI QR / UPI Number & Manual UTR Verification */}
                      <div className="space-y-5 lg:border-l lg:border-slate-200 lg:pl-6">
                        <UpiQrCard order={order} compact />

                        {canSubmitRef && (
                          <form
                            onSubmit={(e) => handleReferenceSubmit(e, order)}
                            className="pt-4 border-t border-slate-200 space-y-3"
                          >
                            <div>
                              <h3 className="text-xs font-semibold text-slate-900">
                                Submit UPI UTR / Cash Receipt Reference
                              </h3>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Submitted references and screenshots remain unverified until
                                manually confirmed by FIXBYTE INDIA Admin.
                              </p>
                            </div>

                            <div className="space-y-2">
                              <input
                                aria-label={`UTR or receipt reference for ${order.orderCode}`}
                                type="text"
                                maxLength={64}
                                value={referenceInputs[order.id] ?? ''}
                                onChange={(e) => {
                                  setReferenceInputs((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.value,
                                  }));
                                  if (referenceErrors[order.id]) {
                                    setReferenceErrors((prev) => ({ ...prev, [order.id]: '' }));
                                  }
                                }}
                                placeholder="12-digit UTR / UPI Ref / Cash Slip No."
                                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-600"
                              />
                              <input
                                aria-label="Optional payment screenshot filename"
                                type="text"
                                maxLength={120}
                                value={screenshotInputs[order.id] ?? ''}
                                onChange={(e) =>
                                  setScreenshotInputs((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                placeholder="Optional receipt screenshot filename (e.g., gpay_receipt.png)"
                                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                              />
                              <input
                                aria-label="Optional payment note"
                                type="text"
                                maxLength={200}
                                value={referenceNotes[order.id] ?? ''}
                                onChange={(e) =>
                                  setReferenceNotes((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                placeholder="Optional note (e.g., Paid via PhonePe to 8000540156@YBL)"
                                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                              />
                            </div>

                            {referenceErrors[order.id] && (
                              <p className="text-xs text-rose-600 font-medium flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>{referenceErrors[order.id]}</span>
                              </p>
                            )}

                            <button
                              type="submit"
                              disabled={submittingOrderId === order.id}
                              className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
                            >
                              {submittingOrderId === order.id
                                ? 'Submitting Reference...'
                                : 'Submit for Manual Verification'}
                            </button>
                          </form>
                        )}

                        {order.paymentStatus === 'verification_submitted' && (
                          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 flex items-start gap-2">
                            <Clock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>
                              Reference{' '}
                              <strong className="font-mono">{order.paymentReference}</strong>{' '}
                              submitted and awaiting manual confirmation by FIXBYTE INDIA Admin.
                            </span>
                          </div>
                        )}

                        {order.paymentStatus === 'verified' && (
                          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
                            <CheckCircle2
                              className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>
                              Payment verified by FIXBYTE INDIA Admin
                              {order.paymentReference ? ` (Ref: ${order.paymentReference})` : ''}.
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Printable Invoice / Proforma Receipt Modal */}
      {invoiceOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-mono font-bold text-blue-700">FIXBYTE INDIA</p>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {invoiceOrder.paymentStatus === 'verified'
                    ? 'VERIFIED PAYMENT RECEIPT'
                    : 'PROFORMA ESTIMATE (UNVERIFIED)'}
                </h2>
                <p className="text-xs text-slate-500 font-mono">
                  Order ID: {invoiceOrder.orderCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                aria-label="Close invoice"
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Customer</dt>
                <dd className="font-semibold text-slate-900">
                  {invoiceOrder.customerName} ({invoiceOrder.mobile})
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Service</dt>
                <dd className="font-semibold text-slate-900">{invoiceOrder.serviceName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Project</dt>
                <dd className="font-semibold text-slate-900">{invoiceOrder.projectName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Payment Method</dt>
                <dd className="font-semibold text-slate-900">
                  {PAYMENT_METHOD_DETAILS[invoiceOrder.paymentMethod].shortLabel}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Payment Status</dt>
                <dd className="font-bold text-slate-900">
                  {PAYMENT_STATUS_META[invoiceOrder.paymentStatus].label}
                </dd>
              </div>
              {invoiceOrder.paymentReference && (
                <div className="flex justify-between">
                  <dt className="text-slate-500">Transaction Reference</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {invoiceOrder.paymentReference}
                  </dd>
                </div>
              )}
              <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
                <dt className="text-sm font-bold text-slate-900">Total Amount (INR)</dt>
                <dd className="text-xl font-extrabold font-mono text-blue-700 tabular-nums">
                  {invoiceOrder.isCustomQuote
                    ? 'Custom Quote'
                    : formatINR(invoiceOrder.estimatedTotal)}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print / Save PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Review Modal */}
      {reviewOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Rate Your FIXBYTE INDIA Experience
              </h2>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                aria-label="Close review modal"
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {reviewThanks ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                Thank you for sharing genuine feedback! Your review has been sent to FIXBYTE INDIA
                Admin for approval before appearing on our Home Dashboard.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (reviewComment.trim().length < 8) return;
                  onAddReview({
                    customerName: reviewOrder.customerName,
                    serviceName: reviewOrder.serviceName,
                    rating: reviewRating,
                    comment: reviewComment.trim(),
                  });
                  setReviewComment('');
                  setReviewThanks(true);
                }}
                className="space-y-3"
              >
                <p className="text-xs text-slate-600">
                  Order {reviewOrder.orderCode} · {reviewOrder.serviceName}
                </p>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className={`p-1 cursor-pointer ${
                        star <= reviewRating ? 'text-amber-500' : 'text-slate-300'
                      }`}
                    >
                      <Star className="w-5 h-5 fill-current" aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share how your project delivery and support went..."
                  className="w-full p-3 rounded-xl border border-slate-300 text-xs text-slate-900"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
                >
                  Publish Review
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
