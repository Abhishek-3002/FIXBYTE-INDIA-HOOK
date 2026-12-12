import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import QRCode from 'qrcode';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  buildGoogleAuthenticatorUri,
  generateBase32Secret,
  verifyTotpCode,
} from './src/utils/totp.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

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

// Strict Owner Admin Desk 2-Step Verification (Email + Password + Google Authenticator TOTP + Verified Google Owner Recovery)
const OWNER_ADMIN_EMAIL = 'hiddenvirus3002@gmail.com';
const ALLOWED_OWNER_EMAILS = [
  'hiddenvirus3002@gmail.com',
  'fixbytesupports@gmail.com',
  'tharthreadteam@gmail.com',
] as const;
const OWN_VAULT_PATH = path.resolve(__dirname, '.own-admin-vault.json');
const CUSTOMER_ACCOUNTS_PATH = path.resolve(__dirname, '.customer-accounts.json');
const FIREBASE_CONFIG_PATH = path.resolve(__dirname, 'firebase-applet-config.json');
const SESSION_SIGNING_KEY =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface StoredOwnVault {
  email: string;
  passwordSalt: string;
  passwordHash: string;
  totpSecret: string;
  configuredAt: string;
}

interface PendingSetupEntry {
  email: string;
  passwordSalt: string;
  passwordHash: string;
  totpSecret: string;
  expiresAt: number;
}

interface StoredCustomerAccount {
  uid: string;
  email: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

const pendingOwnSetups = new Map<string, PendingSetupEntry>();
const activeOwnChallenges = new Map<string, { email: string; expiresAt: number }>();
const revokedAdminTokens = new Set<string>();
const revokedCustomerTokens = new Set<string>();
let lastUsedTotpStep = -1;

function getFirebaseWebApiKey(): string | null {
  try {
    if (!fs.existsSync(FIREBASE_CONFIG_PATH)) return null;
    const parsed = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf8')) as {
      apiKey?: unknown;
    };
    return typeof parsed.apiKey === 'string' && parsed.apiKey.trim()
      ? parsed.apiKey.trim()
      : null;
  } catch {
    return null;
  }
}

async function verifyFirebaseIdToken(idToken: string): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
} | null> {
  const apiKey = getFirebaseWebApiKey();
  if (!apiKey || !idToken || idToken.length > 4096) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: {
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
      }[];
    };
    const u = data.users?.[0];
    if (!u?.localId || !u?.email) return null;
    return {
      uid: u.localId,
      email: u.email.trim().toLowerCase(),
      emailVerified: Boolean(u.emailVerified),
      displayName: (u.displayName || u.email.split('@')[0] || 'User').slice(0, 80),
    };
  } catch {
    return null;
  }
}

function loadCustomerAccounts(): StoredCustomerAccount[] {
  try {
    if (!fs.existsSync(CUSTOMER_ACCOUNTS_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(CUSTOMER_ACCOUNTS_PATH, 'utf8')) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredCustomerAccount[]) : [];
  } catch {
    return [];
  }
}

function saveCustomerAccounts(accounts: StoredCustomerAccount[]): void {
  fs.writeFileSync(CUSTOMER_ACCOUNTS_PATH, JSON.stringify(accounts, null, 2), { mode: 0o600 });
}

function signCustomerToken(
  user: { uid: string; email: string; displayName: string },
  ttlSeconds = 7 * 24 * 3600,
): string {
  const payload = Buffer.from(
    JSON.stringify({
      typ: 'customer',
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      exp: Date.now() + ttlSeconds * 1000,
      jti: crypto.randomBytes(10).toString('hex'),
    }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyCustomerToken(token: string): {
  valid: boolean;
  user?: { uid: string; email: string; displayName: string; provider: 'local_email' };
} {
  if (!token || revokedCustomerTokens.has(token)) return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return { valid: false };
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(payloadB64)
    .digest('base64url');
  if (!constantTimeStringEqual(sig, expectedSig)) return { valid: false };
  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      typ?: string;
      uid?: string;
      email?: string;
      displayName?: string;
      exp?: number;
    };
    if (
      decoded.typ !== 'customer' ||
      !decoded.uid ||
      !decoded.email ||
      typeof decoded.exp !== 'number' ||
      Date.now() > decoded.exp
    ) {
      return { valid: false };
    }
    return {
      valid: true,
      user: {
        uid: decoded.uid,
        email: decoded.email,
        displayName: decoded.displayName || decoded.email.split('@')[0] || 'Customer',
        provider: 'local_email',
      },
    };
  } catch {
    return { valid: false };
  }
}

function loadOwnVault(): StoredOwnVault | null {
  try {
    if (!fs.existsSync(OWN_VAULT_PATH)) return null;
    const raw = fs.readFileSync(OWN_VAULT_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredOwnVault>;
    if (
      parsed.email?.toLowerCase() === OWNER_ADMIN_EMAIL &&
      typeof parsed.passwordSalt === 'string' &&
      typeof parsed.passwordHash === 'string' &&
      typeof parsed.totpSecret === 'string'
    ) {
      return parsed as StoredOwnVault;
    }
    return null;
  } catch {
    return null;
  }
}

function saveOwnVault(vault: StoredOwnVault): void {
  fs.writeFileSync(OWN_VAULT_PATH, JSON.stringify(vault, null, 2), { mode: 0o600 });
}

function hashOwnerPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEffectiveOwnerAuthConfig(): {
  isConfigured: boolean;
  envLocked: boolean;
  envPassword: string | null;
  totpSecret: string | null;
  vault: StoredOwnVault | null;
} {
  const envPassword = process.env.ADMIN_OWNER_PASSWORD?.trim() || null;
  const envTotpSecret = process.env.ADMIN_TOTP_SECRET?.trim() || null;
  const vault = loadOwnVault();

  if (envPassword && envTotpSecret) {
    return {
      isConfigured: true,
      envLocked: true,
      envPassword,
      totpSecret: envTotpSecret,
      vault,
    };
  }

  if (vault) {
    return {
      isConfigured: true,
      envLocked: Boolean(envPassword),
      envPassword,
      totpSecret: envTotpSecret || vault.totpSecret,
      vault,
    };
  }

  return {
    isConfigured: false,
    envLocked: false,
    envPassword,
    totpSecret: envTotpSecret,
    vault: null,
  };
}

function signOwnAdminToken(email: string, ttlSeconds = 7200): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: email.toLowerCase(),
      verified2FA: true,
      exp: Date.now() + ttlSeconds * 1000,
      jti: crypto.randomBytes(12).toString('hex'),
    }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyOwnAdminToken(token: string): { valid: boolean; email?: string } {
  if (!token || revokedAdminTokens.has(token)) return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return { valid: false };

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(payloadB64)
    .digest('base64url');
  if (!constantTimeStringEqual(sig, expectedSig)) return { valid: false };

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub?: string;
      verified2FA?: boolean;
      exp?: number;
    };
    const isAllowedOwner =
      typeof decoded.sub === 'string' &&
      (ALLOWED_OWNER_EMAILS as readonly string[]).includes(decoded.sub.toLowerCase());
    if (
      !isAllowedOwner ||
      decoded.verified2FA !== true ||
      typeof decoded.exp !== 'number' ||
      Date.now() > decoded.exp
    ) {
      return { valid: false };
    }
    return { valid: true, email: decoded.sub };
  } catch {
    return { valid: false };
  }
}

function getOpenAiApiKey(): string | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key || key === 'MY_OPENAI_API_KEY') return null;
  return key;
}

function getGeminiApiKey(): string | null {
  const key =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    process.env.API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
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

async function withOneTransientRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const status = (err as { status?: number })?.status;
    const code = (err as { code?: string })?.code;
    const msg = err instanceof Error ? err.message : '';
    if (
      code === 'insufficient_quota' ||
      msg.toLowerCase().includes('quota') ||
      (status && status >= 400 && status < 500 && status !== 429)
    ) {
      throw err;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
    return fn();
  }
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
- Official UPI ID: 8000540156@YBL
- Official UPI Number: 8000540156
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
- Additional separate charges may apply for: Complex integrations, Hosting, Domain, Online payment integration, SMS/OTP services, Third-party services, Maintenance, and Major redesigns.

C. Additional Services (Custom Estimates):
- Logo Design, Graphic Design, Social Media Creatives, Billing & Business Software Setup, Video Editing, Photo Editing.

Order & Payment Verification Policies (STRICT):
- New customer submissions create an Order Request with a unique Order ID and show instant submission confirmation.
- Payment modes:
  1. Online UPI Payment (Available All India): Official UPI QR Code (8000540156@YBL) or UPI Number (8000540156). Customer submits UTR reference for manual Admin verification.
  2. Cash Payment (Bikaner Only — 334xxx pincodes, e.g., 334001): Available strictly in Bikaner. Locations outside Bikaner must pay online via UPI.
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
    const err = new Error(errText) as Error & { status?: number; code?: string };
    err.status = response.status;
    err.code = data?.error?.code;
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

  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'FIXBYTE INDIA' });
  });

  // =========================================================================
  // OWNER ADMIN 2-STEP AUTH + GOOGLE AUTHENTICATOR TOTP ROUTES (hiddenvirus3002@gmail.com ONLY)
  // =========================================================================
  app.get('/api/own/status', (_req, res) => {
    const cfg = getEffectiveOwnerAuthConfig();
    res.json({
      ownerEmail: OWNER_ADMIN_EMAIL,
      isConfigured: cfg.isConfigured,
      envLocked: cfg.envLocked,
      requiresTotpSetup: !cfg.isConfigured,
    });
  });

  app.post('/api/own/setup/init', apiRateLimiter(10), async (req: Request, res: Response) => {
    const cfg = getEffectiveOwnerAuthConfig();
    if (cfg.isConfigured) {
      res.status(403).json({
        error: 'Owner 2-step authentication is already configured and locked.',
      });
      return;
    }

    const body = req.body as { email?: unknown; password?: unknown };
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (email !== OWNER_ADMIN_EMAIL) {
      res.status(403).json({
        error: `Access denied. Only ${OWNER_ADMIN_EMAIL} can initialize Owner Desk.`,
      });
      return;
    }

    if (password.length < 8 || password.length > 128) {
      res.status(400).json({
        error: 'Owner password must be between 8 and 128 characters.',
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashOwnerPassword(password, salt);
    const totpSecret = cfg.totpSecret || generateBase32Secret(20);
    const otpauthUri = buildGoogleAuthenticatorUri({
      secretBase32: totpSecret,
      email: OWNER_ADMIN_EMAIL,
      issuer: 'FIXBYTE INDIA',
    });

    try {
      const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
        width: 240,
        margin: 1,
      });
      const pendingToken = crypto.randomBytes(24).toString('hex');
      pendingOwnSetups.set(pendingToken, {
        email: OWNER_ADMIN_EMAIL,
        passwordSalt: salt,
        passwordHash,
        totpSecret,
        expiresAt: Date.now() + 10 * 60_000,
      });

      res.json({
        pendingToken,
        otpauthUri,
        qrDataUrl,
        manualSecret: totpSecret,
      });
    } catch (err) {
      console.error('Failed to generate Google Authenticator QR:', err);
      res.status(500).json({ error: 'Could not generate Google Authenticator QR code.' });
    }
  });

  app.post('/api/own/setup/confirm', apiRateLimiter(12), (req: Request, res: Response) => {
    const cfg = getEffectiveOwnerAuthConfig();
    if (cfg.isConfigured) {
      res.status(403).json({ error: 'Owner 2-step authentication is already configured.' });
      return;
    }

    const body = req.body as { pendingToken?: unknown; totpCode?: unknown };
    const pendingToken = typeof body?.pendingToken === 'string' ? body.pendingToken.trim() : '';
    const totpCode = typeof body?.totpCode === 'string' ? body.totpCode.trim() : '';

    const pending = pendingOwnSetups.get(pendingToken);
    if (!pending || Date.now() > pending.expiresAt) {
      pendingOwnSetups.delete(pendingToken);
      res.status(400).json({
        error: 'Setup session expired. Please restart owner password & QR setup.',
      });
      return;
    }

    const check = verifyTotpCode(pending.totpSecret, totpCode);
    if (!check.valid || check.matchedStep === null) {
      res.status(401).json({
        error: 'Invalid 6-digit Google Authenticator code. Check device clock and try again.',
      });
      return;
    }

    saveOwnVault({
      email: OWNER_ADMIN_EMAIL,
      passwordSalt: pending.passwordSalt,
      passwordHash: pending.passwordHash,
      totpSecret: pending.totpSecret,
      configuredAt: new Date().toISOString(),
    });
    lastUsedTotpStep = check.matchedStep;
    pendingOwnSetups.clear();

    const adminToken = signOwnAdminToken(OWNER_ADMIN_EMAIL);
    res.json({
      authenticated: true,
      email: OWNER_ADMIN_EMAIL,
      verified2FA: true,
      adminToken,
    });
  });

  app.post('/api/own/login/step1', apiRateLimiter(10), (req: Request, res: Response) => {
    const cfg = getEffectiveOwnerAuthConfig();
    if (!cfg.isConfigured) {
      res.status(409).json({
        error: 'Owner 2-step verification has not been set up yet.',
      });
      return;
    }

    const body = req.body as { email?: unknown; password?: unknown };
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (email !== OWNER_ADMIN_EMAIL) {
      res.status(403).json({
        error: `Access denied. Only ${OWNER_ADMIN_EMAIL} is authorized.`,
      });
      return;
    }

    let passwordMatches = false;
    if (cfg.envPassword) {
      passwordMatches = constantTimeStringEqual(password, cfg.envPassword);
    } else if (cfg.vault) {
      const candidateHash = hashOwnerPassword(password, cfg.vault.passwordSalt);
      passwordMatches = constantTimeStringEqual(candidateHash, cfg.vault.passwordHash);
    }

    if (!passwordMatches) {
      res.status(401).json({
        error: 'Incorrect owner email password.',
      });
      return;
    }

    const challengeToken = crypto.randomBytes(24).toString('hex');
    activeOwnChallenges.set(challengeToken, {
      email: OWNER_ADMIN_EMAIL,
      expiresAt: Date.now() + 5 * 60_000,
    });

    res.json({
      step1Verified: true,
      requiresTotp: true,
      challengeToken,
    });
  });

  app.post('/api/own/login/step2', apiRateLimiter(12), (req: Request, res: Response) => {
    const cfg = getEffectiveOwnerAuthConfig();
    if (!cfg.isConfigured || !cfg.totpSecret) {
      res.status(409).json({ error: 'Owner 2FA is not configured.' });
      return;
    }

    const body = req.body as { challengeToken?: unknown; totpCode?: unknown };
    const challengeToken =
      typeof body?.challengeToken === 'string' ? body.challengeToken.trim() : '';
    const totpCode = typeof body?.totpCode === 'string' ? body.totpCode.trim() : '';

    const challenge = activeOwnChallenges.get(challengeToken);
    if (!challenge || Date.now() > challenge.expiresAt) {
      activeOwnChallenges.delete(challengeToken);
      res.status(401).json({
        error: 'Step 1 challenge expired. Please re-enter your email and password.',
      });
      return;
    }

    const check = verifyTotpCode(cfg.totpSecret, totpCode);
    if (!check.valid || check.matchedStep === null) {
      res.status(401).json({
        error: 'Invalid Google Authenticator 6-digit code.',
      });
      return;
    }

    if (check.matchedStep <= lastUsedTotpStep) {
      res.status(401).json({
        error: 'This 6-digit code was already used. Wait for the next Google Authenticator code.',
      });
      return;
    }

    lastUsedTotpStep = check.matchedStep;
    activeOwnChallenges.delete(challengeToken);

    const adminToken = signOwnAdminToken(OWNER_ADMIN_EMAIL);
    res.json({
      authenticated: true,
      email: OWNER_ADMIN_EMAIL,
      verified2FA: true,
      adminToken,
    });
  });

  app.get('/api/own/session', (req: Request, res: Response) => {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const check = verifyOwnAdminToken(token);
    if (!check.valid) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({
      authenticated: true,
      email: check.email,
      verified2FA: true,
    });
  });

  app.post('/api/own/logout', (req: Request, res: Response) => {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      revokedAdminTokens.add(token);
    }
    res.json({ loggedOut: true });
  });

  // Owner Google Verification & 2FA Recovery (strictly verifies Firebase ID token server-side)
  app.post('/api/own/login/google', apiRateLimiter(12), async (req: Request, res: Response) => {
    const body = req.body as { idToken?: unknown };
    const idToken = typeof body?.idToken === 'string' ? body.idToken.trim() : '';
    if (!idToken) {
      res.status(400).json({ error: 'Missing Google sign-in token.' });
      return;
    }

    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified || !verified.emailVerified) {
      res.status(401).json({ error: 'Could not verify your Google account token. Please try again.' });
      return;
    }

    if (!(ALLOWED_OWNER_EMAILS as readonly string[]).includes(verified.email)) {
      res.status(403).json({
        error: `Account ${verified.email} is not an authorized FIXBYTE INDIA Owner account.`,
      });
      return;
    }

    const cfg = getEffectiveOwnerAuthConfig();
    if (!cfg.isConfigured) {
      const adminToken = signOwnAdminToken(verified.email);
      res.json({
        authenticated: true,
        requiresTotp: false,
        email: verified.email,
        verified2FA: true,
        adminToken,
      });
      return;
    }

    const challengeToken = crypto.randomBytes(24).toString('hex');
    activeOwnChallenges.set(challengeToken, {
      email: verified.email,
      expiresAt: Date.now() + 5 * 60_000,
    });

    res.json({
      authenticated: false,
      step1Verified: true,
      requiresTotp: true,
      email: verified.email,
      challengeToken,
    });
  });

  app.post('/api/own/reset-vault', apiRateLimiter(6), async (req: Request, res: Response) => {
    const cfg = getEffectiveOwnerAuthConfig();
    if (cfg.envLocked) {
      res.status(403).json({
        error: 'Owner credentials are locked by server environment variables and cannot be reset here.',
      });
      return;
    }

    const body = req.body as { idToken?: unknown };
    const idToken = typeof body?.idToken === 'string' ? body.idToken.trim() : '';
    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified || !verified.emailVerified) {
      res.status(401).json({ error: 'Google account verification failed.' });
      return;
    }
    if (!(ALLOWED_OWNER_EMAILS as readonly string[]).includes(verified.email)) {
      res.status(403).json({
        error: `Only an authorized FIXBYTE INDIA Owner Google account can reset 2FA.`,
      });
      return;
    }

    try {
      if (fs.existsSync(OWN_VAULT_PATH)) {
        fs.unlinkSync(OWN_VAULT_PATH);
      }
      lastUsedTotpStep = -1;
      activeOwnChallenges.clear();
      pendingOwnSetups.clear();
      res.json({ reset: true, email: verified.email });
    } catch {
      res.status(500).json({ error: 'Could not reset Owner 2FA vault. Please try again.' });
    }
  });

  // =========================================================================
  // CUSTOMER EMAIL/PASSWORD AUTH FALLBACK (used automatically when Firebase Email/Password provider is disabled)
  // =========================================================================
  app.post('/api/customer-auth/register', apiRateLimiter(15), (req: Request, res: Response) => {
    const body = req.body as { displayName?: unknown; email?: unknown; password?: unknown };
    const displayName = typeof body?.displayName === 'string' ? body.displayName.trim().slice(0, 80) : '';
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (displayName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const accounts = loadCustomerAccounts();
    if (accounts.some((acc) => acc.email === email)) {
      res.status(409).json({
        error: 'An account with this email already exists. Switch to Email Login to sign in.',
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashOwnerPassword(password, salt);
    const created: StoredCustomerAccount = {
      uid: `cust_${crypto.randomBytes(10).toString('hex')}`,
      email,
      displayName,
      passwordSalt: salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    accounts.push(created);
    saveCustomerAccounts(accounts);

    const user = {
      uid: created.uid,
      email: created.email,
      displayName: created.displayName,
      provider: 'local_email' as const,
    };
    const token = signCustomerToken(user);
    res.status(201).json({ token, user });
  });

  app.post('/api/customer-auth/login', apiRateLimiter(20), (req: Request, res: Response) => {
    const body = req.body as { email?: unknown; password?: unknown };
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Please enter your email address and password.' });
      return;
    }

    const accounts = loadCustomerAccounts();
    const match = accounts.find((acc) => acc.email === email);
    if (!match) {
      res.status(401).json({
        error: 'No customer account found for this email. Click Register to create one or use Continue with Google.',
      });
      return;
    }

    const candidateHash = hashOwnerPassword(password, match.passwordSalt);
    if (!constantTimeStringEqual(candidateHash, match.passwordHash)) {
      res.status(401).json({ error: 'Incorrect password. Please try again.' });
      return;
    }

    const user = {
      uid: match.uid,
      email: match.email,
      displayName: match.displayName,
      provider: 'local_email' as const,
    };
    const token = signCustomerToken(user);
    res.json({ token, user });
  });

  app.get('/api/customer-auth/me', (req: Request, res: Response) => {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const check = verifyCustomerToken(token);
    if (!check.valid || !check.user) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, user: check.user });
  });

  app.post('/api/customer-auth/logout', (req: Request, res: Response) => {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) revokedCustomerTokens.add(token);
    res.json({ loggedOut: true });
  });

  app.delete('/api/customer-auth/me', (req: Request, res: Response) => {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const check = verifyCustomerToken(token);
    if (!check.valid || !check.user) {
      res.status(401).json({ error: 'Invalid customer session.' });
      return;
    }
    const accounts = loadCustomerAccounts().filter((acc) => acc.uid !== check.user!.uid);
    saveCustomerAccounts(accounts);
    revokedCustomerTokens.add(token);
    res.json({ deleted: true });
  });

  // Public Maya AI provider availability (NEVER exposes API keys)
  app.get('/api/maya/config', (_req, res) => {
    const openaiConfigured = Boolean(getOpenAiApiKey());
    const geminiConfigured = Boolean(getGeminiApiKey());
    res.json({
      openaiConfigured,
      geminiConfigured,
      activeProvider: openaiConfigured ? 'openai' : geminiConfigured ? 'gemini' : 'unconfigured',
      defaultOpenAiModel: process.env.OPENAI_DEFAULT_MODEL?.trim() || 'gpt-4o-mini',
      supportedOpenAiModels: SUPPORTED_OPENAI_MODELS,
      supportedGeminiModels: SUPPORTED_GEMINI_MODELS,
    });
  });

  // Public official payment configuration (UPI QR + UPI Number + Bikaner Cash)
  app.get('/api/payments/config', (_req, res) => {
    res.json({
      upiId: '8000540156@YBL',
      upiNumber: '8000540156',
      cashEligibleCity: 'Bikaner',
      cashEligiblePincodePrefix: '334',
      currency: 'INR',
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
        provider?: 'auto' | 'openai' | 'gemini';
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
        code: 'RATE_LIMIT',
        error: `Daily Maya AI usage limit (${dailyLimit} messages/day) reached. Please create a support ticket or reach FIXBYTE INDIA on WhatsApp at 7357204736.`,
      });
      return;
    }

    const openaiKey = getOpenAiApiKey();
    const geminiClient = getGeminiClient();
    const preferredProvider = body?.mayaConfig?.provider ?? 'auto';

    if (!openaiKey && !geminiClient) {
      res.status(503).json({
        code: 'AI_KEY_MISSING',
        error:
          'Maya AI server key is not configured yet. Please add GEMINI_API_KEY or OPENAI_API_KEY in AI Studio Settings > Secrets. Meanwhile, matching official FIXBYTE FAQs are shown below.',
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

    const requestedOpenAiModel =
      typeof body?.mayaConfig?.model === 'string' &&
      (SUPPORTED_OPENAI_MODELS as readonly string[]).includes(body.mayaConfig.model)
        ? body.mayaConfig.model
        : process.env.OPENAI_DEFAULT_MODEL?.trim() || 'gpt-4o-mini';

    const runOpenAi = async (): Promise<{ reply: string; provider: 'openai'; model: string }> => {
      if (!openaiKey) throw new Error('OpenAI key unavailable');
      const reply = await withOneTransientRetry(() =>
        callOpenAiChat({
          apiKey: openaiKey,
          model: requestedOpenAiModel,
          systemPrompt: systemInstruction,
          messages: safeHistory,
          userMessage: message,
        }),
      );
      return { reply, provider: 'openai', model: requestedOpenAiModel };
    };

    const runGemini = async (): Promise<{ reply: string; provider: 'gemini'; model: string }> => {
      if (!geminiClient) throw new Error('Gemini key unavailable');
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

      const reply = await withOneTransientRetry(async () => {
        const response = await geminiClient.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: conversationPrompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        const text = response.text?.trim();
        if (!text) throw new Error('Gemini returned an empty response.');
        return text;
      });
      return { reply, provider: 'gemini', model: 'gemini-4-hydrogen' };
    };

    // Determine ordered execution chain with automatic failover
    const providersToTry: ('openai' | 'gemini')[] = [];
    if (preferredProvider === 'openai') {
      if (openaiKey) providersToTry.push('openai');
      if (geminiClient) providersToTry.push('gemini');
    } else {
      // 'auto' or 'gemini': prefer Gemini first when available, fail over seamlessly to OpenAI
      if (geminiClient) providersToTry.push('gemini');
      if (openaiKey) providersToTry.push('openai');
    }

    let lastError: unknown = null;
    for (const provider of providersToTry) {
      try {
        const result = provider === 'openai' ? await runOpenAi() : await runGemini();
        res.json({
          reply: result.reply,
          provider: result.provider,
          model: result.model,
          usageToday: quota.used,
          dailyLimit,
        });
        return;
      } catch (err) {
        console.error(`Maya AI (${provider}) failed, checking failover:`, err);
        lastError = err;
      }
    }

    const errMsg = lastError instanceof Error ? lastError.message : String(lastError ?? '');
    const errCode = (lastError as { code?: string })?.code;
    const status = (lastError as { status?: number })?.status;
    if (
      status === 401 ||
      errMsg.includes('API_KEY_INVALID') ||
      errMsg.includes('Incorrect API key')
    ) {
      res.status(502).json({
        code: 'AI_UPSTREAM_ERROR',
        error:
          'AI API key authentication failed on the server. Please verify GEMINI_API_KEY or OPENAI_API_KEY in Settings > Secrets.',
      });
      return;
    }
    if (
      errCode === 'insufficient_quota' ||
      errMsg.toLowerCase().includes('exceeded your current quota')
    ) {
      res.status(502).json({
        code: 'AI_QUOTA_EXCEEDED',
        error:
          'Live OpenAI API quota is exhausted on OPENAI_API_KEY. Add OpenAI billing credits or set GEMINI_API_KEY in Settings > Secrets for live AI replies.',
      });
      return;
    }
    if (status === 429 || errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('Rate limit')) {
      res.status(429).json({
        code: 'RATE_LIMIT',
        error:
          'Maya live AI is temporarily rate-limited by the upstream provider. Please retry shortly or WhatsApp 7357204736.',
      });
      return;
    }
    res.status(502).json({
      code: 'AI_UPSTREAM_ERROR',
      error:
        'Unable to reach live Maya AI right now. Review the verified FIXBYTE answer below, create a support ticket, or WhatsApp 7357204736.',
    });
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

    const attempts: ('openai' | 'gemini')[] = [];
    if (openaiKey) attempts.push('openai');
    if (geminiClient) attempts.push('gemini');

    for (const provider of attempts) {
      try {
        let rawText = '';
        if (provider === 'openai' && openaiKey) {
          rawText = await withOneTransientRetry(() =>
            callOpenAiChat({
              apiKey: openaiKey,
              model: process.env.OPENAI_DEFAULT_MODEL?.trim() || 'gpt-4o-mini',
              systemPrompt: `You are FIXBYTE INDIA's senior solutions architect. ${schemaPrompt}`,
              messages: [],
              userMessage: `Business requirement (${targetTrack}): ${businessIdea}`,
              maxTokens: 350,
              jsonMode: true,
            }),
          );
        } else if (provider === 'gemini' && geminiClient) {
          rawText = await withOneTransientRetry(async () => {
            const response = await geminiClient.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: `Business requirement (${targetTrack}): ${businessIdea}`,
              config: {
                systemInstruction: `You are FIXBYTE INDIA's senior solutions architect. ${schemaPrompt}`,
                responseMimeType: 'application/json',
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            });
            return response.text?.trim() || '';
          });
        }

        const parsed = JSON.parse(rawText);
        res.json({
          recommendation: parsed,
          provider,
        });
        return;
      } catch (err) {
        console.error(`AI Scope Recommender (${provider}) failed:`, err);
      }
    }

    res.status(502).json({
      error:
        'Could not generate an AI scope recommendation right now. Please select options manually or verify your server AI key in Settings > Secrets.',
    });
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
