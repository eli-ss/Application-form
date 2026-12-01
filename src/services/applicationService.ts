import {
  APPS_SCRIPT_ENDPOINT,
  APPS_SCRIPT_PLACEHOLDER,
  APPS_SCRIPT_SUBMISSION_MODE,
} from '../config/appsScript';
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
  return APPS_SCRIPT_ENDPOINT.trim();
}

export function isValidEndpointUrl(url: string): boolean {
  if (!url || url === APPS_SCRIPT_PLACEHOLDER) return false;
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

interface AppsScriptJsonResponse {
  ok?: boolean;
  success?: boolean;
  status?: string;
  result?: string;
  applicationId?: string;
  id?: string;
  message?: string;
  error?: string;
}

function parseAppsScriptResponse(rawText: string): SubmissionResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error:
        'The server returned an empty response, so your submission could not be verified. Please try again.',
    };
  }

  // Google Apps Script returns an HTML page when access is restricted ("Who has access" != "Anyone")
  // or when an unhandled script error occurs.
  if (/^\s*<!doctype\s+html/i.test(trimmed) || /^\s*<html/i.test(trimmed)) {
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error:
        'The submission endpoint returned an HTML page instead of JSON confirmation. Please verify the Google Apps Script Web App deployment permissions and try again.',
    };
  }

  let parsed: AppsScriptJsonResponse;
  try {
    parsed = JSON.parse(trimmed) as AppsScriptJsonResponse;
  } catch {
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error:
        'Received an unreadable response from the Google Apps Script endpoint, so your submission could not be verified.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error: 'Received an unexpected response format from the server. Please try again.',
    };
  }

  const statusNormalized = typeof parsed.status === 'string' ? parsed.status.toLowerCase() : '';
  const resultNormalized = typeof parsed.result === 'string' ? parsed.result.toLowerCase() : '';

  const explicitlyFailed =
    parsed.ok === false ||
    parsed.success === false ||
    statusNormalized === 'error' ||
    statusNormalized === 'fail' ||
    resultNormalized === 'error' ||
    resultNormalized === 'fail' ||
    (typeof parsed.error === 'string' && parsed.error.trim().length > 0);

  if (explicitlyFailed) {
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error:
        parsed.error ||
        parsed.message ||
        'Your application could not be recorded. Please check your details and try again.',
    };
  }

  const explicitlySucceeded =
    parsed.ok === true ||
    parsed.success === true ||
    statusNormalized === 'success' ||
    statusNormalized === 'ok' ||
    resultNormalized === 'success' ||
    resultNormalized === 'ok';

  if (!explicitlySucceeded) {
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error:
        'The server response did not confirm that your application was saved. Please verify and try again.',
    };
  }

  const applicationId = parsed.applicationId || parsed.id;
  return {
    ok: true,
    applicationId,
    message:
      parsed.message ||
      'Thank you for applying to UBAX Sales Network! Your application has been submitted successfully. We will contact you if your application matches our sales partnership opportunities.',
  };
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
        'The Google Apps Script Web App URL has not been configured yet. Set VITE_APPS_SCRIPT_URL in .env or update APPS_SCRIPT_ENDPOINT in src/config/appsScript.ts.',
    };
  }

  // Basic client-side anti-spam checks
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
    phone: formData.phoneNumber.trim(),
    location: formData.location.trim(),
    experience: formData.salesExperience.trim(),
    targetCustomers: formData.targetCustomers.trim(),
    salesArrangement: formData.preferredArrangement as SalesArrangement,
    weeklyAvailability: formData.weeklyAvailability as WeeklyAvailability,
    preferredTime: formData.preferredSchedule.trim(),
    languages: [...formData.languages],
    consent: formData.consent,
    website: formData.website,
    formLoadedAt,
    submittedAtClient: now,
    submissionToken,
  };

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    // Use Content-Type: text/plain;charset=utf-8 so the browser treats the JSON POST
    // as a CORS simple request and skips the OPTIONS preflight that Google Apps Script rejects.
    const response = await fetch(endpoint, {
      method: 'POST',
      mode: APPS_SCRIPT_SUBMISSION_MODE,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    });

    // In no-cors mode, browsers return an opaque response (status 0, unreadable body).
    // Never claim a submission was saved when confirmation cannot be verified.
    if (response.type === 'opaque') {
      return {
        ok: false,
        code: 'UNVERIFIED_OPAQUE',
        error:
          'Your request was dispatched in no-cors mode, so the browser could not read the server response to verify whether your application was saved. Please use standard CORS mode with ContentService JSON output or contact UBAX directly to confirm.',
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        code: 'SERVER_ERROR',
        error: `We could not verify your submission (server responded with HTTP ${response.status}). Please try again.`,
      };
    }

    const rawText = await response.text();
    return parseAppsScriptResponse(rawText);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        code: 'CORS_OR_NETWORK_ERROR',
        error:
          'The submission request timed out before confirmation was received. Please check your internet connection and retry.',
      };
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return {
        ok: false,
        code: 'CORS_OR_NETWORK_ERROR',
        error:
          'You appear to be offline. Please reconnect to the internet and try submitting again.',
      };
    }

    return {
      ok: false,
      code: 'CORS_OR_NETWORK_ERROR',
      error:
        'Could not verify submission with the Google Apps Script endpoint due to a network or browser CORS restriction. Ensure the Web App is deployed with "Who has access: Anyone" and returns ContentService JSON, then retry.',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
