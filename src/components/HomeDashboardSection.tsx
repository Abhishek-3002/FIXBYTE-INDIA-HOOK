import React, { useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  BedDouble,
  Bell,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Code2,
  Compass,
  ExternalLink,
  FileDown,
  FileUp,
  Film,
  FlaskConical,
  FolderKanban,
  Globe,
  Headphones,
  Layers,
  LifeBuoy,
  Mail,
  Megaphone,
  MessageCircle,
  MessageSquareText,
  Palette,
  Phone,
  Receipt,
  RefreshCw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { BRAND_CONTACT, HERO_IMAGE_PATH } from '../data/catalog.ts';
import type {
  BookingOrder,
  CustomerReview,
  DashboardConfig,
  FaqItem,
  PortfolioItem,
  ReferralSourceOption,
  ServiceId,
  SoftwareDemoItem,
} from '../types/fixbyte.ts';
import { REFERRAL_SOURCES } from '../utils/analytics.ts';
import { buildGeneralWhatsAppUrl } from '../utils/whatsapp.ts';

interface HomeDashboardSectionProps {
  config: DashboardConfig;
  portfolioItems: PortfolioItem[];
  softwareDemos: SoftwareDemoItem[];
  faqs: FaqItem[];
  approvedReviews: CustomerReview[];
  userEmail: string | null;
  userDisplayName: string | null;
  customerOrders: BookingOrder[];
  visitorId: string;
  referralAnswered: boolean;
  onReferralAnswered: (source: ReferralSourceOption) => void;
  onExploreServices: (focusServiceId?: ServiceId) => void;
  onCustomiseService: (serviceId: ServiceId) => void;
  onOpenDemos: (demoId?: string) => void;
  onOpenProjects: () => void;
  onOpenMaya: () => void;
  onOpenSupport: () => void;
  onOpenAccount: () => void;
}

const TRUST_POINTS = [
  {
    title: 'Personalised Solutions',
    description: 'Every website, app, and workflow is planned around your actual business operations.',
    icon: UserCheck,
  },
  {
    title: 'Transparent Communication',
    description: 'Clear scope discussions, realistic timelines, and honest updates with no surprises.',
    icon: MessageCircle,
  },
  {
    title: 'Customised Development',
    description: 'Select the exact features your team needs instead of paying for bloated templates.',
    icon: Code2,
  },
  {
    title: 'Dedicated Customer Support',
    description: 'Reach our support team directly on WhatsApp, phone, email, or inside the app.',
    icon: Headphones,
  },
  {
    title: 'Project Progress Updates',
    description: 'Follow every stage of your project from initial review to final handover.',
    icon: FolderKanban,
  },
  {
    title: 'Quality-Focused Work',
    description: 'Clean interfaces, dependable code, and thorough checking before delivery.',
    icon: ShieldCheck,
  },
  {
    title: 'Professional Design',
    description: 'Modern, responsive layouts tailored to build confidence with your customers.',
    icon: Palette,
  },
  {
    title: 'Support After Delivery',
    description: 'Guided onboarding, handover documentation, and ongoing assistance when you need it.',
    icon: LifeBuoy,
  },
] as const;

interface DashboardServiceCard {
  id: ServiceId;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

// All 10 official FIXBYTE INDIA services — zero prices on Home Dashboard (prices appear only on Services / Builder).
const DASHBOARD_SERVICES: DashboardServiceCard[] = [
  {
    id: 'business_website',
    name: 'Business Website Development',
    description:
      'Responsive corporate websites, service portals, and SEO-ready landing pages designed to convert visitors into enquiries.',
    icon: Globe,
  },
  {
    id: 'ecommerce_website',
    name: 'E-commerce Websites',
    description:
      'Online product catalogs, shopping carts, order management panels, and WhatsApp order notifications built for Indian retail.',
    icon: ShoppingBag,
  },
  {
    id: 'business_software',
    name: 'Custom Software Development',
    description:
      'Tailored web and desktop business software for stock registers, dispatch, reporting, and multi-user operations.',
    icon: Code2,
  },
  {
    id: 'billing_software_setup',
    name: 'Billing Software Setup',
    description:
      'GST-ready counter billing setup, thermal/A4 invoice templates, barcode scanners, and hands-on staff training.',
    icon: Receipt,
  },
  {
    id: 'crm_software',
    name: 'CRM Software',
    description:
      'Lead tracking pipelines, follow-up reminders, quotation logs, and customer directories tailored for your sales team.',
    icon: Users,
  },
  {
    id: 'hotel_software',
    name: 'Hotel Website and Management Software',
    description:
      'Direct booking hotel website paired with room status boards, check-in/out desk, and guest tariff billing.',
    icon: BedDouble,
  },
  {
    id: 'logo_design',
    name: 'Logo and Graphic Design',
    description:
      'Distinctive business logos, brochures, visiting cards, product catalogs, and print-ready brand identity packs.',
    icon: Palette,
  },
  {
    id: 'social_media_creatives',
    name: 'Social Media Creatives',
    description:
      'Cohesive campaign banners, offer posts, and festival creatives sized for Instagram, Facebook, and WhatsApp.',
    icon: Megaphone,
  },
  {
    id: 'video_editing',
    name: 'Video and Photo Editing',
    description:
      'Promotional reels, explainer videos, product photography retouching, background isolation, and catalog color grading.',
    icon: Film,
  },
  {
    id: 'business_digital_solutions',
    name: 'Business Digital Solutions',
    description:
      'Complete digital setup uniting websites, Android apps, WhatsApp lead capture, analytics, and workflow automation.',
    icon: Briefcase,
  },
];

const WORKFLOW_STEPS = [
  {
    step: 'STEP 1',
    title: 'Share Your Idea',
    description: 'Tell us about your business goals, workflows, and requirements.',
  },
  {
    step: 'STEP 2',
    title: 'Discuss Your Project',
    description: 'Our team studies your workflow and prepares a transparent proposal.',
  },
  {
    step: 'STEP 3',
    title: 'Development Begins',
    description: 'Clean engineering and UI design progress with clear milestone updates.',
  },
  {
    step: 'STEP 4',
    title: 'Review and Delivery',
    description:
      'Review your live build, request refinements within agreed scope, and launch with support.',
  },
] as const;

const CUSTOMER_CONTROL_ITEMS = [
  { label: 'Submit project requirements', icon: ClipboardCheck },
  { label: 'Track project progress', icon: FolderKanban },
  { label: 'Communicate with the team', icon: MessageCircle },
  { label: 'Upload reference files', icon: FileUp },
  { label: 'Request revisions', icon: RefreshCw },
  { label: 'View payment records', icon: Receipt },
  { label: 'Download invoices', icon: FileDown },
  { label: 'Receive important notifications', icon: Bell },
] as const;

function resolvePortfolioLiveUrl(liveUrl?: string): string | null {
  const trimmed = (liveUrl || '').trim();
  if (!trimmed) return null;
  if (trimmed === 'SELF_ORIGIN') {
    return typeof window !== 'undefined' ? window.location.origin : null;
  }
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

export function HomeDashboardSection({
  config,
  portfolioItems,
  softwareDemos,
  faqs,
  approvedReviews,
  userEmail,
  userDisplayName,
  customerOrders,
  visitorId,
  referralAnswered,
  onReferralAnswered,
  onExploreServices,
  onCustomiseService,
  onOpenDemos,
  onOpenProjects,
  onOpenMaya,
  onOpenSupport,
  onOpenAccount,
}: HomeDashboardSectionProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activePortfolioItem, setActivePortfolioItem] = useState<PortfolioItem | null>(null);

  // "How Did You Find Us?" survey state
  const [selectedReferral, setSelectedReferral] = useState<ReferralSourceOption | null>(null);
  const [referralOtherText, setReferralOtherText] = useState('');
  const [referralSubmitting, setReferralSubmitting] = useState(false);
  const [referralJustSaved, setReferralJustSaved] = useState(false);
  const [referralError, setReferralError] = useState('');

  // Homepage FAQ accordion state
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  // Public Project Enquiry Form state (with honeypot spam trap)
  const [enqName, setEnqName] = useState(userDisplayName ?? '');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqEmail, setEnqEmail] = useState(userEmail ?? '');
  const [enqService, setEnqService] = useState<string>(DASHBOARD_SERVICES[0].name);
  const [enqMessage, setEnqMessage] = useState('');
  const [enqHoneypot, setEnqHoneypot] = useState('');
  const [enqBusy, setEnqBusy] = useState(false);
  const [enqError, setEnqError] = useState('');
  const [enqSuccessId, setEnqSuccessId] = useState('');

  const activeProjectsCount = customerOrders.filter(
    (o) => !['delivered', 'cancelled', 'refunded'].includes(o.projectStatus),
  ).length;

  const firstName =
    userDisplayName?.trim().split(/\s+/)[0] || userEmail?.split('@')[0] || '';

  const activeDemos = softwareDemos.filter((d) => d.active);

  const handleSubmitReferral = async (source: ReferralSourceOption) => {
    setSelectedReferral(source);
    if (source === 'Other' && !referralOtherText.trim()) {
      return;
    }
    setReferralSubmitting(true);
    setReferralError('');
    try {
      const res = await fetch('/api/referrals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorId,
          source,
          otherDetail: source === 'Other' ? referralOtherText.trim() : undefined,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Could not save response.');
      }
      setReferralJustSaved(true);
      onReferralAnswered(source);
    } catch (err) {
      setReferralError(err instanceof Error ? err.message : 'Unable to save right now.');
    } finally {
      setReferralSubmitting(false);
    }
  };

  const handleSubmitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnqError('');
    setEnqSuccessId('');
    setEnqBusy(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: enqName,
          phone: enqPhone,
          email: enqEmail,
          serviceRequested: enqService,
          message: enqMessage,
          companyWebsite: enqHoneypot,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        submitted?: boolean;
        id?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Please check your details and try again.');
      }
      setEnqSuccessId(data.id || 'RECEIVED');
      setEnqMessage('');
      setEnqPhone('');
    } catch (err) {
      setEnqError(err instanceof Error ? err.message : 'Could not submit enquiry.');
    } finally {
      setEnqBusy(false);
    }
  };

  return (
    <div data-testid="home-dashboard" className="space-y-16 pb-16">
      {/* Optional Admin Announcement Banner */}
      {config.showBanner && config.bannerText.trim() && (
        <div className="pt-4">
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs sm:text-sm text-blue-900 font-medium flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
              <span>{config.bannerText}</span>
            </span>
          </div>
        </div>
      )}

      {/* 1. DASHBOARD HERO SECTION */}
      <section className="pt-6 md:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-6 sm:p-9 lg:p-10">
            <div className="space-y-5">
              {/* Verified-style FIXBYTE INDIA brand identity */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm font-semibold text-blue-700">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <BadgeCheck className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                  <span>FIXBYTE INDIA</span>
                </span>
                <span aria-hidden="true" className="hidden sm:inline text-slate-300">
                  ·
                </span>
                <span className="text-slate-600 font-medium">{config.brandPositioning}</span>
              </div>

              <h1
                className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight text-slate-900 leading-[1.1]"
                style={{ textWrap: 'balance' }}
              >
                {config.heroHeadline}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {config.heroSubtext}
              </p>

              <p className="text-sm font-medium text-slate-800 pt-1">
                {config.brandMessage}
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-testid="dashboard-explore-services-btn"
                onClick={() => onExploreServices()}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explore Our Services</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                data-testid="hero-try-demos-btn"
                onClick={() => onOpenDemos()}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:border-blue-400 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FlaskConical className="w-4 h-4 shrink-0 text-blue-700" aria-hidden="true" />
                <span>Try Live Demos</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[260px] lg:min-h-[400px] relative">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="FIXBYTE INDIA digital product studio workspace showing web and mobile engineering"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-50 via-white to-slate-100 flex flex-col items-center justify-center p-8 text-center">
                <Layers className="w-12 h-12 text-blue-700 mb-3" aria-hidden="true" />
                <p className="text-base font-bold text-slate-900">FIXBYTE INDIA</p>
                <p className="text-sm text-slate-600 mt-1">{config.brandPositioning}</p>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Personalized Context Strip */}
        <div className="mt-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {userEmail ? (
            <>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-blue-700">Welcome back, {firstName}</p>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {activeProjectsCount > 0
                    ? `You have ${activeProjectsCount} active project${activeProjectsCount === 1 ? '' : 's'} with FIXBYTE INDIA.`
                    : 'Your FIXBYTE INDIA project workspace is ready.'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Review live milestones, share revision notes, or submit a new digital project brief.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onOpenProjects}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  View My Projects
                </button>
                <button
                  type="button"
                  onClick={() => onExploreServices()}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-semibold hover:border-blue-400 hover:text-blue-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Start a New Project
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-blue-700">Start Your Digital Journey</p>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Ready to build your website or business software?
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Talk directly with our engineering team on WhatsApp or sign in to manage your orders.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href={buildGeneralWhatsAppUrl(
                    'Hello FIXBYTE INDIA, I am ready to discuss my project idea with your team.',
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 text-white text-xs sm:text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap"
                >
                  <span>Talk to Our Team</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-semibold hover:border-blue-400 hover:text-blue-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Customer Login / Register
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* 2. OUR WORK – BUILT BY FIXBYTE INDIA (COMPLETED PROJECTS PORTFOLIO) */}
      {config.sections.portfolio && (
        <section
          aria-labelledby="portfolio-heading"
          data-testid="completed-projects-section"
          className="space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Real Websites &amp; Software Builds
              </p>
              <h2 id="portfolio-heading" className="text-2xl sm:text-3xl font-bold text-slate-900">
                OUR WORK – BUILT BY FIXBYTE INDIA
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Explore real websites, client web applications, and interactive software prototypes
                engineered by the FIXBYTE INDIA team.
              </p>
            </div>
          </div>

          {portfolioItems.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
              <Compass className="w-8 h-8 text-blue-700 mx-auto" aria-hidden="true" />
              <p className="text-base font-bold text-slate-900">
                Portfolio showcase is being updated
              </p>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                Talk to our team on WhatsApp to see tailored previews relevant to your industry.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {portfolioItems.map((item) => {
                const resolvedLiveUrl = resolvePortfolioLiveUrl(item.liveUrl);
                return (
                  <article
                    key={item.id}
                    data-testid={`portfolio-card-${item.id}`}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-blue-300 transition-colors"
                  >
                    <div className="aspect-[16/9] bg-slate-100 border-b border-slate-100 overflow-hidden">
                      <img
                        src={item.imageUrl}
                        alt={`${item.title} — ${item.category}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                          <span className="font-semibold text-blue-700">{item.category}</span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="font-mono font-semibold text-slate-700">
                            {item.label}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {item.description}
                        </p>
                        {item.technologies && item.technologies.length > 0 && (
                          <p className="text-xs font-mono text-slate-500 pt-1">
                            Tech: {item.technologies.join(' · ')}
                          </p>
                        )}
                        {item.statusNote && (
                          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-1.5">
                            {item.statusNote}
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                        {resolvedLiveUrl && (
                          <a
                            href={resolvedLiveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap"
                          >
                            <span>Live Website</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </a>
                        )}
                        {item.demoId && (
                          <button
                            type="button"
                            onClick={() => onOpenDemos(item.demoId)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <FlaskConical className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Try Demo</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setActivePortfolioItem(item)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700 cursor-pointer whitespace-nowrap"
                        >
                          <span>Details</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 3. LIVE SOFTWARE DEMONSTRATIONS SPOTLIGHT */}
      {activeDemos.length > 0 && (
        <section
          aria-labelledby="demos-spotlight-heading"
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-9 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Interactive Browser Sandboxes · Zero Sign-Up Required
              </p>
              <h2
                id="demos-spotlight-heading"
                className="text-2xl sm:text-3xl font-bold text-slate-900"
              >
                TRY OUR SOFTWARE – LIVE DEMO
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Test our CRM, GST Billing, Inventory, Medical Distribution, Hotel, and Business
                Management software right now with sample data.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenDemos()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 text-white text-xs sm:text-sm font-semibold hover:bg-blue-800 whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              <span>Open All Live Demos</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeDemos.map((demo) => (
              <article
                key={demo.id}
                className="p-5 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col justify-between space-y-4 hover:border-blue-300 transition-colors"
              >
                <div className="space-y-1.5">
                  <p className="text-[11px] font-mono font-semibold text-blue-700">
                    {demo.badge} · {demo.category}
                  </p>
                  <h3 className="text-base font-bold text-slate-900">{demo.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{demo.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDemos(demo.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  <span>Try Live Demo</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 4. HOW DID YOU FIND US? (HIDDEN ONCE VISITOR ALREADY ANSWERED) */}
      {(!referralAnswered || referralJustSaved) && (
        <section
          aria-labelledby="referral-survey-heading"
          data-testid="referral-survey-section"
          className="bg-white border border-blue-200 rounded-2xl p-6 sm:p-8 space-y-5"
        >
          {referralJustSaved ? (
            <div
              data-testid="referral-thankyou"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    धन्यवाद! Thank you for sharing how you found FIXBYTE INDIA.
                  </p>
                  <p className="text-xs text-slate-600">
                    Recorded response: <strong>{selectedReferral}</strong>. We will not ask again on
                    this device.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Quick 1-Click Feedback
                </p>
                <h2
                  id="referral-survey-heading"
                  className="text-xl sm:text-2xl font-bold text-slate-900"
                >
                  आपको FIXBYTE INDIA के बारे में कैसे पता चला?
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Select one option below to help us serve you better.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {REFERRAL_SOURCES.map((option) => {
                  const active = selectedReferral === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={referralSubmitting}
                      data-testid={`referral-opt-${option.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                      onClick={() => void handleSubmitReferral(option)}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-blue-400 hover:bg-blue-50/40'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>

              {selectedReferral === 'Other' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!referralOtherText.trim()) return;
                    void handleSubmitReferral('Other');
                  }}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-lg"
                >
                  <input
                    type="text"
                    value={referralOtherText}
                    onChange={(e) => setReferralOtherText(e.target.value)}
                    placeholder="Please specify where you found FIXBYTE INDIA..."
                    className="flex-1 h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={referralSubmitting || !referralOtherText.trim()}
                    className="px-4 h-10 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    Submit Answer
                  </button>
                </form>
              )}

              {referralError && (
                <p className="text-xs font-medium text-rose-700">{referralError}</p>
              )}
            </>
          )}
        </section>
      )}

      {/* 5. OUR SERVICES SECTION (ALL 10 SERVICES · ZERO PRICES ON HOME · WHATSAPP ENQUIRY) */}
      {config.sections.services && (
        <section aria-labelledby="dashboard-services-heading" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Complete IT &amp; Digital Capabilities
              </p>
              <h2
                id="dashboard-services-heading"
                className="text-2xl sm:text-3xl font-bold text-slate-900"
              >
                Our Services
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Explore any service to customise features in our interactive builder or send an
                instant WhatsApp enquiry to our team.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onExploreServices()}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              <span>Open Service &amp; Price Builder</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {DASHBOARD_SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <article
                  key={svc.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-5 hover:border-blue-300 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                      {svc.name}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{svc.description}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => onExploreServices(svc.id)}
                      className="w-full py-2 px-3 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Explore Service</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                    <a
                      href={buildGeneralWhatsAppUrl(
                        `Hello FIXBYTE INDIA, I want an enquiry for ${svc.name}. Please share details and consultation availability.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:border-emerald-400 hover:text-emerald-700 transition-colors text-center"
                    >
                      WhatsApp Enquiry
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 6. TRUST SECTION — WHY CHOOSE FIXBYTE INDIA? */}
      {config.sections.trust && (
        <section aria-labelledby="trust-heading" className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Built On Clarity &amp; Craft
            </p>
            <h2 id="trust-heading" className="text-2xl sm:text-3xl font-bold text-slate-900">
              Why Choose FIXBYTE INDIA?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              We focus on clear communication, clean engineering, and dependable support so you
              always know how your project is progressing.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TRUST_POINTS.map((point) => {
              const Icon = point.icon;
              return (
                <article
                  key={point.title}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 hover:border-blue-300 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{point.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {point.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 7. OUR DEVELOPMENT PROCESS */}
      {config.sections.howWeWork && (
        <section aria-labelledby="how-we-work-heading" className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Simple &amp; Structured Process
            </p>
            <h2 id="how-we-work-heading" className="text-2xl sm:text-3xl font-bold text-slate-900">
              Our Development Process
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Four clear steps from your initial idea to final handover, keeping you informed at
              every milestone.
            </p>
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW_STEPS.map((item, idx) => (
              <li
                key={item.step}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 relative"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-blue-700">{item.step}</span>
                  <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 font-mono text-xs font-bold flex items-center justify-center">
                    0{idx + 1}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* 8. CUSTOMER EXPERIENCE — YOUR PROJECT. YOUR CONTROL. */}
      {config.sections.customerExperience && (
        <section
          aria-labelledby="customer-control-heading"
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-9 space-y-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Customer Workspace
              </p>
              <h2
                id="customer-control-heading"
                className="text-2xl sm:text-3xl font-bold text-slate-900"
              >
                Your Project. Your Control.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Manage every part of your engagement with FIXBYTE INDIA directly from your customer
                account—transparent, organised, and accessible anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenProjects}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-semibold hover:border-blue-400 hover:text-blue-700 whitespace-nowrap self-start lg:self-auto cursor-pointer"
            >
              <span>Open My Projects</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {CUSTOMER_CONTROL_ITEMS.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.label}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-blue-700 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-slate-900">
                    {cap.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 9. MAYA AI SUPPORT SECTION */}
      {config.sections.mayaSupport && (
        <section
          aria-labelledby="maya-support-heading"
          className="bg-gradient-to-br from-blue-700 to-blue-900 text-white rounded-2xl p-6 sm:p-9 lg:p-10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-100">
                <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Instant Guidance &amp; Human Support</span>
              </div>
              <h2
                id="maya-support-heading"
                className="text-2xl sm:text-3xl font-extrabold tracking-tight"
              >
                Meet Maya – Your FIXBYTE INDIA Assistant
              </h2>
              <p className="text-sm sm:text-base text-blue-100 leading-relaxed max-w-2xl">
                Have questions? Maya can help you explore services, understand the process and
                connect with our support team.
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-2.5">
              <button
                type="button"
                onClick={onOpenMaya}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-blue-800 text-sm font-bold hover:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Chat with Maya</span>
              </button>

              <a
                href={buildGeneralWhatsAppUrl(
                  'Hello FIXBYTE INDIA Support, I would like assistance with a project.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-blue-800/80 border border-blue-500/50 text-white text-xs sm:text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                <span>WhatsApp Support</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={onOpenSupport}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-blue-800/80 border border-blue-500/50 text-white text-xs sm:text-sm font-semibold hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Create Support Ticket</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 10. CUSTOMER REVIEWS SECTION (STRICTLY GENUINE ADMIN-APPROVED REVIEWS ONLY) */}
      {config.sections.reviews && (
        <section aria-labelledby="dashboard-reviews-heading" className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Genuine Customer Feedback
            </p>
            <h2
              id="dashboard-reviews-heading"
              className="text-2xl sm:text-3xl font-bold text-slate-900"
            >
              Customer Reviews
            </h2>
          </div>

          {approvedReviews.length === 0 ? (
            <div
              data-testid="empty-reviews-card"
              className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3"
            >
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
                <Star className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-base sm:text-lg font-bold text-slate-900">
                Your feedback will help us grow. Be our first reviewer.
              </p>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                We only publish authentic, Admin-approved customer reviews from real FIXBYTE INDIA
                project engagements.
              </p>
              <button
                type="button"
                onClick={onOpenProjects}
                className="mt-1 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
              >
                <span>Share Feedback from My Projects</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {approvedReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-1 text-amber-500"
                      aria-label={`${rev.rating} out of 5 stars`}
                    >
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-current" aria-hidden="true" />
                      ))}
                    </div>
                    <span className="text-xs font-medium text-blue-700">{rev.serviceName}</span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>
                  <p className="text-xs font-semibold text-slate-900 pt-2 border-t border-slate-100">
                    {rev.customerName}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 11. FREQUENTLY ASKED QUESTIONS */}
      {faqs.length > 0 && (
        <section aria-labelledby="home-faq-heading" className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Clear Answers Upfront
            </p>
            <h2 id="home-faq-heading" className="text-2xl sm:text-3xl font-bold text-slate-900">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-200">
            {faqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-semibold text-slate-900">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-blue-700' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 12. QUICK PROJECT ENQUIRY & DIRECT CONTACT */}
      {config.sections.contactFooter && (
        <section
          aria-labelledby="contact-cta-heading"
          data-testid="home-enquiry-section"
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-9"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>FIXBYTE INDIA · DIRECT SUPPORT</span>
              </div>
              <h2
                id="contact-cta-heading"
                className="text-2xl sm:text-3xl font-bold text-slate-900"
              >
                Send a Project Enquiry
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Share your requirement below and our team will contact you with a clear roadmap.
                Prefer instant chat? Reach us directly on WhatsApp or phone.
              </p>

              <dl className="space-y-2 text-xs text-slate-700 pt-2">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                  <span>
                    WhatsApp / Call:{' '}
                    <strong className="font-mono text-slate-900">{BRAND_CONTACT.primaryPhone}</strong> ·
                    Alt: <strong className="font-mono text-slate-900">{BRAND_CONTACT.alternatePhone}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                  <a href={`mailto:${BRAND_CONTACT.email}`} className="font-semibold text-blue-700 hover:underline">
                    {BRAND_CONTACT.email}
                  </a>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <a
                  href={buildGeneralWhatsAppUrl(
                    'Hello FIXBYTE INDIA, let us discuss my next digital project.',
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 text-white text-xs sm:text-sm font-semibold hover:bg-blue-800 whitespace-nowrap"
                >
                  <span>WhatsApp Us</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
                <a
                  href={`tel:+91${BRAND_CONTACT.primaryPhone}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-semibold hover:border-blue-400 hover:text-blue-700 whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Call {BRAND_CONTACT.primaryPhone}</span>
                </a>
              </div>
            </div>

            <form
              onSubmit={handleSubmitEnquiry}
              className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
            >
              {/* Hidden Honeypot Anti-Spam Input */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={enqHoneypot}
                onChange={(e) => setEnqHoneypot(e.target.value)}
                className="hidden"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-800">Full Name *</span>
                  <input
                    type="text"
                    required
                    data-testid="enquiry-name-input"
                    value={enqName}
                    onChange={(e) => setEnqName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-800">Mobile / WhatsApp (10 digits) *</span>
                  <input
                    type="tel"
                    required
                    data-testid="enquiry-phone-input"
                    value={enqPhone}
                    onChange={(e) => setEnqPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm font-mono text-slate-900"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-800">Email (Optional)</span>
                  <input
                    type="email"
                    data-testid="enquiry-email-input"
                    value={enqEmail}
                    onChange={(e) => setEnqEmail(e.target.value)}
                    placeholder="you@business.com"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-800">Service Interested In *</span>
                  <select
                    data-testid="enquiry-service-select"
                    value={enqService}
                    onChange={(e) => setEnqService(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                  >
                    {DASHBOARD_SERVICES.map((svc) => (
                      <option key={svc.id} value={svc.name}>
                        {svc.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-800">Project Requirement *</span>
                <textarea
                  rows={3}
                  required
                  data-testid="enquiry-message-input"
                  value={enqMessage}
                  onChange={(e) => setEnqMessage(e.target.value)}
                  placeholder="Tell us about your business, required features, or target launch date..."
                  className="w-full p-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                />
              </label>

              {enqError && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {enqError}
                </p>
              )}

              {enqSuccessId && (
                <div
                  data-testid="enquiry-success-banner"
                  className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Enquiry submitted successfully (Ref: <span className="font-mono">{enqSuccessId}</span>).
                    Our team will connect with you shortly.
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={enqBusy}
                data-testid="enquiry-submit-btn"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{enqBusy ? 'Sending Enquiry...' : 'Submit Project Enquiry'}</span>
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Portfolio Item Preview Modal */}
      {activePortfolioItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="portfolio-modal-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-xl">
            <div className="aspect-[16/9] bg-slate-100 relative">
              <img
                src={activePortfolioItem.imageUrl}
                alt={activePortfolioItem.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActivePortfolioItem(null)}
                aria-label="Close project preview"
                className="absolute top-3 right-3 p-2 rounded-xl bg-white/95 text-slate-800 hover:text-slate-900 shadow-xs cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-blue-700">{activePortfolioItem.category}</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="font-mono text-slate-700">{activePortfolioItem.label}</span>
              </div>
              <h3 id="portfolio-modal-title" className="text-xl font-bold text-slate-900">
                {activePortfolioItem.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {activePortfolioItem.description}
              </p>
              {activePortfolioItem.highlights.length > 0 && (
                <ul className="space-y-1.5 pt-1">
                  {activePortfolioItem.highlights.map((hl) => (
                    <li key={hl} className="flex items-start gap-2 text-xs text-slate-700">
                      <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                {resolvePortfolioLiveUrl(activePortfolioItem.liveUrl) && (
                  <a
                    href={resolvePortfolioLiveUrl(activePortfolioItem.liveUrl)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
                  >
                    <span>Open Live Website</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
                {activePortfolioItem.demoId && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetDemo = activePortfolioItem.demoId;
                      setActivePortfolioItem(null);
                      onOpenDemos(targetDemo);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    Try Interactive Demo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActivePortfolioItem(null);
                    onCustomiseService('business_website');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
                >
                  Request Similar Build
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
