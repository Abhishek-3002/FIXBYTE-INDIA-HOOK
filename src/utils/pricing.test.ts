import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateQuotation, formatINR } from './pricing.ts';
import {
  checkBikanerCashEligibility,
  isValidIndianMobile,
  isValidIndianPincode,
  normalizeIndianMobile,
  validateBookingInput,
  validatePaymentReference,
  validateSupportTicket,
} from './validation.ts';
import { buildQuotationWhatsAppUrl } from './whatsapp.ts';
import { buildUpiPaymentUri } from './upiQr.ts';
import {
  BRAND_CONTACT,
  DEFAULT_COUPONS,
  DEFAULT_PORTFOLIO_ITEMS,
  SERVICES_CATALOG,
  STANDARD_FUNCTIONS,
} from '../data/catalog.ts';
import { DEMO_REVIEWS } from '../data/demoData.ts';
import {
  DEFAULT_WEBSITE_FEATURES,
  DEFAULT_WEBSITE_PACKAGES,
  WEBSITE_TYPES,
  calculateWebsiteEstimate,
} from '../data/websitePackages.ts';

const fnIds = (count: number) => STANDARD_FUNCTIONS.slice(0, count).map((f) => f.id);

test('All core and expanded FIXBYTE INDIA business services exist in catalog', () => {
  assert.equal(SERVICES_CATALOG.length, 13);
  const names = SERVICES_CATALOG.map((s) => s.name);
  assert.ok(names.includes('Business Website Development'));
  assert.ok(names.includes('E-commerce Websites'));
  assert.ok(names.includes('Android App Development'));
  assert.ok(names.includes('Software Development'));
  assert.ok(names.includes('CRM Software'));
  assert.ok(names.includes('Hotel Website and Management Software'));
  assert.ok(names.includes('Logo Design'));
  assert.ok(names.includes('Graphic Design'));
  assert.ok(names.includes('Social Media Creatives'));
  assert.ok(names.includes('Billing and Business Software Setup'));
  assert.ok(names.includes('Video Editing'));
  assert.ok(names.includes('Photo Editing'));
  assert.ok(names.includes('Business Digital Solutions'));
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

  const pro = calculateWebsiteEstimate({
    packageId: 'professional',
    websiteType: 'Restaurant',
    pageCount: 6,
    selectedFeatureIds: ['home_page', 'seo_setup', 'google_maps', 'gallery'],
  });
  assert.equal(pro.packageBasePrice, 2999);
  assert.equal(pro.paidAddonsTotal, 0);
  assert.equal(pro.estimatedTotal, 2999);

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
    coupon: DEFAULT_COUPONS[0],
  });
  assert.equal(customEstimate.subtotal, 5700);
  assert.equal(customEstimate.discountAmount, 570);
  assert.equal(customEstimate.estimatedTotal, 5130);
});

test('Bikaner cash eligibility strictly allows 334xxx pincodes and blocks non-Bikaner locations', () => {
  assert.equal(isValidIndianPincode('334001'), true);
  assert.equal(isValidIndianPincode('000000'), false);
  assert.equal(isValidIndianPincode('3340'), false);

  const bikanerMain = checkBikanerCashEligibility('Station Road, Bikaner', '334001');
  assert.equal(bikanerMain.eligible, true);
  assert.equal(bikanerMain.hasCompletePincode, true);

  const bikanerSub = checkBikanerCashEligibility('Rani Bazar, Bikaner', '334006');
  assert.equal(bikanerSub.eligible, true);

  const jaipur = checkBikanerCashEligibility('MI Road, Jaipur', '302001');
  assert.equal(jaipur.eligible, false);
  assert.equal(jaipur.hasCompletePincode, true);

  // Even if address mentions Bikaner, a non-334 pincode must block Cash
  const spoofAttempt = checkBikanerCashEligibility('Bikaner Road, Delhi', '110001');
  assert.equal(spoofAttempt.eligible, false);
});

test('Booking validation allows Cash in Bikaner (334001), blocks Cash outside Bikaner, and allows Online UPI everywhere', () => {
  const bikanerCash = validateBookingInput(
    {
      serviceId: 'android_app',
      projectName: 'Bikaner Sweets App',
      requirements: 'Need an Android app for local sweets orders, delivery slots, and tracking.',
      selectedFunctions: fnIds(6),
      customerName: 'Rajesh Sharma',
      mobile: '+91 9876543210',
      address: 'Kote Gate, Bikaner, Rajasthan',
      pincode: '334001',
      paymentMethod: 'cash',
    },
    true,
  );
  assert.equal(bikanerCash.valid, true);
  assert.equal(bikanerCash.normalizedPincode, '334001');

  const jaipurCash = validateBookingInput(
    {
      serviceId: 'android_app',
      projectName: 'Jaipur Mart App',
      requirements: 'Need an Android app for local grocery orders, customer profiles, and tracking.',
      selectedFunctions: fnIds(6),
      customerName: 'Rajesh Sharma',
      mobile: '+91 9876543210',
      address: 'Vaishali Nagar, Jaipur',
      pincode: '302001',
      paymentMethod: 'cash',
    },
    true,
  );
  assert.equal(jaipurCash.valid, false);
  assert.ok(jaipurCash.errors.paymentMethod);

  const jaipurUpi = validateBookingInput(
    {
      serviceId: 'android_app',
      projectName: 'Jaipur Mart App',
      requirements: 'Need an Android app for local grocery orders, customer profiles, and tracking.',
      selectedFunctions: fnIds(6),
      customerName: 'Rajesh Sharma',
      mobile: '+91 9876543210',
      address: 'Vaishali Nagar, Jaipur',
      pincode: '302001',
      paymentMethod: 'upi',
    },
    true,
  );
  assert.equal(jaipurUpi.valid, true);
});

test('UPI QR URI encodes official UPI ID 8000540156@YBL and Home Dashboard starts with zero fake reviews', () => {
  const uri = buildUpiPaymentUri({ amountInr: 5500, orderCode: 'FB-2612-8811' });
  assert.ok(uri.startsWith('upi://pay?'));
  assert.ok(uri.includes('pa=8000540156%40YBL'));
  assert.ok(uri.includes('am=5500'));
  assert.ok(uri.includes('cu=INR'));
  assert.ok(uri.includes('tr=FB-2612-8811'));
  assert.equal(BRAND_CONTACT.upiNumber, '8000540156');

  // Strict honesty: zero fake testimonials by default, CMADD2 uses verified live URL, VTS does not invent an unverified URL, BIZDESK CRM is marked Prototype
  assert.equal(DEMO_REVIEWS.length, 0);
  const cmadd2 = DEFAULT_PORTFOLIO_ITEMS.find((p) => p.id === 'port-cmadd2');
  assert.equal(cmadd2?.liveUrl, 'https://cmadd-2.vercel.app/');
  const vts = DEFAULT_PORTFOLIO_ITEMS.find((p) => p.id === 'port-vts-client');
  assert.equal(vts?.liveUrl, '');
  const bizdesk = DEFAULT_PORTFOLIO_ITEMS.find((p) => p.id === 'port-bizdesk-crm');
  assert.equal(bizdesk?.label, 'Prototype');
  assert.equal(bizdesk?.demoId, 'demo-crm');
});

test('formatINR, mobile validation, payment reference, support ticket, and WhatsApp URL work cleanly', () => {
  assert.equal(formatINR(5000), '₹5,000');
  assert.equal(normalizeIndianMobile('+91 73572-04736'), '7357204736');
  assert.equal(isValidIndianMobile('8000540156'), true);
  assert.equal(isValidIndianMobile('1234567890'), false);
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
