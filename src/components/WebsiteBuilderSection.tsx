import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Globe,
  Info,
  Minus,
  Plus,
  Sparkles,
  TableProperties,
} from 'lucide-react';
import {
  WEBSITE_TYPES,
  calculateWebsiteEstimate,
  type WebsiteEstimateBreakdown,
  type WebsiteFeatureOption,
  type WebsitePackage,
  type WebsitePackageId,
  type WebsiteType,
} from '../data/websitePackages.ts';
import type { CouponCode } from '../types/fixbyte.ts';
import { formatINR } from '../utils/pricing.ts';

interface WebsiteBuilderSectionProps {
  packages: WebsitePackage[];
  features: WebsiteFeatureOption[];
  coupons: CouponCode[];
  appliedCouponCode: string;
  onProceedWithWebsiteOrder: (payload: {
    estimate: WebsiteEstimateBreakdown;
    notes: string;
    featureLabels: string[];
  }) => void;
}

export function WebsiteBuilderSection({
  packages,
  features,
  coupons,
  appliedCouponCode,
  onProceedWithWebsiteOrder,
}: WebsiteBuilderSectionProps) {
  const [selectedPackageId, setSelectedPackageId] = useState<WebsitePackageId>('professional');
  const [websiteType, setWebsiteType] = useState<WebsiteType>('Business');
  const [pageCount, setPageCount] = useState<number>(
    packages.find((p) => p.id === 'professional')?.includedPages ?? 6,
  );
  const [selectedFeatureIds, setSelectedFeatureIds] = useState<string[]>(
    packages.find((p) => p.id === 'professional')?.includedFeatureIds ?? [],
  );
  const [notes, setNotes] = useState('');
  const [showCompare, setShowCompare] = useState(false);

  // AI Scope Recommender state
  const [aiIdea, setAiIdea] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiRationale, setAiRationale] = useState('');

  const activePackage = packages.find((p) => p.id === selectedPackageId) ?? packages[0];
  const includedFeatureSet = new Set(activePackage.includedFeatureIds);
  const activeCoupon =
    coupons.find(
      (c) => c.active && c.code.toUpperCase() === appliedCouponCode.trim().toUpperCase(),
    ) ?? null;

  const estimate = calculateWebsiteEstimate({
    packageId: activePackage.id,
    websiteType,
    pageCount,
    selectedFeatureIds,
    packages,
    features,
    coupon: activeCoupon,
  });

  const handleSelectPackage = (pkg: WebsitePackage) => {
    setSelectedPackageId(pkg.id);
    setPageCount(pkg.includedPages);
    setSelectedFeatureIds(pkg.includedFeatureIds);
  };

  const handleToggleFeature = (featureId: string) => {
    setSelectedFeatureIds((prev) =>
      prev.includes(featureId) ? prev.filter((id) => id !== featureId) : [...prev, featureId],
    );
  };

  const handleAiRecommend = async () => {
    const idea = aiIdea.trim();
    if (idea.length < 8) {
      setAiError('Describe your business in at least 8 characters (e.g., Medical clinic with online booking).');
      return;
    }
    setAiError('');
    setAiRationale('');
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/recommend-scope', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessIdea: idea, targetTrack: 'website' }),
      });
      const data = (await res.json()) as {
        error?: string;
        recommendation?: {
          packageId?: WebsitePackageId;
          websiteType?: WebsiteType;
          pageCount?: number;
          featureIds?: string[];
          rationale?: string;
        };
      };

      if (!res.ok || !data.recommendation) {
        setAiError(
          data.error ||
            'AI Scope Recommender needs OPENAI_API_KEY (or GEMINI_API_KEY) configured in Settings > Secrets. You can still customise all options below manually.',
        );
        return;
      }

      const rec = data.recommendation;
      if (rec.packageId && packages.some((p) => p.id === rec.packageId)) {
        setSelectedPackageId(rec.packageId);
      }
      if (rec.websiteType && WEBSITE_TYPES.includes(rec.websiteType)) {
        setWebsiteType(rec.websiteType);
      }
      if (typeof rec.pageCount === 'number' && Number.isFinite(rec.pageCount)) {
        setPageCount(Math.max(1, Math.min(25, Math.round(rec.pageCount))));
      }
      if (Array.isArray(rec.featureIds) && rec.featureIds.length > 0) {
        const validIds = rec.featureIds.filter((id) => features.some((f) => f.id === id));
        if (validIds.length > 0) setSelectedFeatureIds(validIds);
      }
      if (rec.rationale) {
        setAiRationale(rec.rationale);
      }
    } catch {
      setAiError('Network error while contacting AI Scope Recommender.');
    } finally {
      setAiLoading(false);
    }
  };

  const categories: WebsiteFeatureOption['category'][] = [
    'Core Pages',
    'Business & Commerce',
    'Growth & Infrastructure',
  ];

  return (
    <section
      id="website-builder"
      aria-labelledby="website-builder-heading"
      className="scroll-mt-20 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-mono font-semibold text-blue-700">
            FIXBYTE INDIA · Website Development Packages (Separate From Software Pricing)
          </p>
          <h2 id="website-builder-heading" className="text-2xl sm:text-3xl font-bold text-slate-900">
            Click-to-Customise Website Builder
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl">
            Pick a starting website package (from ₹1,499), select your website type, pages, and
            exact features. Optional paid features show their exact price transparently before
            checkout.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCompare((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700 whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <TableProperties className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
          <span>{showCompare ? 'Hide Package Comparison' : 'Compare Website Packages'}</span>
        </button>
      </div>

      {/* 4 Website Package Tier Cards */}
      <div
        role="radiogroup"
        aria-label="Website Development Packages"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {packages.map((pkg) => {
          const isSelected = pkg.id === activePackage.id;
          return (
            <button
              key={pkg.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              data-testid={`website-pkg-${pkg.id}`}
              onClick={() => handleSelectPackage(pkg)}
              className={`text-left p-5 rounded-2xl border flex flex-col justify-between space-y-4 transition-colors cursor-pointer ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                  : 'border-slate-200 bg-white hover:border-blue-300'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-slate-500">
                    Up to {pkg.includedPages} pages
                  </span>
                  {pkg.recommended && (
                    <span className="text-[11px] font-semibold text-blue-700">Popular</span>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900">{pkg.name}</h3>
                <p className="text-2xl font-extrabold font-mono text-blue-700 tabular-nums">
                  {pkg.isStartingOnly ? `From ${formatINR(pkg.startingPrice)}` : formatINR(pkg.startingPrice)}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">{pkg.tagline}</p>
              </div>
              <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs text-slate-600">
                <span>{pkg.includedFeatureIds.length} features included</span>
                <span className="font-mono">{pkg.turnaround}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Optional Package Comparison Table */}
      {showCompare && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-semibold">
                  <th className="py-3 px-4">Feature / Spec</th>
                  {packages.map((pkg) => (
                    <th key={pkg.id} className="py-3 px-4 whitespace-nowrap">
                      {pkg.name} ({formatINR(pkg.startingPrice)}
                      {pkg.isStartingOnly ? '+' : ''})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">Included Pages</td>
                  {packages.map((pkg) => (
                    <td key={pkg.id} className="py-2.5 px-4 font-mono">
                      Up to {pkg.includedPages} (+{formatINR(pkg.extraPagePrice)}/extra)
                    </td>
                  ))}
                </tr>
                {features.slice(0, 14).map((feat) => (
                  <tr key={feat.id}>
                    <td className="py-2 px-4 text-slate-700">{feat.label}</td>
                    {packages.map((pkg) => {
                      const inc = pkg.includedFeatureIds.includes(feat.id);
                      return (
                        <td key={pkg.id} className="py-2 px-4 font-mono">
                          {inc ? (
                            <span className="text-emerald-700 font-semibold">Included</span>
                          ) : feat.separateQuote ? (
                            <span className="text-slate-500">Separate quote</span>
                          ) : feat.addonPrice > 0 ? (
                            <span className="text-blue-700">+{formatINR(feat.addonPrice)}</span>
                          ) : (
                            <span className="text-slate-500">Optional</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AI Scope Recommender Strip */}
      <div className="bg-white border border-blue-200 rounded-2xl p-5 space-y-3">
        <div className="flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              AI Website Package &amp; Feature Recommender
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Describe your business in plain language and let FIXBYTE AI pre-select the right
              package, page count, and features for you.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={aiIdea}
            onChange={(e) => setAiIdea(e.target.value)}
            placeholder="e.g., Medical clinic in Jaipur needing appointment booking, Google Maps, and WhatsApp chat"
            className="flex-1 h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-blue-600"
          />
          <button
            type="button"
            disabled={aiLoading}
            onClick={() => void handleAiRecommend()}
            className="inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{aiLoading ? 'Analysing Scope...' : 'Auto-Select with AI'}</span>
          </button>
        </div>

        {aiError && (
          <p className="text-xs text-rose-700 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{aiError}</span>
          </p>
        )}
        {aiRationale && (
          <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
            <strong>AI Recommendation Applied:</strong> {aiRationale}
          </p>
        )}
      </div>

      {/* Interactive Click-to-Customise Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-7">
          {/* 1. Website Type Selector */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">1. Select Website Type</h3>
            <div className="grid grid-cols-3 sm:grid-cols-3 gap-2">
              {WEBSITE_TYPES.map((type) => {
                const active = websiteType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setWebsiteType(type)}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Page Quantity Selector */}
          <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">2. Number of Pages</h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {activePackage.name} includes up to{' '}
                <strong className="font-mono">{activePackage.includedPages}</strong> pages. Extra
                pages cost{' '}
                <strong className="font-mono">{formatINR(activePackage.extraPagePrice)}</strong>{' '}
                each.
              </p>
            </div>
            <div className="inline-flex items-center gap-3 self-start sm:self-auto">
              <button
                type="button"
                aria-label="Decrease pages"
                onClick={() => setPageCount((c) => Math.max(1, c - 1))}
                className="w-9 h-9 rounded-lg border border-slate-300 flex items-center justify-center text-slate-700 hover:border-blue-500 cursor-pointer"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <span
                data-testid="website-page-count"
                className="font-mono text-base font-bold text-slate-900 tabular-nums w-16 text-center"
              >
                {pageCount} {pageCount === 1 ? 'page' : 'pages'}
              </span>
              <button
                type="button"
                aria-label="Increase pages"
                onClick={() => setPageCount((c) => Math.min(30, c + 1))}
                className="w-9 h-9 rounded-lg border border-slate-300 flex items-center justify-center text-slate-700 hover:border-blue-500 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 3. Clickable Website Feature Cards (All 20 Options) */}
          <div className="pt-5 border-t border-slate-100 space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                3. Click Features to Include ({selectedFeatureIds.length} selected)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Features already included in {activePackage.name} are marked Included. Paid add-ons
                and separate-quote items are clearly labeled before checkout.
              </p>
            </div>

            {categories.map((cat) => {
              const items = features.filter((f) => f.category === cat);
              return (
                <div key={cat} className="space-y-2.5">
                  <p className="text-xs font-mono font-semibold text-slate-500">{cat}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {items.map((feat) => {
                      const checked = selectedFeatureIds.includes(feat.id);
                      const includedInPkg = includedFeatureSet.has(feat.id);
                      const priceLabel = includedInPkg
                        ? 'Included'
                        : feat.separateQuote
                          ? 'Separate Quote'
                          : feat.addonPrice > 0
                            ? `+${formatINR(feat.addonPrice)}`
                            : 'Included';

                      return (
                        <button
                          key={feat.id}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => handleToggleFeature(feat.id)}
                          className={`text-left p-3 rounded-xl border flex items-start gap-2.5 transition-colors cursor-pointer ${
                            checked
                              ? 'border-blue-600 bg-blue-50/50'
                              : 'border-slate-200 bg-white hover:border-slate-300'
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
                          <span className="flex-1 min-w-0">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {feat.label}
                              </span>
                              <span
                                className={`text-[11px] font-mono shrink-0 tabular-nums ${
                                  includedInPkg
                                    ? 'text-emerald-700 font-semibold'
                                    : feat.separateQuote
                                      ? 'text-amber-700 font-medium'
                                      : 'text-blue-700 font-semibold'
                                }`}
                              >
                                {priceLabel}
                              </span>
                            </span>
                            <span className="block text-[11px] text-slate-600 mt-0.5 leading-snug">
                              {feat.description}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 4. Optional Notes */}
          <div className="pt-5 border-t border-slate-100 space-y-1.5">
            <label htmlFor="website-notes" className="block text-sm font-semibold text-slate-900">
              4. Optional Website Notes (Domain name, reference sites, colors)
            </label>
            <textarea
              id="website-notes"
              rows={2}
              maxLength={600}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Prefer clean blue/white layout, already own mybusiness.in domain..."
              className="w-full p-3 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        {/* Sticky Live Website Package Summary */}
        <aside
          aria-label="Live Website Package Summary"
          className="lg:col-span-5 lg:sticky lg:top-20 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-medium text-blue-700 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Website Package Summary</span>
              </p>
              <h3 className="text-lg font-bold text-slate-900 mt-0.5">{estimate.packageName}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Type: <strong className="text-slate-800">{estimate.websiteType}</strong> ·{' '}
                {estimate.pageCount} pages
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500">INR (₹)</span>
          </div>

          <dl className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-600">
                Package Base ({estimate.includedPages} pages included)
              </dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatINR(estimate.packageBasePrice)}
              </dd>
            </div>

            {estimate.extraPagesCount > 0 && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-600">
                  Extra Pages ({estimate.extraPagesCount} × {formatINR(estimate.extraPageUnitPrice)})
                </dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  +{formatINR(estimate.extraPagesTotal)}
                </dd>
              </div>
            )}

            {estimate.paidAddons.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <p className="text-xs font-semibold text-slate-700">
                  Selected Paid Add-ons ({estimate.paidAddons.length})
                </p>
                {estimate.paidAddons.map((addon) => (
                  <div key={addon.id} className="flex items-center justify-between gap-4 text-xs">
                    <span className="text-slate-600">{addon.label}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      +{formatINR(addon.price)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {estimate.discountAmount > 0 && (
              <div className="flex items-center justify-between gap-4 text-emerald-700 text-xs">
                <dt className="font-medium">Coupon ({estimate.couponCode})</dt>
                <dd className="font-mono font-semibold tabular-nums">
                  -{formatINR(estimate.discountAmount)}
                </dd>
              </div>
            )}

            <div className="pt-3 mt-2 border-t border-slate-200 flex items-baseline justify-between gap-4">
              <dt className="text-base font-bold text-slate-900">
                {estimate.requiresFinalQuote ? 'Starting Estimate' : 'Estimated Total'}
              </dt>
              <dd
                data-testid="website-estimated-total"
                className="text-3xl font-extrabold font-mono text-blue-700 tabular-nums"
              >
                {formatINR(estimate.estimatedTotal)}
                {estimate.requiresFinalQuote ? '+' : ''}
              </dd>
            </div>
          </dl>

          {estimate.separateQuoteFeatures.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
              <p className="font-semibold text-slate-900">Quoted Separately:</p>
              <p>{estimate.separateQuoteFeatures.map((f) => f.label).join(' · ')}</p>
            </div>
          )}

          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2 leading-relaxed">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              These are starting package prices. Hosting, domain, paid plugins, third-party
              integrations, and additional custom work may be charged separately.
            </span>
          </div>

          <button
            type="button"
            data-testid="proceed-website-order-btn"
            onClick={() => {
              const featureLabels = estimate.selectedFeatureIds
                .map((id) => features.find((f) => f.id === id)?.label ?? id)
                .filter(Boolean);
              onProceedWithWebsiteOrder({
                estimate,
                notes: notes.trim(),
                featureLabels,
              });
            }}
            className="w-full py-3 px-4 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <span>Submit Website Order Request</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </aside>
      </div>
    </section>
  );
}
