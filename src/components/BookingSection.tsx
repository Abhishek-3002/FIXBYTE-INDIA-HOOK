import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  ExternalLink,
  Globe,
  Info,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  BRAND_CONTACT,
  PAYMENT_METHOD_DETAILS,
  SEPARATE_QUOTE_ADDONS,
  STANDARD_FUNCTIONS,
  getFunctionById,
  getServiceById,
} from '../data/catalog.ts';
import type { WebsiteEstimateBreakdown } from '../data/websitePackages.ts';
import type {
  BookingOrder,
  CouponCode,
  PaymentMethod,
  PricingConfig,
  ServiceDefinition,
  ServiceId,
} from '../types/fixbyte.ts';
import { calculateQuotation, formatINR } from '../utils/pricing.ts';
import { validateBookingInput, type ValidationErrors } from '../utils/validation.ts';
import { buildOrderWhatsAppUrl, buildQuotationWhatsAppUrl } from '../utils/whatsapp.ts';
import { UpiQrCard } from './UpiQrCard.tsx';

export interface WebsiteOrderPreselection {
  estimate: WebsiteEstimateBreakdown;
  notes: string;
  featureLabels: string[];
}

interface BookingSectionProps {
  services: ServiceDefinition[];
  pricingConfig: PricingConfig;
  coupons: CouponCode[];
  appliedCouponCode: string;
  serviceId: ServiceId;
  selectedFunctionIds: string[];
  separateQuoteAddonIds: string[];
  websitePreselection: WebsiteOrderPreselection | null;
  defaultCustomerName: string;
  defaultMobile: string;
  isSignedIn: boolean;
  onChangeService: (serviceId: ServiceId) => void;
  onClearWebsitePreselection: () => void;
  onToggleFunction: (functionId: string) => void;
  onToggleSeparateAddon: (addonId: string) => void;
  onApplyCouponCode: (code: string) => void;
  onSubmitBooking: (payload: {
    serviceId: ServiceId;
    projectName: string;
    requirements: string;
    selectedFunctions: string[];
    separateQuoteAddons: string[];
    customerName: string;
    mobile: string;
    paymentMethod: PaymentMethod;
    couponCode: string;
    websiteOverrideEstimate?: WebsiteEstimateBreakdown;
  }) => Promise<BookingOrder>;
  onViewOrders: () => void;
}

export function BookingSection({
  services,
  pricingConfig,
  coupons,
  appliedCouponCode,
  serviceId,
  selectedFunctionIds,
  separateQuoteAddonIds,
  websitePreselection,
  defaultCustomerName,
  defaultMobile,
  isSignedIn,
  onChangeService,
  onClearWebsitePreselection,
  onToggleFunction,
  onToggleSeparateAddon,
  onApplyCouponCode,
  onSubmitBooking,
  onViewOrders,
}: BookingSectionProps) {
  const [projectName, setProjectName] = useState('');
  const [requirements, setRequirements] = useState('');
  const [customerName, setCustomerName] = useState(defaultCustomerName);
  const [mobile, setMobile] = useState(defaultMobile);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [couponInput, setCouponInput] = useState(appliedCouponCode);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<BookingOrder | null>(null);

  const enabledServices = services.filter((s) => s.enabled);
  const service = getServiceById(serviceId, enabledServices) ?? enabledServices[0];
  const activeWebsiteSelection =
    service.id === 'business_website' && websitePreselection ? websitePreselection : null;

  useEffect(() => {
    if (!activeWebsiteSelection) return;
    const est = activeWebsiteSelection.estimate;
    setProjectName((prev) =>
      prev.trim() ? prev : `${est.websiteType} Website (${est.packageName})`,
    );
    const lines = [
      `Website Package: ${est.packageName} (Base ${formatINR(est.packageBasePrice)})`,
      `Website Type: ${est.websiteType} · Pages: ${est.pageCount} (${est.includedPages} included${est.extraPagesCount > 0 ? `, ${est.extraPagesCount} extra` : ''})`,
      `Selected Features (${activeWebsiteSelection.featureLabels.length}): ${activeWebsiteSelection.featureLabels.join(', ')}`,
      ...(est.paidAddons.length > 0
        ? [
            `Optional Paid Add-ons: ${est.paidAddons.map((a) => `${a.label} (+${formatINR(a.price)})`).join(', ')}`,
          ]
        : []),
      ...(est.separateQuoteFeatures.length > 0
        ? [
            `Quoted Separately: ${est.separateQuoteFeatures.map((s) => s.label).join(', ')}`,
          ]
        : []),
      ...(activeWebsiteSelection.notes ? [`Customer Notes: ${activeWebsiteSelection.notes}`] : []),
    ];
    setRequirements(lines.join('\n'));
  }, [activeWebsiteSelection]);

  const activeCoupon =
    coupons.find(
      (c) => c.active && c.code.toUpperCase() === appliedCouponCode.trim().toUpperCase(),
    ) ?? null;

  const quotation = calculateQuotation(service.id, selectedFunctionIds, separateQuoteAddonIds, {
    pricingConfig,
    catalog: enabledServices,
    coupon: activeCoupon,
  });
  const paymentGuide = PAYMENT_METHOD_DETAILS[paymentMethod];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const validation = validateBookingInput(
      {
        serviceId: service.id,
        projectName,
        requirements,
        selectedFunctions: service.supportsFunctionCalculator ? selectedFunctionIds : [],
        customerName,
        mobile,
        paymentMethod,
      },
      service.supportsFunctionCalculator,
    );

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const order = await onSubmitBooking({
        serviceId: service.id,
        projectName: projectName.trim(),
        requirements: requirements.trim(),
        selectedFunctions: service.supportsFunctionCalculator ? selectedFunctionIds : [],
        separateQuoteAddons: separateQuoteAddonIds,
        customerName: customerName.trim(),
        mobile: validation.normalizedMobile ?? mobile.trim(),
        paymentMethod,
        couponCode: activeCoupon?.code ?? '',
        websiteOverrideEstimate: activeWebsiteSelection?.estimate,
      });
      setCreatedOrder(order);
    } catch (err) {
      console.error('Booking submission failed:', err);
      setSubmitError(
        'Could not save your order request right now. Please check your connection and try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    const orderWhatsappUrl = buildOrderWhatsAppUrl(createdOrder);
    return (
      <section className="py-8 max-w-3xl mx-auto">
        <div
          data-testid="order-request-received-card"
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-mono font-semibold text-blue-700">
                Order ID: {createdOrder.orderCode} · Status: Request Received
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                ORDER REQUEST RECEIVED
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your project request has been logged with FIXBYTE INDIA. Your order is{' '}
                <strong className="text-slate-900">not confirmed yet</strong>—you will receive the
                full-screen green <strong className="text-emerald-700">ORDER CONFIRMED</strong>{' '}
                notice once our Admin reviews and accepts your request.
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Service</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{createdOrder.serviceName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Project Name</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{createdOrder.projectName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Indicative Estimate</dt>
              <dd className="font-mono font-bold text-blue-700 tabular-nums mt-0.5">
                {createdOrder.estimatedTotal > 0
                  ? `${formatINR(createdOrder.estimatedTotal)}${createdOrder.isCustomQuote ? '+' : ''}`
                  : 'Custom Estimate'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Payment Mode &amp; Verification</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {PAYMENT_METHOD_DETAILS[createdOrder.paymentMethod].shortLabel} · Pending
                Verification
              </dd>
            </div>
          </dl>

          <UpiQrCard order={createdOrder} compact />

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href={orderWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              <span>Share Order on WhatsApp ({BRAND_CONTACT.primaryPhone})</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={onViewOrders}
              className="px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:border-blue-400 hover:text-blue-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              Track in My Orders
            </button>
            <button
              type="button"
              onClick={() => {
                setCreatedOrder(null);
                setProjectName('');
                setRequirements('');
              }}
              className="px-4 py-3 text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap cursor-pointer"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-8 pb-16 space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Submit a Service Order Request
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Choose from all {enabledServices.length} FIXBYTE INDIA services, review your indicative
          Indian Rupee estimate, and submit your request for Admin review.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6"
        >
          {submitError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          {/* 1. Service Select */}
          <div className="space-y-1.5">
            <label htmlFor="booking-service" className="block text-sm font-semibold text-slate-900">
              1. Select Service
            </label>
            <select
              id="booking-service"
              value={service.id}
              onChange={(e) => onChangeService(e.target.value as ServiceId)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            >
              <optgroup label="Core Services (Dynamic Estimator)">
                {enabledServices
                  .filter((s) => s.category === 'core')
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — Starting{' '}
                      {s.id === 'business_software'
                        ? formatINR(pricingConfig.softwareBasePrice)
                        : formatINR(pricingConfig.androidBasePrice)}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Additional Business & Creative Services">
                {enabledServices
                  .filter((s) => s.category === 'additional')
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {s.startingLabel}
                    </option>
                  ))}
              </optgroup>
            </select>
          </div>

          {/* 2. Project Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="booking-project-name"
              className="block text-sm font-semibold text-slate-900"
            >
              2. Project Name
            </label>
            <input
              id="booking-project-name"
              type="text"
              maxLength={120}
              value={projectName}
              onChange={(e) => {
                setProjectName(e.target.value);
                if (errors.projectName) setErrors((prev) => ({ ...prev, projectName: undefined }));
              }}
              placeholder="e.g., Shree Balaji Wholesale Billing Software or QuickFix Android App"
              aria-invalid={Boolean(errors.projectName)}
              className={`w-full h-11 px-3.5 rounded-xl border bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                errors.projectName
                  ? 'border-rose-500 focus:ring-rose-100'
                  : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100'
              }`}
            />
            {errors.projectName && (
              <p className="text-xs text-rose-600 font-medium">{errors.projectName}</p>
            )}
          </div>

          {/* 3. Describe Requirements */}
          <div className="space-y-1.5">
            <label
              htmlFor="booking-requirements"
              className="block text-sm font-semibold text-slate-900"
            >
              3. Describe Your Requirements
            </label>
            <textarea
              id="booking-requirements"
              rows={4}
              maxLength={2000}
              value={requirements}
              onChange={(e) => {
                setRequirements(e.target.value);
                if (errors.requirements)
                  setErrors((prev) => ({ ...prev, requirements: undefined }));
              }}
              placeholder="Share your business workflow, user roles, screens, or any custom requirements..."
              aria-invalid={Boolean(errors.requirements)}
              className={`w-full p-3.5 rounded-xl border bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                errors.requirements
                  ? 'border-rose-500 focus:ring-rose-100'
                  : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100'
              }`}
            />
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                {errors.requirements ? (
                  <span className="text-rose-600 font-medium">{errors.requirements}</span>
                ) : (
                  'Minimum 10 characters so our team can review accurately.'
                )}
              </span>
              <span className="font-mono tabular-nums">{requirements.length}/2000</span>
            </div>
          </div>

          {/* 4. Standard Functions (for Software & Android App) */}
          {service.supportsFunctionCalculator && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  4. Selected Standard Functions ({selectedFunctionIds.length})
                </span>
                <span className="text-xs text-slate-500">
                  First {pricingConfig.includedFunctionsLimit} included · +
                  {formatINR(pricingConfig.extraFunctionPrice)} each extra
                </span>
              </div>
              {errors.selectedFunctions && (
                <p className="text-xs text-rose-600 font-medium">{errors.selectedFunctions}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                {STANDARD_FUNCTIONS.map((fn) => {
                  const idx = selectedFunctionIds.indexOf(fn.id);
                  const checked = idx !== -1;
                  return (
                    <button
                      key={fn.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => {
                        onToggleFunction(fn.id);
                        if (errors.selectedFunctions) {
                          setErrors((prev) => ({ ...prev, selectedFunctions: undefined }));
                        }
                      }}
                      className={`text-left px-3 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        checked
                          ? 'border-blue-600 bg-blue-50/60 text-slate-900 font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-blue-700 border-blue-700 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                          aria-hidden="true"
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span className="truncate">{fn.label}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 shrink-0 tabular-nums">
                        {checked && idx >= pricingConfig.includedFunctionsLimit
                          ? `+${formatINR(pricingConfig.extraFunctionPrice)}`
                          : 'Std'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Separate Quotation Add-ons */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <span className="block text-sm font-semibold text-slate-900">
              Optional Complex Integrations (Quoted Separately)
            </span>
            <div className="flex flex-wrap gap-2">
              {SEPARATE_QUOTE_ADDONS.map((addon) => {
                const active = separateQuoteAddonIds.includes(addon.id);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    role="checkbox"
                    aria-checked={active}
                    onClick={() => onToggleSeparateAddon(addon.id)}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {addon.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Payment Option */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <span className="block text-sm font-semibold text-slate-900">
              5. Preferred Payment Option
            </span>
            <div
              role="radiogroup"
              aria-label="Preferred Payment Option"
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              {(['razorpay', 'upi', 'cash'] as PaymentMethod[]).map((mode) => {
                const selected = paymentMethod === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setPaymentMethod(mode)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-50/70 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="block text-sm font-bold">
                      {PAYMENT_METHOD_DETAILS[mode].shortLabel}
                    </span>
                    <span className="block text-[11px] text-slate-600 mt-0.5">
                      {mode === 'razorpay'
                        ? 'Cards / UPI / NetBanking'
                        : mode === 'upi'
                          ? BRAND_CONTACT.upiId
                          : 'Office / Authorized Staff'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>{paymentGuide.label}</span>
              </div>
              <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                {paymentGuide.instructions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="text-xs font-medium text-amber-800 pt-1">
                {paymentGuide.verificationNote}
              </p>
            </div>
          </div>

          {/* 6. Customer Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-1.5">
              <label
                htmlFor="booking-customer-name"
                className="block text-sm font-semibold text-slate-900"
              >
                6. Your Full Name
              </label>
              <input
                id="booking-customer-name"
                type="text"
                maxLength={80}
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (errors.customerName)
                    setErrors((prev) => ({ ...prev, customerName: undefined }));
                }}
                placeholder="e.g., Rajesh Sharma"
                aria-invalid={Boolean(errors.customerName)}
                className={`w-full h-11 px-3.5 rounded-xl border bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.customerName
                    ? 'border-rose-500 focus:ring-rose-100'
                    : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100'
                }`}
              />
              {errors.customerName && (
                <p className="text-xs text-rose-600 font-medium">{errors.customerName}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="booking-mobile"
                className="block text-sm font-semibold text-slate-900"
              >
                Mobile Number (10-digit India)
              </label>
              <input
                id="booking-mobile"
                type="tel"
                inputMode="numeric"
                maxLength={15}
                value={mobile}
                onChange={(e) => {
                  setMobile(e.target.value);
                  if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: undefined }));
                }}
                placeholder="e.g., 9876543210"
                aria-invalid={Boolean(errors.mobile)}
                className={`w-full h-11 px-3.5 rounded-xl border bg-white text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.mobile
                    ? 'border-rose-500 focus:ring-rose-100'
                    : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100'
                }`}
              />
              {errors.mobile && (
                <p className="text-xs text-rose-600 font-medium">{errors.mobile}</p>
              )}
            </div>
          </div>

          <div className="pt-2 space-y-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Submitting Order Request...' : 'Submit Order Request'}
            </button>

            {!isSignedIn && (
              <p className="text-xs text-slate-500 text-center">
                Submitting in session mode. Sign in with Google from My Orders to persist orders to
                Firestore across devices.
              </p>
            )}
          </div>
        </form>

        {/* Right 5 Cols: Official Estimate Summary */}
        <aside
          aria-label="Order Estimate Summary"
          className="lg:col-span-5 lg:sticky lg:top-20 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <div className="pb-4 border-b border-slate-100">
            <p className="text-xs font-medium text-blue-700">Indicative Estimate Summary</p>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">{service.name}</h2>
            <p className="text-xs text-slate-500 mt-0.5">Estimated delivery: {service.turnaround}</p>
          </div>

          {activeWebsiteSelection ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-blue-900">
                  <Globe className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                  <span>
                    {activeWebsiteSelection.estimate.packageName} ·{' '}
                    {activeWebsiteSelection.estimate.websiteType}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onClearWebsitePreselection}
                  className="text-[11px] font-semibold text-slate-600 hover:text-blue-700 underline cursor-pointer shrink-0"
                >
                  Clear
                </button>
              </div>
              <dl className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-600">
                    Package Base ({activeWebsiteSelection.estimate.includedPages} pages)
                  </dt>
                  <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(activeWebsiteSelection.estimate.packageBasePrice)}
                  </dd>
                </div>
                {activeWebsiteSelection.estimate.extraPagesCount > 0 && (
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-600">
                      Extra Pages ({activeWebsiteSelection.estimate.extraPagesCount} ×{' '}
                      {formatINR(activeWebsiteSelection.estimate.extraPageUnitPrice)})
                    </dt>
                    <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                      +{formatINR(activeWebsiteSelection.estimate.extraPagesTotal)}
                    </dd>
                  </div>
                )}
                {activeWebsiteSelection.estimate.paidAddons.map((addon) => (
                  <div key={addon.id} className="flex items-center justify-between gap-4 text-xs">
                    <dt className="text-slate-600">{addon.label}</dt>
                    <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                      +{formatINR(addon.price)}
                    </dd>
                  </div>
                ))}
                {activeWebsiteSelection.estimate.discountAmount > 0 && (
                  <div className="flex items-center justify-between gap-4 text-emerald-700 text-xs">
                    <dt className="font-medium">
                      Coupon ({activeWebsiteSelection.estimate.couponCode})
                    </dt>
                    <dd className="font-mono font-semibold tabular-nums">
                      -{formatINR(activeWebsiteSelection.estimate.discountAmount)}
                    </dd>
                  </div>
                )}
                <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between gap-4">
                  <dt className="font-bold text-slate-900">
                    {activeWebsiteSelection.estimate.requiresFinalQuote
                      ? 'Starting Estimate'
                      : 'Estimated Total'}
                  </dt>
                  <dd
                    data-testid="booking-website-total"
                    className="text-2xl font-extrabold font-mono text-blue-700 tabular-nums"
                  >
                    {formatINR(activeWebsiteSelection.estimate.estimatedTotal)}
                    {activeWebsiteSelection.estimate.requiresFinalQuote ? '+' : ''}
                  </dd>
                </div>
              </dl>
            </div>
          ) : !quotation.isCustomQuote ? (
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-600">
                  Base Estimate (includes {quotation.includedFunctionsLimit} functions)
                </dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatINR(quotation.basePrice)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-600">
                  Extra Functions ({quotation.extraFunctionsCount} ×{' '}
                  {formatINR(quotation.extraFunctionUnitPrice)})
                </dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatINR(quotation.extraFunctionsTotal)}
                </dd>
              </div>
              {quotation.discountAmount > 0 && (
                <div className="flex items-center justify-between gap-4 text-emerald-700">
                  <dt className="font-medium">Coupon ({quotation.couponCode})</dt>
                  <dd className="font-mono font-semibold tabular-nums">
                    -{formatINR(quotation.discountAmount)}
                  </dd>
                </div>
              )}
              <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between gap-4">
                <dt className="font-bold text-slate-900">Estimated Total</dt>
                <dd className="text-2xl font-extrabold font-mono text-blue-700 tabular-nums">
                  {formatINR(quotation.estimatedTotal)}
                </dd>
              </div>
            </dl>
          ) : (
            <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 space-y-1">
              <p className="text-sm font-bold text-slate-900">Custom Estimate Service</p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Submit your requirements and FIXBYTE INDIA will review and share an itemized INR
                quotation before confirming your order.
              </p>
            </div>
          )}

          {!quotation.isCustomQuote && (
            <div className="flex gap-2">
              <input
                type="text"
                aria-label="Coupon code"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Coupon (e.g. FIXBYTE10)"
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 font-mono text-xs uppercase"
              />
              <button
                type="button"
                onClick={() => onApplyCouponCode(couponInput.trim().toUpperCase())}
                className="px-3 h-9 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 hover:text-blue-700 cursor-pointer"
              >
                Apply
              </button>
            </div>
          )}

          {quotation.selectedFunctionIds.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-700">
                Functions ({quotation.selectedFunctionIds.length})
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                {quotation.selectedFunctionIds
                  .map((id) => getFunctionById(id)?.label)
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
            <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Estimates are indicative, not final quotations. Orders are confirmed only after
              FIXBYTE INDIA Admin review &amp; acceptance.
            </span>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <a
              href={buildQuotationWhatsAppUrl({
                quotation,
                projectName,
                requirements,
                customerName,
                mobile,
                paymentMethod,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:border-blue-400 hover:text-blue-700 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>Discuss Estimate on WhatsApp</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>

            <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                <span className="font-mono tabular-nums">{BRAND_CONTACT.primaryPhone}</span>
              </span>
              <span className="font-mono tabular-nums">Alt: {BRAND_CONTACT.alternatePhone}</span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
