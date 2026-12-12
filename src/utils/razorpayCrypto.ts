import crypto from 'node:crypto';

export type RazorpayMode = 'test' | 'live' | 'unconfigured';

/**
 * Detects whether a Razorpay Key ID belongs to Test mode or Live mode.
 */
export function detectRazorpayMode(keyId?: string): RazorpayMode {
  const trimmed = (keyId ?? '').trim();
  if (trimmed.startsWith('rzp_test_')) return 'test';
  if (trimmed.startsWith('rzp_live_')) return 'live';
  return 'unconfigured';
}

/**
 * Computes expected Razorpay checkout HMAC-SHA256 signature for server-side verification.
 */
export function computeRazorpayPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  keySecret: string,
): string {
  return crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
}

/**
 * Constant-time verification of Razorpay Checkout payment signature.
 */
export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  keySecret: string;
}): boolean {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, keySecret } = params;
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !keySecret) {
    return false;
  }
  const expected = computeRazorpayPaymentSignature(
    razorpayOrderId,
    razorpayPaymentId,
    keySecret,
  );
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(razorpaySignature.trim(), 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Constant-time verification of Razorpay Webhook x-razorpay-signature header against raw body.
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: string | Buffer;
  signatureHeader: string;
  webhookSecret: string;
}): boolean {
  const { rawBody, signatureHeader, webhookSecret } = params;
  if (!rawBody || !signatureHeader || !webhookSecret) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(signatureHeader.trim(), 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}
