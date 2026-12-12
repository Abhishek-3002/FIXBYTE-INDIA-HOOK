import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { calculateQuotation, formatINR } from './pricing.ts';
import {
  normalizeIndianMobile,
  isValidIndianMobile,
  validateBookingInput,
  validatePaymentReference,
  validateSupportTicket,
} from './validation.ts';
import { buildQuotationWhatsAppUrl } from './whatsapp.ts';
import {
  computeRazorpayPaymentSignature,
  detectRazorpayMode,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from './razorpayCrypto.ts';
import { buildUpiPaymentUri } from './upiQr.ts';
import { DEFAULT_COUPONS, SERVICES_CATALOG, STANDARD_FUNCTIONS } from '../data/catalog.ts';
import {
  DEFAULT_WEBSITE_FEATURES,
  DEFAULT_WEBSITE_PACKAGES,
  WEBSITE_TYPES,
  calculateWebsiteEstimate,
} from '../data/websitePackages.ts';

const fnIds = (count: number) => STANDARD_FUNCTIONS.slice(0, count).map((f) => f.id);

test('All 9 FIXBYTE INDIA business services exist in catalog', () => {
  assert.equal(SERVICES_CATALOG.length, 9);
  const names = SERVICES_CATALOG.map((s) => s.name);
  assert.ok(names.includes('Business Website Development'));
  assert.ok(names.includes('Android App Development'));
  assert.ok(names.includes('Software Development'));
  assert.ok(names.includes('Logo Design'));
  assert.ok(names.includes('Graphic Design'));
  assert.ok(names.includes('Social Media Creatives'));
  assert.ok(names.includes('Billing and Business Software Setup'));
  assert.ok(names.includes('Video Editing'));
  assert.ok(names.includes('Photo Editing'));
});

test('Software base ₹5,000 and Android base ₹4,000 include 5 functions; 8 functions adds ₹1,500', () => {
  const soft8 = calculateQuotation('business_software', fnIds(8));
  assert.equal(soft8.basePrice, 5000);
  assert.equal(soft8.extraFunctionsCount, 3);
  assert.equal(soft8.extraFunctionsTotal, 1500);
  assert.equal(soft8.estimatedTotal, 6500);

  const android8 = calculateQuotation('android_app', fnIds(8));
  assert.equal(android8.basePrice, 4000);
  assert.equal(android8.extraFunctionsCount, 3);
  assert.equal(android8.extraFunctionsTotal, 1500);
  assert.equal(android8.estimatedTotal, 5500);
});

test('Website Development Packages (₹1,499 / ₹2,999 / ₹5,999 / ₹9,999+) stay strictly separate from Software 5-function pricing', () => {
  assert.equal(DEFAULT_WEBSITE_PACKAGES.length, 4);
  assert.equal(WEBSITE_TYPES.length, 9);
  assert.equal(DEFAULT_WEBSITE_FEATURES.length, 20);

  const basic = calculateWebsiteEstimate({
    packageId: 'basic',
    websiteType: 'Business',
    pageCount: 3,
    selectedFeatureIds: ['home_page', 'about_us', 'contact_us', 'whatsapp_button', 'contact_form'],
  });
  assert.equal(basic.packageBasePrice, 1499);
  assert.equal(basic.extraPagesTotal, 0);
  assert.equal(basic.paidAddonsTotal, 0);
  assert.equal(basic.estimatedTotal, 1499);
  assert.equal(basic.requiresFinalQuote, false);

  // Basic + 2 extra pages (₹600) + Booking System (₹1,500) + Hosting (separate quote, ₹0 added silently)
  const basicCustom = calculateWebsiteEstimate({
    packageId: 'basic',
    websiteType: 'Medical',
    pageCount: 5,
    selectedFeatureIds: [
      'home_page',
      'about_us',
      'contact_us',
      'whatsapp_button',
      'booking_system',
      'hosting',
    ],
  });
  assert.equal(basicCustom.extraPagesCount, 2);
  assert.equal(basicCustom.extraPagesTotal, 600);
  assert.equal(basicCustom.paidAddonsTotal, 1500);
  assert.equal(basicCustom.estimatedTotal, 3599);
  assert.equal(basicCustom.separateQuoteFeatures.length, 1);
  assert.equal(basicCustom.requiresFinalQuote, true);

  // Professional ₹2,999 includes SEO Setup & Google Maps without double-charging
  const pro = calculateWebsiteEstimate({
    packageId: 'professional',
    websiteType: 'Restaurant',
    pageCount: 6,
    selectedFeatureIds: ['home_page', 'seo_setup', 'google_maps', 'gallery'],
  });
  assert.equal(pro.packageBasePrice, 2999);
  assert.equal(pro.paidAddonsTotal, 0);
  assert.equal(pro.estimatedTotal, 2999);

  // Premium ₹5,999 & Advanced Custom ₹9,999+
  const premium = calculateWebsiteEstimate({
    packageId: 'premium',
    websiteType: 'E-commerce',
    pageCount: 10,
    selectedFeatureIds: ['home_page', 'product_catalogue', 'admin_dashboard', 'online_payments'],
  });
  assert.equal(premium.packageBasePrice, 5999);
  assert.equal(premium.paidAddonsTotal, 1800);
  assert.equal(premium.estimatedTotal, 7799);

  const advanced = calculateWebsiteEstimate({
    packageId: 'advanced',
    websiteType: 'Distributor',
    pageCount: 15,
    selectedFeatureIds: ['home_page', 'product_ordering', 'customer_login'],
  });
  assert.equal(advanced.packageBasePrice, 9999);
  assert.equal(advanced.estimatedTotal, 9999);
  assert.equal(advanced.requiresFinalQuote, true);
});

test('Admin-edited pricing config and coupon discount apply dynamically', () => {
  const customEstimate = calculateQuotation('android_app', fnIds(7), [], {
    pricingConfig: {
      softwareBasePrice: 6000,
      androidBasePrice: 4500,
      includedFunctionsLimit: 5,
      extraFunctionPrice: 600,
    },
    coupon: DEFAULT_COUPONS[0], // FIXBYTE10: 10% up to ₹1,000
  });
  // Base 4500 + (2 * 600 = 1200) = 5700 subtotal; 10% = 570 discount -> 5130
  assert.equal(customEstimate.subtotal, 5700);
  assert.equal(customEstimate.discountAmount, 570);
  assert.equal(customEstimate.estimatedTotal, 5130);
});

test('Razorpay payment signature verification accepts valid HMAC-SHA256 and rejects tampered signatures', () => {
  const secret = 'test_secret_key_for_unit_test';
  const orderId = 'order_Q1234567890';
  const paymentId = 'pay_Q0987654321';
  const validSig = computeRazorpayPaymentSignature(orderId, paymentId, secret);

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: validSig,
      keySecret: secret,
    }),
    true,
  );

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: validSig.replace(/.$/, validSig.endsWith('a') ? 'b' : 'a'),
      keySecret: secret,
    }),
    false,
  );
});

test('Razorpay webhook signature verification and test/live mode detection work accurately', () => {
  const webhookSecret = 'whsec_test_12345';
  const payload = JSON.stringify({ event: 'payment.captured', id: 'evt_1' });
  const sig = crypto.createHmac('sha256', webhookSecret).update(payload).digest('hex');

  assert.equal(
    verifyRazorpayWebhookSignature({
      rawBody: payload,
      signatureHeader: sig,
      webhookSecret,
    }),
    true,
  );
  assert.equal(
    verifyRazorpayWebhookSignature({
      rawBody: payload,
      signatureHeader: '0'.repeat(64),
      webhookSecret,
    }),
    false,
  );

  assert.equal(detectRazorpayMode('rzp_test_abc123'), 'test');
  assert.equal(detectRazorpayMode('rzp_live_xyz999'), 'live');
  assert.equal(detectRazorpayMode(''), 'unconfigured');
});

test('UPI QR payment URI encodes official FIXBYTE INDIA UPI ID 8000540156@YBL, INR, and order code', () => {
  const uri = buildUpiPaymentUri({ amountInr: 5500, orderCode: 'FB-2612-8811' });
  assert.ok(uri.startsWith('upi://pay?'));
  assert.ok(uri.includes('pa=8000540156%40YBL'));
  assert.ok(uri.includes('am=5500'));
  assert.ok(uri.includes('cu=INR'));
  assert.ok(uri.includes('tr=FB-2612-8811'));
});

test('formatINR, mobile validation, booking validation, and WhatsApp URL work cleanly', () => {
  assert.equal(formatINR(5000), '₹5,000');
  assert.equal(normalizeIndianMobile('+91 73572-04736'), '7357204736');
  assert.equal(isValidIndianMobile('8000540156'), true);
  assert.equal(isValidIndianMobile('1234567890'), false);

  const booking = validateBookingInput(
    {
      serviceId: 'android_app',
      projectName: 'Shree Kirana Customer App',
      requirements: 'Need an Android app for local grocery orders, customer profiles, and order tracking.',
      selectedFunctions: fnIds(6),
      customerName: 'Rajesh Sharma',
      mobile: '+91 9876543210',
      paymentMethod: 'razorpay',
    },
    true,
  );
  assert.equal(booking.valid, true);
  assert.equal(validatePaymentReference('UTR123456789').valid, true);
  assert.equal(validatePaymentReference('12').valid, false);
  assert.equal(
    validateSupportTicket({
      customerName: 'Neha Verma',
      mobile: '9829012345',
      subject: 'GST Billing Setup',
      message: 'Need thermal printer invoice setup for our retail shop.',
    }).valid,
    true,
  );

  const q = calculateQuotation('business_software', fnIds(8));
  const wa = buildQuotationWhatsAppUrl({ quotation: q, projectName: 'Apex Retail ERP' });
  assert.ok(wa.startsWith('https://wa.me/917357204736?text='));
});
