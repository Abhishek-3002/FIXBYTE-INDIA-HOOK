import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  detectRazorpayMode,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from './src/utils/razorpayCrypto.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// In-memory idempotency stores to prevent duplicate payment & webhook processing
const processedPaymentIds = new Set<string>();
const processedWebhookEventIds = new Set<string>();

// In-memory daily usage cap per IP for Maya AI cost control
const mayaDailyUsage = new Map<string, { dateKey: string; count: number }>();

// Lightweight sliding-window rate limiter per IP for API endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function apiRateLimiter(maxPerMinute: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      next();
      return;
    }
    if (bucket.count >= maxPerMinute) {
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }
    bucket.count += 1;
    next();
  };
}

const SUPPORTED_OPENAI_MODELS = ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4o'] as const;
const SUPPORTED_GEMINI_MODELS = ['gemini-4-hydrogen'] as const;

function getOpenAiApiKey(): string | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key || key === 'MY_OPENAI_API_KEY') return null;
  return key;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || '';
  const mode = detectRazorpayMode(keyId);
  const enabled = Boolean(keyId && keySecret && mode !== 'unconfigured');
  return { keyId, keySecret, webhookSecret, mode, enabled };
}

function consumeMayaDailyQuota(ip: string, dailyLimit: number): { allowed: boolean; used: number } {
  const dateKey = new Date().toISOString().slice(0, 10);
  const clampedLimit = Math.max(5, Math.min(200, Math.round(dailyLimit || 40)));
  const record = mayaDailyUsage.get(ip);
  if (!record || record.dateKey !== dateKey) {
    mayaDailyUsage.set(ip, { dateKey, count: 1 });
    return { allowed: true, used: 1 };
  }
  if (record.count >= clampedLimit) {
    return { allowed: false, used: record.count };
  }
  record.count += 1;
  return { allowed: true, used: record.count };
}

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface VerifiedOrderContextItem {
  orderCode: string;
  serviceName: string;
  projectName: string;
  estimatedTotal: number;
  isCustomQuote: boolean;
  projectStatus: string;
  paymentStatus: string;
  paymentMethod: string;
}

function buildMayaSystemInstruction(params?: {
  softwareBasePrice?: number;
  androidBasePrice?: number;
  includedLimit?: number;
  extraPrice?: number;
  websitePackagesContext?: string;
  faqContext?: string;
  customInstructions?: string;
  approvedBusinessInfo?: string;
  customerOrders?: VerifiedOrderContextItem[];
}): string {
  const swBase = params?.softwareBasePrice ?? 5000;
  const anBase = params?.androidBasePrice ?? 4000;
  const incLimit = params?.includedLimit ?? 5;
  const extraPrice = params?.extraPrice ?? 500;

  const orderSection =
    params?.customerOrders && params.customerOrders.length > 0
      ? `\nVerified Orders for THIS Signed-In Customer (use ONLY these factual records when asked about their orders; NEVER invent other statuses or payment confirmations):\n${params.customerOrders
          .slice(0, 8)
          .map(
            (o) =>
              `- ${o.orderCode} | ${o.projectName} (${o.serviceName}) | Estimate: ${
                o.isCustomQuote ? 'Custom Quote' : `₹${o.estimatedTotal.toLocaleString('en-IN')}`
              } | Order Status: ${o.projectStatus} | Payment: ${o.paymentMethod} (${o.paymentStatus})`,
          )
          .join('\n')}`
      : '\nCustomer Order Lookup: No authenticated customer order records were supplied for this query. If the customer asks about a specific personal order status, advise them to check My Orders or contact FIXBYTE INDIA directly on 7357204736.';

  return `You are Maya, the official AI Customer Support & Project Advisor for FIXBYTE INDIA.

Brand & Official Contact Details:
- Brand: FIXBYTE INDIA
- Primary WhatsApp / Call: 7357204736
- Alternate Contact: 8000540156
- Support Email: fixbytesupports@gmail.com
- Official Static UPI QR ID: 8000540156@YBL
- Currency: Indian Rupees (INR, ₹)

A. Website Development Packages (SEPARATE from software 5-function pricing!):
${
  params?.websitePackagesContext ||
  `- Basic Business Website: ₹1,499 (3 pages included)
- Professional Business Website: ₹2,999 (6 pages included)
- Premium Business Website: ₹5,999 (10 pages included)
- Advanced Custom Website: Starting ₹9,999 (final quotation after requirements)
Note: Hosting, domain, paid plugins, third-party integrations, and additional work may be charged separately.`
}

B. Core Software & Android App Pricing Rules (Always label as ESTIMATES, not guaranteed final quotes):
- Android App Development: Starting ₹${anBase.toLocaleString('en-IN')}
- Software Development: Starting ₹${swBase.toLocaleString('en-IN')}
- First ${incLimit} standard functions are included in Software / Android App base packages.
- Each additional standard function costs ₹${extraPrice.toLocaleString('en-IN')}.
- Additional separate charges may apply for: Complex integrations, Hosting, Domain, Payment gateway, SMS/OTP services, Third-party services, Maintenance, and Major redesigns.

C. Additional Services (Custom Estimates):
- Logo Design, Graphic Design, Social Media Creatives, Billing & Business Software Setup, Video Editing, Photo Editing.

Order & Payment Verification Policies (STRICT):
- New customer submissions create "ORDER REQUEST RECEIVED". Orders are NEVER confirmed until reviewed and accepted by FIXBYTE INDIA Admin.
- Payment modes: Razorpay Online Checkout (server-side verified), Static UPI QR (8000540156@YBL, manual Admin verification), and Cash (manual Admin verification).
- Refunds & Cancellations: Evaluated by FIXBYTE INDIA Admin based on project milestone stage; never promise or confirm a refund yourself.
- NEVER invent order statuses, payment confirmations, prices, or refund approvals.
- If a question requires human intervention or cannot be answered from verified business data, suggest creating a support ticket or contacting WhatsApp 7357204736 / fixbytesupports@gmail.com.
${params?.approvedBusinessInfo ? `\nAdmin Approved Business Info:\n${params.approvedBusinessInfo}` : ''}
${params?.customInstructions ? `\nAdmin Custom Instructions:\n${params.customInstructions}` : ''}
${params?.faqContext ? `\nApproved Admin FAQs:\n${params.faqContext}` : ''}
${orderSection}

Keep replies warm, crisp, accurate, and always display prices in INR (₹).`;
}

async function callOpenAiChat(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  messages: ChatTurn[];
  userMessage: string;
  maxTokens?: number;
  jsonMode?: boolean;
}): Promise<string> {
  const safeModel = (SUPPORTED_OPENAI_MODELS as readonly string[]).includes(params.model)
    ? params.model
    : process.env.OPENAI_DEFAULT_MODEL?.trim() || 'gpt-4o-mini';

  const openAiMessages = [
    { role: 'system', content: params.systemPrompt },
    ...params.messages.map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: params.userMessage },
  ];

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: safeModel,
      messages: openAiMessages,
      temperature: params.jsonMode ? 0.2 : 0.4,
      max_tokens: params.maxTokens ?? 450,
      ...(params.jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
  });

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
    error?: { message?: string; code?: string };
  };

  if (!response.ok) {
    const errText = data?.error?.message || `OpenAI API returned HTTP ${response.status}`;
    const err = new Error(errText) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('OpenAI returned an empty response.');
  }
  return content;
}

async function startServer() {
  const app = express();

  // Capture rawBody strictly for Razorpay webhook HMAC verification
  app.use(
    express.json({
      limit: '128kb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: Buffer }).rawBody = buf;
      },
    }),
  );

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'FIXBYTE INDIA' });
  });

  // Public Maya AI provider availability (NEVER exposes API keys)
  app.get('/api/maya/config', (_req, res) => {
    const openaiConfigured = Boolean(getOpenAiApiKey());
    const geminiConfigured = Boolean(getGeminiClient());
    res.json({
      openaiConfigured,
      geminiConfigured,
      activeProvider: openaiConfigured ? 'openai' : geminiConfigured ? 'gemini' : 'unconfigured',
      defaultOpenAiModel: process.env.OPENAI_DEFAULT_MODEL?.trim() || 'gpt-4o-mini',
      supportedOpenAiModels: SUPPORTED_OPENAI_MODELS,
      supportedGeminiModels: SUPPORTED_GEMINI_MODELS,
    });
  });

  // Public payment gateway configuration (NEVER exposes secret keys)
  app.get('/api/payments/config', (_req, res) => {
    const creds = getRazorpayCredentials();
    res.json({
      razorpayEnabled: creds.enabled,
      mode: creds.mode,
      keyId: creds.enabled ? creds.keyId : null,
      upiId: '8000540156@YBL',
      currency: 'INR',
    });
  });

  // Server-side Razorpay Order creation
  app.post(
    '/api/payments/razorpay/create-order',
    apiRateLimiter(20),
    async (req: Request, res: Response) => {
      const creds = getRazorpayCredentials();
      if (!creds.enabled) {
        res.status(503).json({
          error:
            'Razorpay live/test credentials are not configured on the server yet. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings > Secrets, or use UPI QR (8000540156@YBL) / Cash.',
          mode: 'unconfigured',
        });
        return;
      }

      const body = req.body as {
        amountInr?: unknown;
        orderCode?: unknown;
        orderId?: unknown;
        customerName?: unknown;
      };
      const amountInr = Number(body?.amountInr);
      const orderCode = typeof body?.orderCode === 'string' ? body.orderCode.trim() : '';
      const orderId = typeof body?.orderId === 'string' ? body.orderId.trim() : '';

      if (
        !Number.isFinite(amountInr) ||
        amountInr < 1 ||
        amountInr > 1_000_000 ||
        !/^[A-Z0-9\-]{4,32}$/.test(orderCode)
      ) {
        res.status(400).json({
          error: 'Invalid payment amount or FIXBYTE order code.',
        });
        return;
      }

      const amountPaise = Math.round(amountInr * 100);
      const authHeader = Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64');

      try {
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt: orderCode,
            notes: {
              fixbyteOrderId: orderId.slice(0, 64),
              fixbyteOrderCode: orderCode,
              customerName:
                typeof body?.customerName === 'string'
                  ? body.customerName.trim().slice(0, 80)
                  : '',
            },
          }),
        });

        const rzpJson = (await rzpRes.json()) as {
          id?: string;
          amount?: number;
          currency?: string;
          error?: { description?: string };
        };

        if (!rzpRes.ok || !rzpJson.id) {
          console.error('Razorpay order creation failed:', rzpJson);
          res.status(502).json({
            error:
              rzpJson?.error?.description ||
              'Could not create Razorpay order. Please verify your Razorpay credentials.',
          });
          return;
        }

        res.json({
          razorpayOrderId: rzpJson.id,
          amountPaise: rzpJson.amount ?? amountPaise,
          currency: rzpJson.currency ?? 'INR',
          keyId: creds.keyId,
          mode: creds.mode,
        });
      } catch (err) {
        console.error('Razorpay network error:', err);
        res.status(502).json({
          error: 'Failed to connect to Razorpay gateway. Please try again.',
        });
      }
    },
  );

  // Server-side Razorpay Payment Signature Verification with duplicate protection
  app.post(
    '/api/payments/razorpay/verify',
    apiRateLimiter(30),
    (req: Request, res: Response) => {
      const creds = getRazorpayCredentials();
      if (!creds.enabled) {
        res.status(503).json({
          verified: false,
          error: 'Razorpay secret is not configured on the server.',
        });
        return;
      }

      const body = req.body as {
        razorpay_order_id?: unknown;
        razorpay_payment_id?: unknown;
        razorpay_signature?: unknown;
      };

      const razorpayOrderId =
        typeof body?.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
      const razorpayPaymentId =
        typeof body?.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
      const razorpaySignature =
        typeof body?.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';

      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        res.status(400).json({
          verified: false,
          error: 'Missing Razorpay order ID, payment ID, or signature.',
        });
        return;
      }

      if (processedPaymentIds.has(razorpayPaymentId)) {
        res.json({
          verified: true,
          duplicate: true,
          razorpayOrderId,
          razorpayPaymentId,
          message: 'Payment was already verified earlier (idempotent replay protected).',
        });
        return;
      }

      const valid = verifyRazorpayPaymentSignature({
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        keySecret: creds.keySecret,
      });

      if (!valid) {
        res.status(400).json({
          verified: false,
          error: 'Invalid Razorpay payment signature. Payment NOT confirmed.',
        });
        return;
      }

      processedPaymentIds.add(razorpayPaymentId);
      res.json({
        verified: true,
        duplicate: false,
        razorpayOrderId,
        razorpayPaymentId,
        mode: creds.mode,
        verifiedAt: new Date().toISOString(),
      });
    },
  );

  // Server-side Razorpay Webhook Handler with HMAC-SHA256 & Event Deduplication
  app.post('/api/payments/razorpay/webhook', (req: Request, res: Response) => {
    const creds = getRazorpayCredentials();
    if (!creds.webhookSecret) {
      res.status(503).json({ error: 'Razorpay webhook secret not configured.' });
      return;
    }

    const signatureHeader = String(req.headers['x-razorpay-signature'] ?? '');
    const eventId = String(req.headers['x-razorpay-event-id'] ?? '');
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody ?? Buffer.from('');

    const valid = verifyRazorpayWebhookSignature({
      rawBody,
      signatureHeader,
      webhookSecret: creds.webhookSecret,
    });

    if (!valid) {
      res.status(400).json({ error: 'Invalid webhook signature.' });
      return;
    }

    if (eventId && processedWebhookEventIds.has(eventId)) {
      res.json({ received: true, duplicate: true });
      return;
    }
    if (eventId) {
      processedWebhookEventIds.add(eventId);
    }

    const payload = req.body as {
      event?: string;
      payload?: { payment?: { entity?: { id?: string; order_id?: string; status?: string } } };
    };
    const paymentEntity = payload?.payload?.payment?.entity;
    if (paymentEntity?.id && (payload.event === 'payment.captured' || payload.event === 'order.paid')) {
      processedPaymentIds.add(paymentEntity.id);
    }

    res.json({
      received: true,
      event: payload?.event ?? 'unknown',
      duplicate: false,
    });
  });

  // Server-side Maya AI Endpoint (Official OpenAI API primary + configurable model + usage limits + Gemini fallback)
  app.post('/api/maya', apiRateLimiter(25), async (req: Request, res: Response) => {
    const body = req.body as {
      message?: unknown;
      history?: unknown;
      pricingConfig?: {
        softwareBasePrice?: number;
        androidBasePrice?: number;
        includedFunctionsLimit?: number;
        extraFunctionPrice?: number;
      };
      websitePackages?: { name?: string; startingPrice?: number; includedPages?: number }[];
      faqs?: { question?: string; answer?: string }[];
      mayaConfig?: {
        provider?: 'openai' | 'gemini';
        model?: string;
        dailyLimitPerUser?: number;
        customInstructions?: string;
        approvedBusinessInfo?: string;
      };
      customerOrders?: VerifiedOrderContextItem[];
    };

    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message || message.length > 1200) {
      res.status(400).json({
        error: 'Please enter a valid question (between 1 and 1,200 characters).',
      });
      return;
    }

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const dailyLimit = Number(body?.mayaConfig?.dailyLimitPerUser) || 40;
    const quota = consumeMayaDailyQuota(ip, dailyLimit);
    if (!quota.allowed) {
      res.status(429).json({
        error: `Daily Maya AI usage limit (${dailyLimit} messages/day) reached. Please create a support ticket or reach FIXBYTE INDIA on WhatsApp at 7357204736.`,
      });
      return;
    }

    const openaiKey = getOpenAiApiKey();
    const geminiClient = getGeminiClient();
    const preferredProvider = body?.mayaConfig?.provider ?? 'openai';

    if (!openaiKey && !geminiClient) {
      res.status(503).json({
        error:
          'Maya AI requires OPENAI_API_KEY (or GEMINI_API_KEY fallback) configured in Settings > Secrets. You can still browse approved FAQs, create a support ticket, or contact 7357204736.',
      });
      return;
    }

    const rawHistory = Array.isArray(body?.history) ? body.history : [];
    const safeHistory: ChatTurn[] = rawHistory
      .slice(-8)
      .filter(
        (item): item is ChatTurn =>
          Boolean(item) &&
          typeof item === 'object' &&
          (item.role === 'user' || item.role === 'assistant') &&
          typeof item.content === 'string' &&
          item.content.trim().length > 0,
      )
      .map((item) => ({
        role: item.role,
        content: item.content.trim().slice(0, 800),
      }));

    const faqContext = Array.isArray(body?.faqs)
      ? body.faqs
          .slice(0, 12)
          .filter((f) => typeof f?.question === 'string' && typeof f?.answer === 'string')
          .map((f) => `Q: ${f.question!.slice(0, 180)}\nA: ${f.answer!.slice(0, 400)}`)
          .join('\n')
      : '';

    const websitePackagesContext = Array.isArray(body?.websitePackages)
      ? body.websitePackages
          .slice(0, 6)
          .filter((p) => typeof p?.name === 'string' && Number.isFinite(Number(p?.startingPrice)))
          .map(
            (p) =>
              `- ${p.name}: ₹${Number(p.startingPrice).toLocaleString('en-IN')} (${Number(p.includedPages) || 3} pages included)`,
          )
          .join('\n')
      : '';

    const safeOrders: VerifiedOrderContextItem[] = Array.isArray(body?.customerOrders)
      ? body.customerOrders
          .slice(0, 8)
          .filter((o) => typeof o?.orderCode === 'string' && typeof o?.projectName === 'string')
          .map((o) => ({
            orderCode: String(o.orderCode).slice(0, 32),
            serviceName: String(o.serviceName ?? '').slice(0, 80),
            projectName: String(o.projectName).slice(0, 100),
            estimatedTotal: Number(o.estimatedTotal) || 0,
            isCustomQuote: Boolean(o.isCustomQuote),
            projectStatus: String(o.projectStatus ?? 'request_received').slice(0, 40),
            paymentStatus: String(o.paymentStatus ?? 'pending_verification').slice(0, 40),
            paymentMethod: String(o.paymentMethod ?? 'upi').slice(0, 20),
          }))
      : [];

    const systemInstruction = buildMayaSystemInstruction({
      softwareBasePrice: Number(body?.pricingConfig?.softwareBasePrice) || 5000,
      androidBasePrice: Number(body?.pricingConfig?.androidBasePrice) || 4000,
      includedLimit: Number(body?.pricingConfig?.includedFunctionsLimit) || 5,
      extraPrice: Number(body?.pricingConfig?.extraFunctionPrice) || 500,
      websitePackagesContext,
      faqContext,
      customInstructions:
        typeof body?.mayaConfig?.customInstructions === 'string'
          ? body.mayaConfig.customInstructions.slice(0, 600)
          : undefined,
      approvedBusinessInfo:
        typeof body?.mayaConfig?.approvedBusinessInfo === 'string'
          ? body.mayaConfig.approvedBusinessInfo.slice(0, 600)
          : undefined,
      customerOrders: safeOrders,
    });

    const useOpenAi = Boolean(openaiKey && (preferredProvider === 'openai' || !geminiClient));

    try {
      if (useOpenAi && openaiKey) {
        const requestedModel =
          typeof body?.mayaConfig?.model === 'string' &&
          (SUPPORTED_OPENAI_MODELS as readonly string[]).includes(body.mayaConfig.model)
            ? body.mayaConfig.model
            : process.env.OPENAI_DEFAULT_MODEL?.trim() || 'gpt-4o-mini';

        const reply = await callOpenAiChat({
          apiKey: openaiKey,
          model: requestedModel,
          systemPrompt: systemInstruction,
          messages: safeHistory,
          userMessage: message,
        });

        res.json({
          reply,
          provider: 'openai',
          model: requestedModel,
          usageToday: quota.used,
          dailyLimit,
        });
        return;
      }

      if (geminiClient) {
        const conversationPrompt =
          safeHistory.length > 0
            ? [
                'Recent conversation:',
                ...safeHistory.map(
                  (turn) => `${turn.role === 'user' ? 'Customer' : 'Maya'}: ${turn.content}`,
                ),
                `Customer: ${message}`,
              ].join('\n')
            : message;

        const response = await geminiClient.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: conversationPrompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });

        const reply = response.text?.trim();
        if (!reply) {
          res.status(502).json({
            error: 'Maya could not generate a reply right now. Please try again in a moment.',
          });
          return;
        }

        res.json({
          reply,
          provider: 'gemini',
          model: 'gemini-4-hydrogen',
          usageToday: quota.used,
          dailyLimit,
        });
        return;
      }
    } catch (error) {
      console.error('Maya AI API error:', error);
      const errMsg = error instanceof Error ? error.message : String(error);
      const status = (error as { status?: number })?.status;
      if (
        status === 401 ||
        errMsg.includes('API_KEY_INVALID') ||
        errMsg.includes('Incorrect API key')
      ) {
        res.status(502).json({
          error:
            'AI API key authentication failed on the server. Please verify OPENAI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (status === 429 || errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('Rate limit')) {
        res.status(429).json({
          error:
            'Maya AI is temporarily busy due to API rate limits. Please try again shortly or WhatsApp 7357204736.',
        });
        return;
      }
      res.status(500).json({
        error:
          'Unable to reach Maya AI right now. You can create a support ticket or contact FIXBYTE INDIA at 7357204736.',
      });
    }
  });

  // AI Scope & Package Recommender Endpoint (Click-to-Customise Builder AI Feature)
  app.post('/api/ai/recommend-scope', apiRateLimiter(15), async (req: Request, res: Response) => {
    const body = req.body as {
      businessIdea?: unknown;
      targetTrack?: unknown; // 'website' | 'software' | 'android'
    };

    const businessIdea = typeof body?.businessIdea === 'string' ? body.businessIdea.trim() : '';
    const targetTrack =
      body?.targetTrack === 'website' ||
      body?.targetTrack === 'software' ||
      body?.targetTrack === 'android'
        ? body.targetTrack
        : 'website';

    if (businessIdea.length < 8 || businessIdea.length > 600) {
      res.status(400).json({
        error: 'Please describe your business or project idea in 8 to 600 characters.',
      });
      return;
    }

    const openaiKey = getOpenAiApiKey();
    const geminiClient = getGeminiClient();

    if (!openaiKey && !geminiClient) {
      res.status(503).json({
        error:
          'AI Scope Recommender requires OPENAI_API_KEY (or GEMINI_API_KEY) configured in Settings > Secrets.',
      });
      return;
    }

    const schemaPrompt =
      targetTrack === 'website'
        ? `Return STRICT JSON only (no markdown fences) with this exact shape:
{
  "packageId": "basic" | "professional" | "premium" | "advanced",
  "websiteType": "Business" | "Portfolio" | "E-commerce" | "Medical" | "Distributor" | "Restaurant" | "School" | "Personal" | "Other",
  "pageCount": number (between 3 and 15),
  "featureIds": string[] (subset of ["home_page","about_us","contact_us","services","product_catalogue","product_ordering","whatsapp_button","contact_form","admin_dashboard","customer_login","online_payments","booking_system","blog","gallery","seo_setup","google_maps","custom_domain","hosting","multi_language","custom_features"]),
  "rationale": string (2 concise sentences explaining why this FIXBYTE INDIA website package fits)
}`
        : `Return STRICT JSON only (no markdown fences) with this exact shape:
{
  "serviceId": "business_software" | "android_app",
  "functionIds": string[] (5 to 9 items from ["user_login","dashboard_overview","customer_directory","service_booking_form","invoice_receipt_pdf","inventory_stock","order_status_tracker","staff_attendance","expense_ledger","push_notifications","product_catalog","whatsapp_quick_share","excel_csv_export","analytics_reports","barcode_qr_scan","multi_branch_view"]),
  "addonIds": string[] (0 to 3 items from ["complex_integrations","cloud_hosting","domain_email","payment_gateway","otp_sms","third_party_services","maintenance","major_redesign"]),
  "rationale": string (2 concise sentences explaining why this FIXBYTE INDIA feature set fits)
}`;

    try {
      let rawText = '';
      if (openaiKey) {
        rawText = await callOpenAiChat({
          apiKey: openaiKey,
          model: process.env.OPENAI_DEFAULT_MODEL?.trim() || 'gpt-4o-mini',
          systemPrompt: `You are FIXBYTE INDIA's senior solutions architect. ${schemaPrompt}`,
          messages: [],
          userMessage: `Business requirement (${targetTrack}): ${businessIdea}`,
          maxTokens: 350,
          jsonMode: true,
        });
      } else if (geminiClient) {
        const response = await geminiClient.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Business requirement (${targetTrack}): ${businessIdea}`,
          config: {
            systemInstruction: `You are FIXBYTE INDIA's senior solutions architect. ${schemaPrompt}`,
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        rawText = response.text?.trim() || '';
      }

      const parsed = JSON.parse(rawText);
      res.json({
        recommendation: parsed,
        provider: openaiKey ? 'openai' : 'gemini',
      });
    } catch (err) {
      console.error('AI Scope Recommender error:', err);
      res.status(502).json({
        error: 'Could not generate an AI scope recommendation right now. Please select options manually or retry.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FIXBYTE INDIA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
