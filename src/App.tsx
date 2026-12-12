import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BRAND_CONTACT,
  DEFAULT_COUPONS,
  DEFAULT_FAQS,
  DEFAULT_PRICING_CONFIG,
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
  FaqItem,
  MayaAdminConfig,
  MayaConversationLog,
  NotificationItem,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  PricingConfig,
  ProjectStatus,
  ServiceDefinition,
  ServiceId,
  SupportTicket,
} from './types/fixbyte.ts';
import { calculateQuotation, formatINR, generateOrderCode } from './utils/pricing.ts';
import { buildGeneralWhatsAppUrl } from './utils/whatsapp.ts';
import { TopBar } from './components/TopBar.tsx';
import { PricingCalculatorSection } from './components/PricingCalculatorSection.tsx';
import { BookingSection, type WebsiteOrderPreselection } from './components/BookingSection.tsx';
import { OrdersSection } from './components/OrdersSection.tsx';
import { PaymentsSection } from './components/PaymentsSection.tsx';
import { MayaAssistantSection } from './components/MayaAssistantSection.tsx';
import { SupportNotificationsSection } from './components/SupportNotificationsSection.tsx';
import { AdminDeskSection } from './components/AdminDeskSection.tsx';
import { OrderConfirmedOverlay } from './components/OrderConfirmedOverlay.tsx';
import { AuthModal } from './components/AuthModal.tsx';

const DEFAULT_FUNCTIONS = [
  'user_login',
  'dashboard_overview',
  'customer_directory',
  'service_booking_form',
  'invoice_receipt_pdf',
];

const DEFAULT_MAYA_CONFIG: MayaAdminConfig = {
  provider: 'openai',
  model: 'gpt-4o-mini',
  dailyLimitPerUser: 40,
  approvedBusinessInfo:
    'FIXBYTE INDIA offers Website Development (Basic ₹1,499, Professional ₹2,999, Premium ₹5,999, Advanced Custom ₹9,999+), Android Apps (from ₹4,000), Business Software (from ₹5,000), Logo/Graphic Design, Social Media Creatives, Billing Software Setup, and Video/Photo Editing. Official UPI: 8000540156@YBL. WhatsApp/Call: 7357204736 / 8000540156.',
  customInstructions:
    'Be concise, polite, and transparent in Indian Rupees (INR). Always clarify that estimates are indicative, orders are confirmed only after FIXBYTE INDIA Admin review, and UPI QR/Cash payments require manual verification.',
  escalationNote: 'Escalate complex quotations or disputes to FIXBYTE INDIA Human Support Desk.',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('home');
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
  const [hasAdminDoc, setHasAdminDoc] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [bannerError, setBannerError] = useState('');

  const [orders, setOrders] = useState<BookingOrder[]>(DEMO_ORDERS);
  const [payments, setPayments] = useState<PaymentRecord[]>(DEMO_PAYMENTS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(DEMO_NOTIFICATIONS);
  const [tickets, setTickets] = useState<SupportTicket[]>(DEMO_SUPPORT_TICKETS);
  const [callbacks, setCallbacks] = useState<CallbackRequest[]>(DEMO_CALLBACKS);
  const [reviews, setReviews] = useState<CustomerReview[]>(DEMO_REVIEWS);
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

  // Load Firestore data whenever a verified user signs in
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
        await syncUserProfile({
          uid: user.uid,
          displayName: user.displayName || user.email?.split('@')[0] || 'Customer',
          email: user.email || '',
        });

        const [fetchedOrders, fetchedPayments, fetchedNotifs, fetchedTickets] =
          await Promise.all([
            fetchCustomerOrders(user.uid, isVerifiedCloudAdmin),
            fetchCustomerPayments(user.uid, isVerifiedCloudAdmin),
            fetchCustomerNotifications(user.uid),
            fetchCustomerSupportTickets(user.uid, isVerifiedCloudAdmin),
          ]);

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

  const appendAudit = async (action: string, target: string, details: string) => {
    const actorEmail = user?.email || 'admin-desk@fixbyteindia.local';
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    setActiveSection('home');
    setTimeout(() => {
      document.getElementById('price-calculator')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleOpenAuthModal = () => {
    setAuthModalOpen(true);
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutUser();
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
        paymentMethod: payload.paymentMethod,
      });

      const notif = await createNotificationInFirestore({
        ownerId: user.uid,
        title: `Order Request Received (${orderCode})`,
        message: `${payload.projectName} (${finalEstimatedTotal > 0 ? formatINR(finalEstimatedTotal) : 'Custom Estimate'}) is awaiting FIXBYTE INDIA Admin review & acceptance.`,
        category: 'order',
        orderId: created.id,
      });

      setOrders((prev) => [created, ...prev]);
      setNotifications((prev) => [notif, ...prev]);
      setWebsitePreselection(null);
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
      title: `Order Request Received (${orderCode})`,
      message: `${payload.projectName} (${finalEstimatedTotal > 0 ? formatINR(finalEstimatedTotal) : 'Custom Estimate'}) logged. Awaiting Admin acceptance.`,
      category: 'order',
      orderId: localOrder.id,
      read: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setOrders((prev) => [localOrder, ...prev]);
    setNotifications((prev) => [localNotif, ...prev]);
    setWebsitePreselection(null);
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

  const handleRazorpayVerified = async (payload: {
    order: BookingOrder;
    razorpayOrderId: string;
    razorpayPaymentId: string;
  }) => {
    const nowIso = new Date().toISOString();
    const { order, razorpayOrderId, razorpayPaymentId } = payload;

    if (user && isVerifiedCloudAdmin && !order.isDemo) {
      await adminUpdateOrderInFirestore({
        orderId: order.id,
        paymentStatus: 'verified',
        projectStatus: order.projectStatus,
        paymentReference: razorpayPaymentId,
        razorpayOrderId,
        razorpayPaymentId,
      });
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              paymentStatus: 'verified',
              paymentReference: razorpayPaymentId,
              razorpayOrderId,
              razorpayPaymentId,
              updatedAt: nowIso,
            }
          : o,
      ),
    );

    const newPayment: PaymentRecord = {
      id: `rzp_${Date.now().toString(36)}`,
      ownerId: order.ownerId,
      orderId: order.id,
      orderCode: order.orderCode,
      projectName: order.projectName,
      customerName: order.customerName,
      amount: order.estimatedTotal,
      paymentMethod: 'razorpay',
      referenceNumber: razorpayPaymentId,
      razorpayOrderId,
      razorpayPaymentId,
      status: 'verified',
      notes: 'Cryptographically verified via server-side Razorpay HMAC-SHA256 signature.',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setPayments((prev) => [newPayment, ...prev]);
    await appendAudit(
      'RAZORPAY_VERIFIED',
      order.orderCode,
      `Server verified Razorpay payment ${razorpayPaymentId} (${razorpayOrderId}).`,
    );
  };

  // ADMIN ACTION: Accept Order -> sets 'confirmed' AND displays full-screen green ORDER CONFIRMED popup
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
        title: `ORDER CONFIRMED (${order.orderCode})`,
        message: `FIXBYTE INDIA Admin accepted ${order.projectName}. Your project slot is now confirmed.`,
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
      `Accepted ${order.projectName} and triggered customer ORDER CONFIRMED confirmation.`,
    );
    setConfirmedOrderModal(updatedOrder);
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

      {/* Non-sticky mobile quick switch to Web Admin Desk (preserves <=15% sticky height cap) */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between text-xs">
        <span className="text-slate-600 font-medium">
          {activeSection === 'admin' ? 'Web Admin Desk' : 'Customer Portal'}
        </span>
        <button
          type="button"
          onClick={() => handleNavigate(activeSection === 'admin' ? 'home' : 'admin')}
          className="font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
        >
          {activeSection === 'admin' ? 'Switch to Customer View →' : 'Open Web Admin Desk →'}
        </button>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-20 md:pb-8">
        {activeSection === 'home' && (
          <PricingCalculatorSection
            services={services}
            pricingConfig={pricingConfig}
            websitePackages={websitePackages}
            websiteFeatures={websiteFeatures}
            coupons={coupons}
            appliedCouponCode={appliedCouponCode}
            reviews={reviews}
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
            defaultCustomerName={user?.displayName ?? ''}
            defaultMobile=""
            isSignedIn={Boolean(user)}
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
            userEmail={user?.email ?? null}
            userDisplayName={user?.displayName ?? null}
            isAdmin={isVerifiedCloudAdmin}
            authBusy={authBusy}
            onSignIn={handleOpenAuthModal}
            onSignOut={() => void handleSignOut()}
            onBookNew={() => handleNavigate('book')}
            onOpenAdminDesk={() => handleNavigate('admin')}
            onSubmitPaymentReference={handleSubmitPaymentReference}
            onRazorpayVerified={handleRazorpayVerified}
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
                { id: `rev_${Date.now().toString(36)}`, ...rev, createdAt: new Date().toISOString() },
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
            defaultName={user?.displayName ?? ''}
            userEmail={user?.email ?? null}
            onApplyCalculatorPreset={handleApplyCalculatorPreset}
            onGoToBooking={() => handleNavigate('book')}
            onEscalateToTicket={async ({ subject, message }) => {
              await handleSubmitSupportTicket({
                customerName: user?.displayName || 'Customer (Maya Help Center)',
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
                  ownerId: user?.uid ?? 'demo-guest',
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
            defaultName={user?.displayName ?? ''}
            defaultMobile=""
            onMarkNotificationRead={handleMarkNotificationRead}
            onMarkAllRead={handleMarkAllRead}
            onSubmitSupportTicket={handleSubmitSupportTicket}
          />
        )}

        {activeSection === 'admin' && (
          <AdminDeskSection
            isVerifiedCloudAdmin={isVerifiedCloudAdmin}
            userEmail={user?.email ?? null}
            authBusy={authBusy}
            onSignIn={handleOpenAuthModal}
            orders={orders}
            payments={payments}
            services={services}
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
          />
        )}
      </main>

      {/* Account Authentication Modal (Email Login, Registration, Password Reset, Google & Account Deletion) */}
      <AuthModal
        open={authModalOpen}
        currentUserEmail={user?.email ?? null}
        onClose={() => setAuthModalOpen(false)}
      />

      {/* Full-Screen Green ORDER CONFIRMED Modal (Triggered Strictly Upon Admin Acceptance) */}
      <OrderConfirmedOverlay
        order={confirmedOrderModal}
        onClose={() => setConfirmedOrderModal(null)}
        onTrackOrder={() => {
          setConfirmedOrderModal(null);
          handleNavigate('orders');
        }}
      />

      {/* Footer with Required "Designed by Fixbyteindia" WhatsApp Link */}
      <footer className="bg-white border-t border-slate-200 mb-14 md:mb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-bold text-slate-900">FIXBYTE INDIA</span>
            <span aria-hidden="true">·</span>
            <span>UPI: {BRAND_CONTACT.upiId}</span>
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
          </div>
        </div>
      </footer>
    </div>
  );
}
