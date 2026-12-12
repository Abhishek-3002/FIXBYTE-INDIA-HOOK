import React, { useState, useRef, useEffect } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  LifeBuoy,
  Mail,
  MessageSquareText,
  Phone,
  PhoneCall,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { BRAND_CONTACT } from '../data/catalog.ts';
import type { WebsitePackage } from '../data/websitePackages.ts';
import type {
  BookingOrder,
  CoreServiceId,
  FaqItem,
  MayaAdminConfig,
  MayaConversationLog,
  MayaMessage,
  PricingConfig,
} from '../types/fixbyte.ts';
import { formatINR } from '../utils/pricing.ts';
import { buildVerifiedKnowledgeAnswer, type KnowledgeDeskAnswer } from '../utils/mayaKnowledge.ts';
import { normalizeIndianMobile } from '../utils/validation.ts';
import { buildGeneralWhatsAppUrl } from '../utils/whatsapp.ts';

interface MayaAssistantSectionProps {
  pricingConfig: PricingConfig;
  websitePackages: WebsitePackage[];
  mayaConfig: MayaAdminConfig;
  customerOrders: BookingOrder[];
  faqs: FaqItem[];
  defaultName: string;
  userEmail: string | null;
  onApplyCalculatorPreset: (serviceId: CoreServiceId, functionCountPreset?: number) => void;
  onGoToBooking: () => void;
  onEscalateToTicket: (payload: { subject: string; message: string }) => Promise<void>;
  onLogMayaConversation: (log: Omit<MayaConversationLog, 'id' | 'createdAt'>) => void;
  onSubmitCallback: (payload: {
    customerName: string;
    mobile: string;
    preferredSlot: string;
    topic: string;
  }) => void;
}

const STARTER_PROMPTS = [
  'What are your Website Development packages starting from ₹1,499?',
  'How much does an Android app with 8 standard functions cost?',
  'What is the current status of my order?',
  'How do Online UPI (8000540156 / 8000540156@YBL) and Bikaner Cash payments work?',
];

function maskUserIdentity(email: string | null, fallbackName: string): string {
  if (email && email.includes('@')) {
    const [local, domain] = email.split('@');
    return `${local.slice(0, 2)}***@${domain}`;
  }
  if (fallbackName.trim().length >= 2) {
    return `${fallbackName.trim().slice(0, 2)}*** (Session)`;
  }
  return 'Guest Session';
}

export function MayaAssistantSection({
  pricingConfig,
  websitePackages,
  mayaConfig,
  customerOrders,
  faqs,
  defaultName,
  userEmail,
  onApplyCalculatorPreset,
  onGoToBooking,
  onEscalateToTicket,
  onLogMayaConversation,
  onSubmitCallback,
}: MayaAssistantSectionProps) {
  const lowestWebsite = Math.min(...websitePackages.map((p) => p.startingPrice));
  const [messages, setMessages] = useState<MayaMessage[]>([
    {
      id: 'maya-welcome',
      role: 'assistant',
      content: `Hello! I am Maya at the FIXBYTE INDIA Help Center. Ask me about our Website Development packages (starting ${formatINR(lowestWebsite)}), Software Development (from ${formatINR(pricingConfig.softwareBasePrice)}), Android Apps (from ${formatINR(pricingConfig.androidBasePrice)}), your current order status, or Online UPI QR / UPI Number ${BRAND_CONTACT.upiNumber} (${BRAND_CONTACT.upiId}) & Bikaner-only Cash payment verification.`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [knowledgeFallback, setKnowledgeFallback] = useState<KnowledgeDeskAnswer | null>(null);
  const [faqQuery, setFaqQuery] = useState('');
  const [serverAiStatus, setServerAiStatus] = useState<{
    activeProvider: 'openai' | 'gemini' | 'unconfigured';
    defaultOpenAiModel: string;
  } | null>(null);
  const [usageInfo, setUsageInfo] = useState<{ used: number; limit: number }>({
    used: 0,
    limit: mayaConfig.dailyLimitPerUser,
  });
  const [escalating, setEscalating] = useState(false);
  const [escalatedToast, setEscalatedToast] = useState(false);

  // Callback form
  const [cbName, setCbName] = useState(defaultName);
  const [cbMobile, setCbMobile] = useState('');
  const [cbSlot, setCbSlot] = useState('Today, 2:00 PM – 5:00 PM IST');
  const [cbTopic, setCbTopic] = useState('');
  const [cbError, setCbError] = useState('');
  const [cbSuccess, setCbSuccess] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, sending]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/maya/config')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            activeProvider?: 'openai' | 'gemini' | 'unconfigured';
            defaultOpenAiModel?: string;
          } | null,
        ) => {
          if (!cancelled && data?.activeProvider) {
            setServerAiStatus({
              activeProvider: data.activeProvider,
              defaultOpenAiModel: data.defaultOpenAiModel || 'gpt-4o-mini',
            });
          }
        },
      )
      .catch(() => {
        // Ignore silent status check errors
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredFaqs = faqs.filter((f) => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      f.question.toLowerCase().includes(q) ||
      f.answer.toLowerCase().includes(q) ||
      f.category.toLowerCase().includes(q)
    );
  });

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setErrorMsg('');
    setKnowledgeFallback(null);
    const userMsg: MayaMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const response = await fetch('/api/maya', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
          pricingConfig,
          websitePackages: websitePackages.map((p) => ({
            name: p.name,
            startingPrice: p.startingPrice,
            includedPages: p.includedPages,
          })),
          mayaConfig,
          customerOrders: customerOrders.slice(0, 6).map((o) => ({
            orderCode: o.orderCode,
            serviceName: o.serviceName,
            projectName: o.projectName,
            estimatedTotal: o.estimatedTotal,
            isCustomQuote: o.isCustomQuote,
            projectStatus: o.projectStatus,
            paymentStatus: o.paymentStatus,
            paymentMethod: o.paymentMethod,
          })),
          faqs: faqs.slice(0, 12).map((f) => ({ question: f.question, answer: f.answer })),
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
        code?: string;
        provider?: 'openai' | 'gemini';
        model?: string;
        usageToday?: number;
        dailyLimit?: number;
      };
      if (!response.ok || !data.reply) {
        setErrorMsg(
          data.error ||
            `Live Maya AI is currently unavailable. Showing verified FIXBYTE INDIA catalog data below or contact ${BRAND_CONTACT.primaryPhone}.`,
        );
        const kb = buildVerifiedKnowledgeAnswer({
          question: trimmed,
          pricingConfig,
          websitePackages,
          customerOrders,
          faqs,
        });
        setKnowledgeFallback(kb);

        onLogMayaConversation({
          maskedUser: maskUserIdentity(userEmail, defaultName),
          questionPreview: trimmed.slice(0, 120),
          replyPreview: (data.error || 'AI upstream unavailable').slice(0, 120),
          provider: 'unconfigured',
          model: mayaConfig.model,
          escalated: false,
        });
        return;
      }

      if (typeof data.usageToday === 'number') {
        setUsageInfo({
          used: data.usageToday,
          limit: data.dailyLimit ?? mayaConfig.dailyLimitPerUser,
        });
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `maya-${Date.now()}`,
          role: 'assistant',
          content: data.reply!,
          timestamp: new Date().toISOString(),
          provider: data.provider,
          model: data.model,
        },
      ]);

      onLogMayaConversation({
        maskedUser: maskUserIdentity(userEmail, defaultName),
        questionPreview: trimmed.slice(0, 120),
        replyPreview: data.reply.slice(0, 140),
        provider: data.provider ?? 'openai',
        model: data.model ?? mayaConfig.model,
        escalated: false,
      });
    } catch (err) {
      console.error('Maya request error:', err);
      setErrorMsg(
        `Network error while contacting Maya Help Center. Please check FAQs or WhatsApp ${BRAND_CONTACT.primaryPhone}.`,
      );
    } finally {
      setSending(false);
    }
  };

  const handleEscalate = async () => {
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
    const summaryText = lastUserMessage
      ? `Escalated from Maya Chat: "${lastUserMessage.content}"`
      : 'Customer requested direct human support from Maya Help Center.';
    setEscalating(true);
    try {
      await onEscalateToTicket({
        subject: 'Maya Chat Escalation · Human Support Requested',
        message: summaryText,
      });
      onLogMayaConversation({
        maskedUser: maskUserIdentity(userEmail, defaultName),
        questionPreview: (lastUserMessage?.content ?? 'Manual human escalation').slice(0, 120),
        replyPreview: 'Escalated to FIXBYTE INDIA Human Support Desk ticket.',
        provider: serverAiStatus?.activeProvider ?? 'unconfigured',
        model: mayaConfig.model,
        escalated: true,
      });
      setEscalatedToast(true);
      setTimeout(() => setEscalatedToast(false), 4000);
    } finally {
      setEscalating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleCallbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCbError('');
    setCbSuccess(false);
    const cleanedMobile = normalizeIndianMobile(cbMobile);
    if (cbName.trim().length < 2) {
      setCbError('Please enter your name.');
      return;
    }
    if (!cleanedMobile) {
      setCbError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (cbTopic.trim().length < 5) {
      setCbError('Please briefly mention your project or question.');
      return;
    }
    onSubmitCallback({
      customerName: cbName.trim(),
      mobile: cleanedMobile,
      preferredSlot: cbSlot,
      topic: cbTopic.trim(),
    });
    setCbTopic('');
    setCbSuccess(true);
  };

  return (
    <section className="py-8 pb-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono font-semibold text-blue-700">
            FIXBYTE INDIA · Maya Help Center
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            Maya Assistant, FAQs &amp; Callback Desk
          </h1>
          <p className="mt-1 text-sm sm:text-base text-slate-600">
            Chat with Maya for accurate service and estimate guidance, browse Admin-verified FAQs,
            or request a direct callback from our engineering desk.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 text-xs font-semibold shrink-0">
          <a
            href={`tel:+91${BRAND_CONTACT.primaryPhone}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 hover:border-blue-400 hover:text-blue-700 whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{BRAND_CONTACT.primaryPhone}</span>
          </a>
          <a
            href={`mailto:${BRAND_CONTACT.email}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 hover:border-blue-400 hover:text-blue-700 whitespace-nowrap"
          >
            <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Email</span>
          </a>
          <a
            href={buildGeneralWhatsAppUrl(
              'Hello FIXBYTE INDIA, I am messaging from the Maya Help Center.',
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <span>WhatsApp</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Chat Panel */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                <MessageSquareText className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Maya · FIXBYTE INDIA AI Advisor</h2>
                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-blue-700" aria-hidden="true" />
                    {serverAiStatus?.activeProvider === 'openai'
                      ? `OpenAI Active (${mayaConfig.model})`
                      : serverAiStatus?.activeProvider === 'gemini'
                        ? 'Gemini AI Active (Auto Failover)'
                        : 'Configure GEMINI_API_KEY or OPENAI_API_KEY in Secrets'}
                  </span>
                  <span>·</span>
                  <span className="font-mono">
                    {usageInfo.used}/{usageInfo.limit} daily msgs
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={escalating}
              onClick={() => void handleEscalate()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700 whitespace-nowrap cursor-pointer"
            >
              <LifeBuoy className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
              <span>{escalating ? 'Creating Ticket...' : 'Escalate to Human'}</span>
            </button>
          </div>

          {escalatedToast && (
            <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                Escalated to FIXBYTE INDIA Human Support Desk. A support ticket has been created for
                our team.
              </span>
            </div>
          )}

          <div
            aria-live="polite"
            className="p-5 space-y-4 min-h-[320px] max-h-[440px] overflow-y-auto bg-slate-50/40"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-blue-700 text-white'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs text-slate-500">
                  Maya is preparing your guidance...
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="space-y-3">
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>

                {knowledgeFallback && (
                  <div
                    data-testid="maya-verified-knowledge-card"
                    className="p-4 rounded-2xl bg-white border border-blue-200 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-mono font-bold text-blue-700">
                        {knowledgeFallback.title.toUpperCase()}
                      </p>
                      <span className="text-[10px] font-mono text-slate-500">
                        Verified Catalog Lookup
                      </span>
                    </div>
                    <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                      {knowledgeFallback.body}
                    </p>
                    {knowledgeFallback.matchedFaqs.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-100 space-y-2">
                        <p className="text-[11px] font-semibold text-slate-500">Related FAQs:</p>
                        <ul className="space-y-1.5">
                          {knowledgeFallback.matchedFaqs.map((faq) => (
                            <li key={faq.id} className="text-xs">
                              <p className="font-bold text-slate-900">{faq.question}</p>
                              <p className="text-slate-600">{faq.answer}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Starter Prompts */}
          <div className="px-5 py-3 border-t border-slate-100 bg-white flex flex-wrap gap-2">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => void sendMessage(prompt)}
                className="text-left px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-slate-200 bg-white flex items-center gap-2.5"
          >
            <label htmlFor="maya-input" className="sr-only">
              Ask Maya a question
            </label>
            <input
              id="maya-input"
              type="text"
              maxLength={1200}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about software costs, Android app functions, or payment rules..."
              className="flex-1 h-11 px-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>
        </div>

        {/* Right Sidebar: Calculator Shortcuts + Callback Request */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5">
            <h2 className="text-sm font-bold text-slate-900">Quick Calculator Presets</h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  onApplyCalculatorPreset('business_software', pricingConfig.includedFunctionsLimit)
                }
                className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <div>
                  <span className="block text-xs font-bold text-slate-900">
                    Software Starter ({pricingConfig.includedFunctionsLimit} Functions)
                  </span>
                  <span className="block text-[11px] font-mono text-slate-500">
                    Est. {formatINR(pricingConfig.softwareBasePrice)}
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onApplyCalculatorPreset('android_app', 8)}
                className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <div>
                  <span className="block text-xs font-bold text-slate-900">
                    Android App (8 Functions)
                  </span>
                  <span className="block text-[11px] font-mono text-slate-500">
                    Est.{' '}
                    {formatINR(
                      pricingConfig.androidBasePrice +
                        Math.max(0, 8 - pricingConfig.includedFunctionsLimit) *
                          pricingConfig.extraFunctionPrice,
                    )}
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onGoToBooking}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Open Service Order Form
              </button>
            </div>
          </div>

          {/* Request a Callback Form */}
          <form
            onSubmit={handleCallbackSubmit}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="text-sm font-bold text-slate-900">Request a Callback</h2>
            </div>

            {cbSuccess && (
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>Callback scheduled with FIXBYTE INDIA support team.</span>
              </div>
            )}

            {cbError && <p className="text-xs text-rose-600 font-medium">{cbError}</p>}

            <input
              type="text"
              value={cbName}
              onChange={(e) => setCbName(e.target.value)}
              placeholder="Your Name"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
            <input
              type="tel"
              inputMode="numeric"
              value={cbMobile}
              onChange={(e) => setCbMobile(e.target.value)}
              placeholder="10-digit Mobile Number"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono text-slate-900"
            />
            <select
              value={cbSlot}
              onChange={(e) => setCbSlot(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white text-slate-900"
            >
              <option>Today, 2:00 PM – 5:00 PM IST</option>
              <option>Today, 5:00 PM – 7:30 PM IST</option>
              <option>Tomorrow, 10:00 AM – 1:00 PM IST</option>
              <option>Tomorrow, 2:00 PM – 6:00 PM IST</option>
            </select>
            <input
              type="text"
              value={cbTopic}
              onChange={(e) => setCbTopic(e.target.value)}
              placeholder="Topic (e.g., Billing Software + Hosting quote)"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Schedule Callback
            </button>
          </form>
        </aside>
      </div>

      {/* Searchable Admin-Managed FAQs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Frequently Asked Questions ({filteredFaqs.length})
            </h2>
            <p className="text-xs text-slate-600">
              Official answers managed directly by FIXBYTE INDIA Admin.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Search pricing, payments, orders..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredFaqs.map((faq) => (
            <article
              key={faq.id}
              className="p-4 rounded-xl bg-slate-50/70 border border-slate-200 space-y-1.5"
            >
              <p className="text-[11px] font-mono font-semibold text-blue-700">{faq.category}</p>
              <h3 className="text-sm font-bold text-slate-900">{faq.question}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{faq.answer}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
