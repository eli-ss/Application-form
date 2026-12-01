export const SALES_ARRANGEMENT_OPTIONS = [
  'Independent Sales Partner',
  'Wholesale / Reseller',
  'Area Sales Representative',
  'Other',
] as const;

export type SalesArrangement = (typeof SALES_ARRANGEMENT_OPTIONS)[number];

export const WEEKLY_AVAILABILITY_OPTIONS = [
  '5 hours per week',
  '10 hours per week',
  '15 hours per week',
  '20 hours per week',
  'More than 20 hours per week',
  'Flexible / Not sure yet',
] as const;

export type WeeklyAvailability = (typeof WEEKLY_AVAILABILITY_OPTIONS)[number];

export const COMMUNICATION_LANGUAGE_OPTIONS = [
  'Amharic',
  'Afaan Oromo',
  'Somali',
] as const;

export type CommunicationLanguage = (typeof COMMUNICATION_LANGUAGE_OPTIONS)[number];

export interface ApplicationFormData {
  fullName: string;
  phoneNumber: string;
  location: string;
  salesExperience: string;
  targetCustomers: string;
  preferredArrangement: SalesArrangement | '';
  weeklyAvailability: WeeklyAvailability | '';
  preferredSchedule: string;
  languages: CommunicationLanguage[];
  consent: boolean;
  /** Honeypot field: must remain empty for human applicants */
  website: string;
}

export type FormFieldName =
  | 'fullName'
  | 'phoneNumber'
  | 'location'
  | 'salesExperience'
  | 'targetCustomers'
  | 'preferredArrangement'
  | 'weeklyAvailability'
  | 'preferredSchedule'
  | 'languages'
  | 'consent';

export type FormErrors = Partial<Record<FormFieldName, string>>;

/**
 * Payload sent as JSON via POST to the Google Apps Script backend.
 * Core applicant fields match the required backend field names exactly.
 */
export interface ApplicationSubmissionPayload {
  fullName: string;
  phone: string;
  location: string;
  experience: string;
  targetCustomers: string;
  salesArrangement: SalesArrangement;
  weeklyAvailability: WeeklyAvailability;
  preferredTime: string;
  languages: CommunicationLanguage[];
  consent: boolean;
  website: string;
  formLoadedAt: number;
  submittedAtClient: number;
  submissionToken: string;
}

export interface SubmissionSuccessResult {
  ok: true;
  applicationId?: string;
  message: string;
}

export interface SubmissionErrorResult {
  ok: false;
  code:
    | 'NOT_CONFIGURED'
    | 'VALIDATION_ERROR'
    | 'SPAM_REJECTED'
    | 'CORS_OR_NETWORK_ERROR'
    | 'UNVERIFIED_OPAQUE'
    | 'SERVER_ERROR';
  error: string;
}

export type SubmissionResult = SubmissionSuccessResult | SubmissionErrorResult;
