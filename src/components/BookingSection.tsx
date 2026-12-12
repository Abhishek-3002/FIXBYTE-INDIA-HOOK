import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Info,
  MapPin,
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
import {
  checkBikanerCashEligibility,
  normalizeIndianPincode,
  validateBookingInput,
  type ValidationErrors,
} from '../utils/validation.ts';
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
    address: string;
    pincode: string;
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
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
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

  const cashEligibility = checkBikanerCashEligibility(address, pincode);
  const cashSelectable = cashEligibility.hasCompletePincode && cashEligibility.eligible;

  // Automatically switch to Online UPI whenever location/pincode is NOT eligible for Bikaner Cash
  useEffect(() => {
    if (!cashSelectable && paymentMethod === 'cash') {
      setPaymentMethod('upi');
    }
  }, [cashSelectable, paymentMethod]);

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

  const liveEstimatedAmount = activeWebsiteSelection
    ? activeWebsiteSelection.estimate.estimatedTotal
    : quotation.isCustomQuote
      ? 0
      : quotation.estimatedTotal;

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
        address,
        pincode,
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
        address: address.trim(),
        pincode: validation.normalizedPincode ?? normalizeIndianPincode(pincode),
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
          className="bg-white border border-emerald-200 rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-mono font-semibold text-emerald-700">
                Order ID: {createdOrder.orderCode} · Status: Order Received
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                ORDER SUBMITTED SUCCESSFULLY
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your project request has been logged with FIXBYTE INDIA. Track live updates inside{' '}
                <strong className="text-slate-900">My Projects</strong> or message our team directly
                on WhatsApp.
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
              <dt className="text-xs text-slate-500">Payment Mode &amp; Status</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {PAYMENT_METHOD_DETAILS[createdOrder.paymentMethod].shortLabel} · Pending
                Verification
              </dd>
            </div>
            {(createdOrder.address || createdOrder.pincode) && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Customer Location</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {[createdOrder.address, createdOrder.pincode].filter(Boolean).join(' — ')}
                </dd>
              </div>
            )}
          </dl>

          {createdOrder.paymentMethod === 'upi' && <UpiQrCard order={createdOrder} compact />}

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
              Track in My Projects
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
          Choose your FIXBYTE INDIA service, enter your address &amp; pincode to check Cash
          availability (Bikaner only) or pay online via UPI QR / UPI Number, and place your order.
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

          {/* Optional Complex Integrations */}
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

          {/* 5. Customer Location (Address & 6-Digit Pincode — Determines Bikaner Cash Availability) */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
              <span className="text-sm font-semibold text-slate-900">
                5. Your Address &amp; Pincode (Checks Cash Availability)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label
                  htmlFor="booking-address"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Full Address / City
                </label>
                <input
                  id="booking-address"
                  data-testid="booking-address-input"
                  type="text"
                  maxLength={300}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
                  }}
                  placeholder="e.g., Station Road, Bikaner, Rajasthan"
                  aria-invalid={Boolean(errors.address)}
                  className={`w-full h-11 px-3.5 rounded-xl border bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.address
                      ? 'border-rose-500 focus:ring-rose-100'
                      : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100'
                  }`}
                />
                {errors.address && (
                  <p className="text-xs text-rose-600 font-medium">{errors.address}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="booking-pincode"
                  className="block text-xs font-semibold text-slate-700"
                >
                  6-Digit Pincode
                </label>
                <input
                  id="booking-pincode"
                  data-testid="booking-pincode-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => {
                    const cleaned = normalizeIndianPincode(e.target.value);
                    setPincode(cleaned);
                    if (errors.pincode || errors.paymentMethod) {
                      setErrors((prev) => ({
                        ...prev,
                        pincode: undefined,
                        paymentMethod: undefined,
                      }));
                    }
                  }}
                  placeholder="e.g., 334001"
                  aria-invalid={Boolean(errors.pincode)}
                  className={`w-full h-11 px-3.5 rounded-xl border bg-white text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.pincode
                      ? 'border-rose-500 focus:ring-rose-100'
                      : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100'
                  }`}
                />
                {errors.pincode && (
                  <p className="text-xs text-rose-600 font-medium">{errors.pincode}</p>
                )}
              </div>
            </div>

            {/* Live Location Eligibility Banner */}
            <div
              data-testid="bikaner-cash-status-banner"
              className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                cashSelectable
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : cashEligibility.hasCompletePincode
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              {cashSelectable ? (
                <CheckCircle2
                  className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : (
                <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{cashEligibility.reason}</span>
            </div>
          </div>

          {/* 6. Payment Method (Online UPI QR/Number vs Bikaner-Only Cash) */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <span className="block text-sm font-semibold text-slate-900">
              6. Select Payment Method
            </span>
            <div
              role="radiogroup"
              aria-label="Select Payment Method"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {/* Option A: Online UPI (Always Available) */}
              <button
                type="button"
                role="radio"
                data-testid="payment-option-upi"
                aria-checked={paymentMethod === 'upi'}
                onClick={() => {
                  setPaymentMethod('upi');
                  if (errors.paymentMethod) {
                    setErrors((prev) => ({ ...prev, paymentMethod: undefined }));
                  }
                }}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  paymentMethod === 'upi'
                    ? 'border-blue-600 bg-blue-50/70 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">Online Payment (UPI)</span>
                  <span className="text-[11px] font-semibold text-emerald-700">All India</span>
                </span>
                <span className="block text-[11px] text-slate-600 mt-1">
                  UPI QR Code · {BRAND_CONTACT.upiId} · UPI No. {BRAND_CONTACT.upiNumber}
                </span>
              </button>

              {/* Option B: Cash Payment (Bikaner 334xxx Only) */}
              <button
                type="button"
                role="radio"
                data-testid="payment-option-cash"
                aria-checked={paymentMethod === 'cash'}
                aria-disabled={!cashSelectable}
                disabled={!cashSelectable}
                onClick={() => {
                  if (!cashSelectable) return;
                  setPaymentMethod('cash');
                  if (errors.paymentMethod) {
                    setErrors((prev) => ({ ...prev, paymentMethod: undefined }));
                  }
                }}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  !cashSelectable
                    ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                    : paymentMethod === 'cash'
                      ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 cursor-pointer'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 cursor-pointer'
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">Cash Payment</span>
                  <span
                    className={`text-[11px] font-semibold ${
                      cashSelectable ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {cashSelectable ? 'Available (Bikaner)' : 'Bikaner Only (334xxx)'}
                  </span>
                </span>
                <span className="block text-[11px] mt-1">
                  {cashSelectable
                    ? 'Pay in person at FIXBYTE INDIA Bikaner desk or authorized staff'
                    : 'Not available outside Bikaner — please pay online via UPI'}
                </span>
              </button>
            </div>

            {errors.paymentMethod && (
              <p className="text-xs text-rose-600 font-medium">{errors.paymentMethod}</p>
            )}

            {/* Show Official UPI QR Code + UPI Number immediately when Online UPI is selected */}
            {paymentMethod === 'upi' ? (
              <UpiQrCard amountInr={liveEstimatedAmount} orderCode="NEW-ORDER" compact />
            ) : (
              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-950">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>{paymentGuide.label}</span>
                </div>
                <ul className="space-y-1 text-xs text-emerald-900 list-disc pl-4">
                  {paymentGuide.instructions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* 7. Customer Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-1.5">
              <label
                htmlFor="booking-customer-name"
                className="block text-sm font-semibold text-slate-900"
              >
                7. Your Full Name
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
              data-testid="submit-order-btn"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Placing Order...' : 'Place Order Now'}
            </button>

            {!isSignedIn && (
              <p className="text-xs text-slate-500 text-center">
                Submitting in session mode. Sign in from the top-right Login / Register button to
                sync your orders across devices.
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
                quotation.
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
            <Clock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Cash payment is available in Bikaner (334xxx) only. All other locations pay online via
              UPI QR ({BRAND_CONTACT.upiId}) or UPI Number ({BRAND_CONTACT.upiNumber}).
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
