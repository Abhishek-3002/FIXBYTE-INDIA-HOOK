export type WebsitePackageId = 'basic' | 'professional' | 'premium' | 'advanced';

export type WebsiteType =
  | 'Business'
  | 'Portfolio'
  | 'E-commerce'
  | 'Medical'
  | 'Distributor'
  | 'Restaurant'
  | 'School'
  | 'Personal'
  | 'Other';

export interface WebsitePackage {
  id: WebsitePackageId;
  name: string;
  startingPrice: number;
  isStartingOnly: boolean; // true for Advanced Custom Website (₹9,999+ final quote after requirements)
  includedPages: number;
  extraPagePrice: number;
  turnaround: string;
  tagline: string;
  includedFeatureIds: string[];
  recommended?: boolean;
}

export interface WebsiteFeatureOption {
  id: string;
  label: string;
  description: string;
  category: 'Core Pages' | 'Business & Commerce' | 'Growth & Infrastructure';
  addonPrice: number; // 0 if standard/free; >0 shown transparently before checkout
  separateQuote?: boolean; // e.g., Custom features, Hosting/Domain renewal
}

export interface WebsiteEstimateBreakdown {
  packageId: WebsitePackageId;
  packageName: string;
  websiteType: WebsiteType;
  pageCount: number;
  includedPages: number;
  extraPagesCount: number;
  extraPageUnitPrice: number;
  extraPagesTotal: number;
  packageBasePrice: number;
  selectedFeatureIds: string[];
  paidAddons: { id: string; label: string; price: number }[];
  paidAddonsTotal: number;
  separateQuoteFeatures: { id: string; label: string }[];
  subtotal: number;
  discountAmount: number;
  couponCode: string;
  estimatedTotal: number;
  requiresFinalQuote: boolean;
}

export const WEBSITE_TYPES: WebsiteType[] = [
  'Business',
  'Portfolio',
  'E-commerce',
  'Medical',
  'Distributor',
  'Restaurant',
  'School',
  'Personal',
  'Other',
];

export const DEFAULT_WEBSITE_PACKAGES: WebsitePackage[] = [
  {
    id: 'basic',
    name: 'Basic Business Website',
    startingPrice: 1499,
    isStartingOnly: false,
    includedPages: 3,
    extraPagePrice: 300,
    turnaround: '3 – 5 business days',
    tagline: 'Clean mobile-friendly starter website for local businesses & professionals.',
    includedFeatureIds: ['home_page', 'about_us', 'contact_us', 'whatsapp_button', 'contact_form'],
  },
  {
    id: 'professional',
    name: 'Professional Business Website',
    startingPrice: 2999,
    isStartingOnly: false,
    includedPages: 6,
    extraPagePrice: 300,
    turnaround: '5 – 7 business days',
    tagline: 'Complete multi-page business presence with services, gallery, SEO & Maps.',
    includedFeatureIds: [
      'home_page',
      'about_us',
      'contact_us',
      'services',
      'whatsapp_button',
      'contact_form',
      'gallery',
      'seo_setup',
      'google_maps',
    ],
    recommended: true,
  },
  {
    id: 'premium',
    name: 'Premium Business Website',
    startingPrice: 5999,
    isStartingOnly: false,
    includedPages: 10,
    extraPagePrice: 300,
    turnaround: '7 – 12 business days',
    tagline: 'Dynamic website with product catalogue, blog, gallery & Admin dashboard.',
    includedFeatureIds: [
      'home_page',
      'about_us',
      'contact_us',
      'services',
      'product_catalogue',
      'whatsapp_button',
      'contact_form',
      'admin_dashboard',
      'blog',
      'gallery',
      'seo_setup',
      'google_maps',
    ],
  },
  {
    id: 'advanced',
    name: 'Advanced Custom Website',
    startingPrice: 9999,
    isStartingOnly: true,
    includedPages: 15,
    extraPagePrice: 350,
    turnaround: '12 – 21 business days',
    tagline: 'Starting ₹9,999 — bespoke web platform, ordering, bookings & custom logic.',
    includedFeatureIds: [
      'home_page',
      'about_us',
      'contact_us',
      'services',
      'product_catalogue',
      'product_ordering',
      'whatsapp_button',
      'contact_form',
      'admin_dashboard',
      'customer_login',
      'blog',
      'gallery',
      'seo_setup',
      'google_maps',
    ],
  },
];

export const DEFAULT_WEBSITE_FEATURES: WebsiteFeatureOption[] = [
  {
    id: 'home_page',
    label: 'Home Page Design',
    description: 'Clean brand hero, value summary, and clear customer call-to-action.',
    category: 'Core Pages',
    addonPrice: 0,
  },
  {
    id: 'about_us',
    label: 'About Us',
    description: 'Company story, founder credentials, mission, and trust highlights.',
    category: 'Core Pages',
    addonPrice: 0,
  },
  {
    id: 'contact_us',
    label: 'Contact Us',
    description: 'Phone numbers, business hours, office address, and direct email links.',
    category: 'Core Pages',
    addonPrice: 0,
  },
  {
    id: 'services',
    label: 'Services Page',
    description: 'Structured showcase of your business offerings and starting packages.',
    category: 'Core Pages',
    addonPrice: 300,
  },
  {
    id: 'whatsapp_button',
    label: 'WhatsApp Button',
    description: 'Direct 1-tap WhatsApp chat button pre-filled with customer enquiry text.',
    category: 'Core Pages',
    addonPrice: 0,
  },
  {
    id: 'contact_form',
    label: 'Contact Form',
    description: 'Validated customer enquiry form with instant confirmation.',
    category: 'Core Pages',
    addonPrice: 0,
  },
  {
    id: 'gallery',
    label: 'Gallery',
    description: 'Responsive photo or portfolio grid showcasing completed work.',
    category: 'Core Pages',
    addonPrice: 400,
  },
  {
    id: 'blog',
    label: 'Blog',
    description: 'Article and announcement section for updates and search visibility.',
    category: 'Core Pages',
    addonPrice: 700,
  },
  {
    id: 'product_catalogue',
    label: 'Product Catalogue',
    description: 'Categorized product showcase with photos, specs, and INR prices.',
    category: 'Business & Commerce',
    addonPrice: 1000,
  },
  {
    id: 'product_ordering',
    label: 'Product Ordering',
    description: 'Shopping cart and structured customer order placement workflow.',
    category: 'Business & Commerce',
    addonPrice: 1800,
  },
  {
    id: 'admin_dashboard',
    label: 'Admin Dashboard',
    description: 'Protected panel to edit listings, view enquiries, and update statuses.',
    category: 'Business & Commerce',
    addonPrice: 2000,
  },
  {
    id: 'customer_login',
    label: 'Customer Login',
    description: 'Authenticated customer accounts with order history and saved details.',
    category: 'Business & Commerce',
    addonPrice: 1500,
  },
  {
    id: 'online_payments',
    label: 'Online Payments',
    description: 'Online UPI / payment gateway integration with verified checkout workflow.',
    category: 'Business & Commerce',
    addonPrice: 1800,
  },
  {
    id: 'booking_system',
    label: 'Booking System',
    description: 'Appointment, table, clinic slot, or service date/time booking module.',
    category: 'Business & Commerce',
    addonPrice: 1500,
  },
  {
    id: 'seo_setup',
    label: 'SEO Setup',
    description: 'Meta titles, OpenGraph cards, sitemap, and search-friendly headings.',
    category: 'Growth & Infrastructure',
    addonPrice: 500,
  },
  {
    id: 'google_maps',
    label: 'Google Maps',
    description: 'Embedded business location map and directions link.',
    category: 'Growth & Infrastructure',
    addonPrice: 300,
  },
  {
    id: 'custom_domain',
    label: 'Custom Domain Setup',
    description: 'DNS configuration and SSL binding (domain purchase billed separately).',
    category: 'Growth & Infrastructure',
    addonPrice: 0,
    separateQuote: true,
  },
  {
    id: 'hosting',
    label: 'Managed Hosting',
    description: 'Fast cloud web hosting setup (annual hosting plan quoted separately).',
    category: 'Growth & Infrastructure',
    addonPrice: 0,
    separateQuote: true,
  },
  {
    id: 'multi_language',
    label: 'Multi-Language',
    description: 'English + Hindi / regional language switcher across key pages.',
    category: 'Growth & Infrastructure',
    addonPrice: 1500,
  },
  {
    id: 'custom_features',
    label: 'Custom Features',
    description: 'Bespoke workflows, paid plugins, or external API integrations (separate quote).',
    category: 'Growth & Infrastructure',
    addonPrice: 0,
    separateQuote: true,
  },
];

/**
 * Pure, decoupled Website Package estimator.
 * Strictly separate from Software / Android 5-function pricing rules.
 * Never adds hidden costs: only explicitly chosen extra pages and paid optional features not already included in the package are priced.
 */
export function calculateWebsiteEstimate(params: {
  packageId: WebsitePackageId;
  websiteType: WebsiteType;
  pageCount: number;
  selectedFeatureIds: string[];
  packages?: WebsitePackage[];
  features?: WebsiteFeatureOption[];
  coupon?: { code: string; discountPercent: number; maxDiscountInr: number; active: boolean } | null;
}): WebsiteEstimateBreakdown {
  const packages = params.packages ?? DEFAULT_WEBSITE_PACKAGES;
  const features = params.features ?? DEFAULT_WEBSITE_FEATURES;
  const pkg = packages.find((p) => p.id === params.packageId) ?? packages[0];

  const includedSet = new Set(pkg.includedFeatureIds);
  const safePageCount = Math.max(1, Math.min(50, Math.round(params.pageCount || pkg.includedPages)));
  const extraPagesCount = Math.max(0, safePageCount - pkg.includedPages);
  const extraPagesTotal = extraPagesCount * Math.max(0, Math.round(pkg.extraPagePrice));

  const uniqueSelected = Array.from(new Set(params.selectedFeatureIds)).filter((id) =>
    features.some((f) => f.id === id),
  );

  const paidAddons: { id: string; label: string; price: number }[] = [];
  const separateQuoteFeatures: { id: string; label: string }[] = [];

  for (const id of uniqueSelected) {
    const feat = features.find((f) => f.id === id);
    if (!feat) continue;
    if (feat.separateQuote) {
      separateQuoteFeatures.push({ id: feat.id, label: feat.label });
    } else if (!includedSet.has(feat.id) && feat.addonPrice > 0) {
      paidAddons.push({
        id: feat.id,
        label: feat.label,
        price: Math.round(feat.addonPrice),
      });
    }
  }

  const paidAddonsTotal = paidAddons.reduce((sum, item) => sum + item.price, 0);
  const subtotal = Math.max(0, Math.round(pkg.startingPrice)) + extraPagesTotal + paidAddonsTotal;

  let discountAmount = 0;
  let appliedCode = '';
  const coupon = params.coupon;
  if (coupon && coupon.active && coupon.discountPercent > 0) {
    const raw = Math.round((subtotal * coupon.discountPercent) / 100);
    discountAmount = Math.min(raw, Math.max(0, Math.round(coupon.maxDiscountInr)), subtotal);
    appliedCode = coupon.code;
  }

  const estimatedTotal = Math.max(0, subtotal - discountAmount);

  return {
    packageId: pkg.id,
    packageName: pkg.name,
    websiteType: params.websiteType,
    pageCount: safePageCount,
    includedPages: pkg.includedPages,
    extraPagesCount,
    extraPageUnitPrice: Math.round(pkg.extraPagePrice),
    extraPagesTotal,
    packageBasePrice: Math.round(pkg.startingPrice),
    selectedFeatureIds: uniqueSelected,
    paidAddons,
    paidAddonsTotal,
    separateQuoteFeatures,
    subtotal,
    discountAmount,
    couponCode: appliedCode,
    estimatedTotal,
    requiresFinalQuote: pkg.isStartingOnly || separateQuoteFeatures.length > 0,
  };
}
