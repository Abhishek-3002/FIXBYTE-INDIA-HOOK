import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  Globe,
  Info,
  Layers,
  Monitor,
  Smartphone,
  Sparkles,
  Star,
  Tag,
} from 'lucide-react';
import {
  BRAND_CONTACT,
  HERO_IMAGE_PATH,
  SEPARATE_QUOTE_ADDONS,
  STANDARD_FUNCTIONS,
  getFunctionById,
} from '../data/catalog.ts';
import type {
  WebsiteEstimateBreakdown,
  WebsiteFeatureOption,
  WebsitePackage,
} from '../data/websitePackages.ts';
import type {
  CoreServiceId,
  CouponCode,
  CustomerReview,
  PricingConfig,
  QuotationBreakdown,
  ServiceDefinition,
  ServiceId,
} from '../types/fixbyte.ts';
import { formatINR } from '../utils/pricing.ts';
import { buildGeneralWhatsAppUrl, buildQuotationWhatsAppUrl } from '../utils/whatsapp.ts';
import { WebsiteBuilderSection } from './WebsiteBuilderSection.tsx';

interface PricingCalculatorSectionProps {
  services: ServiceDefinition[];
  pricingConfig: PricingConfig;
  websitePackages: WebsitePackage[];
  websiteFeatures: WebsiteFeatureOption[];
  coupons: CouponCode[];
  appliedCouponCode: string;
  reviews: CustomerReview[];
  selectedServiceId: CoreServiceId;
  selectedFunctionIds: string[];
  separateQuoteAddonIds: string[];
  quotation: QuotationBreakdown;
  onSelectCoreService: (serviceId: CoreServiceId) => void;
  onToggleFunction: (functionId: string) => void;
  onSetFunctionsAndAddons: (functionIds: string[], addonIds: string[]) => void;
  onResetFunctions: () => void;
  onToggleSeparateAddon: (addonId: string) => void;
  onApplyCouponCode: (code: string) => void;
  onProceedToBooking: (serviceId?: ServiceId) => void;
  onProceedWithWebsiteOrder: (payload: {
    estimate: WebsiteEstimateBreakdown;
    notes: string;
    featureLabels: string[];
  }) => void;
  onOpenMaya: () => void;
}

type FunctionCategoryFilter = 'All' | 'Core' | 'Operations' | 'Customer' | 'Reporting';

const CATEGORY_FILTERS: FunctionCategoryFilter[] = [
  'All',
  'Core',
  'Operations',
  'Customer',
  'Reporting',
];

export function PricingCalculatorSection({
  services,
  pricingConfig,
  websitePackages,
  websiteFeatures,
  coupons,
  appliedCouponCode,
  reviews,
  selectedServiceId,
  selectedFunctionIds,
  separateQuoteAddonIds,
  quotation,
  onSelectCoreService,
  onToggleFunction,
  onSetFunctionsAndAddons,
  onResetFunctions,
  onToggleSeparateAddon,
  onApplyCouponCode,
  onProceedToBooking,
  onProceedWithWebsiteOrder,
  onOpenMaya,
}: PricingCalculatorSectionProps) {
  const [categoryFilter, setCategoryFilter] = useState<FunctionCategoryFilter>('All');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedServiceImages, setFailedServiceImages] = useState<Record<string, boolean>>({});
  const [couponInput, setCouponInput] = useState(appliedCouponCode);
  const [couponFeedback, setCouponFeedback] = useState('');

  // AI Software/Android Scope Recommender state
  const [aiAppIdea, setAiAppIdea] = useState('');
  const [aiAppLoading, setAiAppLoading] = useState(false);
  const [aiAppError, setAiAppError] = useState('');
  const [aiAppRationale, setAiAppRationale] = useState('');

  const enabledServices = services.filter((s) => s.enabled);
  const coreServices = enabledServices.filter((s) => s.category === 'core');
  const additionalServices = enabledServices.filter((s) => s.category === 'additional');
  const lowestWebsitePrice = Math.min(...websitePackages.map((p) => p.startingPrice));

  const visibleFunctions =
    categoryFilter === 'All'
      ? STANDARD_FUNCTIONS
      : STANDARD_FUNCTIONS.filter((fn) => fn.category === categoryFilter);

  const whatsappQuoteUrl = buildQuotationWhatsAppUrl({ quotation });

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToCalculator = () => scrollToSection('price-calculator');

  const handleAiRecommendSoftware = async () => {
    const idea = aiAppIdea.trim();
    if (idea.length < 8) {
      setAiAppError('Describe your software or Android app requirement in at least 8 characters.');
      return;
    }
    setAiAppError('');
    setAiAppRationale('');
    setAiAppLoading(true);
    try {
      const res = await fetch('/api/ai/recommend-scope', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessIdea: idea,
          targetTrack: selectedServiceId === 'android_app' ? 'android' : 'software',
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        recommendation?: {
          serviceId?: CoreServiceId;
          functionIds?: string[];
          addonIds?: string[];
          rationale?: string;
        };
      };
      if (!res.ok || !data.recommendation) {
        setAiAppError(
          data.error ||
            'AI Scope Recommender needs OPENAI_API_KEY (or GEMINI_API_KEY) configured in Settings > Secrets. You can select functions manually below.',
        );
        return;
      }
      const rec = data.recommendation;
      if (rec.serviceId === 'business_software' || rec.serviceId === 'android_app') {
        onSelectCoreService(rec.serviceId);
      }
      const validFns = Array.isArray(rec.functionIds)
        ? rec.functionIds.filter((id) => STANDARD_FUNCTIONS.some((f) => f.id === id))
        : [];
      const validAddons = Array.isArray(rec.addonIds)
        ? rec.addonIds.filter((id) => SEPARATE_QUOTE_ADDONS.some((a) => a.id === id))
        : [];
      if (validFns.length > 0) {
        onSetFunctionsAndAddons(validFns, validAddons);
      }
      if (rec.rationale) {
        setAiAppRationale(rec.rationale);
      }
    } catch {
      setAiAppError('Network error while contacting AI Scope Recommender.');
    } finally {
      setAiAppLoading(false);
    }
  };

  const handleApplyCoupon = () => {
    const cleaned = couponInput.trim().toUpperCase();
    if (!cleaned) {
      onApplyCouponCode('');
      setCouponFeedback('');
      return;
    }
    const found = coupons.find((c) => c.active && c.code.toUpperCase() === cleaned);
    if (!found) {
      setCouponFeedback('Coupon not found or inactive. Try FIXBYTE10 or STARTUP500.');
      return;
    }
    onApplyCouponCode(found.code);
    setCouponFeedback(`Applied ${found.code}: ${found.description}`);
  };

  return (
    <div className="space-y-14 pb-16">
      {/* Hero Section: Balanced 2-Column Split */}
      <section className="pt-6 md:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 lg:p-10">
            <div className="space-y-5">
              <p className="text-sm font-medium text-blue-700">
                FIXBYTE INDIA · Official Pricing, Booking &amp; Order Portal
              </p>
              <h1
                className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-slate-900 leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Transparent pricing for business software and Android apps.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Explore all {enabledServices.length} FIXBYTE INDIA services, configure standard
                functions for an instant Indian Rupee estimate, and track orders from request to
                verified delivery.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-4 gap-y-1.5 pt-1 text-sm text-slate-600">
                <span>
                  Websites from{' '}
                  <strong className="font-mono font-semibold text-blue-700 tabular-nums">
                    {formatINR(lowestWebsitePrice)}
                  </strong>
                </span>
                <span aria-hidden="true" className="hidden sm:inline text-slate-300">
                  ·
                </span>
                <span>
                  Android Apps from{' '}
                  <strong className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(pricingConfig.androidBasePrice)}
                  </strong>
                </span>
                <span aria-hidden="true" className="hidden sm:inline text-slate-300">
                  ·
                </span>
                <span>
                  Software from{' '}
                  <strong className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(pricingConfig.softwareBasePrice)}
                  </strong>
                </span>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('website-builder')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Website Builder ({formatINR(lowestWebsitePrice)})</span>
              </button>
              <button
                type="button"
                onClick={scrollToCalculator}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:border-blue-400 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Software &amp; App Calculator</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
              <a
                href={buildGeneralWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm font-semibold hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <span>WhatsApp {BRAND_CONTACT.primaryPhone}</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[260px] lg:min-h-[380px] relative">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="FIXBYTE INDIA software engineering laptop and Android app showcase"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-50 via-white to-slate-100 flex flex-col items-center justify-center p-8 text-center">
                <Layers className="w-12 h-12 text-blue-700 mb-3" aria-hidden="true" />
                <p className="text-base font-bold text-slate-900">FIXBYTE INDIA Engineering</p>
                <p className="text-sm text-slate-600 mt-1">
                  Business Software &amp; Android Customer Applications
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width Key Pricing Rules Strip Below Hero */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Software Development Base</p>
            <p
              data-testid="kpi-software-base"
              className="mt-1 text-2xl font-bold font-mono text-slate-900 tabular-nums"
            >
              {formatINR(pricingConfig.softwareBasePrice)}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Includes first {pricingConfig.includedFunctionsLimit} standard functions
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Android App Base</p>
            <p
              data-testid="kpi-android-base"
              className="mt-1 text-2xl font-bold font-mono text-slate-900 tabular-nums"
            >
              {formatINR(pricingConfig.androidBasePrice)}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Includes first {pricingConfig.includedFunctionsLimit} standard functions
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Additional Function Rate</p>
            <p className="mt-1 text-2xl font-bold font-mono text-blue-700 tabular-nums">
              +{formatINR(pricingConfig.extraFunctionPrice)}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Per extra standard function beyond {pricingConfig.includedFunctionsLimit}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Official UPI QR &amp; Support</p>
            <p className="mt-1 text-lg font-bold font-mono text-slate-900 tabular-nums truncate">
              {BRAND_CONTACT.upiId}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Call/WhatsApp: {BRAND_CONTACT.primaryPhone}
            </p>
          </div>
        </div>
      </section>

      {/* Dedicated Click-to-Customise Website Builder (Strictly Separate From Software/Android Pricing) */}
      <WebsiteBuilderSection
        packages={websitePackages}
        features={websiteFeatures}
        coupons={coupons}
        appliedCouponCode={appliedCouponCode}
        onProceedWithWebsiteOrder={onProceedWithWebsiteOrder}
      />

      {/* Core Services Section */}
      <section aria-labelledby="core-services-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 id="core-services-heading" className="text-2xl sm:text-3xl font-bold text-slate-900">
              Core Development Packages
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600">
              Select either core service to customize your exact function set and see an instant
              estimate.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMaya}
            className="text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            Not sure which fits? Open Maya Help Center →
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {coreServices.map((service) => {
            const isSelected = selectedServiceId === service.id;
            const imgFailed = failedServiceImages[service.id];
            const Icon = service.id === 'business_software' ? Monitor : Smartphone;
            const displayPrice =
              service.id === 'business_software'
                ? formatINR(pricingConfig.softwareBasePrice)
                : service.id === 'android_app'
                  ? formatINR(pricingConfig.androidBasePrice)
                  : service.startingLabel;

            return (
              <article
                key={service.id}
                className={`bg-white rounded-2xl border overflow-hidden flex flex-col transition-colors ${
                  isSelected ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200'
                }`}
              >
                <div className="aspect-[16/9] bg-slate-100 border-b border-slate-100 overflow-hidden">
                  {service.image && !imgFailed ? (
                    <img
                      src={service.image}
                      alt={service.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedServiceImages((prev) => ({ ...prev, [service.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-50 to-slate-100 flex flex-col items-center justify-center p-6">
                      <Icon className="w-10 h-10 text-blue-700 mb-2" aria-hidden="true" />
                      <span className="text-sm font-semibold text-slate-800">{service.name}</span>
                    </div>
                  )}
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          Turnaround: {service.turnaround}
                        </p>
                        <h3 className="mt-1 text-xl font-bold text-slate-900">{service.name}</h3>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-slate-500">Starting Estimate</p>
                        <p className="text-2xl font-extrabold font-mono text-blue-700 tabular-nums">
                          {displayPrice}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">{service.summary}</p>

                    <ul className="space-y-2 pt-1">
                      {service.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-slate-700"
                        >
                          <Check
                            className="w-4 h-4 text-blue-700 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCoreService(service.id as CoreServiceId);
                        scrollToCalculator();
                      }}
                      className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-blue-700 text-white hover:bg-blue-800'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      {isSelected ? 'Selected in Calculator' : `Select ${service.shortName}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCoreService(service.id as CoreServiceId);
                        onProceedToBooking(service.id);
                      }}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-semibold hover:border-blue-400 hover:text-blue-700 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      Book Directly
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Interactive Dynamic Price Calculator */}
      <section
        id="price-calculator"
        aria-labelledby="calculator-heading"
        className="scroll-mt-20 space-y-6"
      >
        <div className="space-y-1.5">
          <h2 id="calculator-heading" className="text-2xl sm:text-3xl font-bold text-slate-900">
            Dynamic Project Estimate Calculator
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            First {pricingConfig.includedFunctionsLimit} standard functions are included in the base
            estimate. Each additional standard function adds{' '}
            {formatINR(pricingConfig.extraFunctionPrice)} automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 Cols: Configurator */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-7">
            {/* Step 1: Platform Selection */}
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-900">
                1. Choose Service Platform
              </label>
              <div
                role="radiogroup"
                aria-label="Choose Service Platform"
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedServiceId === 'business_software'}
                  onClick={() => onSelectCoreService('business_software')}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    selectedServiceId === 'business_software'
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">Software Development</span>
                    <span className="font-mono text-sm font-bold text-blue-700 tabular-nums">
                      {formatINR(pricingConfig.softwareBasePrice)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Desktop/Web suite · {pricingConfig.includedFunctionsLimit} standard functions
                    included
                  </p>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedServiceId === 'android_app'}
                  onClick={() => onSelectCoreService('android_app')}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    selectedServiceId === 'android_app'
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      Android App Development
                    </span>
                    <span className="font-mono text-sm font-bold text-blue-700 tabular-nums">
                      {formatINR(pricingConfig.androidBasePrice)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Android customer/staff app · {pricingConfig.includedFunctionsLimit} standard
                    functions included
                  </p>
                </button>
              </div>
            </div>

            {/* AI Software/Android Scope Recommender */}
            <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2.5">
              <div className="flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    AI Feature Recommender ({selectedServiceId === 'android_app' ? 'Android App' : 'Business Software'})
                  </h3>
                  <p className="text-[11px] text-slate-600">
                    Describe your business workflow and let FIXBYTE AI auto-select matching standard
                    functions and add-ons.
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={aiAppIdea}
                  onChange={(e) => setAiAppIdea(e.target.value)}
                  placeholder="e.g., Wholesale medicine distributor needing stock alerts, GST invoices, and staff tracking"
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                />
                <button
                  type="button"
                  disabled={aiAppLoading}
                  onClick={() => void handleAiRecommendSoftware()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{aiAppLoading ? 'Analysing...' : 'Suggest Functions'}</span>
                </button>
              </div>
              {aiAppError && (
                <p className="text-[11px] text-rose-700 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{aiAppError}</span>
                </p>
              )}
              {aiAppRationale && (
                <p className="text-[11px] text-emerald-800 bg-white border border-emerald-200 rounded-lg p-2.5">
                  <strong>AI Applied:</strong> {aiAppRationale}
                </p>
              )}
            </div>

            {/* Step 2: Standard Functions Selector */}
            <div className="space-y-4 pt-5 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    2. Select Standard Functions ({selectedFunctionIds.length} selected)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Included free: {quotation.includedCount} / {quotation.includedFunctionsLimit}
                    {quotation.extraFunctionsCount > 0 && (
                      <>
                        {' '}
                        · Extra:{' '}
                        <span className="font-mono font-semibold text-blue-700 tabular-nums">
                          {quotation.extraFunctionsCount} ×{' '}
                          {formatINR(quotation.extraFunctionUnitPrice)} ={' '}
                          {formatINR(quotation.extraFunctionsTotal)}
                        </span>
                      </>
                    )}
                  </p>
                </div>

                {selectedFunctionIds.length > 0 && (
                  <button
                    type="button"
                    onClick={onResetFunctions}
                    className="text-xs font-medium text-slate-600 hover:text-blue-700 underline underline-offset-4 cursor-pointer"
                  >
                    Clear selections
                  </button>
                )}
              </div>

              {/* Category Filter Controls */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
                {CATEGORY_FILTERS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {visibleFunctions.map((fn) => {
                  const indexInSelected = selectedFunctionIds.indexOf(fn.id);
                  const isChecked = indexInSelected !== -1;
                  const isExtraSlot =
                    isChecked && indexInSelected >= pricingConfig.includedFunctionsLimit;
                  const willBeExtra =
                    !isChecked &&
                    selectedFunctionIds.length >= pricingConfig.includedFunctionsLimit;

                  return (
                    <button
                      key={fn.id}
                      type="button"
                      role="checkbox"
                      aria-checked={isChecked}
                      onClick={() => onToggleFunction(fn.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer min-h-[76px] ${
                        isChecked
                          ? 'border-blue-600 bg-blue-50/50'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          isChecked
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                        aria-hidden="true"
                      >
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {fn.label}
                          </span>
                          <span
                            className={`text-xs font-mono shrink-0 tabular-nums ${
                              isExtraSlot
                                ? 'text-blue-700 font-semibold'
                                : isChecked
                                  ? 'text-emerald-700 font-medium'
                                  : 'text-slate-500'
                            }`}
                          >
                            {isChecked
                              ? isExtraSlot
                                ? `+${formatINR(pricingConfig.extraFunctionPrice)}`
                                : 'Included'
                              : willBeExtra
                                ? `+${formatINR(pricingConfig.extraFunctionPrice)}`
                                : 'Included'}
                          </span>
                        </span>
                        <span className="block mt-0.5 text-xs text-slate-600 leading-snug">
                          {fn.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Additional Charge Categories (Separate Quotation) */}
            <div className="space-y-3 pt-5 border-t border-slate-100">
              <div className="flex items-start gap-2.5">
                <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    3. Additional Charges &amp; Complex Requirements (Separate Quotation)
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Complex integrations, hosting, domain, payment gateways, SMS/OTP services,
                    third-party APIs, maintenance, and major redesigns are quoted separately after
                    technical review.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {SEPARATE_QUOTE_ADDONS.map((addon) => {
                  const checked = separateQuoteAddonIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => onToggleSeparateAddon(addon.id)}
                      className={`text-left p-3 rounded-xl border transition-colors flex items-start gap-2.5 cursor-pointer ${
                        checked
                          ? 'border-blue-600 bg-blue-50/40'
                          : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                        aria-hidden="true"
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-slate-900">
                          {addon.label}
                        </span>
                        <span className="block text-[11px] text-slate-600 mt-0.5">
                          {addon.detail}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Live Estimate Breakdown */}
          <aside
            aria-label="Instant Project Estimate"
            className="lg:col-span-5 lg:sticky lg:top-20 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs font-medium text-blue-700">Live Project Estimate</p>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {quotation.serviceName}
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500">INR (₹)</span>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-600">
                  Base Package ({quotation.includedFunctionsLimit} standard functions)
                </dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                  {formatINR(quotation.basePrice)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-600">Selected Standard Functions</dt>
                <dd
                  data-testid="selected-functions-count"
                  className="font-mono font-semibold text-slate-900 tabular-nums shrink-0"
                >
                  {quotation.selectedFunctionIds.length} selected ({quotation.includedCount}{' '}
                  included)
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-600">
                  Extra Standard Functions ({quotation.extraFunctionsCount} ×{' '}
                  {formatINR(quotation.extraFunctionUnitPrice)})
                </dt>
                <dd
                  data-testid="extra-functions-total"
                  className="font-mono font-semibold text-slate-900 tabular-nums shrink-0"
                >
                  {formatINR(quotation.extraFunctionsTotal)}
                </dd>
              </div>

              {quotation.discountAmount > 0 && (
                <div className="flex items-center justify-between gap-4 text-emerald-700">
                  <dt className="font-medium">Coupon ({quotation.couponCode})</dt>
                  <dd className="font-mono font-semibold tabular-nums shrink-0">
                    -{formatINR(quotation.discountAmount)}
                  </dd>
                </div>
              )}

              <div className="pt-4 mt-2 border-t border-slate-200 flex items-baseline justify-between gap-4">
                <dt className="text-base font-bold text-slate-900">Estimated Total</dt>
                <dd
                  data-testid="estimated-total"
                  className="text-3xl font-extrabold font-mono text-blue-700 tabular-nums"
                >
                  {formatINR(quotation.estimatedTotal)}
                </dd>
              </div>
            </dl>

            {/* Non-binding estimate disclosure */}
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 leading-relaxed">
              <strong>Estimate Notice:</strong> This calculation is an indicative starting estimate,
              not a guaranteed final quotation. Final scope and pricing are confirmed by FIXBYTE
              INDIA Admin after review.
            </p>

            {/* Coupon Input */}
            <div className="space-y-2 pt-1">
              <label
                htmlFor="calc-coupon"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-800"
              >
                <Tag className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                <span>Have a Coupon Code? (e.g. FIXBYTE10)</span>
              </label>
              <div className="flex gap-2">
                <input
                  id="calc-coupon"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter code"
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-300 font-mono text-xs uppercase text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-3.5 h-9 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {couponFeedback && <p className="text-[11px] text-slate-600">{couponFeedback}</p>}
            </div>

            {quotation.selectedFunctionIds.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-700">Selected Functions</p>
                <ul className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {quotation.selectedFunctionIds.map((id, idx) => {
                    const fn = getFunctionById(id);
                    if (!fn) return null;
                    const isExtra = idx >= quotation.includedFunctionsLimit;
                    return (
                      <li
                        key={id}
                        className="flex items-center justify-between gap-2 text-xs text-slate-700"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-blue-700 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{fn.label}</span>
                        </span>
                        <span className="font-mono text-slate-500 tabular-nums shrink-0">
                          {isExtra ? `+${formatINR(quotation.extraFunctionUnitPrice)}` : 'Included'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => onProceedToBooking(selectedServiceId)}
                className="w-full py-3 px-4 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>Submit Order Request with Estimate</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <a
                href={whatsappQuoteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:border-blue-400 hover:text-blue-700 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>Share Estimate on WhatsApp</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </aside>
        </div>
      </section>

      {/* Additional Services Catalog (All 7 Additional = 9 Total Services) */}
      <section aria-labelledby="additional-services-heading" className="space-y-6">
        <div className="space-y-1.5">
          <h2
            id="additional-services-heading"
            className="text-2xl sm:text-3xl font-bold text-slate-900"
          >
            All Additional Business &amp; Creative Services ({additionalServices.length})
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Websites, logo &amp; graphic design, social creatives, GST billing setup, and video or
            photo editing with tailored Indian Rupee estimates.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {additionalServices.map((service, index) => (
            <article
              key={service.id}
              className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-5 hover:border-blue-300 transition-colors"
            >
              <div className="space-y-3">
                <p className="text-xs font-mono text-slate-500">
                  {String(index + 1).padStart(2, '0')}. {service.startingLabel} ·{' '}
                  {service.turnaround}
                </p>
                <h3 className="text-lg font-bold text-slate-900">{service.name}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{service.summary}</p>
                <ul className="space-y-1.5 pt-1">
                  {service.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs text-slate-700">
                      <Check
                        className="w-3.5 h-3.5 text-blue-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onProceedToBooking(service.id)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                >
                  <span>Request Estimate &amp; Book</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Customer Reviews Strip */}
      {reviews.length > 0 && (
        <section aria-labelledby="reviews-heading" className="space-y-5">
          <h2 id="reviews-heading" className="text-2xl font-bold text-slate-900">
            Verified Customer Reviews
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-amber-500" aria-label={`${rev.rating} out of 5 stars`}>
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <span className="text-xs font-medium text-blue-700">{rev.serviceName}</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">“{rev.comment}”</p>
                <p className="text-xs font-semibold text-slate-900">{rev.customerName}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
