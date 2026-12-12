import {
  BRAND_CONTACT,
  PAYMENT_METHOD_DETAILS,
  getAddonById,
  getFunctionById,
} from '../data/catalog.ts';
import type { BookingOrder, PaymentMethod, QuotationBreakdown } from '../types/fixbyte.ts';
import { formatINR } from './pricing.ts';

export function buildGeneralWhatsAppUrl(customMessage?: string): string {
  const text =
    customMessage ??
    'Hello FIXBYTE INDIA, I would like to discuss a software / Android app project.';
  return `https://wa.me/${BRAND_CONTACT.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export function buildQuotationWhatsAppUrl(params: {
  quotation: QuotationBreakdown;
  projectName?: string;
  requirements?: string;
  customerName?: string;
  mobile?: string;
  paymentMethod?: PaymentMethod;
  orderCode?: string;
}): string {
  const {
    quotation,
    projectName,
    requirements,
    customerName,
    mobile,
    paymentMethod,
    orderCode,
  } = params;

  const functionLabels = quotation.selectedFunctionIds
    .map((id) => getFunctionById(id)?.label)
    .filter(Boolean) as string[];

  const addonLabels = quotation.separateQuoteAddonIds
    .map((id) => getAddonById(id)?.label)
    .filter(Boolean) as string[];

  const lines: string[] = [
    'Hello FIXBYTE INDIA,',
    orderCode ? `Order Reference: ${orderCode}` : 'New Project Quotation Enquiry:',
    `Service: ${quotation.serviceName}`,
  ];

  if (projectName?.trim()) {
    lines.push(`Project Name: ${projectName.trim()}`);
  }

  if (!quotation.isCustomQuote) {
    lines.push(`Base Price: ${formatINR(quotation.basePrice)}`);
    lines.push(
      `Selected Functions (${functionLabels.length}): ${
        functionLabels.length > 0 ? functionLabels.join(', ') : 'None selected yet'
      }`,
    );
    if (quotation.extraFunctionsCount > 0) {
      lines.push(
        `Extra Functions (${quotation.extraFunctionsCount} x ₹500): ${formatINR(
          quotation.extraFunctionsTotal,
        )}`,
      );
    }
    lines.push(`Estimated Total: ${formatINR(quotation.estimatedTotal)}`);
  } else {
    lines.push('Pricing: Custom Quotation Requested');
  }

  if (addonLabels.length > 0) {
    lines.push(`Separate Quotation Add-ons: ${addonLabels.join(', ')}`);
  }

  if (paymentMethod) {
    lines.push(`Preferred Payment Option: ${PAYMENT_METHOD_DETAILS[paymentMethod].shortLabel}`);
  }

  if (requirements?.trim()) {
    lines.push(`Requirements: ${requirements.trim().slice(0, 350)}`);
  }

  if (customerName?.trim()) {
    lines.push(`Customer Name: ${customerName.trim()}`);
  }
  if (mobile?.trim()) {
    lines.push(`Mobile: ${mobile.trim()}`);
  }

  return buildGeneralWhatsAppUrl(lines.join('\n'));
}

export function buildOrderWhatsAppUrl(order: BookingOrder): string {
  const functionLabels = order.selectedFunctions
    .map((id) => getFunctionById(id)?.label ?? id)
    .join(', ');

  const lines = [
    `Hello FIXBYTE INDIA, following up on my order ${order.orderCode}.`,
    `Service: ${order.serviceName}`,
    `Project: ${order.projectName}`,
    order.isCustomQuote
      ? 'Estimated Price: Custom Quotation'
      : `Estimated Price: ${formatINR(order.estimatedTotal)}`,
    functionLabels ? `Functions (${order.selectedFunctions.length}): ${functionLabels}` : '',
    `Payment Mode: ${PAYMENT_METHOD_DETAILS[order.paymentMethod].shortLabel}`,
    order.address || order.pincode
      ? `Location: ${[order.address, order.pincode].filter(Boolean).join(' - ')}`
      : '',
    order.paymentReference ? `Submitted Reference: ${order.paymentReference}` : '',
    `Customer: ${order.customerName} (${order.mobile})`,
  ].filter(Boolean);

  return buildGeneralWhatsAppUrl(lines.join('\n'));
}
