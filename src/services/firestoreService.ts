import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import type {
  AuditLogEntry,
  BookingOrder,
  NotificationItem,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  ProjectStatus,
  ServiceId,
  SupportTicket,
} from '../types/fixbyte.ts';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') {
    return val;
  }
  return new Date().toISOString();
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export async function checkIsAdminDocument(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function syncUserProfile(params: {
  uid: string;
  displayName: string;
  email: string;
  mobile?: string;
}): Promise<void> {
  const path = `users/${params.uid}`;
  const ref = doc(db, 'users', params.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: params.uid,
        displayName: params.displayName.trim().slice(0, 80) || 'Customer',
        email: params.email.trim().slice(0, 160),
        mobile: (params.mobile ?? '').trim().slice(0, 15),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: params.displayName.trim().slice(0, 80) || 'Customer',
        email: params.email.trim().slice(0, 160),
        ...(params.mobile !== undefined ? { mobile: params.mobile.trim().slice(0, 15) } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCustomerOrders(uid: string, isAdmin: boolean): Promise<BookingOrder[]> {
  const path = 'orders';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(80))
      : query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const items: BookingOrder[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orderCode: String(data.orderCode ?? ''),
        ownerId: String(data.ownerId ?? ''),
        serviceId: data.serviceId as ServiceId,
        serviceName: String(data.serviceName ?? ''),
        projectName: String(data.projectName ?? ''),
        requirements: String(data.requirements ?? ''),
        selectedFunctions: Array.isArray(data.selectedFunctions) ? data.selectedFunctions : [],
        extraFunctionsCount: Number(data.extraFunctionsCount ?? 0),
        separateQuoteAddons: Array.isArray(data.separateQuoteAddons) ? data.separateQuoteAddons : [],
        basePrice: Number(data.basePrice ?? 0),
        extraFunctionsPrice: Number(data.extraFunctionsPrice ?? 0),
        discountAmount: Number(data.discountAmount ?? 0),
        couponCode: String(data.couponCode ?? ''),
        estimatedTotal: Number(data.estimatedTotal ?? 0),
        isCustomQuote: Boolean(data.isCustomQuote),
        customerName: String(data.customerName ?? ''),
        mobile: String(data.mobile ?? ''),
        paymentMethod: (data.paymentMethod ?? 'upi') as PaymentMethod,
        paymentStatus: (data.paymentStatus ?? 'pending_verification') as PaymentStatus,
        projectStatus: (data.projectStatus ?? 'request_received') as ProjectStatus,
        paymentReference: String(data.paymentReference ?? ''),
        razorpayOrderId: data.razorpayOrderId ? String(data.razorpayOrderId) : undefined,
        razorpayPaymentId: data.razorpayPaymentId ? String(data.razorpayPaymentId) : undefined,
        screenshotLabel: data.screenshotLabel ? String(data.screenshotLabel) : undefined,
        revisions: [],
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createOrderInFirestore(params: {
  ownerId: string;
  orderCode: string;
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
  paymentMethod: PaymentMethod;
}): Promise<BookingOrder> {
  const orderId = makeDocId('ord');
  const path = `orders/${orderId}`;
  const nowIso = new Date().toISOString();

  const payload = {
    ownerId: params.ownerId,
    orderCode: params.orderCode.slice(0, 32),
    serviceId: String(params.serviceId).slice(0, 60),
    serviceName: params.serviceName.trim().slice(0, 100),
    projectName: params.projectName.trim().slice(0, 120),
    requirements: params.requirements.trim().slice(0, 2000),
    selectedFunctions: params.selectedFunctions.slice(0, 20),
    extraFunctionsCount: Math.max(0, Math.min(20, Math.round(params.extraFunctionsCount))),
    separateQuoteAddons: params.separateQuoteAddons.slice(0, 10),
    basePrice: Math.max(0, Math.round(params.basePrice)),
    extraFunctionsPrice: Math.max(0, Math.round(params.extraFunctionsPrice)),
    discountAmount: Math.max(0, Math.round(params.discountAmount)),
    couponCode: params.couponCode.trim().slice(0, 32),
    estimatedTotal: Math.max(0, Math.round(params.estimatedTotal)),
    isCustomQuote: Boolean(params.isCustomQuote),
    customerName: params.customerName.trim().slice(0, 80),
    mobile: params.mobile.trim().slice(0, 10),
    paymentMethod: params.paymentMethod,
    paymentStatus: 'pending_verification' as const,
    projectStatus: 'request_received' as const,
    paymentReference: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: orderId,
    ...payload,
    revisions: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function submitOrderPaymentReferenceInFirestore(params: {
  ownerId: string;
  order: BookingOrder;
  referenceNumber: string;
  screenshotLabel?: string;
  notes: string;
}): Promise<{ payment: PaymentRecord }> {
  const orderPath = `orders/${params.order.id}`;
  const paymentId = makeDocId('pay');
  const paymentPath = `payments/${paymentId}`;
  const nowIso = new Date().toISOString();

  const orderUpdate: Record<string, unknown> = {
    paymentReference: params.referenceNumber.slice(0, 64),
    paymentStatus: 'verification_submitted',
    updatedAt: serverTimestamp(),
  };
  if (params.screenshotLabel) {
    orderUpdate.screenshotLabel = params.screenshotLabel.slice(0, 120);
  }

  try {
    await updateDoc(doc(db, 'orders', params.order.id), orderUpdate);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, orderPath);
  }

  const paymentPayload = {
    ownerId: params.ownerId,
    orderId: params.order.id,
    orderCode: params.order.orderCode.slice(0, 32),
    projectName: params.order.projectName.slice(0, 120),
    customerName: params.order.customerName.slice(0, 80),
    amount: Math.max(0, Math.round(params.order.estimatedTotal)),
    paymentMethod: params.order.paymentMethod,
    referenceNumber: params.referenceNumber.slice(0, 64),
    ...(params.screenshotLabel ? { screenshotLabel: params.screenshotLabel.slice(0, 120) } : {}),
    status: 'verification_submitted' as const,
    notes: params.notes.trim().slice(0, 300),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'payments', paymentId), paymentPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, paymentPath);
  }

  return {
    payment: {
      id: paymentId,
      ...paymentPayload,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  };
}

export async function adminUpdateOrderInFirestore(params: {
  orderId: string;
  paymentStatus: PaymentStatus;
  projectStatus: ProjectStatus;
  paymentReference: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
}): Promise<void> {
  const path = `orders/${params.orderId}`;
  const updates: Record<string, unknown> = {
    paymentStatus: params.paymentStatus,
    projectStatus: params.projectStatus,
    paymentReference: params.paymentReference.slice(0, 64),
    updatedAt: serverTimestamp(),
  };
  if (params.razorpayOrderId) updates.razorpayOrderId = params.razorpayOrderId.slice(0, 64);
  if (params.razorpayPaymentId) updates.razorpayPaymentId = params.razorpayPaymentId.slice(0, 64);

  try {
    await updateDoc(doc(db, 'orders', params.orderId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCustomerPayments(uid: string, isAdmin: boolean): Promise<PaymentRecord[]> {
  const path = 'payments';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(80))
      : query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? ''),
          orderId: String(data.orderId ?? ''),
          orderCode: String(data.orderCode ?? ''),
          projectName: String(data.projectName ?? ''),
          customerName: String(data.customerName ?? ''),
          amount: Number(data.amount ?? 0),
          paymentMethod: (data.paymentMethod ?? 'upi') as PaymentMethod,
          referenceNumber: String(data.referenceNumber ?? ''),
          razorpayOrderId: data.razorpayOrderId ? String(data.razorpayOrderId) : undefined,
          razorpayPaymentId: data.razorpayPaymentId ? String(data.razorpayPaymentId) : undefined,
          screenshotLabel: data.screenshotLabel ? String(data.screenshotLabel) : undefined,
          status: (data.status ?? 'pending_verification') as PaymentStatus,
          notes: String(data.notes ?? ''),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdatePaymentStatusInFirestore(params: {
  paymentId: string;
  status: PaymentStatus;
  notes: string;
}): Promise<void> {
  const path = `payments/${params.paymentId}`;
  try {
    await updateDoc(doc(db, 'payments', params.paymentId), {
      status: params.status,
      notes: params.notes.slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCustomerNotifications(uid: string): Promise<NotificationItem[]> {
  const path = 'notifications';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? ''),
          title: String(data.title ?? ''),
          message: String(data.message ?? ''),
          category: (data.category ?? 'order') as NotificationItem['category'],
          orderId: String(data.orderId ?? ''),
          read: Boolean(data.read),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createNotificationInFirestore(params: {
  ownerId: string;
  title: string;
  message: string;
  category: NotificationItem['category'];
  orderId: string;
}): Promise<NotificationItem> {
  const notifId = makeDocId('ntf');
  const path = `notifications/${notifId}`;
  const nowIso = new Date().toISOString();
  const payload = {
    ownerId: params.ownerId,
    title: params.title.trim().slice(0, 100),
    message: params.message.trim().slice(0, 400),
    category: params.category,
    orderId: params.orderId.slice(0, 128),
    read: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'notifications', notifId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: notifId,
    ...payload,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function markNotificationReadInFirestore(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCustomerSupportTickets(
  uid: string,
  isAdmin: boolean,
): Promise<SupportTicket[]> {
  const path = 'supportTickets';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? ''),
          customerName: String(data.customerName ?? ''),
          mobile: String(data.mobile ?? ''),
          subject: String(data.subject ?? ''),
          message: String(data.message ?? ''),
          status: (data.status === 'resolved' ? 'resolved' : 'open') as 'open' | 'resolved',
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSupportTicketInFirestore(params: {
  ownerId: string;
  customerName: string;
  mobile: string;
  subject: string;
  message: string;
}): Promise<SupportTicket> {
  const ticketId = makeDocId('tkt');
  const path = `supportTickets/${ticketId}`;
  const nowIso = new Date().toISOString();
  const payload = {
    ownerId: params.ownerId,
    customerName: params.customerName.trim().slice(0, 80),
    mobile: params.mobile.trim().slice(0, 10),
    subject: params.subject.trim().slice(0, 120),
    message: params.message.trim().slice(0, 1500),
    status: 'open' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'supportTickets', ticketId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: ticketId,
    ...payload,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function adminResolveSupportTicketInFirestore(ticketId: string): Promise<void> {
  const path = `supportTickets/${ticketId}`;
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      status: 'resolved',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createAuditLogInFirestore(params: {
  actorEmail: string;
  action: string;
  target: string;
  details: string;
}): Promise<AuditLogEntry> {
  const logId = makeDocId('aud');
  const path = `auditLogs/${logId}`;
  const nowIso = new Date().toISOString();
  const payload = {
    actorEmail: params.actorEmail.slice(0, 160),
    action: params.action.slice(0, 60),
    target: params.target.slice(0, 80),
    details: params.details.slice(0, 400),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'auditLogs', logId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: logId,
    actorEmail: payload.actorEmail,
    action: payload.action,
    target: payload.target,
    details: payload.details,
    createdAt: nowIso,
  };
}

export async function fetchAuditLogsFromFirestore(): Promise<AuditLogEntry[]> {
  const path = 'auditLogs';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          actorEmail: String(data.actorEmail ?? ''),
          action: String(data.action ?? ''),
          target: String(data.target ?? ''),
          details: String(data.details ?? ''),
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
