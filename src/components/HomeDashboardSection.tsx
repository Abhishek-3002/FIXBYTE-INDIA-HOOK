import React, { useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Compass,
  ExternalLink,
  FileDown,
  FileUp,
  Film,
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
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import { BRAND_CONTACT, HERO_IMAGE_PATH } from '../data/catalog.ts';
import type {
  BookingOrder,
  CustomerReview,
  DashboardConfig,
  PortfolioItem,
  ServiceId,
} from '../types/fixbyte.ts';
import { buildGeneralWhatsAppUrl } from '../utils/whatsapp.ts';

interface HomeDashboardSectionProps {
  config: DashboardConfig;
  portfolioItems: PortfolioItem[];
  approvedReviews: CustomerReview[];
  userEmail: string | null;
  userDisplayName: string | null;
  customerOrders: BookingOrder[];
  onExploreServices: (focusServiceId?: ServiceId) => void;
  onCustomiseService: (serviceId: ServiceId) => void;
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

// Strictly ZERO prices on the Home Dashboard — prices appear only when the customer opens Services/Builder.
const DASHBOARD_SERVICES: DashboardServiceCard[] = [
  {
    id: 'business_website',
    name: 'Website Development',
    description:
      'Responsive business websites, portals, and product showcases designed to present your brand clearly.',
    icon: Globe,
  },
  {
    id: 'android_app',
    name: 'Android App Development',
    description:
      'Clean, reliable Android customer and staff applications built around your booking and service workflows.',
    icon: Smartphone,
  },
  {
    id: 'business_software',
    name: 'Custom Software Development',
    description:
      'Tailored desktop and web software for billing, stock tracking, customer records, and daily operations.',
    icon: Code2,
  },
  {
    id: 'logo_design',
    name: 'Logo and Graphic Design',
    description:
      'Distinctive business logos, brochures, visiting cards, and visual brand collateral ready for print and web.',
    icon: Palette,
  },
  {
    id: 'social_media_creatives',
    name: 'Social Media Creatives',
    description:
      'Cohesive promotional graphics, campaign banners, and festival posts formatted for social channels.',
    icon: Megaphone,
  },
  {
    id: 'billing_software_setup',
    name: 'Billing and Business Software Setup',
    description:
      'Complete counter setup, GST invoice layouts, thermal or A4 printer configuration, and staff orientation.',
    icon: Receipt,
  },
  {
    id: 'video_editing',
    name: 'Video Editing',
    description:
      'Crisp promotional reels, explainer edits, motion titles, and HD business video production.',
    icon: Film,
  },
  {
    id: 'photo_editing',
    name: 'Photo Editing',
    description:
      'Clean product retouching, background removal, lighting balance, and catalog-ready imagery.',
    icon: Camera,
  },
];

const WORKFLOW_STEPS = [
  {
    step: 'STEP 1',
    title: 'Share Your Idea',
    description: 'Tell us about your business and requirements.',
  },
  {
    step: 'STEP 2',
    title: 'Discuss Your Project',
    description: 'Our team understands your needs and prepares a suitable proposal.',
  },
  {
    step: 'STEP 3',
    title: 'Development Begins',
    description: 'Our team works on your approved project.',
  },
  {
    step: 'STEP 4',
    title: 'Review and Delivery',
    description:
      'Review your project, request revisions within agreed scope and receive the final delivery.',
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

export function HomeDashboardSection({
  config,
  portfolioItems,
  approvedReviews,
  userEmail,
  userDisplayName,
  customerOrders,
  onExploreServices,
  onCustomiseService,
  onOpenProjects,
  onOpenMaya,
  onOpenSupport,
  onOpenAccount,
}: HomeDashboardSectionProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activePortfolioItem, setActivePortfolioItem] = useState<PortfolioItem | null>(null);

  const activeProjectsCount = customerOrders.filter(
    (o) => !['delivered', 'cancelled', 'refunded'].includes(o.projectStatus),
  ).length;

  const firstName =
    userDisplayName?.trim().split(/\s+/)[0] || userEmail?.split('@')[0] || '';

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

              <p className="text-sm font-medium text-slate-800 border-l-2 border-blue-600 pl-3.5">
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

              <a
                href={buildGeneralWhatsAppUrl(
                  'Hello FIXBYTE INDIA, I would like to talk to your team about a digital project.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:border-blue-400 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Talk to Our Team</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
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

        {/* Dynamic Personalized Context Strip (Logged-in customer vs Guest) */}
        <div className="mt-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {userEmail ? (
            <>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-blue-700">
                  Welcome back, {firstName}
                </p>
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
                  Ready to start your project?
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Share your requirements with our team or sign in to manage your projects and updates in one place.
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
                  <span>Discuss Your Idea</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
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

      {/* 2. TRUST SECTION — WHY CHOOSE FIXBYTE INDIA? */}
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

      {/* 3. OUR SERVICES SECTION (ZERO PRICES) */}
      {config.sections.services && (
        <section aria-labelledby="dashboard-services-heading" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Digital Capabilities
              </p>
              <h2
                id="dashboard-services-heading"
                className="text-2xl sm:text-3xl font-bold text-slate-900"
              >
                Our Services
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Select any service below to explore full details, build your custom requirement
                list, or request a tailored proposal.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onExploreServices()}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              <span>Open Service Builder</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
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
                    <h3 className="text-base font-bold text-slate-900">{svc.name}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {svc.description}
                    </p>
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
                    <button
                      type="button"
                      onClick={() => onCustomiseService(svc.id)}
                      className="w-full py-2 px-3 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:border-blue-300 hover:text-blue-700 transition-colors cursor-pointer"
                    >
                      Customise Your Project
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. HOW WE WORK SECTION */}
      {config.sections.howWeWork && (
        <section aria-labelledby="how-we-work-heading" className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Simple &amp; Structured Process
            </p>
            <h2 id="how-we-work-heading" className="text-2xl sm:text-3xl font-bold text-slate-900">
              How We Work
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

      {/* 5. OUR WORK / PORTFOLIO SECTION */}
      {config.sections.portfolio && (
        <section aria-labelledby="portfolio-heading" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Design &amp; Engineering Showcase
              </p>
              <h2 id="portfolio-heading" className="text-2xl sm:text-3xl font-bold text-slate-900">
                Our Work &amp; Showcase
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Explore concept designs and demo showcases illustrating the visual clarity and
                structure FIXBYTE INDIA brings to web, mobile, and business software.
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {portfolioItems.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-blue-300 transition-colors"
                >
                  <div className="aspect-[16/10] bg-slate-100 border-b border-slate-100 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={`${item.title} (${item.label})`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-blue-700">{item.category}</span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-slate-700">
                          {item.label}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setActivePortfolioItem(item)}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        <span>View Project</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 6. CUSTOMER EXPERIENCE — YOUR PROJECT. YOUR CONTROL. */}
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

      {/* 7. MAYA AI SUPPORT SECTION */}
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

              <a
                href={`tel:+91${BRAND_CONTACT.primaryPhone}`}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-blue-800/80 border border-blue-500/50 text-white text-xs sm:text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Call Support</span>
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

      {/* 8. CUSTOMER REVIEWS SECTION (STRICTLY GENUINE ADMIN-APPROVED REVIEWS ONLY) */}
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

      {/* 9. CONTACT & TRUST FOOTER CTA */}
      {config.sections.contactFooter && (
        <section
          aria-labelledby="contact-cta-heading"
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-9"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>FIXBYTE INDIA</span>
              </div>
              <h2
                id="contact-cta-heading"
                className="text-2xl sm:text-3xl font-bold text-slate-900"
              >
                Let&apos;s discuss your next digital project.
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                WhatsApp: <strong className="font-mono text-slate-900">{BRAND_CONTACT.primaryPhone}</strong> ·
                Alternate: <strong className="font-mono text-slate-900">{BRAND_CONTACT.alternatePhone}</strong> ·
                Email: <strong className="text-slate-900">{BRAND_CONTACT.email}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={buildGeneralWhatsAppUrl(
                  'Hello FIXBYTE INDIA, let us discuss my next digital project.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                <span>WhatsApp Us</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>

              <a
                href={`tel:+91${BRAND_CONTACT.primaryPhone}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:border-blue-400 hover:text-blue-700 transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Call Us</span>
              </a>

              <a
                href={`mailto:${BRAND_CONTACT.email}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:border-blue-400 hover:text-blue-700 transition-colors whitespace-nowrap"
              >
                <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Email Us</span>
              </a>
            </div>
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
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-blue-700">{activePortfolioItem.category}</span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-slate-700">
                  {activePortfolioItem.label}
                </span>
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
                <button
                  type="button"
                  onClick={() => {
                    setActivePortfolioItem(null);
                    onExploreServices();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
                >
                  Explore Similar Service
                </button>
                <button
                  type="button"
                  onClick={() => setActivePortfolioItem(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
