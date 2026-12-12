import React, { useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  ExternalLink,
  Mail,
  Phone,
} from 'lucide-react';
import { BRAND_CONTACT } from '../data/catalog.ts';
import type { NotificationItem, SupportTicket } from '../types/fixbyte.ts';
import {
  validateSupportTicket,
  type SupportValidationErrors,
} from '../utils/validation.ts';
import { buildGeneralWhatsAppUrl } from '../utils/whatsapp.ts';

interface SupportNotificationsSectionProps {
  notifications: NotificationItem[];
  tickets: SupportTicket[];
  defaultName: string;
  defaultMobile: string;
  onMarkNotificationRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onSubmitSupportTicket: (payload: {
    customerName: string;
    mobile: string;
    subject: string;
    message: string;
  }) => Promise<void>;
}

export function SupportNotificationsSection({
  notifications,
  tickets,
  defaultName,
  defaultMobile,
  onMarkNotificationRead,
  onMarkAllRead,
  onSubmitSupportTicket,
}: SupportNotificationsSectionProps) {
  const [customerName, setCustomerName] = useState(defaultName);
  const [mobile, setMobile] = useState(defaultMobile);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<SupportValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedSuccess(false);
    const result = validateSupportTicket({
      customerName,
      mobile,
      subject,
      message,
    });
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmitSupportTicket({
        customerName: customerName.trim(),
        mobile: result.normalizedMobile ?? mobile.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubject('');
      setMessage('');
      setSubmittedSuccess(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-8 pb-16 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Support, Contact &amp; Notifications
        </h1>
        <p className="mt-1 text-sm sm:text-base text-slate-600">
          Reach the FIXBYTE INDIA team directly by phone, WhatsApp, or email, and review your
          latest order and payment alerts.
        </p>
      </div>

      {/* Direct Contact Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-blue-700">
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span className="text-xs font-semibold">Primary &amp; Alternate Phone</span>
          </div>
          <p className="text-lg font-bold font-mono text-slate-900 tabular-nums">
            <a href={`tel:+91${BRAND_CONTACT.primaryPhone}`} className="hover:text-blue-700">
              {BRAND_CONTACT.primaryPhone}
            </a>
          </p>
          <p className="text-xs text-slate-600">
            Alternate:{' '}
            <a
              href={`tel:+91${BRAND_CONTACT.alternatePhone}`}
              className="font-mono font-semibold text-slate-800 hover:text-blue-700"
            >
              {BRAND_CONTACT.alternatePhone}
            </a>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-blue-700">
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span className="text-xs font-semibold">Official Support Email</span>
          </div>
          <p className="text-base font-bold text-slate-900 break-all">
            <a href={`mailto:${BRAND_CONTACT.email}`} className="hover:text-blue-700">
              {BRAND_CONTACT.email}
            </a>
          </p>
          <p className="text-xs text-slate-600">{BRAND_CONTACT.officeHours}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-3">
          <div>
            <p className="text-xs font-semibold text-blue-700">Fastest Channel</p>
            <p className="text-base font-bold text-slate-900 mt-1">WhatsApp Desk</p>
            <p className="text-xs text-slate-600 mt-0.5">
              Share requirements, screenshots, or payment receipts directly.
            </p>
          </div>
          <a
            href={buildGeneralWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <span>Chat on WhatsApp (7357204736)</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Notifications Center */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                Notifications ({unreadCount} unread)
              </h2>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void onMarkAllRead()}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600">
              No notifications yet. Order updates and payment verification alerts will appear here.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {notifications.map((item) => (
                <li
                  key={item.id}
                  className={`p-4 sm:p-5 flex items-start justify-between gap-4 ${
                    item.read ? 'bg-white' : 'bg-blue-50/40'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="capitalize font-medium text-blue-700">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {new Date(item.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </span>
                      {!item.read && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-900">Unread</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.message}</p>
                  </div>

                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => void onMarkNotificationRead(item.id)}
                      aria-label={`Mark "${item.title}" as read`}
                      className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-700 shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Support Ticket Form + History */}
        <div className="lg:col-span-6 space-y-6">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-slate-900">Send a Support Message</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Questions about custom integrations, billing setup, or order timelines? Our team
                will call or message you back.
              </p>
            </div>

            {submittedSuccess && (
              <div
                role="status"
                className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>Support message logged. FIXBYTE INDIA will contact you shortly.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label
                  htmlFor="support-name"
                  className="block text-xs font-semibold text-slate-900"
                >
                  Your Name
                </label>
                <input
                  id="support-name"
                  type="text"
                  maxLength={80}
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (errors.customerName)
                      setErrors((prev) => ({ ...prev, customerName: undefined }));
                  }}
                  placeholder="Full name"
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                />
                {errors.customerName && (
                  <p className="text-xs text-rose-600">{errors.customerName}</p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="support-mobile"
                  className="block text-xs font-semibold text-slate-900"
                >
                  Mobile Number
                </label>
                <input
                  id="support-mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={15}
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value);
                    if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: undefined }));
                  }}
                  placeholder="10-digit mobile"
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-600"
                />
                {errors.mobile && <p className="text-xs text-rose-600">{errors.mobile}</p>}
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="support-subject"
                className="block text-xs font-semibold text-slate-900"
              >
                Subject
              </label>
              <input
                id="support-subject"
                type="text"
                maxLength={120}
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                }}
                placeholder="e.g., Separate quote for OTP & Cloud Hosting"
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
              {errors.subject && <p className="text-xs text-rose-600">{errors.subject}</p>}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="support-message"
                className="block text-xs font-semibold text-slate-900"
              >
                Message
              </label>
              <textarea
                id="support-message"
                rows={3}
                maxLength={1500}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                }}
                placeholder="Tell us how we can help..."
                className="w-full p-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
              {errors.message && <p className="text-xs text-rose-600">{errors.message}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Sending Message...' : 'Submit Support Request'}
            </button>
          </form>

          {tickets.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Recent Support Requests</h3>
              <ul className="divide-y divide-slate-100">
                {tickets.map((t) => (
                  <li key={t.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900">{t.subject}</span>
                      <span className="capitalize font-medium text-blue-700">{t.status}</span>
                    </div>
                    <p className="text-xs text-slate-600">{t.message}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
