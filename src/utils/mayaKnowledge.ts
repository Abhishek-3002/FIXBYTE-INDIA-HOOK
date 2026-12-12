import { BRAND_CONTACT, PAYMENT_STATUS_META, getStatusLabel } from '../data/catalog.ts';
import type { WebsitePackage } from '../data/websitePackages.ts';
import type { BookingOrder, FaqItem, PricingConfig } from '../types/fixbyte.ts';
import { formatINR } from './pricing.ts';

export interface KnowledgeDeskAnswer {
  title: string;
  body: string;
  matchedFaqs: FaqItem[];
}

export function buildVerifiedKnowledgeAnswer(params: {
  question: string;
  pricingConfig: PricingConfig;
  websitePackages: WebsitePackage[];
  customerOrders: BookingOrder[];
  faqs: FaqItem[];
}): KnowledgeDeskAnswer {
  const q = params.question.trim().toLowerCase();
  const { pricingConfig, websitePackages, customerOrders, faqs } = params;

  const tokens = q.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);
  const matchedFaqs = faqs
    .map((faq) => {
      const hay = `${faq.question} ${faq.answer} ${faq.category}`.toLowerCase();
      const hits = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
      return { faq, hits };
    })
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 3)
    .map((x) => x.faq);

  // 1. Order status lookup
  if (/\b(order|status|track|delivery|fb-|my project)\b/.test(q)) {
    if (customerOrders.length > 0) {
      const lines = customerOrders.slice(0, 4).map((o) => {
        const priceStr =
          o.estimatedTotal > 0
            ? `${formatINR(o.estimatedTotal)}${o.isCustomQuote ? '+' : ''}`
            : 'Custom Quote';
        return `• ${o.orderCode} (${o.projectName} · ${o.serviceName}): ${getStatusLabel(o.projectStatus)} | Payment: ${PAYMENT_STATUS_META[o.paymentStatus].label} (${priceStr})`;
      });
      return {
        title: 'Verified Order Status Lookup',
        body: `Here are the latest verified statuses for your orders:\n${lines.join('\n')}\n\nOpen "My Orders" or your top-right Profile hub for invoices, UPI QR (${BRAND_CONTACT.upiId}), and UTR submission.`,
        matchedFaqs,
      };
    }
    return {
      title: 'Order Tracking Guidance',
      body: `No active orders are currently loaded in this session. Sign in via the top-right "Login / Register" button to view your saved orders, or contact FIXBYTE INDIA on WhatsApp at ${BRAND_CONTACT.primaryPhone}.`,
      matchedFaqs,
    };
  }

  // 2. Website development packages
  if (/\b(website|web|site|1499|1,499|2999|2,999|5999|5,999|9999|9,999|domain|hosting)\b/.test(q)) {
    const pkgLines = websitePackages.map(
      (p) =>
        `• ${p.name}: ${p.id === 'advanced' ? 'Starting ' : ''}${formatINR(p.startingPrice)} (${p.includedPages} pages included, +${formatINR(p.extraPagePrice)}/extra page)`,
    );
    return {
      title: 'Verified Website Development Packages',
      body: `FIXBYTE INDIA Website Development starting packages (separate from software pricing):\n${pkgLines.join('\n')}\n\nNote: Hosting, custom domain, paid plugins, and third-party integrations are quoted separately. Use the Click-to-Customise Website Builder on the Services page for an instant estimate.`,
      matchedFaqs,
    };
  }

  // 3. Payment / UPI / Cash verification
  if (/\b(pay|payment|upi|qr|cash|utr|refund|bikaner|334001|8000540156)\b/.test(q)) {
    return {
      title: 'Verified Payment & Location Rules',
      body: `FIXBYTE INDIA supports 2 payment modes:\n• Online UPI Payment (All India): Scan our official UPI QR Code or pay to UPI ID ${BRAND_CONTACT.upiId} / UPI Number ${BRAND_CONTACT.upiNumber}, then submit your 12-digit UTR in My Projects for verification.\n• Cash Payment (Bikaner Only — 334xxx, e.g., 334001): Available strictly for Bikaner locations. Customers outside Bikaner must pay online via UPI.\n\nAll payment references stay Pending Verification until confirmed by our accounts team. Need help? Call/WhatsApp ${BRAND_CONTACT.primaryPhone}.`,
      matchedFaqs,
    };
  }

  // 4. Software or Android App dynamic pricing calculator
  if (/\b(android|app|software|function|feature|price|cost|quote|estimate|5000|4000)\b/.test(q)) {
    const fnMatch = q.match(/(\d{1,2})\s*(standard\s*)?(function|feature|module)/);
    const requestedFns = fnMatch ? Math.max(1, Math.min(20, Number(fnMatch[1]))) : null;
    const isAndroid = /\b(android|mobile|apk|app)\b/.test(q) && !/\bsoftware\b/.test(q);
    const isSoftware = /\bsoftware\b/.test(q) && !/\bandroid\b/.test(q);

    if (requestedFns !== null) {
      const extra = Math.max(0, requestedFns - pricingConfig.includedFunctionsLimit);
      const extraCost = extra * pricingConfig.extraFunctionPrice;
      const lines: string[] = [];
      if (isAndroid || !isSoftware) {
        lines.push(
          `• Android App (${requestedFns} functions): ${formatINR(pricingConfig.androidBasePrice)} base + ${extra} extra × ${formatINR(pricingConfig.extraFunctionPrice)} = ${formatINR(pricingConfig.androidBasePrice + extraCost)} (indicative estimate)`,
        );
      }
      if (isSoftware || !isAndroid) {
        lines.push(
          `• Business Software (${requestedFns} functions): ${formatINR(pricingConfig.softwareBasePrice)} base + ${extra} extra × ${formatINR(pricingConfig.extraFunctionPrice)} = ${formatINR(pricingConfig.softwareBasePrice + extraCost)} (indicative estimate)`,
        );
      }
      return {
        title: 'Verified Pricing Calculator Estimate',
        body: `${lines.join('\n')}\n\nFirst ${pricingConfig.includedFunctionsLimit} standard functions are included. Complex integrations, payment gateways, SMS/OTP, domain, and cloud hosting are quoted separately.`,
        matchedFaqs,
      };
    }

    return {
      title: 'Verified Service Starting Prices (INR)',
      body: `• Business Website Packages: Basic ${formatINR(websitePackages[0]?.startingPrice ?? 1499)}, Professional ${formatINR(websitePackages[1]?.startingPrice ?? 2999)}, Premium ${formatINR(websitePackages[2]?.startingPrice ?? 5999)}, Advanced Starting ${formatINR(websitePackages[3]?.startingPrice ?? 9999)}\n• Android App Development: Starting ${formatINR(pricingConfig.androidBasePrice)} (first ${pricingConfig.includedFunctionsLimit} functions included, +${formatINR(pricingConfig.extraFunctionPrice)}/extra)\n• Software Development: Starting ${formatINR(pricingConfig.softwareBasePrice)} (first ${pricingConfig.includedFunctionsLimit} functions included, +${formatINR(pricingConfig.extraFunctionPrice)}/extra)\n• Additional Services: Logo/Graphic Design, Social Media Creatives, Billing Software Setup, Video & Photo Editing (Custom Estimate).`,
      matchedFaqs,
    };
  }

  // 5. General / contact / fallback FAQ lookup
  return {
    title: 'FIXBYTE INDIA Verified Help Summary',
    body: `FIXBYTE INDIA builds Business Websites (from ${formatINR(websitePackages[0]?.startingPrice ?? 1499)}), Android Apps (from ${formatINR(pricingConfig.androidBasePrice)}), Business Software (from ${formatINR(pricingConfig.softwareBasePrice)}), and creative/billing solutions.\n\nDirect Support: WhatsApp/Call ${BRAND_CONTACT.primaryPhone} / ${BRAND_CONTACT.alternatePhone} · Email: ${BRAND_CONTACT.email} · Official UPI: ${BRAND_CONTACT.upiId}.`,
    matchedFaqs: matchedFaqs.length > 0 ? matchedFaqs : faqs.slice(0, 2),
  };
}
