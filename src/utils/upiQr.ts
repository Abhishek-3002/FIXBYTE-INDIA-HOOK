import { BRAND_CONTACT } from '../data/catalog.ts';

/**
 * Builds a valid NPCI UPI payment deep-link URI for QR code generation.
 * Uses official FIXBYTE INDIA UPI ID: 8000540156@YBL
 */
export function buildUpiPaymentUri(params: {
  amountInr: number;
  orderCode: string;
  note?: string;
}): string {
  const query = new URLSearchParams();
  query.set('pa', BRAND_CONTACT.upiId);
  query.set('pn', BRAND_CONTACT.brandName);
  query.set('cu', 'INR');
  if (Number.isFinite(params.amountInr) && params.amountInr > 0) {
    query.set('am', String(Math.round(params.amountInr)));
  }
  if (params.orderCode.trim()) {
    query.set('tr', params.orderCode.trim().slice(0, 32));
    query.set(
      'tn',
      (params.note?.trim() || `FIXBYTE INDIA Order ${params.orderCode.trim()}`).slice(0, 80),
    );
  }
  return `upi://pay?${query.toString()}`;
}
