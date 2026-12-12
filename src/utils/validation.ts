import type { PaymentMethod, ServiceId } from '../types/fixbyte.ts';

export interface BookingInput {
  serviceId: ServiceId;
  projectName: string;
  requirements: string;
  selectedFunctions: string[];
  customerName: string;
  mobile: string;
  address: string;
  pincode: string;
  paymentMethod: PaymentMethod;
}

export interface ValidationErrors {
  projectName?: string;
  requirements?: string;
  selectedFunctions?: string;
  customerName?: string;
  mobile?: string;
  address?: string;
  pincode?: string;
  paymentMethod?: string;
}

export interface ValidationResult<T = ValidationErrors> {
  valid: boolean;
  errors: T;
  normalizedMobile?: string;
  normalizedPincode?: string;
}

export interface BikanerCashEligibility {
  eligible: boolean;
  hasCompletePincode: boolean;
  normalizedPincode: string;
  reason: string;
}

/**
 * Normalizes an Indian mobile number by removing spaces, dashes, and optional +91 / 0 prefix.
 */
export function normalizeIndianMobile(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+91')) {
    return cleaned.slice(3);
  }
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    return cleaned.slice(2);
  }
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    return cleaned.slice(1);
  }
  return cleaned;
}

export function isValidIndianMobile(raw: string): boolean {
  const normalized = normalizeIndianMobile(raw);
  return /^[6-9]\d{9}$/.test(normalized);
}

export function normalizeIndianPincode(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6);
}

export function isValidIndianPincode(raw: string): boolean {
  const pin = normalizeIndianPincode(raw);
  return /^[1-9]\d{5}$/.test(pin);
}

/**
 * Cash payment is strictly available ONLY in Bikaner (Rajasthan district pincodes 334001–334999).
 * Any valid 6-digit pincode outside 334xxx is strictly ineligible for Cash and must use Online UPI.
 */
export function checkBikanerCashEligibility(
  address: string,
  pincode: string,
): BikanerCashEligibility {
  const normalizedPincode = normalizeIndianPincode(pincode);
  const hasCompletePincode = normalizedPincode.length === 6;

  if (hasCompletePincode) {
    if (/^334\d{3}$/.test(normalizedPincode)) {
      return {
        eligible: true,
        hasCompletePincode: true,
        normalizedPincode,
        reason: `Bikaner location verified (${normalizedPincode}) — Cash Payment and Online UPI are both available.`,
      };
    }
    return {
      eligible: false,
      hasCompletePincode: true,
      normalizedPincode,
      reason: `Cash payment is available only in Bikaner (334xxx, e.g., 334001). For pincode ${normalizedPincode}, Cash is not available — please pay online via UPI QR Code or UPI Number (8000540156 / 8000540156@YBL).`,
    };
  }

  // While user is still typing address/pincode
  if (normalizedPincode.length > 0 && !'334'.startsWith(normalizedPincode.slice(0, 3))) {
    return {
      eligible: false,
      hasCompletePincode: false,
      normalizedPincode,
      reason:
        'Cash payment is available only in Bikaner (pincodes starting with 334, e.g. 334001). Outside Bikaner, please pay online via UPI.',
    };
  }

  if (/\bbikaner\b/i.test(address)) {
    return {
      eligible: true,
      hasCompletePincode: false,
      normalizedPincode,
      reason:
        'Bikaner detected in address. Enter your 6-digit Bikaner pincode (e.g., 334001) to confirm Cash Payment availability.',
    };
  }

  return {
    eligible: false,
    hasCompletePincode: false,
    normalizedPincode,
    reason:
      'Enter your 6-digit pincode to check Cash availability. Cash is available only in Bikaner (334xxx); Online UPI is available everywhere.',
  };
}

export function validateBookingInput(
  input: BookingInput,
  supportsFunctionCalculator: boolean,
): ValidationResult<ValidationErrors> {
  const errors: ValidationErrors = {};

  const projectName = input.projectName.trim();
  if (projectName.length < 2) {
    errors.projectName = 'Enter a project name (at least 2 characters).';
  } else if (projectName.length > 120) {
    errors.projectName = 'Project name must be 120 characters or fewer.';
  }

  const requirements = input.requirements.trim();
  if (requirements.length < 10) {
    errors.requirements = 'Describe your project requirements (at least 10 characters).';
  } else if (requirements.length > 2000) {
    errors.requirements = 'Requirements description must be 2,000 characters or fewer.';
  }

  if (supportsFunctionCalculator) {
    if (input.selectedFunctions.length === 0) {
      errors.selectedFunctions = 'Select at least 1 standard function for your project.';
    } else if (input.selectedFunctions.length > 20) {
      errors.selectedFunctions = 'You can select up to 20 standard functions.';
    }
  }

  const customerName = input.customerName.trim();
  if (customerName.length < 2) {
    errors.customerName = 'Enter your full name (at least 2 characters).';
  } else if (customerName.length > 80) {
    errors.customerName = 'Name must be 80 characters or fewer.';
  }

  const normalizedMobile = normalizeIndianMobile(input.mobile);
  if (!isValidIndianMobile(input.mobile)) {
    errors.mobile = 'Enter a valid 10-digit Indian mobile number (starting with 6–9).';
  }

  const address = input.address.trim();
  if (address.length < 5) {
    errors.address = 'Enter your city / street address (at least 5 characters).';
  } else if (address.length > 300) {
    errors.address = 'Address must be 300 characters or fewer.';
  }

  const normalizedPincode = normalizeIndianPincode(input.pincode);
  if (!isValidIndianPincode(normalizedPincode)) {
    errors.pincode = 'Enter a valid 6-digit Indian pincode (e.g., 334001 for Bikaner).';
  }

  const cashCheck = checkBikanerCashEligibility(address, normalizedPincode);
  if (!['upi', 'cash'].includes(input.paymentMethod)) {
    errors.paymentMethod = 'Select Online UPI or Cash (Bikaner only).';
  } else if (input.paymentMethod === 'cash' && (!cashCheck.hasCompletePincode || !cashCheck.eligible)) {
    errors.paymentMethod =
      'Cash payment is available only for Bikaner pincodes (334xxx, e.g., 334001). Please select Online UPI.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalizedMobile,
    normalizedPincode,
  };
}

export function validatePaymentReference(reference: string): {
  valid: boolean;
  error?: string;
  cleaned: string;
} {
  const cleaned = reference.trim().toUpperCase();
  if (cleaned.length < 6 || cleaned.length > 40) {
    return {
      valid: false,
      cleaned,
      error: 'Enter a valid UPI UTR / transaction reference (6 to 40 characters).',
    };
  }
  if (!/^[A-Z0-9\-_/]+$/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error: 'Reference may only contain letters, numbers, hyphens, underscores, or slashes.',
    };
  }
  return { valid: true, cleaned };
}

export interface SupportTicketInput {
  customerName: string;
  mobile: string;
  subject: string;
  message: string;
}

export interface SupportValidationErrors {
  customerName?: string;
  mobile?: string;
  subject?: string;
  message?: string;
}

export function validateSupportTicket(
  input: SupportTicketInput,
): ValidationResult<SupportValidationErrors> {
  const errors: SupportValidationErrors = {};
  if (input.customerName.trim().length < 2 || input.customerName.trim().length > 80) {
    errors.customerName = 'Enter your name (2–80 characters).';
  }
  const normalizedMobile = normalizeIndianMobile(input.mobile);
  if (!isValidIndianMobile(input.mobile)) {
    errors.mobile = 'Enter a valid 10-digit Indian mobile number.';
  }
  if (input.subject.trim().length < 3 || input.subject.trim().length > 120) {
    errors.subject = 'Enter a clear subject (3–120 characters).';
  }
  if (input.message.trim().length < 10 || input.message.trim().length > 1500) {
    errors.message = 'Describe your question or issue (10–1,500 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalizedMobile,
  };
}
