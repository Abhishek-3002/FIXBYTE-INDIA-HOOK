import type {
  CouponCode,
  DashboardConfig,
  FaqItem,
  PaymentMethod,
  PaymentStatus,
  PortfolioItem,
  PricingConfig,
  ProjectStatus,
  SeparateQuoteAddon,
  ServiceDefinition,
  SoftwareDemoItem,
  StandardFunctionOption,
} from '../types/fixbyte.ts';

export const OWNER_ADMIN_EMAIL = 'hiddenvirus3002@gmail.com';

export const BRAND_CONTACT = {
  brandName: 'FIXBYTE INDIA',
  tagline: 'Your Trusted Digital Growth Partner',
  primaryPhone: '7357204736',
  alternatePhone: '8000540156',
  whatsappNumber: '917357204736',
  email: 'fixbytesupports@gmail.com',
  upiId: '8000540156@YBL',
  upiNumber: '8000540156',
  footerCredit: 'Designed by Fixbyteindia',
  officeHours: 'Mon – Sat, 9:30 AM – 7:30 PM IST',
  ownerAdminEmails: [
    'hiddenvirus3002@gmail.com',
    'fixbytesupports@gmail.com',
    'tharthreadteam@gmail.com',
  ],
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
export const ANDROID_IMAGE_PATH = '/src/assets/images/service_android_app_1797076624984.jpg';
export const SOFTWARE_IMAGE_PATH = '/src/assets/images/service_business_software_1797076625329.jpg';
export const CMADD2_IMAGE_PATH = '/src/assets/images/cmadd2_medical_portal_1797233090430.jpg';
export const FIXBYTE_SITE_IMAGE_PATH = '/src/assets/images/fixbyte_agency_site_1797233089775.jpg';
export const VTS_SITE_IMAGE_PATH = '/src/assets/images/vts_client_website_1797233090367.jpg';
export const BIZDESK_CRM_IMAGE_PATH = '/src/assets/images/bizdesk_crm_dashboard_1797233091044.jpg';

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
  {
    id: 'ecommerce_website',
    name: 'E-commerce Websites',
    shortName: 'E-commerce Web',
    category: 'additional',
    basePrice: null,
    startingLabel: 'Custom Estimate',
    summary:
      'Complete online storefront with product catalogs, cart & checkout flow, order dashboard, and WhatsApp order notifications.',
    deliverables: [
      'Product catalog, categories & variants',
      'Cart, order placement & admin management',
      'Mobile-first checkout & WhatsApp alerts',
    ],
    turnaround: '7 – 14 business days',
    supportsFunctionCalculator: false,
    enabled: true,
  },
  {
    id: 'crm_software',
    name: 'CRM Software',
    shortName: 'CRM Software',
    category: 'additional',
    basePrice: 5000,
    startingLabel: '₹5,000',
    summary:
      'Lead pipelines, follow-up reminders, customer records, quotation tracking, and sales conversion reports tailored to your team.',
    deliverables: [
      'Lead capture & stage-wise pipeline board',
      'Customer directory & follow-up log',
      'Role-based staff access & CSV exports',
    ],
    turnaround: '7 – 14 business days',
    supportsFunctionCalculator: false,
    enabled: true,
  },
  {
    id: 'hotel_software',
    name: 'Hotel Website and Management Software',
    shortName: 'Hotel Software',
    category: 'additional',
    basePrice: null,
    startingLabel: 'Custom Estimate',
    summary:
      'Direct booking hotel website paired with room inventory board, check-in/out desk, tariff billing, and housekeeping status.',
    deliverables: [
      'Room showcase website with booking enquiry',
      'Live room availability & check-in desk',
      'Guest folio & printable GST invoice',
    ],
    turnaround: '7 – 14 business days',
    supportsFunctionCalculator: false,
    enabled: true,
  },
  {
    id: 'business_digital_solutions',
    name: 'Business Digital Solutions',
    shortName: 'Digital Solutions',
    category: 'additional',
    basePrice: null,
    startingLabel: 'Custom Estimate',
    summary:
      'End-to-end digital modernization combining web presence, WhatsApp workflows, analytics tracking, and operational automation.',
    deliverables: [
      'Digital audit & workflow roadmap',
      'Integrated web, enquiry & CRM tooling',
      'Ongoing technical guidance & handover',
    ],
    turnaround: '5 – 12 business days',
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
    label: 'Online Payment Integration',
    detail: 'Merchant checkout onboarding, payment webhooks, and settlement setup.',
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
    question: 'What happens after I submit an order request?',
    answer:
      'You receive an instant confirmation with your unique FIXBYTE INDIA Order ID. Our team then reviews your requirements, confirms final scope and schedule, and updates your live progress tracker across every milestone.',
  },
  {
    id: 'faq_3',
    category: 'Payments',
    question: 'Which payment methods are accepted and where is Cash available?',
    answer:
      'Online Payment via our official UPI QR Code (8000540156@YBL) or UPI Number (8000540156) is available across all locations in India. Cash payment is available strictly in Bikaner (334xxx pincodes, e.g., 334001). All UPI UTR references and Cash receipts are verified manually by our accounts team before marking Verified.',
  },
  {
    id: 'faq_4',
    category: 'Support',
    question: 'How can I request revisions or contact FIXBYTE INDIA directly?',
    answer:
      'You can submit revision notes directly inside My Projects once work begins, raise a ticket in Support, email fixbytesupports@gmail.com, or call/WhatsApp 7357204736 (alternate: 8000540156).',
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
  upi: {
    label: `Online UPI Payment (QR Code & UPI Number ${BRAND_CONTACT.upiNumber})`,
    shortLabel: 'Online UPI',
    instructions: [
      `Scan the official FIXBYTE INDIA UPI QR code or pay directly using UPI ID ${BRAND_CONTACT.upiId} or UPI Number ${BRAND_CONTACT.upiNumber}.`,
      'Mention your FIXBYTE Order ID in the UPI remarks field.',
      'Submit your 12-digit UTR / UPI transaction reference in My Projects for manual Admin verification.',
    ],
    verificationNote:
      'Available across all cities & pincodes in India. UPI references are verified manually by our team—never auto-marked as Verified.',
  },
  cash: {
    label: 'Cash Payment (Bikaner Only — 334xxx Pincodes)',
    shortLabel: 'Cash (Bikaner Only)',
    instructions: [
      'Available exclusively for customers located in Bikaner (valid Bikaner pincodes such as 334001–334999).',
      'Pay in person at the FIXBYTE INDIA Bikaner desk or to an authorized representative and collect a receipt carrying your Order ID.',
      'Admin logs and verifies received cash before issuing your verified digital receipt.',
    ],
    verificationNote:
      'Cash payments are only offered in Bikaner (334xxx) and stay Pending Verification until confirmed by FIXBYTE INDIA Admin.',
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
    helper: 'Manually verified and confirmed by FIXBYTE INDIA accounts team.',
  },
  failed: {
    label: 'Payment Failed',
    tone: 'rose',
    helper: 'Payment attempt did not complete. Please retry via UPI QR or UPI Number.',
  },
  rejected: {
    label: 'Verification Rejected',
    tone: 'rose',
    helper: 'Reference could not be matched. Please contact 7357204736.',
  },
};

export const DEFAULT_DASHBOARD_CONFIG: DashboardConfig = {
  brandPositioning: 'Your Trusted Digital Growth Partner',
  brandMessage: 'We turn your ideas into professional digital solutions.',
  heroHeadline: "Let's Build Something Amazing Together.",
  heroSubtext:
    'Professional websites, mobile apps and digital solutions designed to help your business grow.',
  bannerText: '',
  showBanner: false,
  sections: {
    trust: true,
    services: true,
    howWeWork: true,
    portfolio: true,
    customerExperience: true,
    mayaSupport: true,
    reviews: true,
    contactFooter: true,
  },
};

export const DEFAULT_PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    id: 'port-cmadd2',
    title: 'CMADD2 – Medical Distribution Website',
    category: 'Healthcare & Distribution Web',
    description:
      'Dedicated medical wholesale distribution web platform built for pharmaceutical stock browsing, distributor enquiries, and fast mobile access for pharmacy buyers.',
    label: 'Live Project',
    imageUrl: CMADD2_IMAGE_PATH,
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Vercel'],
    liveUrl: 'https://cmadd-2.vercel.app/',
    demoId: 'demo-medical',
    highlights: [
      'Live deployed medical distribution portal',
      'Responsive catalog layout for pharmacy buyers',
      'Fast mobile-first enquiry and ordering UX',
    ],
    featured: true,
  },
  {
    id: 'port-fixbyte-official',
    title: 'FIXBYTE INDIA – Official Agency Website',
    category: 'IT Agency & SaaS Platform',
    description:
      'Official FIXBYTE INDIA web platform featuring interactive service builders, transparent software & website pricing, customer order tracking, Maya AI assistant, and 2FA Admin Desk.',
    label: 'Live Project',
    imageUrl: FIXBYTE_SITE_IMAGE_PATH,
    technologies: ['React', 'TypeScript', 'Express', 'Firebase'],
    liveUrl: 'SELF_ORIGIN',
    demoId: 'demo-business',
    highlights: [
      'Click-to-customise website & software calculators',
      'Customer account hub, UPI QR & Bikaner cash checkout',
      'Real-time visitor analytics & protected Owner Admin Desk',
    ],
    featured: true,
  },
  {
    id: 'port-vts-client',
    title: 'VTS – Client Website',
    category: 'Business Website Development',
    description:
      'Custom-engineered corporate client website crafted for clean service presentation, structured enquiries, and responsive performance across desktop and mobile devices.',
    label: 'Approved Client Work',
    imageUrl: VTS_SITE_IMAGE_PATH,
    technologies: ['React', 'TypeScript', 'Responsive UI'],
    liveUrl: '',
    statusNote: 'Live URL can be verified & linked anytime from Admin Portfolio Management.',
    highlights: [
      'Clean corporate structure built to client specifications',
      'Mobile-responsive pages with direct enquiry workflows',
      'SEO-ready markup and fast asset delivery',
    ],
    featured: true,
  },
  {
    id: 'port-bizdesk-crm',
    title: 'BIZDESK CRM – Business Management Software',
    category: 'CRM & Business Software',
    description:
      'Interactive CRM and business operations software prototype featuring lead pipeline stages, customer follow-up tracking, and real-time conversion metrics.',
    label: 'Prototype',
    imageUrl: BIZDESK_CRM_IMAGE_PATH,
    technologies: ['React', 'TypeScript', 'CRM Pipeline', 'Analytics'],
    liveUrl: '',
    demoId: 'demo-crm',
    statusNote: 'Interactive DEMO / PROTOTYPE available — test live with sample data.',
    highlights: [
      'Lead management & stage-wise pipeline tracking',
      'Zero-signup interactive browser demonstration',
      'Customizable for sales teams, distributors & agencies',
    ],
    featured: true,
  },
];

export const DEFAULT_SOFTWARE_DEMOS: SoftwareDemoItem[] = [
  {
    id: 'demo-crm',
    slug: 'bizdesk-crm',
    title: 'CRM Software (BizDesk CRM)',
    category: 'Sales & Leads',
    badge: 'PROTOTYPE',
    summary:
      'Manage leads, move prospects across pipeline stages, track deal value, and log follow-up notes with zero setup.',
    highlights: ['Add & search leads', 'Move pipeline stages live', 'Estimated pipeline value'],
    builtInType: 'crm',
    active: true,
    updatedAt: '2026-12-13T00:00:00.000Z',
  },
  {
    id: 'demo-billing',
    slug: 'gst-billing',
    title: 'Billing Software (GST Counter)',
    category: 'Invoicing & GST',
    badge: 'DEMO',
    summary:
      'Create itemized GST invoices with live CGST/SGST tax breakdown, discount calculation, and instant printable receipt preview.',
    highlights: ['Add/remove invoice line items', 'Automatic CGST + SGST math', 'Print-ready bill summary'],
    builtInType: 'billing',
    active: true,
    updatedAt: '2026-12-13T00:00:00.000Z',
  },
  {
    id: 'demo-inventory',
    slug: 'inventory-manager',
    title: 'Inventory Management Software',
    category: 'Stock & Warehouse',
    badge: 'DEMO',
    summary:
      'Track product SKUs, record live stock-in and stock-out movements, add new items, and spot low-stock reorder alerts instantly.',
    highlights: ['One-click Stock In / Stock Out', 'Automatic low-stock alerts', 'Total stock valuation'],
    builtInType: 'inventory',
    active: true,
    updatedAt: '2026-12-13T00:00:00.000Z',
  },
  {
    id: 'demo-medical',
    slug: 'medical-distributor',
    title: 'Medical Distributor Management Software',
    category: 'Pharma & Wholesale',
    badge: 'DEMO',
    summary:
      'Batch-and-expiry aware pharmaceutical distribution desk with wholesale PTR/PTS margins and instant chemist order builder.',
    highlights: ['Batch & expiry tracking', 'Chemist wholesale order cart', 'GST & margin preview'],
    builtInType: 'medical',
    active: true,
    updatedAt: '2026-12-13T00:00:00.000Z',
  },
  {
    id: 'demo-hotel',
    slug: 'hotel-management',
    title: 'Hotel Management Software',
    category: 'Hospitality Desk',
    badge: 'PROTOTYPE',
    summary:
      'Visual room availability board (Available / Occupied / Cleaning) with instant guest check-in, check-out, and night-tariff billing.',
    highlights: ['Live room status grid', 'Quick check-in & check-out', 'Auto room tariff calculator'],
    builtInType: 'hotel',
    active: true,
    updatedAt: '2026-12-13T00:00:00.000Z',
  },
  {
    id: 'demo-business',
    slug: 'business-management',
    title: 'Business Management Software',
    category: 'Operations & Cashbook',
    badge: 'PROTOTYPE',
    summary:
      'Unified daily operations desk combining income/expense cashbook entries, staff attendance toggles, and net daily cashflow.',
    highlights: ['Live income & expense ledger', 'Staff attendance check-in', 'Real-time net cash summary'],
    builtInType: 'business',
    active: true,
    updatedAt: '2026-12-13T00:00:00.000Z',
  },
];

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
