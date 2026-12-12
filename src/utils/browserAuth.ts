import QRCode from 'qrcode';
import { OWNER_ADMIN_EMAIL } from '../data/catalog.ts';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const BROWSER_CUSTOMERS_KEY = 'fixbyte_browser_customers_v1';
const BROWSER_CUSTOMER_SESSION_KEY = 'fixbyte_browser_customer_session_v1';
const BROWSER_OWN_VAULT_KEY = 'fixbyte_browser_own_vault_v1';
const BROWSER_OWN_SESSION_KEY = 'fixbyte_browser_own_session_v1';

export const ALLOWED_OWNER_EMAILS = [
  'hiddenvirus3002@gmail.com',
  'fixbytesupports@gmail.com',
  'tharthreadteam@gmail.com',
] as const;

export interface BrowserCustomerUser {
  uid: string;
  email: string;
  displayName: string;
  provider: 'local_email';
}

interface StoredBrowserCustomer {
  uid: string;
  email: string;
  displayName: string;
  saltHex: string;
  hashHex: string;
  createdAt: string;
}

interface StoredBrowserOwnVault {
  email: string;
  saltHex: string;
  hashHex: string;
  totpSecret: string;
  configuredAt: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function randomHex(byteLength = 16): string {
  const arr = new Uint8Array(byteLength);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export function browserBase32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i += 1) {
    value = (value << 8) | bytes[i]!;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function browserBase32Decode(input: string): Uint8Array {
  const cleaned = input.toUpperCase().replace(/[\s\-=]+/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < cleaned.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]!);
    if (idx === -1) throw new Error('Invalid Base32 character in TOTP secret.');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export function browserGenerateBase32Secret(byteLength = 20): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return browserBase32Encode(bytes);
}

export function browserBuildGoogleAuthUri(secretBase32: string, email: string): string {
  const issuer = 'FIXBYTE INDIA';
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(email.trim().toLowerCase())}`;
  const cleanSecret = secretBase32.toUpperCase().replace(/[\s\-=]+/g, '');
  return `otpauth://totp/${label}?secret=${cleanSecret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export async function browserGenerateTotpCode(
  secretBase32: string,
  timestampMs: number = Date.now(),
  stepSeconds = 30,
  digits = 6,
): Promise<string> {
  const keyBytes = browserBase32Decode(secretBase32);
  const counter = Math.floor(timestampMs / 1000 / stepSeconds);
  const counterBuf = new ArrayBuffer(8);
  const view = new DataView(counterBuf);
  view.setUint32(0, Math.floor(counter / 0x100000000), false);
  view.setUint32(4, counter >>> 0, false);

  const rawKey = new Uint8Array(keyBytes).buffer as ArrayBuffer;
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    rawKey,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, counterBuf));
  const offset = sig[sig.length - 1]! & 0x0f;
  const binary =
    ((sig[offset]! & 0x7f) << 24) |
    ((sig[offset + 1]! & 0xff) << 16) |
    ((sig[offset + 2]! & 0xff) << 8) |
    (sig[offset + 3]! & 0xff);

  return String(binary % 10 ** digits).padStart(digits, '0');
}

export async function browserVerifyTotpCode(
  secretBase32: string,
  submittedCode: string,
  timestampMs: number = Date.now(),
  windowSteps = 1,
  stepSeconds = 30,
): Promise<boolean> {
  const cleaned = submittedCode.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleaned)) return false;
  const currentStep = Math.floor(timestampMs / 1000 / stepSeconds);
  for (let delta = -windowSteps; delta <= windowSteps; delta += 1) {
    const stepMs = (currentStep + delta) * stepSeconds * 1000;
    const expected = await browserGenerateTotpCode(secretBase32, stepMs, stepSeconds, 6);
    if (expected === cleaned) return true;
  }
  return false;
}

async function hashPasswordWebCrypto(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltHex),
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

// ---------- Static-Host Customer Email/Password Fallback ----------
function readBrowserCustomers(): StoredBrowserCustomer[] {
  try {
    const raw = window.localStorage.getItem(BROWSER_CUSTOMERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredBrowserCustomer[]) : [];
  } catch {
    return [];
  }
}

function writeBrowserCustomers(list: StoredBrowserCustomer[]): void {
  window.localStorage.setItem(BROWSER_CUSTOMERS_KEY, JSON.stringify(list));
}

export async function browserRegisterCustomer(params: {
  displayName: string;
  email: string;
  password: string;
}): Promise<{ token: string; user: BrowserCustomerUser }> {
  const displayName = params.displayName.trim().slice(0, 80);
  const email = params.email.trim().toLowerCase();
  if (displayName.length < 2) throw new Error('Please enter your full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (params.password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const list = readBrowserCustomers();
  if (list.some((acc) => acc.email === email)) {
    throw new Error('An account with this email already exists. Switch to Email Login to sign in.');
  }

  const saltHex = randomHex(16);
  const hashHex = await hashPasswordWebCrypto(params.password, saltHex);
  const record: StoredBrowserCustomer = {
    uid: `bcust_${randomHex(10)}`,
    email,
    displayName,
    saltHex,
    hashHex,
    createdAt: new Date().toISOString(),
  };
  list.push(record);
  writeBrowserCustomers(list);

  const user: BrowserCustomerUser = {
    uid: record.uid,
    email: record.email,
    displayName: record.displayName,
    provider: 'local_email',
  };
  const token = `browser_cust_${randomHex(16)}`;
  window.localStorage.setItem(BROWSER_CUSTOMER_SESSION_KEY, JSON.stringify({ token, user }));
  return { token, user };
}

export async function browserLoginCustomer(params: {
  email: string;
  password: string;
}): Promise<{ token: string; user: BrowserCustomerUser }> {
  const email = params.email.trim().toLowerCase();
  const list = readBrowserCustomers();
  const match = list.find((acc) => acc.email === email);
  if (!match) {
    throw new Error(
      'No customer account found for this email. Click Register to create one or use Continue with Google.',
    );
  }
  const candidateHash = await hashPasswordWebCrypto(params.password, match.saltHex);
  if (candidateHash !== match.hashHex) {
    throw new Error('Incorrect password. Please try again.');
  }

  const user: BrowserCustomerUser = {
    uid: match.uid,
    email: match.email,
    displayName: match.displayName,
    provider: 'local_email',
  };
  const token = `browser_cust_${randomHex(16)}`;
  window.localStorage.setItem(BROWSER_CUSTOMER_SESSION_KEY, JSON.stringify({ token, user }));
  return { token, user };
}

export function browserRestoreCustomerSession(token: string): BrowserCustomerUser | null {
  if (!token.startsWith('browser_cust_')) return null;
  try {
    const raw = window.localStorage.getItem(BROWSER_CUSTOMER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string; user?: BrowserCustomerUser };
    if (parsed.token === token && parsed.user?.uid && parsed.user?.email) {
      return parsed.user;
    }
    return null;
  } catch {
    return null;
  }
}

export function browserLogoutCustomer(): void {
  window.localStorage.removeItem(BROWSER_CUSTOMER_SESSION_KEY);
}

export function browserDeleteCustomer(uid: string): void {
  const next = readBrowserCustomers().filter((acc) => acc.uid !== uid);
  writeBrowserCustomers(next);
  window.localStorage.removeItem(BROWSER_CUSTOMER_SESSION_KEY);
}

// ---------- Static-Host Owner /own 2FA Fallback ----------
let pendingBrowserOwnSetup: {
  pendingToken: string;
  email: string;
  saltHex: string;
  hashHex: string;
  totpSecret: string;
} | null = null;

let activeBrowserOwnChallenge: {
  challengeToken: string;
  email: string;
} | null = null;

function readBrowserOwnVault(): StoredBrowserOwnVault | null {
  try {
    const raw = window.localStorage.getItem(BROWSER_OWN_VAULT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredBrowserOwnVault>;
    if (
      parsed.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase() &&
      typeof parsed.saltHex === 'string' &&
      typeof parsed.hashHex === 'string' &&
      typeof parsed.totpSecret === 'string'
    ) {
      return parsed as StoredBrowserOwnVault;
    }
    return null;
  } catch {
    return null;
  }
}

export function browserGetOwnStatus() {
  const vault = readBrowserOwnVault();
  return {
    ownerEmail: OWNER_ADMIN_EMAIL,
    isConfigured: Boolean(vault),
    envLocked: false,
    requiresTotpSetup: !vault,
  };
}

export async function browserInitOwnSetup(email: string, password: string) {
  if (email.trim().toLowerCase() !== OWNER_ADMIN_EMAIL.toLowerCase()) {
    throw new Error(`Access restricted exclusively to ${OWNER_ADMIN_EMAIL}.`);
  }
  if (password.length < 8) {
    throw new Error('Owner password must be at least 8 characters long.');
  }
  const saltHex = randomHex(16);
  const hashHex = await hashPasswordWebCrypto(password, saltHex);
  const totpSecret = browserGenerateBase32Secret(20);
  const otpauthUri = browserBuildGoogleAuthUri(totpSecret, OWNER_ADMIN_EMAIL);
  const qrDataUrl = await QRCode.toDataURL(otpauthUri, { width: 240, margin: 1 });
  const pendingToken = `bsetup_${randomHex(16)}`;
  pendingBrowserOwnSetup = {
    pendingToken,
    email: OWNER_ADMIN_EMAIL,
    saltHex,
    hashHex,
    totpSecret,
  };
  return { pendingToken, qrDataUrl, manualSecret: totpSecret, otpauthUri };
}

export async function browserConfirmOwnSetup(pendingToken: string, totpCode: string) {
  if (!pendingBrowserOwnSetup || pendingBrowserOwnSetup.pendingToken !== pendingToken) {
    throw new Error('Setup session expired. Please restart owner password & QR setup.');
  }
  const valid = await browserVerifyTotpCode(pendingBrowserOwnSetup.totpSecret, totpCode);
  if (!valid) {
    throw new Error('Invalid 6-digit Google Authenticator code. Check device clock and try again.');
  }
  const vault: StoredBrowserOwnVault = {
    email: OWNER_ADMIN_EMAIL,
    saltHex: pendingBrowserOwnSetup.saltHex,
    hashHex: pendingBrowserOwnSetup.hashHex,
    totpSecret: pendingBrowserOwnSetup.totpSecret,
    configuredAt: new Date().toISOString(),
  };
  window.localStorage.setItem(BROWSER_OWN_VAULT_KEY, JSON.stringify(vault));
  pendingBrowserOwnSetup = null;
  const adminToken = issueBrowserOwnToken(OWNER_ADMIN_EMAIL);
  return { adminToken, email: OWNER_ADMIN_EMAIL };
}

export async function browserLoginOwnStep1(email: string, password: string) {
  const vault = readBrowserOwnVault();
  if (!vault) throw new Error('Owner 2-step verification has not been set up yet.');
  if (email.trim().toLowerCase() !== OWNER_ADMIN_EMAIL.toLowerCase()) {
    throw new Error(`Unauthorized email. Only ${OWNER_ADMIN_EMAIL} is permitted.`);
  }
  const candidateHash = await hashPasswordWebCrypto(password, vault.saltHex);
  if (candidateHash !== vault.hashHex) {
    throw new Error('Incorrect owner email password.');
  }
  const challengeToken = `bchal_${randomHex(16)}`;
  activeBrowserOwnChallenge = { challengeToken, email: OWNER_ADMIN_EMAIL };
  return { challengeToken };
}

export async function browserLoginOwnStep2(challengeToken: string, totpCode: string) {
  const vault = readBrowserOwnVault();
  if (!vault || !activeBrowserOwnChallenge || activeBrowserOwnChallenge.challengeToken !== challengeToken) {
    throw new Error('Step 1 challenge expired. Please re-enter your email and password.');
  }
  const valid = await browserVerifyTotpCode(vault.totpSecret, totpCode);
  if (!valid) {
    throw new Error('Invalid Google Authenticator 6-digit code.');
  }
  const email = activeBrowserOwnChallenge.email;
  activeBrowserOwnChallenge = null;
  const adminToken = issueBrowserOwnToken(email);
  return { adminToken, email };
}

export function browserLoginOwnViaVerifiedGoogle(email: string) {
  const normalized = email.trim().toLowerCase();
  if (!(ALLOWED_OWNER_EMAILS as readonly string[]).includes(normalized)) {
    throw new Error(`Account ${normalized} is not an authorized FIXBYTE INDIA Owner account.`);
  }
  const vault = readBrowserOwnVault();
  if (!vault) {
    const adminToken = issueBrowserOwnToken(normalized);
    return { authenticated: true as const, adminToken, email: normalized };
  }
  const challengeToken = `bchal_${randomHex(16)}`;
  activeBrowserOwnChallenge = { challengeToken, email: normalized };
  return { authenticated: false as const, requiresTotp: true as const, challengeToken, email: normalized };
}

export function browserResetOwnVault(): void {
  window.localStorage.removeItem(BROWSER_OWN_VAULT_KEY);
  window.sessionStorage.removeItem(BROWSER_OWN_SESSION_KEY);
  pendingBrowserOwnSetup = null;
  activeBrowserOwnChallenge = null;
}

function issueBrowserOwnToken(email: string): string {
  const token = `browser_own_${randomHex(18)}`;
  window.sessionStorage.setItem(
    BROWSER_OWN_SESSION_KEY,
    JSON.stringify({ token, email, exp: Date.now() + 2 * 3600_000 }),
  );
  return token;
}

export function browserRestoreOwnSession(token: string): { email: string } | null {
  if (!token.startsWith('browser_own_')) return null;
  try {
    const raw = window.sessionStorage.getItem(BROWSER_OWN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string; email?: string; exp?: number };
    if (
      parsed.token === token &&
      parsed.email &&
      typeof parsed.exp === 'number' &&
      Date.now() < parsed.exp
    ) {
      return { email: parsed.email };
    }
    return null;
  } catch {
    return null;
  }
}

export function browserClearOwnSession(): void {
  window.sessionStorage.removeItem(BROWSER_OWN_SESSION_KEY);
}
