export type ServiceCategory = 'core' | 'additional';

export type CoreServiceId = 'business_software' | 'android_app';
export type AdditionalServiceId =
  | 'business_website'
  | 'logo_design'
  | 'graphic_design'
  | 'social_media_creatives'
  | 'billing_software_setup'
  | 'video_editing'
  | 'photo_editing';

export type ServiceId = CoreServiceId | AdditionalServiceId | string;

export type PaymentMethod = 'upi' | 'cash';

export type PaymentStatus =
  | 'pending_verification'
  | 'verification_submitted'
  | 'verified'
  | 'failed'
  | 'rejected';

export type ProjectStatus =
  | 'request_received'
  | 'under_review'
  | 'confirmed'
  | 'advance_pending'
  | 'work_started'
  | 'in_progress'
  | 'review'
  | 'revision'
  | 'completed'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type AppSection =
  | 'dashboard'
  | 'services'
  | 'demos'
  | 'book'
  | 'orders'
  | 'payments'
  | 'maya'
  | 'support'
  | 'own';

export interface PricingConfig {
  softwareBasePrice: number;
  androidBasePrice: number;
  includedFunctionsLimit: number;
  extraFunctionPrice: number;
}

export interface ServiceDefinition {
  id: ServiceId;
  name: string;
  shortName: string;
  category: ServiceCategory;
  basePrice: number | null; // null = custom estimate
  startingLabel: string;
  summary: string;
  deliverables: string[];
  turnaround: string;
  supportsFunctionCalculator: boolean;
  enabled: boolean;
  image?: string;
}

export interface StandardFunctionOption {
  id: string;
  label: string;
  description: string;
  category: 'Core' | 'Operations' | 'Reporting' | 'Customer';
  recommendedFor: CoreServiceId[];
}

export interface SeparateQuoteAddon {
  id: string;
  label: string;
  detail: string;
}

export interface CouponCode {
  id: string;
  code: string;
  discountPercent: number;
  maxDiscountInr: number;
  description: string;
  active: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: 'Pricing' | 'Orders' | 'Payments' | 'Support';
}

export interface QuotationBreakdown {
  serviceId: ServiceId;
  serviceName: string;
  isCustomQuote: boolean;
  basePrice: number;
  selectedFunctionIds: string[];
  includedFunctionsLimit: number;
  includedCount: number;
  extraFunctionsCount: number;
  extraFunctionUnitPrice: number;
  extraFunctionsTotal: number;
  subtotal: number;
  couponCode: string;
  discountAmount: number;
  estimatedTotal: number;
  separateQuoteAddonIds: string[];
  hasSeparateQuoteItems: boolean;
}

export interface RevisionRequest {
  id: string;
  message: string;
  status: 'open' | 'completed';
  createdAt: string;
}

export interface BookingOrder {
  id: string;
  orderCode: string;
  ownerId: string;
  serviceId: ServiceId;
  serviceName: string;
  projectName: string;
  requirements: string;
  selectedFunctions: string[];
  extraFunctionsCount: number;
  separateQuoteAddons: string[];
  basePrice: number;
  extraFunctionsPrice: number;
  discountAmount: number;
  couponCode: string;
  estimatedTotal: number;
  isCustomQuote: boolean;
  customerName: string;
  mobile: string;
  address?: string;
  pincode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  projectStatus: ProjectStatus;
  paymentReference: string;
  screenshotLabel?: string;
  revisions?: RevisionRequest[];
  adminAcceptedAt?: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface PaymentRecord {
  id: string;
  ownerId: string;
  orderId: string;
  orderCode: string;
  projectName: string;
  customerName: string;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNumber: string;
  screenshotLabel?: string;
  status: PaymentStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface NotificationItem {
  id: string;
  ownerId: string;
  title: string;
  message: string;
  category: 'order' | 'payment' | 'status' | 'support';
  orderId: string;
  read: boolean;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface SupportTicket {
  id: string;
  ownerId: string;
  customerName: string;
  mobile: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface CallbackRequest {
  id: string;
  ownerId: string;
  customerName: string;
  mobile: string;
  preferredSlot: string;
  topic: string;
  status: 'pending' | 'completed';
  createdAt: string;
}

export interface CustomerReview {
  id: string;
  customerName: string;
  serviceName: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: string;
  description: string;
  label: 'Concept Design' | 'Demo Project' | 'Approved Client Work' | 'Live Project' | 'Prototype';
  imageUrl: string;
  highlights: string[];
  technologies?: string[];
  liveUrl?: string;
  demoId?: string;
  statusNote?: string;
  featured: boolean;
}

export type SoftwareDemoBuiltInType =
  | 'crm'
  | 'billing'
  | 'inventory'
  | 'medical'
  | 'hotel'
  | 'business'
  | 'custom';

export interface SoftwareDemoItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  badge: 'DEMO' | 'PROTOTYPE';
  summary: string;
  highlights: string[];
  builtInType: SoftwareDemoBuiltInType;
  externalUrl?: string;
  active: boolean;
  updatedAt: string;
}

export type ReferralSourceOption =
  | 'Google Search'
  | 'Justdial'
  | 'Instagram'
  | 'Facebook'
  | 'YouTube'
  | 'WhatsApp'
  | 'Friends / Referral'
  | 'Existing Customer'
  | 'Other';

export interface ReferralResponseRecord {
  id: string;
  visitorId: string;
  source: ReferralSourceOption;
  otherDetail?: string;
  createdAt: string;
}

export type EnquiryStatus = 'NEW' | 'CONTACTED' | 'CONVERTED' | 'REJECTED';

export interface CustomerEnquiry {
  id: string;
  customerName: string;
  phone: string;
  email: string;
  serviceRequested: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export type AnalyticsRange = 'daily' | 'weekly' | 'monthly';

export interface VisitorEventRecord {
  id: string;
  visitorId: string;
  sessionId: string;
  path: string;
  landingPage: string;
  referrer: string;
  trafficSource: string;
  device: 'Mobile' | 'Tablet' | 'Desktop';
  browser: string;
  os: string;
  location: string;
  createdAt: string;
}

export interface AnalyticsBucketPoint {
  key: string;
  label: string;
  visitors: number;
  uniqueVisitors: number;
  pageViews: number;
}

export interface AnalyticsBreakdownItem {
  label: string;
  count: number;
  percentage: number;
}

export interface AnalyticsSummary {
  range: AnalyticsRange;
  generatedAt: string;
  totals: {
    totalVisitors: number;
    uniqueVisitors: number;
    todayVisitors: number;
    liveActiveVisitors: number;
    totalPageViews: number;
    totalEnquiries: number;
    convertedEnquiries: number;
    newCustomers: number;
    conversionRate: number;
    totalReferralResponses: number;
  };
  series: AnalyticsBucketPoint[];
  devices: AnalyticsBreakdownItem[];
  browsers: AnalyticsBreakdownItem[];
  operatingSystems: AnalyticsBreakdownItem[];
  locations: AnalyticsBreakdownItem[];
  landingPages: AnalyticsBreakdownItem[];
  popularPages: AnalyticsBreakdownItem[];
  trafficSources: AnalyticsBreakdownItem[];
  referralSources: AnalyticsBreakdownItem[];
  recentVisits: VisitorEventRecord[];
}

export interface DashboardConfig {
  brandPositioning: string;
  brandMessage: string;
  heroHeadline: string;
  heroSubtext: string;
  bannerText: string;
  showBanner: boolean;
  sections: {
    trust: boolean;
    services: boolean;
    howWeWork: boolean;
    portfolio: boolean;
    customerExperience: boolean;
    mayaSupport: boolean;
    reviews: boolean;
    contactFooter: boolean;
  };
}

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface MayaMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  provider?: 'openai' | 'gemini';
  model?: string;
}

export interface MayaAdminConfig {
  provider: 'auto' | 'openai' | 'gemini';
  model: string;
  dailyLimitPerUser: number;
  customInstructions: string;
  approvedBusinessInfo: string;
  escalationNote: string;
}

export interface MayaConversationLog {
  id: string;
  maskedUser: string;
  questionPreview: string;
  replyPreview: string;
  provider: 'openai' | 'gemini' | 'unconfigured';
  model: string;
  escalated: boolean;
  createdAt: string;
}

