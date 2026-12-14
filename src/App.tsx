import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BRAND_CONTACT,
  DEFAULT_COUPONS,
  DEFAULT_DASHBOARD_CONFIG,
  DEFAULT_FAQS,
  DEFAULT_PORTFOLIO_ITEMS,
  DEFAULT_PRICING_CONFIG,
  DEFAULT_SOFTWARE_DEMOS,
  OWNER_ADMIN_EMAIL,
  SERVICES_CATALOG,
  STANDARD_FUNCTIONS,
  getServiceById,
  getStatusLabel,
} from './data/catalog.ts';
import {
  DEMO_AUDIT_LOGS,
  DEMO_CALLBACKS,
  DEMO_NOTIFICATIONS,
  DEMO_ORDERS,
  DEMO_PAYMENTS,
  DEMO_REVIEWS,
  DEMO_SUPPORT_TICKETS,
} from './data/demoData.ts';
import {
  DEFAULT_WEBSITE_FEATURES,
  DEFAULT_WEBSITE_PACKAGES,
  type WebsiteEstimateBreakdown,
  type WebsiteFeatureOption,
  type WebsitePackage,
} from './data/websitePackages.ts';
import {
  auth,
  signOutUser,
  testFirestoreConnection,
} from './lib/firebase.ts';
import {
  adminResolveSupportTicketInFirestore,
  adminUpdateOrderInFirestore,
  adminUpdatePaymentStatusInFirestore,
  checkIsAdminDocument,
  createAuditLogInFirestore,
  createNotificationInFirestore,
  createOrderInFirestore,
  createSupportTicketInFirestore,
  fetchAuditLogsFromFirestore,
  fetchCustomerNotifications,
  fetchCustomerOrders,
  fetchCustomerPayments,
  fetchCustomerSupportTickets,
  markNotificationReadInFirestore,
  submitOrderPaymentReferenceInFirestore,
  syncUserProfile,
} from './services/firestoreService.ts';
import type {
  AppSection,
  AuditLogEntry,
  BookingOrder,
  CallbackRequest,
  CoreServiceId,
  CouponCode,
  CustomerReview,
  DashboardConfig,
  FaqItem,
  MayaAdminConfig,
  MayaConversationLog,
  NotificationItem,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  PortfolioItem,
  PricingConfig,
  ProjectStatus,
  ReferralSourceOption,
  ServiceDefinition,
  ServiceId,
  SoftwareDemoItem,
  SupportTicket,
} from './types/fixbyte.ts';
import { calculateQuotation, formatINR, generateOrderCode } from './utils/pricing.ts';
import { buildGeneralWhatsAppUrl } from './utils/whatsapp.ts';
import { TopBar } from './components/TopBar.tsx';
import { HomeDashboardSection } from './components/HomeDashboardSection.tsx';
import { LiveDemosSection } from './components/LiveDemosSection.tsx';
import { AnalyticsConsentBanner } from './components/AnalyticsConsentBanner.tsx';
import { PricingCalculatorSection } from './components/PricingCalculatorSection.tsx';
import { BookingSection, type WebsiteOrderPreselection } from './components/BookingSection.tsx';
import { OrdersSection } from './components/OrdersSection.tsx';
import { PaymentsSection } from './components/PaymentsSection.tsx';
import { MayaAssistantSection } from './components/MayaAssistantSection.tsx';
import { SupportNotificationsSection } from './components/SupportNotificationsSection.tsx';
import { AdminDeskSection } from './components/AdminDeskSection.tsx';
import { OwnAdminGate } from './components/OwnAdminGate.tsx';
import { OrderConfirmedOverlay } from './components/OrderConfirmedOverlay.tsx';
import { AuthModal, type LocalCustomerUser } from './components/AuthModal.tsx';
import {
  browserClearOwnSession,
  browserDeleteCustomer,
  browserLogoutCustomer,
  browserRestoreCustomerSession,
  browserRestoreOwnSession,
} from './utils/browserAuth.ts';

const LOCAL_CUSTOMER_TOKEN_KEY = 'fixbyte_customer_token';
const OWN_ADMIN_TOKEN_KEY = 'fixbyte_own_admin_token';
const ANALYTICS_CONSENT_KEY = 'fixbyte_analytics_consent';
const VISITOR_ID_KEY = 'fixbyte_visitor_id';
const SESSION_ID_KEY = 'fixbyte_session_id';
const REFERRAL_ANSWERED_KEY = 'fixbyte_referral_answered';

function generateBrowserToken(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return 'vis_ssr';
  const existing = window.localStorage.getItem(VISITOR_ID_KEY);
  if (existing) return existing;
  const created = generateBrowserToken('vis');
  window.localStorage.setItem(VISITOR_ID_KEY, created);
  return created;
}

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'ses_ssr';
  const existing = window.sessionStorage.getItem(SESSION_ID_KEY);
  if (existing) return existing;
  const created = generateBrowserToken('ses');
  window.sessionStorage.setItem(SESSION_ID_KEY, created);
  return created;
}

function getSectionVirtualPath(section: AppSection): string {
  switch (section) {
    case 'dashboard':
      return '/';
    case 'demos':
      return '/demos';
    case 'services':
      return '/services';
    case 'book':
      return '/book';
    case 'orders':
      return '/orders';
    case 'payments':
      return '/payments';
    case 'maya':
      return '/maya';
    case 'support':
      return '/support';
    case 'own':
      return '/own';
  }
}

const DEFAULT_FUNCTIONS = [
  'user_login',
  'dashboard_overview',
  'customer_directory',
  'service_booking_form',
  'invoice_receipt_pdf',
];

const DEFAULT_MAYA_CONFIG: MayaAdminConfig = {
  provider: 'auto',
  model: 'gpt-4o-mini',
  dailyLimitPerUser: 40,
  approvedBusinessInfo:
    'FIXBYTE INDIA offers Website Development (Basic ₹1,499, Professional ₹2,999, Premium ₹5,999, Advanced Custom ₹9,999+), Android Apps (from ₹4,000), Business Software (from ₹5,000), Logo/Graphic Design, Social Media Creatives, Billing Software Setup, and Video/Photo Editing. Official Online UPI: 8000540156@YBL (UPI Number: 8000540156). Cash Payment is available ONLY in Bikaner (pincode 334xxx). WhatsApp/Call: 7357204736 / 8000540156.',
  customInstructions:
    'Be concise, polite, and transparent in Indian Rupees (INR). Clarify that estimates are indicative, Cash payment is available only in Bikaner (334xxx), all other locations pay online via Official UPI QR / UPI Number 8000540156 (8000540156@YBL), and every payment requires manual FIXBYTE INDIA verification.',
  escalationNote: 'Escalate complex quotations or disputes to FIXBYTE INDIA Human Support Desk.',
};

function getInitialSectionFromPath(): AppSection {
  if (typeof window !== 'undefined') {
    const pathname = window.location.pathname.toLowerCase();
    if (pathname === '/own') return 'own';
    if (pathname === '/demos') return 'demos';
  }
  return 'dashboard';
}

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>(getInitialSectionFromPath);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const [softwareDemos, setSoftwareDemos] = useState<SoftwareDemoItem[]>(DEFAULT_SOFTWARE_DEMOS);
  const [visitorId] = useState<string>(() => getOrCreateVisitorId());
  const [sessionId] = useState<string>(() => getOrCreateSessionId());
  const [analyticsConsent, setAnalyticsConsent] = useState<'unset' | 'accepted' | 'declined'>(() => {
    if (typeof window === 'undefined') return 'unset';
    const stored = window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
    if (stored === 'accepted' || stored === 'declined') return stored;
    return 'unset';
  });
  const [referralAnswered, setReferralAnswered] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.localStorage.getItem(REFERRAL_ANSWERED_KEY));
  });
  const lastTrackedPathRef = useRef<string | null>(null);
  const [ownAdminToken, setOwnAdminToken] = useState<string | null>(null);
  const [ownVerifiedEmail, setOwnVerifiedEmail] = useState<string>(OWNER_ADMIN_EMAIL);
  const [services, setServices] = useState<ServiceDefinition[]>(SERVICES_CATALOG);
  const [pricingConfig, setPricingConfig] = useState<PricingConfig>(DEFAULT_PRICING_CONFIG);
  const [websitePackages, setWebsitePackages] = useState<WebsitePackage[]>(
    DEFAULT_WEBSITE_PACKAGES,
  );
  const [websiteFeatures, setWebsiteFeatures] = useState<WebsiteFeatureOption[]>(
    DEFAULT_WEBSITE_FEATURES,
  );
  const [websitePreselection, setWebsitePreselection] =
    useState<WebsiteOrderPreselection | null>(null);
  const [mayaConfig, setMayaConfig] = useState<MayaAdminConfig>(DEFAULT_MAYA_CONFIG);
  const [mayaLogs, setMayaLogs] = useState<MayaConversationLog[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [coupons, setCoupons] = useState<CouponCode[]>(DEFAULT_COUPONS);
  const [faqs, setFaqs] = useState<FaqItem[]>(DEFAULT_FAQS);
  const [appliedCouponCode, setAppliedCouponCode] = useState('');

  const [calculatorCoreService, setCalculatorCoreService] =
    useState<CoreServiceId>('business_software');
  const [bookingServiceId, setBookingServiceId] = useState<ServiceId>('business_software');
  const [selectedFunctionIds, setSelectedFunctionIds] = useState<string[]>(DEFAULT_FUNCTIONS);
  const [separateQuoteAddonIds, setSeparateQuoteAddonIds] = useState<string[]>([]);

  const [user, setUser] = useState<User | null>(null);
  const [localCustomer, setLocalCustomer] = useState<{
    token: string;
    user: LocalCustomerUser;
  } | null>(null);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [bannerError, setBannerError] = useState('');

  const activeCustomerEmail = user?.email ?? localCustomer?.user.email ?? null;
  const activeCustomerDisplayName = user?.displayName ?? localCustomer?.user.displayName ?? null;
  const activeCustomerUid = user?.uid ?? localCustomer?.user.uid ?? null;

  const [orders, setOrders] = useState<BookingOrder[]>(DEMO_ORDERS);
  const [payments, setPayments] = useState<PaymentRecord[]>(DEMO_PAYMENTS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(DEMO_NOTIFICATIONS);
  const [tickets, setTickets] = useState<SupportTicket[]>(DEMO_SUPPORT_TICKETS);
  const [callbacks, setCallbacks] = useState<CallbackRequest[]>(DEMO_CALLBACKS);
  const [reviews, setReviews] = useState<CustomerReview[]>(DEMO_REVIEWS);
  const [dashboardConfig, setDashboardConfig] = useState<DashboardConfig>(DEFAULT_DASHBOARD_CONFIG);
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>(DEFAULT_PORTFOLIO_ITEMS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(DEMO_AUDIT_LOGS);
  const [confirmedOrderModal, setConfirmedOrderModal] = useState<BookingOrder | null>(null);

  const isOwnerEmailAdmin = Boolean(
    user?.email &&
      user.emailVerified &&
      (BRAND_CONTACT.ownerAdminEmails as readonly string[]).some(
        (e) => e.toLowerCase() === user.email?.toLowerCase(),
      ),
  );
  const isVerifiedCloudAdmin = isOwnerEmailAdmin || hasAdminDoc;

  // Validate Firestore connectivity once on startup
  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  // Hydrate Admin-managed portfolio items and live demos from persistent backend
  useEffect(() => {
    let cancelled = false;
    fetch('/api/portfolio')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: PortfolioItem[] } | null) => {
        if (!cancelled && data?.items && data.items.length > 0) {
          setPortfolioItems(data.items);
        }
      })
      .catch(() => {});

    fetch('/api/demos')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: SoftwareDemoItem[]; demos?: SoftwareDemoItem[] } | null) => {
        const list = data?.items ?? data?.demos;
        if (!cancelled && list && list.length > 0) {
          setSoftwareDemos(list);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // Privacy-friendly first-party visitor tracking (only after visitor accepts analytics; never tracks /own)
  useEffect(() => {
    if (analyticsConsent !== 'accepted' || activeSection === 'own') return;
    if (typeof window === 'undefined') return;

    const virtualPath = getSectionVirtualPath(activeSection);
    if (lastTrackedPathRef.current === virtualPath) return;
    lastTrackedPathRef.current = virtualPath;

    const landingKey = 'fixbyte_landing_page';
    let landingPage = window.sessionStorage.getItem(landingKey);
    if (!landingPage) {
      landingPage = virtualPath;
      window.sessionStorage.setItem(landingKey, landingPage);
    }

    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source') || '';
    const timezone =
      typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone || ''
        : '';

    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        consent: true,
        visitorId,
        sessionId,
        path: virtualPath,
        landingPage,
        referrer: document.referrer || '',
        utmSource,
        timezone,
      }),
    }).catch(() => {});
  }, [analyticsConsent, activeSection, visitorId, sessionId]);

  // Live active visitor heartbeat (every 60s while tab is visible and visitor consented)
  useEffect(() => {
    if (analyticsConsent !== 'accepted' || activeSection === 'own') return;
    if (typeof window === 'undefined') return;

    const sendHeartbeat = () => {
      if (document.visibilityState !== 'visible') return;
      fetch('/api/analytics/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consent: true,
          visitorId,
          sessionId,
          path: getSectionVirtualPath(activeSection),
        }),
      }).catch(() => {});
    };

    const timer = window.setInterval(sendHeartbeat, 60000);
    return () => window.clearInterval(timer);
  }, [analyticsConsent, activeSection, visitorId, sessionId]);

  // Restore saved local customer email session (supports both Express backend and static-host browser mode)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedToken = window.localStorage.getItem(LOCAL_CUSTOMER_TOKEN_KEY);
    if (!savedToken) return;
    if (savedToken.startsWith('browser_cust_')) {
      const restored = browserRestoreCustomerSession(savedToken);
      if (restored) {
        setLocalCustomer({ token: savedToken, user: restored });
      } else {
        window.localStorage.removeItem(LOCAL_CUSTOMER_TOKEN_KEY);
      }
      return;
    }
    fetch('/api/customer-auth/me', {
      headers: { Authorization: `Bearer ${savedToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; user?: LocalCustomerUser } | null) => {
        if (data?.authenticated && data.user) {
          setLocalCustomer({ token: savedToken, user: data.user });
        } else {
          window.localStorage.removeItem(LOCAL_CUSTOMER_TOKEN_KEY);
        }
      })
      .catch(() => {});
  }, []);

  // Restore saved Owner Admin Desk session from sessionStorage if still valid
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedOwnToken = window.sessionStorage.getItem(OWN_ADMIN_TOKEN_KEY);
    if (!savedOwnToken) return;
    if (savedOwnToken.startsWith('browser_own_')) {
      const restored = browserRestoreOwnSession(savedOwnToken);
      if (restored) {
        setOwnAdminToken(savedOwnToken);
        setOwnVerifiedEmail(restored.email);
      } else {
        window.sessionStorage.removeItem(OWN_ADMIN_TOKEN_KEY);
      }
      return;
    }
    fetch('/api/own/session', {
      headers: { Authorization: `Bearer ${savedOwnToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; email?: string } | null) => {
        if (data?.authenticated && data.email) {
          setOwnAdminToken(savedOwnToken);
          setOwnVerifiedEmail(data.email);
        } else {
          window.sessionStorage.removeItem(OWN_ADMIN_TOKEN_KEY);
        }
      })
      .catch(() => {});
  }, []);

  // Sync browser back/forward navigation with /own separate page
  useEffect(() => {
    const onPopState = () => {
      setActiveSection(getInitialSectionFromPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Check /admins/{uid} document when user signs in
  useEffect(() => {
    if (!user) {
      setHasAdminDoc(false);
      return;
    }
    let cancelled = false;
    checkIsAdminDocument(user.uid).then((ok) => {
      if (!cancelled) setHasAdminDoc(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Load Firestore data whenever a Firebase user signs in (resilient per-collection)
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setOrders(DEMO_ORDERS);
      setPayments(DEMO_PAYMENTS);
      setNotifications(DEMO_NOTIFICATIONS);
      setTickets(DEMO_SUPPORT_TICKETS);
      setAuditLogs(DEMO_AUDIT_LOGS);
      return;
    }

    let cancelled = false;
    const loadUserRecords = async () => {
      setDataLoading(true);
      setBannerError('');
      try {
        try {
          await syncUserProfile({
            uid: user.uid,
            displayName: user.displayName || user.email?.split('@')[0] || 'Customer',
            email: user.email || '',
          });
        } catch (profileErr) {
          console.warn('Non-fatal profile sync warning:', profileErr);
        }

        const results = await Promise.allSettled([
          fetchCustomerOrders(user.uid, isVerifiedCloudAdmin),
          fetchCustomerPayments(user.uid, isVerifiedCloudAdmin),
          fetchCustomerNotifications(user.uid),
          fetchCustomerSupportTickets(user.uid, isVerifiedCloudAdmin),
        ]);

        const fetchedOrders = results[0].status === 'fulfilled' ? results[0].value : [];
        const fetchedPayments = results[1].status === 'fulfilled' ? results[1].value : [];
        const fetchedNotifs = results[2].status === 'fulfilled' ? results[2].value : [];
        const fetchedTickets = results[3].status === 'fulfilled' ? results[3].value : [];

        let fetchedAudits: AuditLogEntry[] = DEMO_AUDIT_LOGS;
        if (isVerifiedCloudAdmin) {
          try {
            fetchedAudits = await fetchAuditLogsFromFirestore();
          } catch {
            fetchedAudits = DEMO_AUDIT_LOGS;
          }
        }

        if (!cancelled) {
          setOrders(fetchedOrders);
          setPayments(fetchedPayments);
          setNotifications(fetchedNotifs);
          setTickets(fetchedTickets);
          setAuditLogs(fetchedAudits);
        }
      } catch (err) {
        console.error('Failed loading Firestore customer data:', err);
        if (!cancelled) {
          setBannerError(
            'Could not load cloud records right now. Please check your connection or try signing in again.',
          );
        }
      } finally {
        if (!cancelled) {
          setDataLoading(false);
        }
      }
    };

    void loadUserRecords();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, isVerifiedCloudAdmin]);

  const activeCoupon = useMemo(
    () =>
      coupons.find(
        (c) => c.active && c.code.toUpperCase() === appliedCouponCode.trim().toUpperCase(),
      ) ?? null,
    [coupons, appliedCouponCode],
  );

  const quotation = useMemo(
    () =>
      calculateQuotation(calculatorCoreService, selectedFunctionIds, separateQuoteAddonIds, {
        pricingConfig,
        catalog: services,
        coupon: activeCoupon,
      }),
    [calculatorCoreService, selectedFunctionIds, separateQuoteAddonIds, pricingConfig, services, activeCoupon],
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const activeOrdersCount = useMemo(
    () =>
      orders.filter((o) => !['delivered', 'cancelled', 'refunded'].includes(o.projectStatus))
        .length,
    [orders],
  );

  const approvedReviews = useMemo(() => reviews.filter((r) => r.approved), [reviews]);

  const appendAudit = async (action: string, target: string, details: string) => {
    const actorEmail = ownAdminToken ? ownVerifiedEmail : user?.email || OWNER_ADMIN_EMAIL;
    if (user && isVerifiedCloudAdmin) {
      try {
        const created = await createAuditLogInFirestore({ actorEmail, action, target, details });
        setAuditLogs((prev) => [created, ...prev]);
        return;
      } catch {
        // Fall through to local audit log
      }
    }
    setAuditLogs((prev) => [
      {
        id: `aud_${Date.now().toString(36)}`,
        actorEmail,
        action,
        target,
        details,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleNavigate = (section: AppSection) => {
    setActiveSection(section);
    if (typeof window !== 'undefined') {
      const targetPath = section === 'own' ? '/own' : section === 'demos' ? '/demos' : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ section }, '', targetPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDemos = (demoId?: string) => {
    setActiveDemoId(demoId ?? null);
    handleNavigate('demos');
  };

  const handleAcceptAnalytics = () => {
    setAnalyticsConsent('accepted');
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ANALYTICS_CONSENT_KEY, 'accepted');
    }
  };

  const handleDeclineAnalytics = () => {
    setAnalyticsConsent('declined');
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ANALYTICS_CONSENT_KEY, 'declined');
    }
  };

  const handleReferralAnswered = (source: ReferralSourceOption) => {
    setReferralAnswered(true);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(REFERRAL_ANSWERED_KEY, source);
    }
  };

  const handleLockOwnDesk = async () => {
    const tokenToRevoke = ownAdminToken;
    setOwnAdminToken(null);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(OWN_ADMIN_TOKEN_KEY);
    }
    if (tokenToRevoke?.startsWith('browser_own_')) {
      browserClearOwnSession();
      return;
    }
    if (tokenToRevoke) {
      try {
        await fetch('/api/own/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenToRevoke}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
  };

  const handleToggleFunction = (functionId: string) => {
    setSelectedFunctionIds((prev) =>
      prev.includes(functionId)
        ? prev.filter((id) => id !== functionId)
        : prev.length < 20
          ? [...prev, functionId]
          : prev,
    );
  };

  const handleToggleSeparateAddon = (addonId: string) => {
    setSeparateQuoteAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId],
    );
  };

  const handleProceedToBooking = (serviceId?: ServiceId) => {
    const target = serviceId ?? calculatorCoreService;
    setBookingServiceId(target);
    if (target !== 'business_website') {
      setWebsitePreselection(null);
    }
    if (target === 'business_software' || target === 'android_app') {
      setCalculatorCoreService(target);
    }
    handleNavigate('book');
  };

  const handleProceedWithWebsiteOrder = (payload: WebsiteOrderPreselection) => {
    setWebsitePreselection(payload);
    setBookingServiceId('business_website');
    handleNavigate('book');
  };

  const handleApplyCalculatorPreset = (serviceId: CoreServiceId, count = 5) => {
    setCalculatorCoreService(serviceId);
    setBookingServiceId(serviceId);
    setSelectedFunctionIds(STANDARD_FUNCTIONS.slice(0, count).map((f) => f.id));
    setActiveSection('services');
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState({ section: 'services' }, '', '/');
    }
    setTimeout(() => {
      document.getElementById('price-calculator')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleExploreServicesFromDashboard = (focusServiceId?: ServiceId) => {
    if (focusServiceId === 'business_software' || focusServiceId === 'android_app') {
      setCalculatorCoreService(focusServiceId);
      setBookingServiceId(focusServiceId);
    }
    setActiveSection('services');
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState({ section: 'services' }, '', '/');
    }
    setTimeout(() => {
      if (focusServiceId === 'business_website') {
        document.getElementById('website-builder')?.scrollIntoView({ behavior: 'smooth' });
      } else if (focusServiceId === 'business_software' || focusServiceId === 'android_app') {
        document.getElementById('price-calculator')?.scrollIntoView({ behavior: 'smooth' });
      } else if (focusServiceId) {
        document.getElementById('additional-services-heading')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 60);
  };

  const handleOpenAuthModal = () => {
    setAuthModalOpen(true);
  };

  const handleLocalAuthSuccess = (token: string, localUser: LocalCustomerUser) => {
    setLocalCustomer({ token, user: localUser });
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCAL_CUSTOMER_TOKEN_KEY, token);
    }
  };

  const handleDeleteLocalAccount = async () => {
    if (!localCustomer) return;
    if (localCustomer.token.startsWith('browser_cust_')) {
      browserDeleteCustomer(localCustomer.user.uid);
      setLocalCustomer(null);
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(LOCAL_CUSTOMER_TOKEN_KEY);
      }
      return;
    }
    const res = await fetch('/api/customer-auth/me', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${localCustomer.token}` },
    });
    if (!res.ok) {
      throw new Error('Could not delete customer account.');
    }
    setLocalCustomer(null);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(LOCAL_CUSTOMER_TOKEN_KEY);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      if (user) {
        await signOutUser();
      }
      if (localCustomer) {
        const tokenToRevoke = localCustomer.token;
        setLocalCustomer(null);
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(LOCAL_CUSTOMER_TOKEN_KEY);
        }
        if (tokenToRevoke.startsWith('browser_cust_')) {
          browserLogoutCustomer();
        } else {
          await fetch('/api/customer-auth/logout', {
            method: 'POST',
            headers: { Authorization: `Bearer ${tokenToRevoke}` },
          }).catch(() => {});
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSubmitBooking = async (payload: {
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
  }): Promise<BookingOrder> => {
    const service = getServiceById(payload.serviceId, services);
    if (!service) {
      throw new Error('Invalid service selected.');
    }

    const couponObj =
      coupons.find(
        (c) => c.active && c.code.toUpperCase() === payload.couponCode.trim().toUpperCase(),
      ) ?? null;

    const q = calculateQuotation(
      payload.serviceId,
      payload.selectedFunctions,
      payload.separateQuoteAddons,
      { pricingConfig, catalog: services, coupon: couponObj },
    );
    const webEst = payload.websiteOverrideEstimate;
    const finalServiceName = webEst ? `${q.serviceName} · ${webEst.packageName}` : q.serviceName;
    const finalBasePrice = webEst ? webEst.packageBasePrice : q.basePrice;
    const finalExtraPrice = webEst
      ? webEst.extraPagesTotal + webEst.paidAddonsTotal
      : q.extraFunctionsTotal;
    const finalDiscount = webEst ? webEst.discountAmount : q.discountAmount;
    const finalCouponCode = webEst ? webEst.couponCode : q.couponCode;
    const finalEstimatedTotal = webEst ? webEst.estimatedTotal : q.estimatedTotal;
    const finalIsCustomQuote = webEst ? webEst.requiresFinalQuote : q.isCustomQuote;
    const finalSelectedFns = webEst ? webEst.selectedFeatureIds : q.selectedFunctionIds;
    const finalSeparateAddons = webEst
      ? webEst.separateQuoteFeatures.map((s) => s.label)
      : q.separateQuoteAddonIds;

    const orderCode = generateOrderCode();
    const nowIso = new Date().toISOString();

    if (user) {
      const created = await createOrderInFirestore({
        ownerId: user.uid,
        orderCode,
        serviceId: q.serviceId,
        serviceName: finalServiceName,
        projectName: payload.projectName,
        requirements: payload.requirements,
        selectedFunctions: finalSelectedFns,
        extraFunctionsCount: webEst ? webEst.extraPagesCount : q.extraFunctionsCount,
        separateQuoteAddons: finalSeparateAddons,
        basePrice: finalBasePrice,
        extraFunctionsPrice: finalExtraPrice,
        discountAmount: finalDiscount,
        couponCode: finalCouponCode,
        estimatedTotal: finalEstimatedTotal,
        isCustomQuote: finalIsCustomQuote,
        customerName: payload.customerName,
        mobile: payload.mobile,
        address: payload.address,
        pincode: payload.pincode,
        paymentMethod: payload.paymentMethod,
      });

      const notif = await createNotificationInFirestore({
        ownerId: user.uid,
        title: `Order Placed (${orderCode})`,
        message: `${payload.projectName} (${finalEstimatedTotal > 0 ? formatINR(finalEstimatedTotal) : 'Custom Estimate'}) placed successfully. Awaiting FIXBYTE INDIA review & payment verification.`,
        category: 'order',
        orderId: created.id,
      });

      setOrders((prev) => [created, ...prev]);
      setNotifications((prev) => [notif, ...prev]);
      setWebsitePreselection(null);
      setConfirmedOrderModal(created);
      return created;
    }

    // Session local persistence — strictly Request Received & Pending Verification
    const localOrder: BookingOrder = {
      id: `local_ord_${Date.now().toString(36)}`,
      orderCode,
      ownerId: 'demo-guest',
      serviceId: q.serviceId,
      serviceName: finalServiceName,
      projectName: payload.projectName,
      requirements: payload.requirements,
      selectedFunctions: finalSelectedFns,
      extraFunctionsCount: webEst ? webEst.extraPagesCount : q.extraFunctionsCount,
      separateQuoteAddons: finalSeparateAddons,
      basePrice: finalBasePrice,
      extraFunctionsPrice: finalExtraPrice,
      discountAmount: finalDiscount,
      couponCode: finalCouponCode,
      estimatedTotal: finalEstimatedTotal,
      isCustomQuote: finalIsCustomQuote,
      customerName: payload.customerName,
      mobile: payload.mobile,
      address: payload.address,
      pincode: payload.pincode,
      paymentMethod: payload.paymentMethod,
      paymentStatus: 'pending_verification',
      projectStatus: 'request_received',
      paymentReference: '',
      revisions: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const localNotif: NotificationItem = {
      id: `local_ntf_${Date.now().toString(36)}`,
      ownerId: 'demo-guest',
      title: `Order Placed (${orderCode})`,
      message: `${payload.projectName} (${finalEstimatedTotal > 0 ? formatINR(finalEstimatedTotal) : 'Custom Estimate'}) placed successfully. Awaiting review & payment verification.`,
      category: 'order',
      orderId: localOrder.id,
      read: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setOrders((prev) => [localOrder, ...prev]);
    setNotifications((prev) => [localNotif, ...prev]);
    setWebsitePreselection(null);
    setConfirmedOrderModal(localOrder);
    return localOrder;
  };

  const handleSubmitPaymentReference = async (
    order: BookingOrder,
    referenceNumber: string,
    notes: string,
    screenshotLabel?: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();

    if (user && !order.isDemo) {
      const { payment } = await submitOrderPaymentReferenceInFirestore({
        ownerId: user.uid,
        order,
        referenceNumber,
        screenshotLabel,
        notes,
      });

      const notif = await createNotificationInFirestore({
        ownerId: user.uid,
        title: `Payment Reference Submitted (${order.orderCode})`,
        message: `Reference ${referenceNumber} logged for manual verification. Order stays unverified until Admin confirms.`,
        category: 'payment',
        orderId: order.id,
      });

      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                paymentReference: referenceNumber,
                screenshotLabel: screenshotLabel ?? o.screenshotLabel,
                paymentStatus: 'verification_submitted',
                updatedAt: nowIso,
              }
            : o,
        ),
      );
      setPayments((prev) => [payment, ...prev]);
      setNotifications((prev) => [notif, ...prev]);
      return;
    }

    const localPayment: PaymentRecord = {
      id: `local_pay_${Date.now().toString(36)}`,
      ownerId: 'demo-guest',
      orderId: order.id,
      orderCode: order.orderCode,
      projectName: order.projectName,
      customerName: order.customerName,
      amount: order.estimatedTotal,
      paymentMethod: order.paymentMethod,
      referenceNumber,
      screenshotLabel,
      status: 'verification_submitted',
      notes,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const localNotif: NotificationItem = {
      id: `local_ntf_pay_${Date.now().toString(36)}`,
      ownerId: 'demo-guest',
      title: `Payment Reference Submitted (${order.orderCode})`,
      message: `Reference ${referenceNumber} submitted for manual Admin verification.`,
      category: 'payment',
      orderId: order.id,
      read: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              paymentReference: referenceNumber,
              screenshotLabel: screenshotLabel ?? o.screenshotLabel,
              paymentStatus: 'verification_submitted',
              updatedAt: nowIso,
            }
          : o,
      ),
    );
    setPayments((prev) => [localPayment, ...prev]);
    setNotifications((prev) => [localNotif, ...prev]);
  };

  // ADMIN ACTION: Accept Order -> sets 'confirmed' silently (green confirmation popup is shown to the customer on order placement, NOT on Admin screen)
  const handleAdminAcceptOrder = async (order: BookingOrder) => {
    const nowIso = new Date().toISOString();
    if (user && isVerifiedCloudAdmin && !order.isDemo) {
      await adminUpdateOrderInFirestore({
        orderId: order.id,
        paymentStatus: order.paymentStatus,
        projectStatus: 'confirmed',
        paymentReference: order.paymentReference,
      });
    }

    const updatedOrder: BookingOrder = {
      ...order,
      projectStatus: 'confirmed',
      adminAcceptedAt: nowIso,
      updatedAt: nowIso,
    };

    setOrders((prev) => prev.map((o) => (o.id === order.id ? updatedOrder : o)));
    setNotifications((prev) => [
      {
        id: `ntf_conf_${Date.now().toString(36)}`,
        ownerId: order.ownerId,
        title: `Order Accepted by FIXBYTE INDIA (${order.orderCode})`,
        message: `FIXBYTE INDIA accepted ${order.projectName}. Your project slot is now confirmed.`,
        category: 'status',
        orderId: order.id,
        read: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      ...prev,
    ]);
    await appendAudit(
      'ORDER_ACCEPTED',
      order.orderCode,
      `Accepted ${order.projectName} and updated status to Order Confirmed.`,
    );
  };

  const handleAdminRejectOrder = async (order: BookingOrder) => {
    const nowIso = new Date().toISOString();
    if (user && isVerifiedCloudAdmin && !order.isDemo) {
      await adminUpdateOrderInFirestore({
        orderId: order.id,
        paymentStatus: order.paymentStatus,
        projectStatus: 'cancelled',
        paymentReference: order.paymentReference,
      });
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, projectStatus: 'cancelled', updatedAt: nowIso } : o)),
    );
    await appendAudit('ORDER_REJECTED', order.orderCode, `Rejected/Cancelled order request.`);
  };

  const handleAdminUpdateOrderStatus = async (order: BookingOrder, status: ProjectStatus) => {
    if (status === 'confirmed' && order.projectStatus !== 'confirmed') {
      await handleAdminAcceptOrder(order);
      return;
    }
    const nowIso = new Date().toISOString();
    if (user && isVerifiedCloudAdmin && !order.isDemo) {
      await adminUpdateOrderInFirestore({
        orderId: order.id,
        paymentStatus: order.paymentStatus,
        projectStatus: status,
        paymentReference: order.paymentReference,
      });
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, projectStatus: status, updatedAt: nowIso } : o)),
    );
    setNotifications((prev) => [
      {
        id: `ntf_st_${Date.now().toString(36)}`,
        ownerId: order.ownerId,
        title: `Status Updated: ${getStatusLabel(status)} (${order.orderCode})`,
        message: `${order.projectName} moved to ${getStatusLabel(status)}.`,
        category: 'status',
        orderId: order.id,
        read: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      ...prev,
    ]);
    await appendAudit(
      'STATUS_UPDATED',
      order.orderCode,
      `Changed order stage to ${getStatusLabel(status)}.`,
    );
  };

  const handleAdminUpdatePaymentVerification = async (
    order: BookingOrder | undefined,
    payment: PaymentRecord,
    status: PaymentStatus,
    notes: string,
  ) => {
    const nowIso = new Date().toISOString();
    if (user && isVerifiedCloudAdmin && !payment.isDemo) {
      await adminUpdatePaymentStatusInFirestore({ paymentId: payment.id, status, notes });
      if (order && !order.isDemo) {
        await adminUpdateOrderInFirestore({
          orderId: order.id,
          paymentStatus: status,
          projectStatus: order.projectStatus,
          paymentReference: payment.referenceNumber,
        });
      }
    }

    setPayments((prev) =>
      prev.map((p) => (p.id === payment.id ? { ...p, status, notes, updatedAt: nowIso } : p)),
    );
    if (order) {
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, paymentStatus: status, updatedAt: nowIso } : o)),
      );
    }
    await appendAudit(
      status === 'verified' ? 'PAYMENT_VERIFIED' : 'PAYMENT_REJECTED',
      payment.orderCode,
      `${status.toUpperCase()} ref ${payment.referenceNumber} (${formatINR(payment.amount)}).`,
    );
  };

  const handleRecordCashVerified = async (order: BookingOrder, receiptNo: string) => {
    const nowIso = new Date().toISOString();
    if (user && isVerifiedCloudAdmin && !order.isDemo) {
      await adminUpdateOrderInFirestore({
        orderId: order.id,
        paymentStatus: 'verified',
        projectStatus: order.projectStatus,
        paymentReference: receiptNo,
      });
    }
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? { ...o, paymentStatus: 'verified', paymentReference: receiptNo, updatedAt: nowIso }
          : o,
      ),
    );
    setPayments((prev) => [
      {
        id: `cash_${Date.now().toString(36)}`,
        ownerId: order.ownerId,
        orderId: order.id,
        orderCode: order.orderCode,
        projectName: order.projectName,
        customerName: order.customerName,
        amount: order.estimatedTotal,
        paymentMethod: 'cash',
        referenceNumber: receiptNo,
        status: 'verified',
        notes: 'Cash received and verified directly by FIXBYTE INDIA Admin.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      ...prev,
    ]);
    await appendAudit(
      'CASH_VERIFIED',
      order.orderCode,
      `Verified cash payment with receipt ${receiptNo}.`,
    );
  };

  const handleMarkNotificationRead = async (id: string) => {
    const target = notifications.find((n) => n.id === id);
    if (!target || target.read) return;
    if (user && !target.isDemo) {
      await markNotificationReadInFirestore(id);
    }
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (user) {
      await Promise.all(
        unread.filter((n) => !n.isDemo).map((n) => markNotificationReadInFirestore(n.id)),
      );
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleSubmitSupportTicket = async (payload: {
    customerName: string;
    mobile: string;
    subject: string;
    message: string;
  }) => {
    const nowIso = new Date().toISOString();
    if (user) {
      const created = await createSupportTicketInFirestore({
        ownerId: user.uid,
        ...payload,
      });
      setTickets((prev) => [created, ...prev]);
      return;
    }
    setTickets((prev) => [
      {
        id: `local_tkt_${Date.now().toString(36)}`,
        ownerId: 'demo-guest',
        ...payload,
        status: 'open',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      ...prev,
    ]);
  };

  const handleResolveTicket = async (ticketId: string) => {
    const t = tickets.find((x) => x.id === ticketId);
    if (user && isVerifiedCloudAdmin && t && !t.isDemo) {
      await adminResolveSupportTicketInFirestore(ticketId);
    }
    setTickets((prev) =>
      prev.map((item) => (item.id === ticketId ? { ...item, status: 'resolved' } : item)),
    );
    await appendAudit('TICKET_RESOLVED', ticketId, `Resolved support ticket ${t?.subject ?? ''}.`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        unreadNotifications={unreadNotificationsCount}
        userEmail={activeCustomerEmail}
        userDisplayName={activeCustomerDisplayName}
        activeOrdersCount={activeOrdersCount}
        onOpenAccount={handleOpenAuthModal}
      />

      {bannerError && (
        <div className="bg-rose-50 border-b border-rose-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 text-xs text-rose-800 flex items-center justify-between gap-4">
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError('')}
              className="font-semibold underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-20 md:pb-8">
        {activeSection === 'dashboard' && (
          <HomeDashboardSection
            config={dashboardConfig}
            portfolioItems={portfolioItems}
            softwareDemos={softwareDemos}
            faqs={faqs}
            approvedReviews={approvedReviews}
            userEmail={activeCustomerEmail}
            userDisplayName={activeCustomerDisplayName}
            customerOrders={orders}
            visitorId={visitorId}
            referralAnswered={referralAnswered}
            onReferralAnswered={handleReferralAnswered}
            onExploreServices={handleExploreServicesFromDashboard}
            onCustomiseService={handleProceedToBooking}
            onOpenDemos={handleOpenDemos}
            onOpenProjects={() => handleNavigate('orders')}
            onOpenMaya={() => handleNavigate('maya')}
            onOpenSupport={() => handleNavigate('support')}
            onOpenAccount={handleOpenAuthModal}
          />
        )}

        {activeSection === 'demos' && (
          <LiveDemosSection
            demos={softwareDemos}
            initialDemoId={activeDemoId}
            onRequestCustomBuild={(serviceName) => {
              const lower = serviceName.toLowerCase();
              if (lower.includes('billing') || lower.includes('gst')) {
                handleProceedToBooking('billing_software_setup');
              } else if (lower.includes('crm')) {
                handleProceedToBooking('crm_management');
              } else if (lower.includes('hotel')) {
                handleProceedToBooking('hotel_management');
              } else {
                handleProceedToBooking('business_software');
              }
            }}
          />
        )}

        {activeSection === 'services' && (
          <PricingCalculatorSection
            services={services}
            pricingConfig={pricingConfig}
            websitePackages={websitePackages}
            websiteFeatures={websiteFeatures}
            coupons={coupons}
            appliedCouponCode={appliedCouponCode}
            reviews={approvedReviews}
            selectedServiceId={calculatorCoreService}
            selectedFunctionIds={selectedFunctionIds}
            separateQuoteAddonIds={separateQuoteAddonIds}
            quotation={quotation}
            onSelectCoreService={(id) => {
              setCalculatorCoreService(id);
              setBookingServiceId(id);
            }}
            onToggleFunction={handleToggleFunction}
            onSetFunctionsAndAddons={(fns, addons) => {
              setSelectedFunctionIds(fns);
              setSeparateQuoteAddonIds(addons);
            }}
            onResetFunctions={() => setSelectedFunctionIds([])}
            onToggleSeparateAddon={handleToggleSeparateAddon}
            onApplyCouponCode={setAppliedCouponCode}
            onProceedToBooking={handleProceedToBooking}
            onProceedWithWebsiteOrder={handleProceedWithWebsiteOrder}
            onOpenMaya={() => handleNavigate('maya')}
          />
        )}

        {activeSection === 'book' && (
          <BookingSection
            services={services}
            pricingConfig={pricingConfig}
            coupons={coupons}
            appliedCouponCode={appliedCouponCode}
            serviceId={bookingServiceId}
            selectedFunctionIds={selectedFunctionIds}
            separateQuoteAddonIds={separateQuoteAddonIds}
            websitePreselection={websitePreselection}
            defaultCustomerName={activeCustomerDisplayName ?? ''}
            defaultMobile=""
            isSignedIn={Boolean(activeCustomerEmail)}
            onChangeService={(id) => {
              setBookingServiceId(id);
              if (id !== 'business_website') {
                setWebsitePreselection(null);
              }
              if (id === 'business_software' || id === 'android_app') {
                setCalculatorCoreService(id);
              }
            }}
            onClearWebsitePreselection={() => setWebsitePreselection(null)}
            onToggleFunction={handleToggleFunction}
            onToggleSeparateAddon={handleToggleSeparateAddon}
            onApplyCouponCode={setAppliedCouponCode}
            onSubmitBooking={handleSubmitBooking}
            onViewOrders={() => handleNavigate('orders')}
          />
        )}

        {activeSection === 'orders' && (
          <OrdersSection
            orders={orders}
            loading={dataLoading}
            userEmail={activeCustomerEmail}
            userDisplayName={activeCustomerDisplayName}
            isAdmin={isVerifiedCloudAdmin}
            authBusy={authBusy}
            onSignIn={handleOpenAuthModal}
            onSignOut={() => void handleSignOut()}
            onBookNew={() => handleNavigate('book')}
            onOpenMaya={() => handleNavigate('maya')}
            onSubmitPaymentReference={handleSubmitPaymentReference}
            onAddRevisionRequest={(orderId, message) => {
              setOrders((prev) =>
                prev.map((o) =>
                  o.id === orderId
                    ? {
                        ...o,
                        revisions: [
                          ...(o.revisions ?? []),
                          {
                            id: `rev_${Date.now().toString(36)}`,
                            message,
                            status: 'open',
                            createdAt: new Date().toISOString(),
                          },
                        ],
                      }
                    : o,
                ),
              );
            }}
            onAddReview={(rev) => {
              setReviews((prev) => [
                {
                  id: `rev_${Date.now().toString(36)}`,
                  ...rev,
                  approved: false,
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
            }}
          />
        )}

        {activeSection === 'payments' && (
          <PaymentsSection
            payments={payments}
            loading={dataLoading}
            onGoToOrders={() => handleNavigate('orders')}
          />
        )}

        {activeSection === 'maya' && (
          <MayaAssistantSection
            pricingConfig={pricingConfig}
            websitePackages={websitePackages}
            mayaConfig={mayaConfig}
            customerOrders={orders}
            faqs={faqs}
            defaultName={activeCustomerDisplayName ?? ''}
            userEmail={activeCustomerEmail}
            onApplyCalculatorPreset={handleApplyCalculatorPreset}
            onGoToBooking={() => handleNavigate('book')}
            onEscalateToTicket={async ({ subject, message }) => {
              await handleSubmitSupportTicket({
                customerName: activeCustomerDisplayName || 'Customer (Maya Help Center)',
                mobile: BRAND_CONTACT.primaryPhone,
                subject,
                message,
              });
            }}
            onLogMayaConversation={(log) => {
              setMayaLogs((prev) => [
                {
                  ...log,
                  id: `maya_log_${Date.now().toString(36)}`,
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
            }}
            onSubmitCallback={(cb) => {
              setCallbacks((prev) => [
                {
                  id: `cb_${Date.now().toString(36)}`,
                  ownerId: activeCustomerUid ?? 'demo-guest',
                  ...cb,
                  status: 'pending',
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
            }}
          />
        )}

        {activeSection === 'support' && (
          <SupportNotificationsSection
            notifications={notifications}
            tickets={tickets}
            defaultName={activeCustomerDisplayName ?? ''}
            defaultMobile=""
            onMarkNotificationRead={handleMarkNotificationRead}
            onMarkAllRead={handleMarkAllRead}
            onSubmitSupportTicket={handleSubmitSupportTicket}
          />
        )}

        {activeSection === 'own' && !ownAdminToken && (
          <OwnAdminGate
            onAuthenticated={(token, email) => {
              setOwnAdminToken(token);
              setOwnVerifiedEmail(email);
              if (typeof window !== 'undefined') {
                window.sessionStorage.setItem(OWN_ADMIN_TOKEN_KEY, token);
              }
            }}
            onExitToHome={() => handleNavigate('dashboard')}
          />
        )}

        {activeSection === 'own' && ownAdminToken && (
          <AdminDeskSection
            ownAdminToken={ownAdminToken}
            verifiedOwnerEmail={ownVerifiedEmail}
            onLockOwnDesk={handleLockOwnDesk}
            orders={orders}
            payments={payments}
            services={services}
            softwareDemos={softwareDemos}
            pricingConfig={pricingConfig}
            websitePackages={websitePackages}
            websiteFeatures={websiteFeatures}
            mayaConfig={mayaConfig}
            mayaLogs={mayaLogs}
            coupons={coupons}
            faqs={faqs}
            tickets={tickets}
            callbacks={callbacks}
            auditLogs={auditLogs}
            dashboardConfig={dashboardConfig}
            portfolioItems={portfolioItems}
            reviews={reviews}
            onAcceptOrder={handleAdminAcceptOrder}
            onRejectOrder={handleAdminRejectOrder}
            onUpdateOrderStatus={handleAdminUpdateOrderStatus}
            onUpdatePaymentVerification={handleAdminUpdatePaymentVerification}
            onRecordCashVerified={handleRecordCashVerified}
            onSavePricingConfig={(next) => {
              setPricingConfig(next);
              void appendAudit(
                'PRICING_UPDATED',
                'CALCULATOR',
                `Software ${formatINR(next.softwareBasePrice)}, Android ${formatINR(next.androidBasePrice)}, ${next.includedFunctionsLimit} incl., +${formatINR(next.extraFunctionPrice)}/extra.`,
              );
            }}
            onSaveWebsitePackages={(next) => {
              setWebsitePackages(next);
              void appendAudit(
                'WEBSITE_PACKAGES_UPDATED',
                'WEBSITE_BUILDER',
                next.map((p) => `${p.name}: ${formatINR(p.startingPrice)}`).join(' · '),
              );
            }}
            onSaveWebsiteFeaturePrice={(featureId, addonPrice) => {
              setWebsiteFeatures((prev) =>
                prev.map((f) => (f.id === featureId ? { ...f, addonPrice } : f)),
              );
            }}
            onSaveMayaConfig={(next) => {
              setMayaConfig(next);
              void appendAudit(
                'MAYA_AI_UPDATED',
                'MAYA_AI',
                `Provider: ${next.provider}, Model: ${next.model}, Daily limit: ${next.dailyLimitPerUser}.`,
              );
            }}
            onSaveDashboardConfig={(next) => {
              setDashboardConfig(next);
              void appendAudit(
                'DASHBOARD_CMS_UPDATED',
                'HOME_DASHBOARD',
                `Updated Home Dashboard copy and section visibility.`,
              );
            }}
            onAddPortfolioItem={(item) => {
              setPortfolioItems((prev) => [item, ...prev]);
              void appendAudit('PORTFOLIO_ADDED', item.label, `Added "${item.title}".`);
            }}
            onDeletePortfolioItem={(itemId) => {
              const target = portfolioItems.find((p) => p.id === itemId);
              setPortfolioItems((prev) => prev.filter((p) => p.id !== itemId));
              void appendAudit(
                'PORTFOLIO_DELETED',
                target?.title ?? itemId,
                'Removed portfolio showcase item.',
              );
            }}
            onToggleApproveReview={(reviewId) => {
              setReviews((prev) =>
                prev.map((r) => (r.id === reviewId ? { ...r, approved: !r.approved } : r)),
              );
              void appendAudit('REVIEW_MODERATED', reviewId, 'Toggled review visibility on Home Dashboard.');
            }}
            onDeleteReview={(reviewId) => {
              setReviews((prev) => prev.filter((r) => r.id !== reviewId));
              void appendAudit('REVIEW_DELETED', reviewId, 'Deleted customer review.');
            }}
            onAddService={(svc) => {
              setServices((prev) => [...prev, svc]);
              void appendAudit('SERVICE_ADDED', svc.name, `Added service (${svc.startingLabel}).`);
            }}
            onUpdateService={(svc) => {
              setServices((prev) => prev.map((s) => (s.id === svc.id ? svc : s)));
              void appendAudit(
                'SERVICE_UPDATED',
                svc.name,
                `Set enabled=${String(svc.enabled)}.`,
              );
            }}
            onDeleteService={(serviceId) => {
              const target = services.find((s) => s.id === serviceId);
              setServices((prev) => prev.filter((s) => s.id !== serviceId));
              void appendAudit('SERVICE_DELETED', target?.name ?? serviceId, 'Removed from catalog.');
            }}
            onAddCoupon={(cpn) => {
              setCoupons((prev) => [cpn, ...prev]);
              void appendAudit('COUPON_CREATED', cpn.code, cpn.description);
            }}
            onToggleCoupon={(id) => {
              setCoupons((prev) => prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c)));
            }}
            onDeleteCoupon={(id) => {
              setCoupons((prev) => prev.filter((c) => c.id !== id));
            }}
            onAddFaq={(faq) => {
              setFaqs((prev) => [faq, ...prev]);
              void appendAudit('FAQ_ADDED', faq.category, faq.question);
            }}
            onDeleteFaq={(id) => {
              setFaqs((prev) => prev.filter((f) => f.id !== id));
            }}
            onResolveTicket={handleResolveTicket}
            onCompleteCallback={(cbId) => {
              setCallbacks((prev) =>
                prev.map((c) => (c.id === cbId ? { ...c, status: 'completed' } : c)),
              );
            }}
            onPortfolioSynced={(items) => setPortfolioItems(items)}
            onDemosSynced={(items) => setSoftwareDemos(items)}
            onLogAdminAudit={(action, target, details) => {
              void appendAudit(action, target, details);
            }}
          />
        )}
      </main>

      {/* Customer Account, Profile & Live Order Status Hub (Top Bar Button) */}
      <AuthModal
        open={authModalOpen}
        currentUserEmail={activeCustomerEmail}
        currentUserDisplayName={activeCustomerDisplayName}
        isLocalEmailSession={Boolean(!user && localCustomer)}
        orders={orders}
        onClose={() => setAuthModalOpen(false)}
        onLocalAuthSuccess={handleLocalAuthSuccess}
        onDeleteLocalAccount={handleDeleteLocalAccount}
        onSignOut={handleSignOut}
        onOpenOrders={() => handleNavigate('orders')}
        onBookNew={() => handleNavigate('book')}
      />

      {/* Full-Screen Green ORDER PLACED SUCCESSFULLY Modal (Triggered Immediately When Customer Submits Order) */}
      <OrderConfirmedOverlay
        order={confirmedOrderModal}
        onClose={() => setConfirmedOrderModal(null)}
        onTrackOrder={() => {
          setConfirmedOrderModal(null);
          handleNavigate('orders');
        }}
      />

      {/* Footer with Required "Designed by Fixbyteindia" WhatsApp Link & Discreet Bottom OWN Link */}
      <footer className="bg-white border-t border-slate-200 mb-14 md:mb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-bold text-slate-900">FIXBYTE INDIA</span>
            <span aria-hidden="true">·</span>
            <span>
              UPI: {BRAND_CONTACT.upiId} ({BRAND_CONTACT.upiNumber})
            </span>
            <span aria-hidden="true">·</span>
            <a href={`mailto:${BRAND_CONTACT.email}`} className="hover:text-blue-700">
              {BRAND_CONTACT.email}
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a
              href={`tel:+91${BRAND_CONTACT.primaryPhone}`}
              className="font-mono hover:text-blue-700"
            >
              {BRAND_CONTACT.primaryPhone}
            </a>
            <span aria-hidden="true">/</span>
            <a
              href={`tel:+91${BRAND_CONTACT.alternatePhone}`}
              className="font-mono hover:text-blue-700"
            >
              {BRAND_CONTACT.alternatePhone}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={buildGeneralWhatsAppUrl(
                'Hello FIXBYTE INDIA, I visited your official app and would like to connect.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-700 hover:text-blue-800 underline underline-offset-4"
            >
              {BRAND_CONTACT.footerCredit}
            </a>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              data-testid="footer-own-link"
              onClick={() => handleNavigate('own')}
              className="text-[11px] font-mono text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
            >
              OWN
            </button>
          </div>
        </div>
      </footer>
      {/* Privacy Notice & First-Party Analytics Consent Banner */}
      <AnalyticsConsentBanner
        visible={analyticsConsent === 'unset' && activeSection !== 'own'}
        onAccept={handleAcceptAnalytics}
        onDecline={handleDeclineAnalytics}
      />
    </div>
  );
}
