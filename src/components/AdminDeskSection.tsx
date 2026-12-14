import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileClock,
  FileSpreadsheet,
  FlaskConical,
  FolderKanban,
  Globe,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  Layers,
  Lock,
  MapPin,
  Plus,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  Tag,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  ANDROID_IMAGE_PATH,
  BRAND_CONTACT,
  HERO_IMAGE_PATH,
  PAYMENT_METHOD_DETAILS,
  PAYMENT_STATUS_META,
  PROJECT_STATUS_STEPS,
  SOFTWARE_IMAGE_PATH,
  getStatusLabel,
} from '../data/catalog.ts';
import type { WebsiteFeatureOption, WebsitePackage } from '../data/websitePackages.ts';
import type {
  AnalyticsRange,
  AnalyticsSummary,
  AuditLogEntry,
  BookingOrder,
  CallbackRequest,
  CouponCode,
  CustomerEnquiry,
  CustomerReview,
  DashboardConfig,
  EnquiryStatus,
  FaqItem,
  MayaAdminConfig,
  MayaConversationLog,
  PaymentRecord,
  PaymentStatus,
  PortfolioItem,
  PricingConfig,
  ProjectStatus,
  ServiceDefinition,
  SoftwareDemoItem,
  SupportTicket,
} from '../types/fixbyte.ts';
import { formatINR } from '../utils/pricing.ts';
import {
  AdminAnalyticsView,
  AdminDemosManagementView,
  AdminEnquiriesView,
  AdminOverviewAnalyticsStrip,
  AdminPortfolioManagementView,
  AdminReportsView,
} from './AdminPlatformPanel.tsx';

interface AdminDeskSectionProps {
  ownAdminToken: string;
  verifiedOwnerEmail: string;
  onLockOwnDesk: () => Promise<void>;
  orders: BookingOrder[];
  payments: PaymentRecord[];
  services: ServiceDefinition[];
  softwareDemos: SoftwareDemoItem[];
  pricingConfig: PricingConfig;
  websitePackages: WebsitePackage[];
  websiteFeatures: WebsiteFeatureOption[];
  mayaConfig: MayaAdminConfig;
  mayaLogs: MayaConversationLog[];
  coupons: CouponCode[];
  faqs: FaqItem[];
  tickets: SupportTicket[];
  callbacks: CallbackRequest[];
  auditLogs: AuditLogEntry[];
  dashboardConfig: DashboardConfig;
  portfolioItems: PortfolioItem[];
  reviews: CustomerReview[];
  onAcceptOrder: (order: BookingOrder) => Promise<void>;
  onRejectOrder: (order: BookingOrder) => Promise<void>;
  onUpdateOrderStatus: (order: BookingOrder, status: ProjectStatus) => Promise<void>;
  onUpdatePaymentVerification: (
    order: BookingOrder | undefined,
    payment: PaymentRecord,
    status: PaymentStatus,
    notes: string,
  ) => Promise<void>;
  onRecordCashVerified: (order: BookingOrder, receiptNo: string) => Promise<void>;
  onSavePricingConfig: (next: PricingConfig) => void;
  onSaveWebsitePackages: (next: WebsitePackage[]) => void;
  onSaveWebsiteFeaturePrice: (featureId: string, addonPrice: number) => void;
  onSaveMayaConfig: (next: MayaAdminConfig) => void;
  onSaveDashboardConfig: (next: DashboardConfig) => void;
  onAddPortfolioItem: (item: PortfolioItem) => void;
  onDeletePortfolioItem: (itemId: string) => void;
  onToggleApproveReview: (reviewId: string) => void;
  onDeleteReview: (reviewId: string) => void;
  onAddService: (service: ServiceDefinition) => void;
  onUpdateService: (service: ServiceDefinition) => void;
  onDeleteService: (serviceId: string) => void;
  onAddCoupon: (coupon: CouponCode) => void;
  onToggleCoupon: (couponId: string) => void;
  onDeleteCoupon: (couponId: string) => void;
  onAddFaq: (faq: FaqItem) => void;
  onDeleteFaq: (faqId: string) => void;
  onResolveTicket: (ticketId: string) => Promise<void>;
  onCompleteCallback: (callbackId: string) => void;
  onPortfolioSynced: (items: PortfolioItem[]) => void;
  onDemosSynced: (items: SoftwareDemoItem[]) => void;
  onLogAdminAudit?: (action: string, target: string, details: string) => void;
}

type AdminTab =
  | 'overview'
  | 'analytics'
  | 'enquiries'
  | 'portfolio_mgmt'
  | 'demos_mgmt'
  | 'reports'
  | 'orders'
  | 'payments'
  | 'services'
  | 'dashboard_cms'
  | 'maya_ai'
  | 'coupons_faqs'
  | 'support'
  | 'audit';

export function AdminDeskSection({
  ownAdminToken,
  verifiedOwnerEmail,
  onLockOwnDesk,
  orders,
  payments,
  services,
  softwareDemos,
  pricingConfig,
  websitePackages,
  websiteFeatures,
  mayaConfig,
  mayaLogs,
  coupons,
  faqs,
  tickets,
  callbacks,
  auditLogs,
  dashboardConfig,
  portfolioItems,
  reviews,
  onAcceptOrder,
  onRejectOrder,
  onUpdateOrderStatus,
  onUpdatePaymentVerification,
  onRecordCashVerified,
  onSavePricingConfig,
  onSaveWebsitePackages,
  onSaveWebsiteFeaturePrice,
  onSaveMayaConfig,
  onSaveDashboardConfig,
  onAddPortfolioItem,
  onDeletePortfolioItem,
  onToggleApproveReview,
  onDeleteReview,
  onAddService,
  onUpdateService,
  onDeleteService,
  onAddCoupon,
  onToggleCoupon,
  onDeleteCoupon,
  onAddFaq,
  onDeleteFaq,
  onResolveTicket,
  onCompleteCallback,
  onPortfolioSynced,
  onDemosSynced,
  onLogAdminAudit,
}: AdminDeskSectionProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [paymentSearch, setPaymentSearch] = useState('');
  const [cashReceiptInputs, setCashReceiptInputs] = useState<Record<string, string>>({});

  // Live Platform Analytics, Enquiries, Portfolio & Demos state
  const isBrowserFallbackMode = ownAdminToken.startsWith('browser_own_');
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>('daily');
  const [analyticsSummary, setAnalyticsSummary] = useState<AnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [enquiries, setEnquiries] = useState<CustomerEnquiry[]>([]);
  const [platformNotice, setPlatformNotice] = useState('');

  const loadAnalyticsSummary = useCallback(
    async (rangeToFetch: AnalyticsRange) => {
      if (!ownAdminToken || isBrowserFallbackMode) return;
      setAnalyticsLoading(true);
      try {
        const res = await fetch(`/api/admin/analytics/summary?range=${rangeToFetch}`, {
          headers: { Authorization: `Bearer ${ownAdminToken}` },
        });
        if (!res.ok) {
          throw new Error('Could not load visitor analytics.');
        }
        const data = (await res.json()) as AnalyticsSummary;
        setAnalyticsSummary(data);
        setPlatformNotice('');
      } catch {
        setPlatformNotice(
          'Live server analytics API is unreachable on this host. Deploy the Node server to persist visitor stats across devices.',
        );
      } finally {
        setAnalyticsLoading(false);
      }
    },
    [ownAdminToken, isBrowserFallbackMode],
  );

  const loadEnquiries = useCallback(async () => {
    if (!ownAdminToken || isBrowserFallbackMode) return;
    try {
      const res = await fetch('/api/admin/enquiries', {
        headers: { Authorization: `Bearer ${ownAdminToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          items?: CustomerEnquiry[];
          enquiries?: CustomerEnquiry[];
        };
        const list = data.items ?? data.enquiries;
        if (Array.isArray(list)) {
          setEnquiries(list);
        }
      }
    } catch {
      // Ignore silent fetch error on static host
    }
  }, [ownAdminToken, isBrowserFallbackMode]);

  const loadManagedAssets = useCallback(async () => {
    if (!ownAdminToken || isBrowserFallbackMode) return;
    try {
      const [pfRes, demoRes] = await Promise.all([
        fetch('/api/admin/portfolio', { headers: { Authorization: `Bearer ${ownAdminToken}` } }),
        fetch('/api/admin/demos', { headers: { Authorization: `Bearer ${ownAdminToken}` } }),
      ]);
      if (pfRes.ok) {
        const pfData = (await pfRes.json()) as { items?: PortfolioItem[] };
        if (Array.isArray(pfData.items)) {
          onPortfolioSynced(pfData.items);
        }
      }
      if (demoRes.ok) {
        const demoData = (await demoRes.json()) as {
          items?: SoftwareDemoItem[];
          demos?: SoftwareDemoItem[];
        };
        const list = demoData.items ?? demoData.demos;
        if (Array.isArray(list)) {
          onDemosSynced(list);
        }
      }
    } catch {
      // Ignore silent fetch error on static host
    }
  }, [ownAdminToken, isBrowserFallbackMode, onPortfolioSynced, onDemosSynced]);

  useEffect(() => {
    void loadAnalyticsSummary(analyticsRange);
  }, [analyticsRange, loadAnalyticsSummary]);

  useEffect(() => {
    void loadEnquiries();
    void loadManagedAssets();
  }, [loadEnquiries, loadManagedAssets]);

  const handleUpdateEnquiryStatus = async (id: string, status: EnquiryStatus) => {
    if (isBrowserFallbackMode) {
      setEnquiries((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status, updatedAt: new Date().toISOString() } : item,
        ),
      );
      return;
    }
    const res = await fetch(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownAdminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      throw new Error('Could not update enquiry status.');
    }
    const data = (await res.json().catch(() => ({}))) as {
      item?: CustomerEnquiry;
      enquiry?: CustomerEnquiry;
    };
    const updated = data.item ?? data.enquiry;
    setEnquiries((prev) =>
      prev.map((item) =>
        item.id === id ? updated ?? { ...item, status, updatedAt: new Date().toISOString() } : item,
      ),
    );
    onLogAdminAudit?.('ENQUIRY_STATUS_UPDATED', id, `Marked enquiry as ${status}.`);
    void loadAnalyticsSummary(analyticsRange);
  };

  const handleSavePortfolioProject = async (payload: Partial<PortfolioItem>, editId?: string) => {
    if (isBrowserFallbackMode) {
      if (editId) {
        onPortfolioSynced(
          portfolioItems.map((p) => (p.id === editId ? ({ ...p, ...payload } as PortfolioItem) : p)),
        );
      } else {
        const item: PortfolioItem = {
          id: `pf_${Date.now().toString(36)}`,
          title: payload.title || 'Untitled Project',
          category: payload.category || 'Website Development',
          label: payload.label || 'Live Project',
          description: payload.description || '',
          imageUrl: payload.imageUrl || HERO_IMAGE_PATH,
          technologies: payload.technologies || [],
          highlights: payload.highlights || [],
          featured: payload.featured ?? false,
          liveUrl: payload.liveUrl || '',
          demoId: payload.demoId || '',
          statusNote: payload.statusNote || '',
        };
        onPortfolioSynced([item, ...portfolioItems]);
      }
      onLogAdminAudit?.(
        editId ? 'PORTFOLIO_UPDATED' : 'PORTFOLIO_ADDED',
        payload.title || editId || 'PROJECT',
        editId ? 'Updated portfolio project.' : 'Added portfolio project.',
      );
      return;
    }

    const endpoint = editId
      ? `/api/admin/portfolio/${encodeURIComponent(editId)}`
      : '/api/admin/portfolio';
    const res = await fetch(endpoint, {
      method: editId ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownAdminToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      items?: PortfolioItem[];
      item?: PortfolioItem;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error || 'Could not save portfolio project.');
    }
    if (Array.isArray(data.items)) {
      onPortfolioSynced(data.items);
    } else if (data.item) {
      onPortfolioSynced(
        editId
          ? portfolioItems.map((p) => (p.id === editId ? data.item! : p))
          : [data.item, ...portfolioItems],
      );
    } else {
      await loadManagedAssets();
    }
    onLogAdminAudit?.(
      editId ? 'PORTFOLIO_UPDATED' : 'PORTFOLIO_ADDED',
      payload.title || editId || 'PROJECT',
      editId ? 'Updated portfolio project.' : 'Added new portfolio project.',
    );
  };

  const handleDeletePortfolioProject = async (id: string) => {
    const target = portfolioItems.find((p) => p.id === id);
    if (isBrowserFallbackMode) {
      onPortfolioSynced(portfolioItems.filter((p) => p.id !== id));
      onLogAdminAudit?.('PORTFOLIO_DELETED', target?.title || id, 'Deleted portfolio project.');
      return;
    }
    const res = await fetch(`/api/admin/portfolio/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownAdminToken}` },
    });
    if (res.ok) {
      onPortfolioSynced(portfolioItems.filter((p) => p.id !== id));
      onLogAdminAudit?.('PORTFOLIO_DELETED', target?.title || id, 'Deleted portfolio project.');
    }
  };

  const handleAddSoftwareDemo = async (payload: Partial<SoftwareDemoItem>) => {
    if (isBrowserFallbackMode) {
      const next: SoftwareDemoItem = {
        id: `demo_${Date.now().toString(36)}`,
        slug: 'custom',
        builtInType: 'custom',
        title: payload.title || 'Custom Demo',
        category: payload.category || 'Business Software',
        badge: payload.badge || 'DEMO',
        summary: payload.summary || '',
        highlights: payload.highlights || ['Interactive browser demo'],
        active: true,
        externalUrl: payload.externalUrl || '',
        updatedAt: new Date().toISOString(),
      };
      onDemosSynced([...softwareDemos, next]);
      onLogAdminAudit?.('DEMO_ADDED', next.title, 'Added software demo.');
      return;
    }
    const res = await fetch('/api/admin/demos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownAdminToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      items?: SoftwareDemoItem[];
      demos?: SoftwareDemoItem[];
      item?: SoftwareDemoItem;
    };
    if (res.ok) {
      const list = data.items ?? data.demos;
      if (Array.isArray(list)) {
        onDemosSynced(list);
      } else if (data.item) {
        onDemosSynced([...softwareDemos, data.item]);
      } else {
        await loadManagedAssets();
      }
      onLogAdminAudit?.('DEMO_ADDED', payload.title || 'DEMO', 'Added software demo.');
    }
  };

  const handleUpdateSoftwareDemo = async (id: string, payload: Partial<SoftwareDemoItem>) => {
    if (isBrowserFallbackMode) {
      onDemosSynced(
        softwareDemos.map((d) =>
          d.id === id ? ({ ...d, ...payload, updatedAt: new Date().toISOString() } as SoftwareDemoItem) : d,
        ),
      );
      onLogAdminAudit?.('DEMO_UPDATED', id, 'Updated software demo settings.');
      return;
    }
    const res = await fetch(`/api/admin/demos/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownAdminToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      items?: SoftwareDemoItem[];
      demos?: SoftwareDemoItem[];
      item?: SoftwareDemoItem;
    };
    if (res.ok) {
      const list = data.items ?? data.demos;
      if (Array.isArray(list)) {
        onDemosSynced(list);
      } else if (data.item) {
        onDemosSynced(softwareDemos.map((d) => (d.id === id ? data.item! : d)));
      } else {
        await loadManagedAssets();
      }
      onLogAdminAudit?.('DEMO_UPDATED', id, 'Updated software demo.');
    }
  };

  const handleDeleteSoftwareDemo = async (id: string) => {
    const target = softwareDemos.find((d) => d.id === id);
    if (isBrowserFallbackMode) {
      onDemosSynced(softwareDemos.filter((d) => d.id !== id));
      onLogAdminAudit?.('DEMO_DELETED', target?.title || id, 'Deleted software demo.');
      return;
    }
    const res = await fetch(`/api/admin/demos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownAdminToken}` },
    });
    if (res.ok) {
      onDemosSynced(softwareDemos.filter((d) => d.id !== id));
      onLogAdminAudit?.('DEMO_DELETED', target?.title || id, 'Deleted software demo.');
    }
  };

  // Pricing editor state
  const [pricingDraft, setPricingDraft] = useState<PricingConfig>(pricingConfig);
  const [pricingSavedToast, setPricingSavedToast] = useState(false);

  // Website Packages editor state
  const [webPkgDraft, setWebPkgDraft] = useState<WebsitePackage[]>(websitePackages);
  const [webPkgSavedToast, setWebPkgSavedToast] = useState(false);

  // Home Dashboard CMS editor state
  const [dashboardDraft, setDashboardDraft] = useState<DashboardConfig>(dashboardConfig);
  const [dashboardSavedToast, setDashboardSavedToast] = useState(false);
  const [pfTitle, setPfTitle] = useState('');
  const [pfCategory, setPfCategory] = useState('Website Development');
  const [pfLabel, setPfLabel] = useState<PortfolioItem['label']>('Concept Design');
  const [pfDescription, setPfDescription] = useState('');
  const [pfImageUrl, setPfImageUrl] = useState(HERO_IMAGE_PATH);

  // Maya AI Admin settings state
  const [mayaDraft, setMayaDraft] = useState<MayaAdminConfig>(mayaConfig);
  const [mayaSavedToast, setMayaSavedToast] = useState(false);
  const [serverAiInfo, setServerAiInfo] = useState<{
    openaiConfigured: boolean;
    geminiConfigured: boolean;
    activeProvider: string;
    defaultOpenAiModel: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/maya/config')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            openaiConfigured?: boolean;
            geminiConfigured?: boolean;
            activeProvider?: string;
            defaultOpenAiModel?: string;
          } | null,
        ) => {
          if (!cancelled && data) {
            setServerAiInfo({
              openaiConfigured: Boolean(data.openaiConfigured),
              geminiConfigured: Boolean(data.geminiConfigured),
              activeProvider: data.activeProvider || 'unconfigured',
              defaultOpenAiModel: data.defaultOpenAiModel || 'gpt-4o-mini',
            });
          }
        },
      )
      .catch(() => {
        // Ignore silent status fetch error
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // New Service form state
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcSummary, setNewSvcSummary] = useState('');
  const [newSvcTurnaround, setNewSvcTurnaround] = useState('3 – 5 business days');
  const [newSvcBasePrice, setNewSvcBasePrice] = useState('');

  // New Coupon form state
  const [newCpnCode, setNewCpnCode] = useState('');
  const [newCpnPercent, setNewCpnPercent] = useState('10');
  const [newCpnMax, setNewCpnMax] = useState('1000');
  const [newCpnDesc, setNewCpnDesc] = useState('');

  // New FAQ form state
  const [newFaqCategory, setNewFaqCategory] = useState<FaqItem['category']>('Pricing');
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');

  const verifiedRevenue = payments
    .filter((p) => p.status === 'verified')
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingOrders = orders.filter(
    (o) => o.projectStatus === 'request_received' || o.projectStatus === 'under_review',
  ).length;
  const activeProjects = orders.filter(
    (o) =>
      !['request_received', 'under_review', 'delivered', 'cancelled', 'refunded'].includes(
        o.projectStatus,
      ),
  ).length;
  const pendingVerifications = payments.filter(
    (p) => p.status === 'pending_verification' || p.status === 'verification_submitted',
  ).length;

  const filteredPayments = payments.filter((p) => {
    const q = paymentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.orderCode.toLowerCase().includes(q) ||
      p.customerName.toLowerCase().includes(q) ||
      p.referenceNumber.toLowerCase().includes(q)
    );
  });

  const handleSavePricing = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePricingConfig({
      softwareBasePrice: Math.max(500, Math.round(Number(pricingDraft.softwareBasePrice) || 5000)),
      androidBasePrice: Math.max(500, Math.round(Number(pricingDraft.androidBasePrice) || 4000)),
      includedFunctionsLimit: Math.max(
        1,
        Math.min(15, Math.round(Number(pricingDraft.includedFunctionsLimit) || 5)),
      ),
      extraFunctionPrice: Math.max(100, Math.round(Number(pricingDraft.extraFunctionPrice) || 500)),
    });
    setPricingSavedToast(true);
    setTimeout(() => setPricingSavedToast(false), 2500);
  };

  const handleCreateService = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newSvcName.trim();
    const summary = newSvcSummary.trim();
    if (!name || !summary) return;
    const numericPrice = newSvcBasePrice.trim() ? Math.max(0, Math.round(Number(newSvcBasePrice))) : null;
    const id = `svc_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 28)}_${Date.now().toString(36).slice(-3)}`;

    onAddService({
      id,
      name,
      shortName: name.slice(0, 20),
      category: 'additional',
      basePrice: numericPrice,
      startingLabel: numericPrice ? formatINR(numericPrice) : 'Custom Estimate',
      summary,
      deliverables: ['Scope review & timeline confirmation', 'Verified FIXBYTE INDIA delivery'],
      turnaround: newSvcTurnaround.trim() || '3 – 5 business days',
      supportsFunctionCalculator: false,
      enabled: true,
    });
    setNewSvcName('');
    setNewSvcSummary('');
    setNewSvcBasePrice('');
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const code = newCpnCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 3) return;
    onAddCoupon({
      id: `cpn_${Date.now().toString(36)}`,
      code,
      discountPercent: Math.max(1, Math.min(50, Math.round(Number(newCpnPercent) || 10))),
      maxDiscountInr: Math.max(50, Math.round(Number(newCpnMax) || 500)),
      description: newCpnDesc.trim() || `${newCpnPercent}% discount on eligible estimates.`,
      active: true,
    });
    setNewCpnCode('');
    setNewCpnDesc('');
  };

  const handleCreateFaq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaqQuestion.trim() || !newFaqAnswer.trim()) return;
    onAddFaq({
      id: `faq_${Date.now().toString(36)}`,
      category: newFaqCategory,
      question: newFaqQuestion.trim(),
      answer: newFaqAnswer.trim(),
    });
    setNewFaqQuestion('');
    setNewFaqAnswer('');
  };

  const newEnquiriesCount = enquiries.filter((e) => e.status === 'NEW').length;

  const TABS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'analytics', label: 'Visitor Analytics', icon: BarChart3 },
    {
      id: 'enquiries',
      label: `Enquiries (${newEnquiriesCount > 0 ? `${newEnquiriesCount} New / ` : ''}${enquiries.length})`,
      icon: Inbox,
    },
    { id: 'portfolio_mgmt', label: `Portfolio (${portfolioItems.length})`, icon: FolderKanban },
    { id: 'demos_mgmt', label: `Live Demos (${softwareDemos.length})`, icon: FlaskConical },
    { id: 'reports', label: 'Reports & CSV', icon: FileSpreadsheet },
    { id: 'orders', label: `Orders (${orders.length})`, icon: ClipboardCheck },
    { id: 'payments', label: `Payments (${payments.length})`, icon: CreditCard },
    { id: 'services', label: `Services & Pricing (${services.length})`, icon: Sliders },
    { id: 'dashboard_cms', label: 'Dashboard CMS', icon: LayoutTemplate },
    { id: 'maya_ai', label: `Maya AI (${mayaLogs.length})`, icon: Bot },
    { id: 'coupons_faqs', label: 'Coupons & FAQs', icon: Tag },
    { id: 'support', label: `Support (${tickets.length + callbacks.length})`, icon: HelpCircle },
    { id: 'audit', label: `Audit Logs (${auditLogs.length})`, icon: FileClock },
  ];

  return (
    <section className="py-8 pb-16 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-mono font-semibold text-blue-700">
            FIXBYTE INDIA · Separate Web Admin Desk
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Operations, Verification &amp; Catalog Control
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Manage order workflows, verify Online UPI QR / UPI Number ({BRAND_CONTACT.upiNumber} ·{' '}
            {BRAND_CONTACT.upiId}) &amp; Bikaner Cash payments, customize the Home Dashboard CMS,
            and edit dynamic pricing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold">2FA Verified Owner</p>
              <p className="text-[11px] font-mono text-emerald-800">{verifiedOwnerEmail}</p>
            </div>
          </div>

          <button
            type="button"
            data-testid="own-lock-btn"
            onClick={() => void onLockOwnDesk()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Lock &amp; Sign Out</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="overflow-x-auto pb-1">
        <div
          role="tablist"
          aria-label="Web Admin Desk modules"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {platformNotice && (
        <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          {platformNotice}
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <AdminOverviewAnalyticsStrip
            summary={analyticsSummary}
            loading={analyticsLoading}
            onRefresh={() => {
              void loadAnalyticsSummary(analyticsRange);
              void loadEnquiries();
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Verified Revenue (INR)</p>
              <p className="mt-1 text-2xl font-extrabold font-mono text-emerald-700 tabular-nums">
                {formatINR(verifiedRevenue)}
              </p>
              <p className="mt-1 text-xs text-slate-600">Only verified Online UPI &amp; Cash records</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Pending Order Review</p>
              <p className="mt-1 text-2xl font-extrabold font-mono text-amber-700 tabular-nums">
                {pendingOrders}
              </p>
              <p className="mt-1 text-xs text-slate-600">Awaiting Admin Accept / Reject</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Active Projects</p>
              <p className="mt-1 text-2xl font-extrabold font-mono text-blue-700 tabular-nums">
                {activeProjects}
              </p>
              <p className="mt-1 text-xs text-slate-600">Confirmed through Completed</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Pending Payment Reviews</p>
              <p className="mt-1 text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
                {pendingVerifications}
              </p>
              <p className="mt-1 text-xs text-slate-600">UPI QR &amp; Cash awaiting verification</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Active Dynamic Pricing Rules</h2>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <dt className="text-slate-500">Software Base</dt>
                  <dd className="font-mono text-base font-bold text-slate-900 mt-0.5 tabular-nums">
                    {formatINR(pricingConfig.softwareBasePrice)}
                  </dd>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <dt className="text-slate-500">Android App Base</dt>
                  <dd className="font-mono text-base font-bold text-slate-900 mt-0.5 tabular-nums">
                    {formatINR(pricingConfig.androidBasePrice)}
                  </dd>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <dt className="text-slate-500">Included Functions</dt>
                  <dd className="font-mono text-base font-bold text-slate-900 mt-0.5 tabular-nums">
                    First {pricingConfig.includedFunctionsLimit}
                  </dd>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <dt className="text-slate-500">Extra Function Rate</dt>
                  <dd className="font-mono text-base font-bold text-blue-700 mt-0.5 tabular-nums">
                    +{formatINR(pricingConfig.extraFunctionPrice)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Latest Audit Activity</h2>
              <ul className="divide-y divide-slate-100 text-xs">
                {auditLogs.slice(0, 4).map((log) => (
                  <li key={log.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-blue-700">{log.action}</span>
                      <span className="font-mono text-slate-500">{log.target}</span>
                    </div>
                    <p className="text-slate-600 mt-0.5">{log.details}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB: VISITOR ANALYTICS & REFERRAL SOURCES */}
      {activeTab === 'analytics' && (
        <AdminAnalyticsView
          summary={analyticsSummary}
          range={analyticsRange}
          loading={analyticsLoading}
          ownAdminToken={ownAdminToken}
          onChangeRange={setAnalyticsRange}
          onRefresh={() => void loadAnalyticsSummary(analyticsRange)}
        />
      )}

      {/* TAB: CUSTOMER ENQUIRIES */}
      {activeTab === 'enquiries' && (
        <AdminEnquiriesView
          enquiries={enquiries}
          ownAdminToken={ownAdminToken}
          onUpdateStatus={handleUpdateEnquiryStatus}
          onRefresh={() => void loadEnquiries()}
        />
      )}

      {/* TAB: PORTFOLIO MANAGEMENT */}
      {activeTab === 'portfolio_mgmt' && (
        <AdminPortfolioManagementView
          portfolioItems={portfolioItems}
          demos={softwareDemos}
          onSaveProject={handleSavePortfolioProject}
          onDeleteProject={handleDeletePortfolioProject}
        />
      )}

      {/* TAB: SOFTWARE DEMOS MANAGEMENT */}
      {activeTab === 'demos_mgmt' && (
        <AdminDemosManagementView
          demos={softwareDemos}
          onAddDemo={handleAddSoftwareDemo}
          onUpdateDemo={handleUpdateSoftwareDemo}
          onDeleteDemo={handleDeleteSoftwareDemo}
        />
      )}

      {/* TAB: REPORTS & CSV EXPORTS */}
      {activeTab === 'reports' && (
        <AdminReportsView
          summary={analyticsSummary}
          range={analyticsRange}
          ownAdminToken={ownAdminToken}
          onChangeRange={setAnalyticsRange}
        />
      )}

      {/* TAB: ORDERS MANAGEMENT */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.map((order) => {
            const isAwaitingDecision =
              order.projectStatus === 'request_received' ||
              order.projectStatus === 'under_review';
            return (
              <article
                key={order.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                      <span className="font-mono font-bold text-blue-700">{order.orderCode}</span>
                      <span>·</span>
                      <span>{order.serviceName}</span>
                      <span>·</span>
                      <span>
                        {order.customerName} (<span className="font-mono">{order.mobile}</span>)
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                      {order.projectName}
                    </h2>
                    <p className="text-xs text-slate-600 max-w-2xl">{order.requirements}</p>
                    {(order.address || order.pincode) && (
                      <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-1">
                        <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                        <span>
                          {order.address}
                          {order.pincode ? ` · PIN ${order.pincode}` : ''}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="lg:text-right shrink-0 space-y-1">
                    <p className="text-lg font-extrabold font-mono text-slate-900 tabular-nums">
                      {order.isCustomQuote ? 'Custom Quote' : formatINR(order.estimatedTotal)}
                    </p>
                    <p className="text-xs text-slate-600">
                      Status:{' '}
                      <strong className="text-blue-700">{getStatusLabel(order.projectStatus)}</strong>
                    </p>
                    <p className="text-xs text-slate-500">
                      Payment: {PAYMENT_METHOD_DETAILS[order.paymentMethod].shortLabel} ·{' '}
                      <strong>{PAYMENT_STATUS_META[order.paymentStatus].label}</strong>
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {isAwaitingDecision && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={async () => {
                            setBusyId(order.id);
                            try {
                              await onAcceptOrder(order);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Accept Order (Confirm)</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={async () => {
                            setBusyId(order.id);
                            try {
                              await onRejectOrder(order);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}

                    <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                      <span>Stage:</span>
                      <select
                        aria-label={`Set order stage for ${order.orderCode}`}
                        value={order.projectStatus}
                        disabled={busyId === order.id}
                        onChange={async (e) => {
                          setBusyId(order.id);
                          try {
                            await onUpdateOrderStatus(order, e.target.value as ProjectStatus);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900"
                      >
                        {PROJECT_STATUS_STEPS.map((st) => (
                          <option key={st.key} value={st.key}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Direct Cash Recording for Cash orders */}
                  {order.paymentMethod === 'cash' && order.paymentStatus !== 'verified' && (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Cash Receipt No."
                        value={cashReceiptInputs[order.id] ?? ''}
                        onChange={(e) =>
                          setCashReceiptInputs((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }))
                        }
                        className="h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono text-slate-900 w-40"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const receipt = (cashReceiptInputs[order.id] || `CASH-${order.orderCode}`).trim();
                          setBusyId(order.id);
                          try {
                            await onRecordCashVerified(order, receipt);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                      >
                        Verify Cash Received
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* TAB: PAYMENTS VERIFICATION */}
      {activeTab === 'payments' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Payment Verification Ledger (Online UPI / Bikaner Cash)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Online UPI ({BRAND_CONTACT.upiId} / {BRAND_CONTACT.upiNumber}) and Bikaner Cash
                payments require manual Admin verification.
              </p>
            </div>
            <input
              type="search"
              value={paymentSearch}
              onChange={(e) => setPaymentSearch(e.target.value)}
              placeholder="Search Order ID, Customer, UTR..."
              className="h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 w-full sm:w-64"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-3 px-4 whitespace-nowrap">Payment / Order</th>
                  <th className="py-3 px-4 whitespace-nowrap">Customer</th>
                  <th className="py-3 px-4 whitespace-nowrap">Method</th>
                  <th className="py-3 px-4 whitespace-nowrap">UTR / Receipt Ref</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Amount</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map((pay) => {
                  const linkedOrder = orders.find((o) => o.id === pay.orderId);
                  return (
                    <tr key={pay.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-mono font-bold text-blue-700">{pay.orderCode}</p>
                        <p className="font-mono text-[11px] text-slate-400">{pay.id}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{pay.customerName}</p>
                        <p className="text-[11px] text-slate-500 truncate max-w-[180px]">
                          {pay.projectName}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                        {PAYMENT_METHOD_DETAILS[pay.paymentMethod].shortLabel}
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        <p className="text-slate-900">{pay.referenceNumber}</p>
                        {pay.screenshotLabel && (
                          <p className="text-[10px] text-blue-700">Proof: {pay.screenshotLabel}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {pay.amount > 0 ? formatINR(pay.amount) : 'Custom'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-semibold">
                        <span
                          className={
                            pay.status === 'verified'
                              ? 'text-emerald-700'
                              : pay.status === 'rejected' || pay.status === 'failed'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                          }
                        >
                          {PAYMENT_STATUS_META[pay.status].label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {pay.status !== 'verified' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === pay.id}
                              onClick={async () => {
                                setBusyId(pay.id);
                                try {
                                  await onUpdatePaymentVerification(
                                    linkedOrder,
                                    pay,
                                    'verified',
                                    `Manually verified by Owner Admin (${verifiedOwnerEmail}).`,
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              disabled={busyId === pay.id}
                              onClick={async () => {
                                setBusyId(pay.id);
                                try {
                                  await onUpdatePaymentVerification(
                                    linkedOrder,
                                    pay,
                                    'rejected',
                                    'Reference could not be matched in bank/UPI statement.',
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-rose-300 text-rose-700 font-semibold hover:bg-rose-50 cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-emerald-700 font-semibold">Verified</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: SERVICES & DYNAMIC PRICING */}
      {activeTab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Dynamic Pricing Rules Editor */}
          <form
            onSubmit={handleSavePricing}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-slate-900">Dynamic Calculator Pricing</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Changes update the live customer pricing calculator and Maya guidance immediately.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-800">Software Base (₹)</span>
                <input
                  type="number"
                  min={500}
                  step={100}
                  value={pricingDraft.softwareBasePrice}
                  onChange={(e) =>
                    setPricingDraft((p) => ({ ...p, softwareBasePrice: Number(e.target.value) }))
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-slate-900"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-800">Android App Base (₹)</span>
                <input
                  type="number"
                  min={500}
                  step={100}
                  value={pricingDraft.androidBasePrice}
                  onChange={(e) =>
                    setPricingDraft((p) => ({ ...p, androidBasePrice: Number(e.target.value) }))
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-slate-900"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-800">Included Functions</span>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={pricingDraft.includedFunctionsLimit}
                  onChange={(e) =>
                    setPricingDraft((p) => ({
                      ...p,
                      includedFunctionsLimit: Number(e.target.value),
                    }))
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-slate-900"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-800">Extra Function Charge (₹)</span>
                <input
                  type="number"
                  min={100}
                  step={50}
                  value={pricingDraft.extraFunctionPrice}
                  onChange={(e) =>
                    setPricingDraft((p) => ({ ...p, extraFunctionPrice: Number(e.target.value) }))
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-slate-900"
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Save Dynamic Pricing Rules
            </button>

            {pricingSavedToast && (
              <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Pricing updated across calculator and booking forms.</span>
              </p>
            )}

            {/* Add New Service */}
            <div className="pt-5 border-t border-slate-200 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <span>Add New Business Service</span>
              </h3>
              <input
                type="text"
                value={newSvcName}
                onChange={(e) => setNewSvcName(e.target.value)}
                placeholder="Service Name (e.g., WhatsApp Automation Setup)"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
              <textarea
                rows={2}
                value={newSvcSummary}
                onChange={(e) => setNewSvcSummary(e.target.value)}
                placeholder="Short customer-facing summary..."
                className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newSvcTurnaround}
                  onChange={(e) => setNewSvcTurnaround(e.target.value)}
                  placeholder="Turnaround"
                  className="h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
                />
                <input
                  type="number"
                  value={newSvcBasePrice}
                  onChange={(e) => setNewSvcBasePrice(e.target.value)}
                  placeholder="Base ₹ (blank = Custom)"
                  className="h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono text-slate-900"
                />
              </div>
              <button
                type="button"
                onClick={handleCreateService}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Service to Catalog</span>
              </button>
            </div>
          </form>

          {/* Service Catalog List */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Service Catalog ({services.length} Services)
              </h2>
              <span className="text-xs text-slate-500">Enable, disable, or remove services</span>
            </div>
            <ul className="divide-y divide-slate-100">
              {services.map((svc) => (
                <li
                  key={svc.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{svc.name}</p>
                      {!svc.enabled && (
                        <span className="text-[11px] font-semibold text-rose-600">(Disabled)</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-1">{svc.summary}</p>
                    <p className="text-[11px] font-mono text-slate-500">
                      {svc.id === 'business_software'
                        ? formatINR(pricingConfig.softwareBasePrice)
                        : svc.id === 'android_app'
                          ? formatINR(pricingConfig.androidBasePrice)
                          : svc.startingLabel}{' '}
                      · {svc.turnaround}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateService({ ...svc, enabled: !svc.enabled })}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        svc.enabled
                          ? 'border-slate-300 text-slate-700 hover:bg-slate-50'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      {svc.enabled ? 'Disable' : 'Enable'}
                    </button>
                    {svc.category === 'additional' && (
                      <button
                        type="button"
                        onClick={() => onDeleteService(svc.id)}
                        aria-label={`Delete ${svc.name}`}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Website Packages & Add-ons Live Pricing Editor */}
          <div className="lg:col-span-12 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  <span>Website Development Packages Pricing (Separate From Software Rules)</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Edit starting package prices (Basic ₹1,499, Professional ₹2,999, Premium ₹5,999,
                  Advanced ₹9,999+), included pages, and paid website add-on charges.
                </p>
              </div>
              <button
                type="button"
                data-testid="save-website-packages-btn"
                onClick={() => {
                  onSaveWebsitePackages(webPkgDraft);
                  setWebPkgSavedToast(true);
                  setTimeout(() => setWebPkgSavedToast(false), 2500);
                }}
                className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 whitespace-nowrap self-start sm:self-auto cursor-pointer"
              >
                Save Website Packages
              </button>
            </div>

            {webPkgSavedToast && (
              <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Website package prices updated live in Click-to-Customise Builder.</span>
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {webPkgDraft.map((pkg) => (
                <div
                  key={pkg.id}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
                >
                  <p className="font-bold text-slate-900">{pkg.name}</p>
                  <label className="block space-y-1">
                    <span className="text-slate-600">Starting Price (₹)</span>
                    <input
                      type="number"
                      min={499}
                      step={100}
                      aria-label={`${pkg.name} starting price`}
                      value={pkg.startingPrice}
                      onChange={(e) =>
                        setWebPkgDraft((prev) =>
                          prev.map((item) =>
                            item.id === pkg.id
                              ? { ...item, startingPrice: Math.max(499, Number(e.target.value) || 0) }
                              : item,
                          ),
                        )
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-slate-600">Incl. Pages</span>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={pkg.includedPages}
                        onChange={(e) =>
                          setWebPkgDraft((prev) =>
                            prev.map((item) =>
                              item.id === pkg.id
                                ? { ...item, includedPages: Math.max(1, Number(e.target.value) || 1) }
                                : item,
                            ),
                          )
                        }
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-slate-600">Extra Page ₹</span>
                      <input
                        type="number"
                        min={100}
                        step={50}
                        value={pkg.extraPagePrice}
                        onChange={(e) =>
                          setWebPkgDraft((prev) =>
                            prev.map((item) =>
                              item.id === pkg.id
                                ? { ...item, extraPagePrice: Math.max(0, Number(e.target.value) || 0) }
                                : item,
                            ),
                          )
                        }
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900">
                Optional Paid Website Feature Add-ons (Instant Update)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {websiteFeatures
                  .filter((f) => !f.separateQuote && f.addonPrice > 0)
                  .map((feat) => (
                    <label
                      key={feat.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                    >
                      <span className="font-medium text-slate-800 truncate">{feat.label}</span>
                      <input
                        type="number"
                        min={0}
                        step={100}
                        value={feat.addonPrice}
                        onChange={(e) =>
                          onSaveWebsiteFeaturePrice(
                            feat.id,
                            Math.max(0, Math.round(Number(e.target.value) || 0)),
                          )
                        }
                        className="w-20 h-8 px-2 rounded border border-slate-300 font-mono text-right text-slate-900"
                      />
                    </label>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: HOME DASHBOARD & CMS CONTROL */}
      {activeTab === 'dashboard_cms' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Hero Text, Banner & Section Visibility */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveDashboardConfig(dashboardDraft);
              setDashboardSavedToast(true);
              setTimeout(() => setDashboardSavedToast(false), 2500);
            }}
            className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Customer Home Dashboard Content &amp; Sections
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Edit hero messaging, optional announcement banner, and show/hide individual
                dashboard sections. Prices remain strictly hidden on the Home Dashboard.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-800">Hero Headline</span>
                <input
                  type="text"
                  value={dashboardDraft.heroHeadline}
                  onChange={(e) =>
                    setDashboardDraft((d) => ({ ...d, heroHeadline: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-slate-900"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-slate-800">Hero Supporting Text</span>
                <textarea
                  rows={2}
                  value={dashboardDraft.heroSubtext}
                  onChange={(e) =>
                    setDashboardDraft((d) => ({ ...d, heroSubtext: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-900"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-800">Brand Positioning</span>
                  <input
                    type="text"
                    value={dashboardDraft.brandPositioning}
                    onChange={(e) =>
                      setDashboardDraft((d) => ({ ...d, brandPositioning: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 text-slate-900"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-800">Brand Message</span>
                  <input
                    type="text"
                    value={dashboardDraft.brandMessage}
                    onChange={(e) =>
                      setDashboardDraft((d) => ({ ...d, brandMessage: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 text-slate-900"
                  />
                </label>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dashboardDraft.showBanner}
                    onChange={(e) =>
                      setDashboardDraft((d) => ({ ...d, showBanner: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-blue-700"
                  />
                  <span>Show Top Announcement Banner on Home Dashboard</span>
                </label>
                <input
                  type="text"
                  value={dashboardDraft.bannerText}
                  onChange={(e) => setDashboardDraft((d) => ({ ...d, bannerText: e.target.value }))}
                  placeholder="Optional announcement banner text (no prices)..."
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-900"
                />
              </div>

              <div className="pt-2 space-y-2">
                <p className="font-semibold text-slate-900">Show / Hide Dashboard Sections</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      { key: 'trust', label: 'Why Choose FIXBYTE INDIA?' },
                      { key: 'services', label: 'Our Services (Zero-Price)' },
                      { key: 'howWeWork', label: 'How We Work (4 Steps)' },
                      { key: 'portfolio', label: 'Our Work & Showcase' },
                      { key: 'customerExperience', label: 'Your Project. Your Control.' },
                      { key: 'mayaSupport', label: 'Meet Maya Support Hub' },
                      { key: 'reviews', label: 'Customer Reviews' },
                      { key: 'contactFooter', label: 'Contact & Trust CTA' },
                    ] as const
                  ).map((sec) => (
                    <label
                      key={sec.key}
                      className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-white cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={dashboardDraft.sections[sec.key]}
                        onChange={(e) =>
                          setDashboardDraft((d) => ({
                            ...d,
                            sections: { ...d.sections, [sec.key]: e.target.checked },
                          }))
                        }
                        className="rounded border-slate-300 text-blue-700"
                      />
                      <span className="font-medium text-slate-800">{sec.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              data-testid="save-dashboard-cms-btn"
              className="w-full py-2.5 px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
            >
              Save Home Dashboard Settings
            </button>

            {dashboardSavedToast && (
              <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Home Dashboard copy and section visibility updated live.</span>
              </p>
            )}
          </form>

          {/* Right Column: Portfolio Showcase Manager + Genuine Reviews Moderation */}
          <div className="lg:col-span-6 space-y-6">
            {/* Portfolio Manager */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Portfolio Showcase ({portfolioItems.length})
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Every showcase item must be honestly labeled as Concept Design, Demo Project, or
                  Approved Client Work.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!pfTitle.trim() || !pfDescription.trim()) return;
                  onAddPortfolioItem({
                    id: `pf_${Date.now().toString(36)}`,
                    title: pfTitle.trim(),
                    category: pfCategory.trim() || 'Website Development',
                    label: pfLabel,
                    description: pfDescription.trim(),
                    imageUrl: pfImageUrl,
                    highlights: [
                      `${pfLabel} published via FIXBYTE INDIA Admin Desk`,
                      'Responsive modern layout & organized workflow',
                    ],
                    featured: true,
                  });
                  setPfTitle('');
                  setPfDescription('');
                }}
                className="space-y-2.5 text-xs p-3.5 rounded-xl bg-slate-50 border border-slate-200"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={pfTitle}
                    onChange={(e) => setPfTitle(e.target.value)}
                    placeholder="Showcase Title"
                    className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                  <input
                    type="text"
                    value={pfCategory}
                    onChange={(e) => setPfCategory(e.target.value)}
                    placeholder="Category (e.g., Android App)"
                    className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={pfLabel}
                    onChange={(e) => setPfLabel(e.target.value as PortfolioItem['label'])}
                    className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-900"
                  >
                    <option value="Concept Design">Concept Design</option>
                    <option value="Demo Project">Demo Project</option>
                    <option value="Approved Client Work">Approved Client Work</option>
                  </select>
                  <select
                    value={pfImageUrl}
                    onChange={(e) => setPfImageUrl(e.target.value)}
                    className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-900"
                  >
                    <option value={HERO_IMAGE_PATH}>Studio Workspace Visual</option>
                    <option value={ANDROID_IMAGE_PATH}>Android App Visual</option>
                    <option value={SOFTWARE_IMAGE_PATH}>Business Software Visual</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  value={pfDescription}
                  onChange={(e) => setPfDescription(e.target.value)}
                  placeholder="Short honest description of this concept or approved showcase..."
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-900"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Portfolio Item</span>
                </button>
              </form>

              <ul className="divide-y divide-slate-100">
                {portfolioItems.map((item) => (
                  <li key={item.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-12 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                        <p className="text-[11px] text-blue-700 font-semibold">
                          {item.label} · {item.category}
                        </p>
                        <p className="text-[11px] text-slate-600 line-clamp-1">{item.description}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeletePortfolioItem(item.id)}
                      aria-label={`Delete portfolio item ${item.title}`}
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Genuine Reviews Moderation */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500" aria-hidden="true" />
                  <span>Genuine Customer Reviews ({reviews.length})</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Only Admin-approved customer reviews appear publicly on the Home Dashboard.
                </p>
              </div>

              {reviews.length === 0 ? (
                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                  No customer reviews submitted yet. The Home Dashboard honestly displays the
                  first-reviewer message until genuine feedback is submitted and approved here.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {reviews.map((rev) => (
                    <li key={rev.id} className="py-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900">
                          {rev.customerName} · {rev.rating}/5 ★ ({rev.serviceName})
                        </p>
                        <span
                          className={`text-[11px] font-semibold ${
                            rev.approved ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {rev.approved ? 'Published' : 'Pending Approval'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">“{rev.comment}”</p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onToggleApproveReview(rev.id)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                            rev.approved
                              ? 'border border-slate-300 text-slate-700 hover:bg-slate-50'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {rev.approved ? 'Hide from Dashboard' : 'Approve & Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteReview(rev.id)}
                          className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: MAYA AI SETTINGS & CONVERSATION LOGS */}
      {activeTab === 'maya_ai' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveMayaConfig({
                ...mayaDraft,
                dailyLimitPerUser: Math.max(5, Math.min(500, Math.round(Number(mayaDraft.dailyLimitPerUser) || 40))),
              });
              setMayaSavedToast(true);
              setTimeout(() => setMayaSavedToast(false), 2500);
            }}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <span>OpenAI Maya AI Configuration</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                API keys remain strictly server-side in <code className="font-mono">Settings &gt; Secrets</code> (
                <code className="font-mono">OPENAI_API_KEY</code>). Never stored in client code.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-semibold text-slate-900">Server Provider Status</p>
              <p className="text-slate-600">
                OpenAI API Key:{' '}
                <strong className={serverAiInfo?.openaiConfigured ? 'text-emerald-700' : 'text-amber-700'}>
                  {serverAiInfo?.openaiConfigured ? 'Configured on Server' : 'Not Set in Secrets'}
                </strong>
              </p>
              <p className="text-slate-600">
                Gemini Fallback:{' '}
                <strong className={serverAiInfo?.geminiConfigured ? 'text-emerald-700' : 'text-slate-500'}>
                  {serverAiInfo?.geminiConfigured ? 'Available' : 'Not Set'}
                </strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-800">Preferred Provider</span>
                <select
                  value={mayaDraft.provider}
                  onChange={(e) =>
                    setMayaDraft((p) => ({
                      ...p,
                      provider: e.target.value as MayaAdminConfig['provider'],
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-900"
                >
                  <option value="auto">Auto (OpenAI / Gemini Failover)</option>
                  <option value="openai">OpenAI (Primary)</option>
                  <option value="gemini">Gemini (Primary)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-800">OpenAI Model</span>
                <select
                  value={mayaDraft.model}
                  onChange={(e) => setMayaDraft((p) => ({ ...p, model: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                >
                  <option value="gpt-4o-mini">gpt-4o-mini</option>
                  <option value="gpt-4.1-mini">gpt-4.1-mini</option>
                  <option value="gpt-4o">gpt-4o</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-800">Daily Message Limit per User</span>
              <input
                type="number"
                min={5}
                max={500}
                value={mayaDraft.dailyLimitPerUser}
                onChange={(e) =>
                  setMayaDraft((p) => ({ ...p, dailyLimitPerUser: Number(e.target.value) }))
                }
                className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono text-slate-900"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-800">Approved FIXBYTE Business Info</span>
              <textarea
                rows={3}
                value={mayaDraft.approvedBusinessInfo}
                onChange={(e) =>
                  setMayaDraft((p) => ({ ...p, approvedBusinessInfo: e.target.value }))
                }
                className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-900"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-800">Custom Safety &amp; Tone Instructions</span>
              <textarea
                rows={3}
                value={mayaDraft.customInstructions}
                onChange={(e) =>
                  setMayaDraft((p) => ({ ...p, customInstructions: e.target.value }))
                }
                className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-900"
              />
            </label>

            <button
              type="submit"
              data-testid="save-maya-config-btn"
              className="w-full py-2.5 px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
            >
              Save Maya AI Settings
            </button>

            {mayaSavedToast && (
              <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Maya AI model, usage limit, and business instructions updated.</span>
              </p>
            )}
          </form>

          {/* Privacy-Masked Conversation Logs */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Privacy-Masked Maya Conversation Logs ({mayaLogs.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Customer emails and names are masked automatically. Review escalations &amp; AI
                  responses.
                </p>
              </div>
            </div>

            {mayaLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No Maya AI conversations logged in this session yet. Chat with Maya or click
                &ldquo;Escalate to Human&rdquo; to see masked logs here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                      <th className="py-3 px-4">Masked User</th>
                      <th className="py-3 px-4">Question / Reply Preview</th>
                      <th className="py-3 px-4">Provider</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {mayaLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                          {log.maskedUser}
                        </td>
                        <td className="py-3 px-4 space-y-1">
                          <p className="font-semibold text-slate-900">{log.questionPreview}</p>
                          <p className="text-slate-600 line-clamp-2">{log.replyPreview}</p>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                          {log.provider} · {log.model}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap font-semibold">
                          <span className={log.escalated ? 'text-amber-700' : 'text-emerald-700'}>
                            {log.escalated ? 'Escalated' : 'Answered'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: COUPONS & MAYA FAQS */}
      {activeTab === 'coupons_faqs' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Coupons Manager */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Discount Coupons</h2>
            <form onSubmit={handleCreateCoupon} className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newCpnCode}
                  onChange={(e) => setNewCpnCode(e.target.value)}
                  placeholder="CODE (e.g. FEST15)"
                  className="h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono uppercase text-slate-900"
                />
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={newCpnPercent}
                  onChange={(e) => setNewCpnPercent(e.target.value)}
                  placeholder="% off"
                  className="h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono text-slate-900"
                />
                <input
                  type="number"
                  min={50}
                  value={newCpnMax}
                  onChange={(e) => setNewCpnMax(e.target.value)}
                  placeholder="Max ₹"
                  className="h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono text-slate-900"
                />
              </div>
              <input
                type="text"
                value={newCpnDesc}
                onChange={(e) => setNewCpnDesc(e.target.value)}
                placeholder="Coupon description"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
              >
                Create Coupon
              </button>
            </form>

            <ul className="divide-y divide-slate-100">
              {coupons.map((cpn) => (
                <li key={cpn.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono font-bold text-slate-900">
                      {cpn.code}{' '}
                      <span className="text-blue-700">
                        ({cpn.discountPercent}% · max {formatINR(cpn.maxDiscountInr)})
                      </span>
                    </p>
                    <p className="text-xs text-slate-600">{cpn.description}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleCoupon(cpn.id)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      {cpn.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCoupon(cpn.id)}
                      aria-label={`Delete coupon ${cpn.code}`}
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Maya Knowledge & FAQs Manager */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Maya Help Center FAQs</h2>
            <form onSubmit={handleCreateFaq} className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={newFaqCategory}
                  onChange={(e) => setNewFaqCategory(e.target.value as FaqItem['category'])}
                  className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
                >
                  <option value="Pricing">Pricing</option>
                  <option value="Orders">Orders</option>
                  <option value="Payments">Payments</option>
                  <option value="Support">Support</option>
                </select>
                <input
                  type="text"
                  value={newFaqQuestion}
                  onChange={(e) => setNewFaqQuestion(e.target.value)}
                  placeholder="FAQ Question"
                  className="col-span-2 h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
                />
              </div>
              <textarea
                rows={2}
                value={newFaqAnswer}
                onChange={(e) => setNewFaqAnswer(e.target.value)}
                placeholder="Official FIXBYTE INDIA answer..."
                className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
              >
                Add FAQ to Maya Knowledge
              </button>
            </form>

            <ul className="divide-y divide-slate-100">
              {faqs.map((f) => (
                <li key={f.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900">
                      [{f.category}] {f.question}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">{f.answer}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteFaq(f.id)}
                    aria-label={`Delete FAQ ${f.question}`}
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB: SUPPORT TICKETS & CALLBACKS */}
      {activeTab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Support Tickets ({tickets.length})
            </h2>
            <ul className="divide-y divide-slate-100">
              {tickets.map((t) => (
                <li key={t.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">{t.subject}</p>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        t.status === 'resolved' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{t.message}</p>
                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                    <span>
                      {t.customerName} · <span className="font-mono">{t.mobile}</span>
                    </span>
                    {t.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => void onResolveTicket(t.id)}
                        className="font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Callback Requests ({callbacks.length})
            </h2>
            <ul className="divide-y divide-slate-100">
              {callbacks.map((cb) => (
                <li key={cb.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">{cb.customerName}</p>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        cb.status === 'completed' ? 'text-emerald-700' : 'text-blue-700'
                      }`}
                    >
                      {cb.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">{cb.topic}</p>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono">
                      {cb.mobile} · {cb.preferredSlot}
                    </span>
                    {cb.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => onCompleteCallback(cb.id)}
                        className="font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        Mark Called
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">Immutable Admin Audit Trail</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-3 px-4 whitespace-nowrap">Action</th>
                  <th className="py-3 px-4 whitespace-nowrap">Target</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4 whitespace-nowrap">Actor</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 px-4 font-mono font-bold text-blue-700 whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-900 whitespace-nowrap">
                      {log.target}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{log.details}</td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{log.actorEmail}</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
