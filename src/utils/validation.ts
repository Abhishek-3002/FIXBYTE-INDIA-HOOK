import type { PaymentMethod, ServiceId } from '../types/fixbyte.ts';

export interface BookingInput {
  serviceId: ServiceId;
  projectName: string;
  requirements: string;
  selectedFunctions: string[];
  customerName: string;
  mobile: string;
  paymentMethod: PaymentMethod;
}

export interface ValidationErrors {
  projectName?: string;
  requirements?: string;
  selectedFunctions?: string;
  customerName?: string;
  mobile?: string;
  paymentMethod?: string;
}

export interface ValidationResult<T = ValidationErrors> {
  valid: boolean;
  errors: T;
  normalizedMobile?: string;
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

  if (!['razorpay', 'upi', 'cash'].includes(input.paymentMethod)) {
    errors.paymentMethod = 'Select a valid payment option (Razorpay Online, UPI QR, or Cash).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalizedMobile,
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
