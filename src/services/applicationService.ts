import {
  ApplicationFormData,
  ApplicationSubmissionPayload,
  SalesArrangement,
  SubmissionResult,
  WeeklyAvailability,
} from '../types/application';

const REQUEST_TIMEOUT_MS = 20000;
const MIN_HUMAN_FILL_TIME_MS = 2000;

export function getConfiguredEndpoint(): string {
  const raw = import.meta.env.VITE_APPS_SCRIPT_URL;
  return typeof raw === 'string' ? raw.trim() : '';
}

export function isValidEndpointUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isBackendConfigured(): boolean {
  return isValidEndpointUrl(getConfiguredEndpoint());
}

export async function submitApplication(
  formData: ApplicationFormData,
  formLoadedAt: number,
  submissionToken: string
): Promise<SubmissionResult> {
  const endpoint = getConfiguredEndpoint();

  if (!isValidEndpointUrl(endpoint)) {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      error:
        'Application submission is not yet connected to the Google Sheets backend. Please configure VITE_APPS_SCRIPT_URL with your deployed Google Apps Script Web App URL.',
    };
  }

  // Basic client-side spam checks before making an outbound request
  if (formData.website.trim() !== '') {
    return {
      ok: false,
      code: 'SPAM_REJECTED',
      error: 'Unable to process this submission. Please refresh the page and try again.',
    };
  }

  const now = Date.now();
  if (now - formLoadedAt < MIN_HUMAN_FILL_TIME_MS) {
    return {
      ok: false,
      code: 'SPAM_REJECTED',
      error: 'Please take a moment to review your application details before submitting.',
    };
  }

  const payload: ApplicationSubmissionPayload = {
    fullName: formData.fullName.trim(),
    phoneNumber: formData.phoneNumber.trim(),
    location: formData.location.trim(),
    salesExperience: formData.salesExperience.trim(),
    targetCustomers: formData.targetCustomers.trim(),
    preferredArrangement: formData.preferredArrangement as SalesArrangement,
    weeklyAvailability: formData.weeklyAvailability as WeeklyAvailability,
    preferredSchedule: formData.preferredSchedule.trim(),
    languages: formData.languages,
    languagesCsv: formData.languages.join(', '),
    consent: formData.consent,
    website: formData.website,
    formLoadedAt,
    submittedAtClient: now,
    submissionToken,
  };

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    // Use text/plain to satisfy CORS simple-request rules so Google Apps Script
    // does not fail on an unsupported OPTIONS preflight while still returning JSON.
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        code: 'SERVER_ERROR',
        error: `We could not submit your application right now (server responded with status ${response.status}). Please try again.`,
      };
    }

    let parsed: { ok?: boolean; applicationId?: string; message?: string; error?: string };
    try {
      parsed = (await response.json()) as {
        ok?: boolean;
        applicationId?: string;
        message?: string;
        error?: string;
      };
    } catch {
      return {
        ok: false,
        code: 'SERVER_ERROR',
        error:
          'Received an unexpected response from the application server. Please verify the Google Apps Script deployment and try again.',
      };
    }

    if (!parsed || parsed.ok !== true) {
      return {
        ok: false,
        code: 'SERVER_ERROR',
        error:
          parsed?.error ||
          'Your application could not be recorded. Please check your details and try again.',
      };
    }

    return {
      ok: true,
      applicationId: parsed.applicationId || 'Submitted',
      message:
        parsed.message ||
        'Thank you for applying to UBAX Sales Network! Your application has been submitted successfully. We will contact you if your application matches our sales partnership opportunities.',
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        code: 'NETWORK_ERROR',
        error:
          'The submission request timed out. Please check your internet connection and click Submit Application again.',
      };
    }

    return {
      ok: false,
      code: 'NETWORK_ERROR',
      error:
        'Unable to reach the submission server. Please check your internet connection and try again.',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
