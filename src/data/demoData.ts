import type {
  AuditLogEntry,
  BookingOrder,
  CallbackRequest,
  CustomerReview,
  NotificationItem,
  PaymentRecord,
  SupportTicket,
} from '../types/fixbyte.ts';

export const DEMO_ORDERS: BookingOrder[] = [
  {
    id: 'demo-order-1',
    orderCode: 'FB-2612-4108',
    ownerId: 'demo-guest',
    serviceId: 'business_software',
    serviceName: 'Software Development',
    projectName: 'Shree Ganesh Wholesale Billing & Stock Suite',
    requirements:
      'Desktop and web billing software for 2 wholesale counters with GST invoice PDF, party ledger, stock alerts, and monthly Excel reports.',
    selectedFunctions: [
      'user_login',
      'dashboard_overview',
      'customer_directory',
      'invoice_receipt_pdf',
      'inventory_stock',
      'expense_ledger',
      'excel_csv_export',
      'analytics_reports',
    ],
    extraFunctionsCount: 3,
    separateQuoteAddons: ['cloud_hosting'],
    basePrice: 5000,
    extraFunctionsPrice: 1500,
    discountAmount: 0,
    couponCode: '',
    estimatedTotal: 6500,
    isCustomQuote: false,
    customerName: 'Vikram Mehta',
    mobile: '9829041122',
    paymentMethod: 'upi',
    paymentStatus: 'verification_submitted',
    projectStatus: 'in_progress',
    paymentReference: 'UTR434819204512',
    screenshotLabel: 'phonepe_utr_434819.jpg',
    adminAcceptedAt: '2026-12-09T11:00:00.000Z',
    revisions: [
      {
        id: 'rev-1',
        message: 'Add GST HSN summary row at the bottom of thermal receipt PDF.',
        status: 'completed',
        createdAt: '2026-12-10T10:00:00.000Z',
      },
    ],
    createdAt: '2026-12-08T10:15:00.000Z',
    updatedAt: '2026-12-10T14:20:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-order-2',
    orderCode: 'FB-2612-4091',
    ownerId: 'demo-guest',
    serviceId: 'android_app',
    serviceName: 'Android App Development',
    projectName: 'FreshKart Local Delivery Customer App',
    requirements:
      'Clean Android app for daily dairy and grocery customers to browse catalog, book morning slot orders, track status, and receive delivery notifications.',
    selectedFunctions: [
      'user_login',
      'product_catalog',
      'service_booking_form',
      'order_status_tracker',
      'push_notifications',
    ],
    extraFunctionsCount: 0,
    separateQuoteAddons: ['otp_sms', 'payment_gateway'],
    basePrice: 4000,
    extraFunctionsPrice: 0,
    discountAmount: 0,
    couponCode: '',
    estimatedTotal: 4000,
    isCustomQuote: false,
    customerName: 'Priya Kulkarni',
    mobile: '9765088231',
    paymentMethod: 'razorpay',
    paymentStatus: 'pending_verification',
    projectStatus: 'request_received',
    paymentReference: '',
    revisions: [],
    createdAt: '2026-12-11T09:05:00.000Z',
    updatedAt: '2026-12-11T16:45:00.000Z',
    isDemo: true,
  },
];

export const DEMO_PAYMENTS: PaymentRecord[] = [
  {
    id: 'demo-payment-1',
    ownerId: 'demo-guest',
    orderId: 'demo-order-1',
    orderCode: 'FB-2612-4108',
    projectName: 'Shree Ganesh Wholesale Billing & Stock Suite',
    customerName: 'Vikram Mehta',
    amount: 6500,
    paymentMethod: 'upi',
    referenceNumber: 'UTR434819204512',
    screenshotLabel: 'phonepe_utr_434819.jpg',
    status: 'verification_submitted',
    notes: 'Static UPI QR (8000540156@YBL) reference submitted. Awaiting manual admin verification.',
    createdAt: '2026-12-10T14:20:00.000Z',
    updatedAt: '2026-12-10T14:20:00.000Z',
    isDemo: true,
  },
];

export const DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'demo-notif-1',
    ownerId: 'demo-guest',
    title: 'Project Moved to In Progress',
    message:
      'Order FB-2612-4108 (Shree Ganesh Wholesale Billing & Stock Suite) is actively in development.',
    category: 'status',
    orderId: 'demo-order-1',
    read: false,
    createdAt: '2026-12-10T15:00:00.000Z',
    updatedAt: '2026-12-10T15:00:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-notif-2',
    ownerId: 'demo-guest',
    title: 'UPI QR Reference Received (Unverified)',
    message:
      'Reference UTR434819204512 for FB-2612-4108 was submitted. Admin will verify manually.',
    category: 'payment',
    orderId: 'demo-order-1',
    read: false,
    createdAt: '2026-12-10T14:22:00.000Z',
    updatedAt: '2026-12-10T14:22:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-notif-3',
    ownerId: 'demo-guest',
    title: 'Order Request Received (FB-2612-4091)',
    message:
      'FreshKart Local Delivery Customer App is awaiting FIXBYTE INDIA admin review and confirmation.',
    category: 'order',
    orderId: 'demo-order-2',
    read: true,
    createdAt: '2026-12-11T16:45:00.000Z',
    updatedAt: '2026-12-11T16:45:00.000Z',
    isDemo: true,
  },
];

export const DEMO_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'demo-ticket-1',
    ownerId: 'demo-guest',
    customerName: 'Vikram Mehta',
    mobile: '9829041122',
    subject: 'Thermal printer 80mm invoice layout',
    message: 'Please confirm if our 80mm Epson thermal printer template is included in the billing module.',
    status: 'open',
    createdAt: '2026-12-10T11:30:00.000Z',
    updatedAt: '2026-12-10T11:30:00.000Z',
    isDemo: true,
  },
];

export const DEMO_CALLBACKS: CallbackRequest[] = [
  {
    id: 'cb-1',
    ownerId: 'demo-guest',
    customerName: 'Priya Kulkarni',
    mobile: '9765088231',
    preferredSlot: 'Tomorrow, 11:00 AM – 1:00 PM IST',
    topic: 'Separate quotation for Razorpay + OTP login',
    status: 'pending',
    createdAt: '2026-12-11T17:10:00.000Z',
  },
];

export const DEMO_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-demo-1',
    customerName: 'Ramesh Agarwal · Agarwal Hardware, Jaipur',
    serviceName: 'Software Development',
    rating: 5,
    comment:
      'Transparent ₹5,000 starting pricing with zero hidden surprises. Our counter billing and stock alerts were ready in 10 days.',
    createdAt: '2026-11-28T10:00:00.000Z',
  },
  {
    id: 'rev-demo-2',
    customerName: 'Sneha Joshi · CarePlus Diagnostics, Pune',
    serviceName: 'Android App Development',
    rating: 5,
    comment:
      'Customers book home sample pickups in seconds and track report status right inside the Android app.',
    createdAt: '2026-12-03T14:30:00.000Z',
  },
];

export const DEMO_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-1',
    actorEmail: 'fixbytesupports@gmail.com',
    action: 'ORDER_ACCEPTED',
    target: 'FB-2612-4108',
    details: 'Accepted order request and transitioned status from Request Received to Confirmed.',
    createdAt: '2026-12-09T11:00:00.000Z',
  },
  {
    id: 'aud-2',
    actorEmail: 'fixbytesupports@gmail.com',
    action: 'STATUS_UPDATED',
    target: 'FB-2612-4108',
    details: 'Moved project status to In Progress after kickoff review.',
    createdAt: '2026-12-10T15:00:00.000Z',
  },
];
