import { CheckCircle2, ArrowRight, X } from 'lucide-react';
import { PAYMENT_METHOD_DETAILS } from '../data/catalog.ts';
import type { BookingOrder } from '../types/fixbyte.ts';
import { formatINR } from '../utils/pricing.ts';

interface OrderConfirmedOverlayProps {
  order: BookingOrder | null;
  onClose: () => void;
  onTrackOrder: () => void;
}

export function OrderConfirmedOverlay({
  order,
  onClose,
  onTrackOrder,
}: OrderConfirmedOverlayProps) {
  if (!order) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-confirmed-title"
      data-testid="order-confirmed-overlay"
      className="fixed inset-0 z-50 bg-emerald-600 text-white flex items-center justify-center p-6 overflow-y-auto"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close confirmation popup"
        className="absolute top-5 right-5 p-2.5 rounded-xl bg-emerald-700/80 hover:bg-emerald-800 text-white transition-colors cursor-pointer"
      >
        <X className="w-5 h-5" aria-hidden="true" />
      </button>

      <div className="max-w-lg w-full text-center space-y-6 py-6">
        <div className="mx-auto w-20 h-20 rounded-full bg-white text-emerald-700 flex items-center justify-center shadow-lg">
          <CheckCircle2 className="w-12 h-12" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-emerald-100">
            FIXBYTE INDIA · Verified Admin Acceptance
          </p>
          <h1
            id="order-confirmed-title"
            className="text-3xl sm:text-4xl font-extrabold tracking-tight"
          >
            ORDER CONFIRMED
          </h1>
          <p className="text-sm sm:text-base text-emerald-50 max-w-md mx-auto">
            Your project request has been reviewed and officially accepted by FIXBYTE INDIA.
          </p>
        </div>

        <div className="bg-white text-slate-900 rounded-2xl p-5 sm:p-6 text-left space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <span className="text-xs font-medium text-slate-500">Order ID</span>
            <span
              data-testid="confirmed-order-code"
              className="font-mono text-base font-extrabold text-emerald-700"
            >
              {order.orderCode}
            </span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Service</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{order.serviceName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Project Name</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{order.projectName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Estimated Amount</dt>
              <dd className="font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {order.isCustomQuote ? 'Custom Quote' : formatINR(order.estimatedTotal)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Payment Mode</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {PAYMENT_METHOD_DETAILS[order.paymentMethod].shortLabel}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onTrackOrder}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-emerald-800 text-sm font-bold hover:bg-emerald-50 transition-colors cursor-pointer"
          >
            <span>Track Project Progress</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl border border-emerald-300/70 text-white text-sm font-semibold hover:bg-emerald-700/60 transition-colors cursor-pointer"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
