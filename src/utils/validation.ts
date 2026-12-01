import {
  ApplicationFormData,
  COMMUNICATION_LANGUAGE_OPTIONS,
  FormErrors,
  SALES_ARRANGEMENT_OPTIONS,
  WEEKLY_AVAILABILITY_OPTIONS,
} from '../types/application';

const ETHIOPIAN_LOCAL_REGEX = /^0(9\d{8}|7\d{8}|[1-5]\d{8})$/;
const ETHIOPIAN_INTL_REGEX = /^(\+251|251|00251)(9\d{8}|7\d{8}|[1-5]\d{8})$/;

export function cleanPhoneInput(raw: string): string {
  return raw.replace(/[\s\-().]/g, '');
}

export function validateEthiopianPhone(rawPhone: string): string | null {
  const trimmed = rawPhone.trim();
  if (!trimmed) {
    return 'Please enter your phone number.';
  }

  const compact = cleanPhoneInput(trimmed);
  if (!/^\+?\d+$/.test(compact)) {
    return 'Phone number may only contain digits, spaces, hyphens, and an optional leading +.';
  }

  if (ETHIOPIAN_LOCAL_REGEX.test(compact) || ETHIOPIAN_INTL_REGEX.test(compact)) {
    return null;
  }

  return 'Please enter a valid Ethiopian phone number (for example, 0911 234 567, 0712 345 678, or +251 911 234 567).';
}

export function validateApplicationForm(data: ApplicationFormData): FormErrors {
  const errors: FormErrors = {};

  const fullName = data.fullName.trim();
  if (!fullName) {
    errors.fullName = 'Please enter your full name.';
  } else if (fullName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (fullName.length > 120) {
    errors.fullName = 'Full name must be 120 characters or fewer.';
  }

  const phoneError = validateEthiopianPhone(data.phoneNumber);
  if (phoneError) {
    errors.phoneNumber = phoneError;
  }

  const location = data.location.trim();
  if (!location) {
    errors.location = 'Please enter your city, sub-city, or area.';
  } else if (location.length < 2) {
    errors.location = 'Location must be at least 2 characters.';
  } else if (location.length > 150) {
    errors.location = 'Location must be 150 characters or fewer.';
  }

  if (data.salesExperience.trim().length > 1000) {
    errors.salesExperience = 'Sales experience must be 1000 characters or fewer.';
  }

  const targetCustomers = data.targetCustomers.trim();
  if (!targetCustomers) {
    errors.targetCustomers = 'Please describe where or to whom you plan to sell UBAX products.';
  } else if (targetCustomers.length < 3) {
    errors.targetCustomers = 'Please provide a brief description of your target customers.';
  } else if (targetCustomers.length > 1000) {
    errors.targetCustomers = 'Target customers description must be 1000 characters or fewer.';
  }

  if (
    !data.preferredArrangement ||
    !SALES_ARRANGEMENT_OPTIONS.includes(data.preferredArrangement)
  ) {
    errors.preferredArrangement = 'Please select your preferred sales arrangement.';
  }

  if (
    !data.weeklyAvailability ||
    !WEEKLY_AVAILABILITY_OPTIONS.includes(data.weeklyAvailability)
  ) {
    errors.weeklyAvailability = 'Please select how much time you can dedicate per week.';
  }

  if (data.preferredSchedule.trim().length > 500) {
    errors.preferredSchedule = 'Preferred days or time periods must be 500 characters or fewer.';
  }

  const validLanguages = data.languages.filter((lang) =>
    COMMUNICATION_LANGUAGE_OPTIONS.includes(lang)
  );
  if (validLanguages.length === 0) {
    errors.languages = 'Please select at least one communication language.';
  }

  if (!data.consent) {
    errors.consent = 'You must agree to be contacted by UBAX regarding your application.';
  }

  return errors;
}

export function createSubmissionToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sub-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
