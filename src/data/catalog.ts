import type {
  CouponCode,
  FaqItem,
  PaymentMethod,
  PaymentStatus,
  PricingConfig,
  ProjectStatus,
  SeparateQuoteAddon,
  ServiceDefinition,
  StandardFunctionOption,
} from '../types/fixbyte.ts';

export const BRAND_CONTACT = {
  brandName: 'FIXBYTE INDIA',
  tagline: 'Software, Android Apps & Digital Solutions',
  primaryPhone: '7357204736',
  alternatePhone: '8000540156',
  whatsappNumber: '917357204736',
  email: 'fixbytesupports@gmail.com',
  upiId: '8000540156@YBL',
  footerCredit: 'Designed by Fixbyteindia',
  officeHours: 'Mon – Sat, 9:30 AM – 7:30 PM IST',
  ownerAdminEmails: ['fixbytesupports@gmail.com', 'tharthreadteam@gmail.com'],
} as const;

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  softwareBasePrice: 5000,
  androidBasePrice: 4000,
  includedFunctionsLimit: 5,
  extraFunctionPrice: 500,
};

export const PRICING_CONSTANTS = {
  SOFTWARE_BASE_PRICE: DEFAULT_PRICING_CONFIG.softwareBasePrice,
  ANDROID_BASE_PRICE: DEFAULT_PRICING_CONFIG.androidBasePrice,
  INCLUDED_FUNCTIONS_LIMIT: DEFAULT_PRICING_CONFIG.includedFunctionsLimit,
  EXTRA_FUNCTION_PRICE: DEFAULT_PRICING_CONFIG.extraFunctionPrice,
} as const;

export const HERO_IMAGE_PATH = '/src/assets/images/hero_fixbyte_studio_1797076626777.jpg';

export const SERVICES_CATALOG: ServiceDefinition[] = [
  {
    id: 'business_software',
    name: 'Software Development',
    shortName: 'Software Dev',
    category: 'core',
    basePrice: 5000,
    startingLabel: '₹5,000',
    summary:
      'Custom desktop or web business software engineered around your billing, inventory, staff, CRM, and operational workflows.',
    deliverables: [
      'First 5 standard functions included',
      'Clean white-and-blue operator interface',
      'Data backup & Excel/PDF report support',
      '1-on-1 handover & staff walkthrough',
    ],
    turnaround: '7 – 14 business days',
    supportsFunctionCalculator: true,
    enabled: true,
    image: '/src/assets/images/service_business_software_1797076625329.jpg',
  },
  {
    id: 'android_app',
    name: 'Android App Development',
    shortName: 'Android App',
    category: 'core',
    basePrice: 4000,
    startingLabel: '₹4,000',
    summary:
      'Fast, mobile-friendly Android customer and staff apps tailored to your brand, booking workflow, and order tracking.',
    deliverables: [
      'First 5 standard functions included',
      'Signed Android release build ready for devices',
      'Responsive touch-first white & blue UI',
      'Deployment guidance & post-launch support',
    ],
    turnaround: '7 – 12 business days',
    supportsFunctionCalculator: true,
    enabled: true,
    image: '/src/assets/images/service_android_app_1797076624984.jpg',
  },
  {
    id: 'business_website',
    name: 'Business Website Development',
    shortName: 'Business Website',
    category: 'additional',
    basePrice: null,
    startingLabel: 'Custom Estimate',
    summary:
      'Responsive company websites, service portals, and conversion-focused enquiry landing pages built for speed.',
    deliverables: [
      'Mobile-responsive pages & enquiry forms',
      'WhatsApp & direct call actions',
      'Search-friendly metadata structure',
    ],
    turnaround: '5 – 10 business days',
    supportsFunctionCalculator: false,
    enabled: true,
  },
  {
    id: 'logo_design',
    name: 'Logo Design',
    shortName: 'Logo Design',
    category: 'additional',
    basePrice: null,
    startingLabel: 'Custom Estimate',
    summary:
      'Distinctive vector business logos with clean typography, monochrome variants, and print/digital export packs.',
    deliverables: [
      'Multiple initial logo concepts',
      'High-resolution PNG, SVG & PDF files',
      'Primary brand color palette sheet',
    ],
    turnaround: '2 – 3 business days',
    supportsFunctionCalculator: false,
    enabled: true,
  },
  {
    id: 'graphic_design',
    name: 'Graphic Design',
    shortName: 'Graphic Design',
    category: 'additional',
    basePrice: null,
    startingLabel: 'Custom Estimate',
    summary:
      'Visiting cards, letterheads, brochures, flyers, product catalogs, banners, and print-ready corporate collateral.',
    deliverables: [
      'Print-ready CMYK & digital RGB exports',
      'Consistent FIXBYTE-grade layout hierarchy',
      'Editable source files on handover',
    ],
    turnaround: '2 – 4 business days',
    supportsFunctionCalculator: false,
    enabled: true,
  },
  {
    id: 'social_media_creatives',
    name: 'Social Media Creatives',
    shortName: 'Social Creatives',
    category: 'additional',
    basePrice: null,
    startingLabel: 'Custom Estimate',
    summary:
      'Cohesive campaign banners, festival greetings, offer posts, and carousel sets sized for Instagram, Facebook, and WhatsApp.',
    deliverables: [
      'Feed post & story dimension sets',
      'Consistent brand typography & layout',
      'Fast turnaround for seasonal campaigns',
    ],
    turnaround: '1 – 3 business days',
    supportsFunctionCalculator: false,
    enabled: true,
  },
  {
    id: 'billing_software_setup',
    name: 'Billing and Business Software Setup',
    shortName: 'Billing Setup',
    category: 'additional',
    basePrice: null,
    startingLabel: 'Custom Estimate',
    summary:
      'Complete installation, GST invoice template configuration, thermal/A4 printer setup, and counter staff training.',
    deliverables: [
      'GST-ready invoice & receipt templates',
      'Product catalog & tax slab configuration',
      'Thermal / A4 printer calibration',
    ],
    turnaround: '1 – 3 business days',
    supportsFunctionCalculator: false,
    enabled: true,
  },
  {
    id: 'video_editing',
    name: 'Video Editing',
    shortName: 'Video Editing',
    category: 'additional',
    basePrice: null,
    startingLabel: 'Custom Estimate',
    summary:
      'Promotional reels, business explainers, subtitle timing, clean brand intros, and HD social video production.',
    deliverables: [
      'Crisp cuts, motion titles & clean audio',
      'Vertical reels & widescreen YouTube formats',
      'HD export optimized for WhatsApp sharing',
    ],
    turnaround: '2 – 5 business days',
    supportsFunctionCalculator: false,
    enabled: true,
  },
  {
    id: 'photo_editing',
    name: 'Photo Editing',
    shortName: 'Photo Editing',
    category: 'additional',
    basePrice: null,
    startingLabel: 'Custom Estimate',
    summary:
      'Product photography retouching, background removal, color grading, lighting correction, and catalog image prep.',
    deliverables: [
      'Clean background isolation & shadows',
      'True-to-life color and exposure balancing',
      'Web and marketplace-ready exports',
    ],
    turnaround: '1 – 3 business days',
    supportsFunctionCalculator: false,
    enabled: true,
  },
];

export const STANDARD_FUNCTIONS: StandardFunctionOption[] = [
  {
    id: 'user_login',
    label: 'User Login & Profile',
    description: 'Secure customer or staff account sign-in with editable profile details.',
    category: 'Core',
    recommendedFor: ['business_software', 'android_app'],
  },
  {
    id: 'dashboard_overview',
    label: 'Summary Dashboard',
    description: 'Clean home overview showing daily totals, active jobs, and quick actions.',
    category: 'Core',
    recommendedFor: ['business_software', 'android_app'],
  },
  {
    id: 'customer_directory',
    label: 'Customer Directory (CRM)',
    description: 'Store customer phone numbers, addresses, order history, and follow-up notes.',
    category: 'Customer',
    recommendedFor: ['business_software', 'android_app'],
  },
  {
    id: 'service_booking_form',
    label: 'Enquiry & Booking Form',
    description: 'Structured customer booking form with instant request confirmation.',
    category: 'Customer',
    recommendedFor: ['android_app', 'business_software'],
  },
  {
    id: 'invoice_receipt_pdf',
    label: 'Invoice & Receipt PDF',
    description: 'Generate printable GST or non-GST invoices and shareable PDF bills.',
    category: 'Operations',
    recommendedFor: ['business_software', 'android_app'],
  },
  {
    id: 'inventory_stock',
    label: 'Inventory & Stock Tracker',
    description: 'Track stock-in, stock-out, low-stock alerts, and item pricing.',
    category: 'Operations',
    recommendedFor: ['business_software'],
  },
  {
    id: 'order_status_tracker',
    label: 'Order Status Tracking',
    description: 'Step-by-step live status view for active customer orders and deliveries.',
    category: 'Customer',
    recommendedFor: ['android_app', 'business_software'],
  },
  {
    id: 'staff_attendance',
    label: 'Staff & Role Management',
    description: 'Manage team logins, staff attendance records, and permission levels.',
    category: 'Operations',
    recommendedFor: ['business_software'],
  },
  {
    id: 'expense_ledger',
    label: 'Expense & Cashbook Ledger',
    description: 'Record daily business expenses, cash collections, and pending dues.',
    category: 'Operations',
    recommendedFor: ['business_software'],
  },
  {
    id: 'push_notifications',
    label: 'In-App Notifications',
    description: 'Send status updates, reminders, and offer alerts inside the app.',
    category: 'Customer',
    recommendedFor: ['android_app'],
  },
  {
    id: 'product_catalog',
    label: 'Product / Service Catalog',
    description: 'Categorized listing with photos, pricing, search, and quick enquiry.',
    category: 'Core',
    recommendedFor: ['android_app', 'business_software'],
  },
  {
    id: 'whatsapp_quick_share',
    label: 'WhatsApp Quick Share',
    description: 'One-tap sharing of bills, quotations, or enquiries directly to WhatsApp.',
    category: 'Customer',
    recommendedFor: ['android_app', 'business_software'],
  },
  {
    id: 'excel_csv_export',
    label: 'Excel / CSV Reports Export',
    description: 'Download monthly sales, bookings, or ledger sheets in Excel/CSV format.',
    category: 'Reporting',
    recommendedFor: ['business_software'],
  },
  {
    id: 'analytics_reports',
    label: 'Daily & Monthly Reports',
    description: 'Date-range filtered summaries for revenue, bookings, and top services.',
    category: 'Reporting',
    recommendedFor: ['business_software', 'android_app'],
  },
  {
    id: 'barcode_qr_scan',
    label: 'QR / Barcode Scanner',
    description: 'Scan item barcodes or order QR codes using camera or handheld scanner.',
    category: 'Operations',
    recommendedFor: ['android_app', 'business_software'],
  },
  {
    id: 'multi_branch_view',
    label: 'Multi-Branch Selector',
    description: 'Switch between store branches or warehouse locations from one panel.',
    category: 'Reporting',
    recommendedFor: ['business_software'],
  },
];

export const SEPARATE_QUOTE_ADDONS: SeparateQuoteAddon[] = [
  {
    id: 'complex_integrations',
    label: 'Complex Integrations',
    detail: 'Custom ERP bridges, multi-vendor logistics, or specialized third-party APIs.',
  },
  {
    id: 'cloud_hosting',
    label: 'Cloud Hosting & Server',
    detail: 'Managed cloud server provisioning, SSL certificate, and automated backups.',
  },
  {
    id: 'domain_email',
    label: 'Domain & Business Email',
    detail: '.in / .com domain registration and branded business email mailboxes.',
  },
  {
    id: 'payment_gateway',
    label: 'Payment Gateway Setup',
    detail: 'Razorpay / Cashfree merchant onboarding, webhooks, and live checkout.',
  },
  {
    id: 'otp_sms',
    label: 'SMS / OTP Services',
    detail: 'DLT-registered transactional SMS and automated OTP verification.',
  },
  {
    id: 'third_party_services',
    label: 'Third-Party Paid Services',
    detail: 'WhatsApp Business API, Maps API, external storage, or paid SaaS connectors.',
  },
  {
    id: 'maintenance',
    label: 'Ongoing Maintenance (AMC)',
    detail: 'Monthly monitoring, security updates, OS upgrades, and priority support.',
  },
  {
    id: 'major_redesign',
    label: 'Major Custom Redesign',
    detail: 'Bespoke brand illustrations, custom animations, or full architecture overhaul.',
  },
];

export const DEFAULT_COUPONS: CouponCode[] = [
  {
    id: 'cpn_welcome',
    code: 'FIXBYTE10',
    discountPercent: 10,
    maxDiscountInr: 1000,
    description: '10% off up to ₹1,000 on Software or Android App standard estimates.',
    active: true,
  },
  {
    id: 'cpn_launch',
    code: 'STARTUP500',
    discountPercent: 8,
    maxDiscountInr: 500,
    description: '8% launch offer up to ₹500 for new business enquiries.',
    active: true,
  },
];

export const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq_1',
    category: 'Pricing',
    question: 'Are calculator prices final quotations?',
    answer:
      'Calculator totals are transparent starting estimates based on standard functions (₹5,000 for Software Development, ₹4,000 for Android App Development, 5 standard functions included, ₹500 per extra standard function). Complex integrations, hosting, domain, payment gateways, SMS/OTP, maintenance, or major redesigns are quoted separately after technical review.',
  },
  {
    id: 'faq_2',
    category: 'Orders',
    question: 'When is my order officially confirmed?',
    answer:
      'Submitting an enquiry creates a Request Received record. Your order is officially confirmed only after a FIXBYTE INDIA administrator reviews your requirements and accepts the order—at which point you receive the green ORDER CONFIRMED notification.',
  },
  {
    id: 'faq_3',
    category: 'Payments',
    question: 'How are Razorpay, UPI QR, and Cash payments verified?',
    answer:
      'Razorpay online payments are verified cryptographically on our server using HMAC-SHA256 signatures and webhooks. Static UPI QR payments (to 8000540156@YBL) and Cash payments are verified manually by our accounts team—screenshots or customer-submitted references are never auto-marked as paid.',
  },
  {
    id: 'faq_4',
    category: 'Support',
    question: 'How can I request revisions or contact FIXBYTE INDIA directly?',
    answer:
      'You can submit revision notes directly inside My Orders once work begins, raise a ticket in the Maya Help Center, email fixbytesupports@gmail.com, or call/WhatsApp 7357204736 (alternate: 8000540156).',
  },
];

export const PAYMENT_METHOD_DETAILS: Record<
  PaymentMethod,
  {
    label: string;
    shortLabel: string;
    instructions: string[];
    verificationNote: string;
  }
> = {
  razorpay: {
    label: 'Razorpay Online Checkout (UPI / Cards / NetBanking)',
    shortLabel: 'Razorpay Online',
    instructions: [
      'Create a secure server-generated Razorpay Order tied directly to your FIXBYTE INDIA Order ID (INR).',
      'Pay using UPI, debit/credit cards, or NetBanking inside official Razorpay Checkout.',
      'Our backend verifies your payment signature and webhook cryptographically before marking the receipt Verified.',
    ],
    verificationNote:
      'Never relies on browser callbacks alone. Status updates only after server-side signature verification.',
  },
  upi: {
    label: `UPI QR Payment (${BRAND_CONTACT.upiId})`,
    shortLabel: 'UPI QR',
    instructions: [
      `Scan the official FIXBYTE INDIA UPI QR code or pay directly to UPI ID: ${BRAND_CONTACT.upiId}.`,
      'Mention your FIXBYTE Order ID in the UPI remarks field.',
      'Submit your 12-digit UTR / UPI transaction reference (and optional receipt screenshot name) in My Orders for manual admin verification.',
    ],
    verificationNote:
      'Static UPI QR references and screenshots are verified manually by Admin—never auto-marked as Verified.',
  },
  cash: {
    label: 'Cash Payment (Office / Authorized Representative)',
    shortLabel: 'Cash',
    instructions: [
      'Select Cash Payment and pay at the FIXBYTE INDIA office or to an authorized FIXBYTE INDIA representative.',
      'Collect a receipt slip carrying your FIXBYTE Order ID.',
      'Admin records and verifies received cash before unlocking your verified digital receipt.',
    ],
    verificationNote:
      'Cash payments remain Pending Verification until confirmed and logged by FIXBYTE INDIA Admin.',
  },
};

export const PROJECT_STATUS_STEPS: {
  key: ProjectStatus;
  label: string;
  description: string;
  isTerminal?: boolean;
}[] = [
  {
    key: 'request_received',
    label: 'Request Received',
    description: 'Order request received by FIXBYTE INDIA and awaiting admin review.',
  },
  {
    key: 'under_review',
    label: 'Under Review',
    description: 'Scope, timeline, and custom requirements are being reviewed.',
  },
  {
    key: 'confirmed',
    label: 'Confirmed',
    description: 'Accepted by FIXBYTE INDIA admin. Project slot confirmed.',
  },
  {
    key: 'advance_pending',
    label: 'Advance Pending',
    description: 'Awaiting verified advance payment to initiate build sprint.',
  },
  {
    key: 'work_started',
    label: 'Work Started',
    description: 'Architecture, UI setup, and initial build have commenced.',
  },
  {
    key: 'in_progress',
    label: 'In Progress',
    description: 'Active development of selected modules and integrations.',
  },
  {
    key: 'review',
    label: 'Review',
    description: 'Preview build ready for customer review and testing.',
  },
  {
    key: 'revision',
    label: 'Revision',
    description: 'Applying requested customer refinements and polish.',
  },
  {
    key: 'completed',
    label: 'Completed',
    description: 'Final QA passed and release package prepared.',
  },
  {
    key: 'delivered',
    label: 'Delivered',
    description: 'Handover completed with credentials and support active.',
    isTerminal: true,
  },
  {
    key: 'cancelled',
    label: 'Cancelled',
    description: 'Order request was cancelled or rejected.',
    isTerminal: true,
  },
  {
    key: 'refunded',
    label: 'Refunded',
    description: 'Order closed and verified refund processed.',
    isTerminal: true,
  },
];

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  {
    label: string;
    tone: 'amber' | 'blue' | 'emerald' | 'rose';
    helper: string;
  }
> = {
  pending_verification: {
    label: 'Pending Verification',
    tone: 'amber',
    helper: 'Awaiting payment initiation or manual verification by FIXBYTE INDIA.',
  },
  verification_submitted: {
    label: 'Reference Submitted (Unverified)',
    tone: 'blue',
    helper: 'Customer reference logged. Awaiting manual verification by Admin.',
  },
  verified: {
    label: 'Payment Verified',
    tone: 'emerald',
    helper: 'Verified via server-side Razorpay signature or manual Admin confirmation.',
  },
  failed: {
    label: 'Payment Failed',
    tone: 'rose',
    helper: 'Payment attempt did not complete. You may retry or use UPI QR.',
  },
  rejected: {
    label: 'Verification Rejected',
    tone: 'rose',
    helper: 'Reference could not be matched. Please contact 7357204736.',
  },
};

export function getServiceById(
  serviceId: string,
  catalog: ServiceDefinition[] = SERVICES_CATALOG,
): ServiceDefinition | undefined {
  return catalog.find((s) => s.id === serviceId);
}

export function getFunctionById(functionId: string): StandardFunctionOption | undefined {
  return STANDARD_FUNCTIONS.find((f) => f.id === functionId);
}

export function getAddonById(addonId: string): SeparateQuoteAddon | undefined {
  return SEPARATE_QUOTE_ADDONS.find((a) => a.id === addonId);
}

export function getStatusLabel(status: ProjectStatus): string {
  return PROJECT_STATUS_STEPS.find((s) => s.key === status)?.label ?? status;
}
