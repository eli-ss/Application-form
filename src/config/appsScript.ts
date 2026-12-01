/**
 * Google Apps Script Web App configuration for UBAX Sales Network.
 *
 * You can configure the endpoint in either of two ways:
 * 1. Set VITE_APPS_SCRIPT_URL in your .env file (recommended), OR
 * 2. Replace the placeholder string below with your deployed Google Apps Script Web App URL
 *    (ending in /exec).
 */

const ENV_APPS_SCRIPT_URL =
  typeof import.meta.env.VITE_APPS_SCRIPT_URL === 'string'
    ? import.meta.env.VITE_APPS_SCRIPT_URL.trim()
    : '';

export const APPS_SCRIPT_PLACEHOLDER = '[PASTE YOUR GOOGLE APPS SCRIPT WEB APP URL HERE]';

export const APPS_SCRIPT_ENDPOINT =
  ENV_APPS_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbyxlDzAG-UpFRs9m-w0cuNvklb21lt1XbvkB-35sF0gt_iHHkyZ64ffns0wEW-LlAyn/exec';

/**
 * Submission transport mode:
 * - 'cors' (default, recommended): Sends JSON with Content-Type: text/plain;charset=utf-8
 *   to avoid CORS preflight (OPTIONS) failures while still reading and verifying the
 *   JSON response returned by Google Apps Script ContentService.
 * - 'no-cors': Fallback if your Apps Script deployment cannot return CORS headers.
 *   Because browsers return an opaque response in no-cors mode, the app cannot verify
 *   whether the spreadsheet row was saved and will inform the user accordingly.
 */
export const APPS_SCRIPT_SUBMISSION_MODE: 'cors' | 'no-cors' = 'cors';
