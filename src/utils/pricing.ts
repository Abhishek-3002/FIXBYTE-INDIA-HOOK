import {
  DEFAULT_PRICING_CONFIG,
  SERVICES_CATALOG,
  SEPARATE_QUOTE_ADDONS,
  STANDARD_FUNCTIONS,
  getServiceById,
} from '../data/catalog.ts';
import type {
  CouponCode,
  PricingConfig,
  QuotationBreakdown,
  ServiceDefinition,
  ServiceId,
} from '../types/fixbyte.ts';

const VALID_FUNCTION_IDS = new Set(STANDARD_FUNCTIONS.map((f) => f.id));
const VALID_ADDON_IDS = new Set(SEPARATE_QUOTE_ADDONS.map((a) => a.id));

/**
 * Formats an INR integer/number using Indian numbering format (e.g. ₹5,000, ₹1,25,000).
 */
export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

/**
 * Computes the dynamic FIXBYTE INDIA estimate breakdown.
 * Supports Admin-configured base prices, included function limits, extra function rates,
 * and optional coupon discounts. Estimates are explicitly non-binding estimates.
 */
export function calculateQuotation(
  serviceId: ServiceId,
  selectedFunctionIds: string[],
  separateQuoteAddonIds: string[] = [],
  options?: {
    pricingConfig?: PricingConfig;
    catalog?: ServiceDefinition[];
    coupon?: CouponCode | null;
  },
): QuotationBreakdown {
  const catalog = options?.catalog ?? SERVICES_CATALOG;
  const pricing = options?.pricingConfig ?? DEFAULT_PRICING_CONFIG;
  const service = getServiceById(serviceId, catalog);
  if (!service) {
    throw new Error(`Unknown service ID: ${serviceId}`);
  }

  const uniqueFunctions = Array.from(new Set(selectedFunctionIds)).filter((id) =>
    VALID_FUNCTION_IDS.has(id),
  );
  const uniqueAddons = Array.from(new Set(separateQuoteAddonIds)).filter((id) =>
    VALID_ADDON_IDS.has(id),
  );

  // Resolve dynamic base price from Admin pricingConfig for core services
  const resolvedBasePrice =
    service.id === 'business_software'
      ? pricing.softwareBasePrice
      : service.id === 'android_app'
        ? pricing.androidBasePrice
        : service.basePrice;

  if (!service.supportsFunctionCalculator || resolvedBasePrice === null) {
    return {
      serviceId: service.id,
      serviceName: service.name,
      isCustomQuote: true,
      basePrice: 0,
      selectedFunctionIds: [],
      includedFunctionsLimit: pricing.includedFunctionsLimit,
      includedCount: 0,
      extraFunctionsCount: 0,
      extraFunctionUnitPrice: pricing.extraFunctionPrice,
      extraFunctionsTotal: 0,
      subtotal: 0,
      couponCode: '',
      discountAmount: 0,
      estimatedTotal: 0,
      separateQuoteAddonIds: uniqueAddons,
      hasSeparateQuoteItems: true,
    };
  }

  const includedLimit = Math.max(0, Math.round(pricing.includedFunctionsLimit));
  const unitPrice = Math.max(0, Math.round(pricing.extraFunctionPrice));
  const totalSelected = uniqueFunctions.length;
  const includedCount = Math.min(totalSelected, includedLimit);
  const extraFunctionsCount = Math.max(0, totalSelected - includedLimit);
  const extraFunctionsTotal = extraFunctionsCount * unitPrice;
  const subtotal = Math.max(0, Math.round(resolvedBasePrice)) + extraFunctionsTotal;

  let discountAmount = 0;
  let appliedCode = '';
  const coupon = options?.coupon;
  if (coupon && coupon.active && coupon.discountPercent > 0) {
    const rawDiscount = Math.round((subtotal * coupon.discountPercent) / 100);
    discountAmount = Math.min(rawDiscount, Math.max(0, Math.round(coupon.maxDiscountInr)), subtotal);
    appliedCode = coupon.code;
  }

  const estimatedTotal = Math.max(0, subtotal - discountAmount);

  return {
    serviceId: service.id,
    serviceName: service.name,
    isCustomQuote: false,
    basePrice: Math.max(0, Math.round(resolvedBasePrice)),
    selectedFunctionIds: uniqueFunctions,
    includedFunctionsLimit: includedLimit,
    includedCount,
    extraFunctionsCount,
    extraFunctionUnitPrice: unitPrice,
    extraFunctionsTotal,
    subtotal,
    couponCode: appliedCode,
    discountAmount,
    estimatedTotal,
    separateQuoteAddonIds: uniqueAddons,
    hasSeparateQuoteItems: uniqueAddons.length > 0,
  };
}

/**
 * Generates a readable order code like FB-2612-4821.
 */
export function generateOrderCode(now: Date = new Date()): string {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `FB-${yy}${mm}-${randomDigits}`;
}
