# UBAX Sales Network — Google Sheets & Apps Script Setup Guide

Follow these steps to connect the UBAX Sales Network application form to your Google Sheet.

---

## 1. Create the Google Sheet

1. Sign in to Google Drive with the business owner's Google account.
2. Create a new Google Sheet and name it **UBAX Sales Network Applications**.
3. Rename the first tab at the bottom from `Sheet1` to **`Applications`** (exact spelling).
4. Optional: Add the header row in Row 1 (if left blank, the script creates the headers automatically on the first submission):

| Column | Header Name |
| --- | --- |
| A | `Application ID` |
| B | `Submission Date` |
| C | `Full Name` |
| D | `Phone Number` |
| E | `Location` |
| F | `Sales Experience` |
| G | `Target Customers` |
| H | `Preferred Sales Arrangement` |
| I | `Weekly Availability` |
| J | `Preferred Days / Time` |
| K | `Communication Languages` |
| L | `Application Status` |

> **Privacy check:** Keep the Google Sheet's Share setting set to **Restricted** (only you / authorized UBAX staff). Public website visitors do not need—and must not have—access to the spreadsheet.

---

## 2. Add the Google Apps Script Code

1. Inside your **UBAX Sales Network Applications** Google Sheet, open the top menu:
   **Extensions → Apps Script**.
2. Delete any starter code in `Code.gs`.
3. Copy the entire contents of `google-apps-script/Code.gs` from this project and paste it into `Code.gs` in the Apps Script editor.
4. Press **Ctrl + S** (or **Cmd + S**) to save, and name the Apps Script project **UBAX Sales Network API**.

---

## 3. Deploy as a Web App

1. In the Apps Script editor, click **Deploy → New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Fill in the deployment settings:
   - **Description**: `UBAX Sales Network Application Endpoint v1`
   - **Execute as**: **Me** (your Google account)
   - **Who has access**: **Anyone** (allows public applicants to submit the form without signing in, while never exposing sheet data)
4. Click **Deploy**.
5. When prompted, click **Authorize access**, choose your Google account, and approve permissions so the script can write rows to your spreadsheet.
   - If you see a "Google hasn't verified this app" screen for your personal script, click **Advanced → Go to UBAX Sales Network API (unsafe) → Allow**.
6. Copy the **Web app URL** (it looks like `https://script.google.com/macros/s/AKfycb.../exec`).

> **Important:** If you ever edit `Code.gs` later, create a **New version** under **Deploy → Manage deployments → Edit (pencil icon) → Version: New version → Deploy** so your live `/exec` URL uses the updated script.

---

## 4. Connect the Frontend to the Backend

1. Configure your deployed Google Apps Script Web App URL (`/exec`) using either option:
   - **Option A (Recommended — `.env` / Secrets)**:
     ```env
     VITE_APPS_SCRIPT_URL="https://script.google.com/macros/s/YOUR_DEPLOYED_SCRIPT_ID/exec"
     ```
   - **Option B (Direct Config)**: Open `src/config/appsScript.ts` and replace `[PASTE YOUR GOOGLE APPS SCRIPT WEB APP URL HERE]` with your deployed `/exec` URL.

2. Restart or rebuild the frontend (`npm run build` for production, or restart the dev server for local development) so Vite picks up the endpoint.
3. **Browser CORS & Verification**:
   - The frontend sends the JSON payload via `POST` with `Content-Type: text/plain;charset=utf-8` so the browser skips the `OPTIONS` CORS preflight (which Google Apps Script does not support) while still passing JSON to `e.postData.contents` and reading the verified `ContentService` JSON response.
   - If your deployment returns an HTML login/error page or triggers a CORS error, verify that **Who has access** is set to **Anyone** and `doPost` returns `ContentService.createTextOutput(JSON.stringify(...)).setMimeType(ContentService.MimeType.JSON)`.
   - The app never falls back silently to claiming success on an unverified (`opaque` / `no-cors`) response.
4. Never commit private secrets into source control, and never add Google Sheets API keys or service account keys to frontend code.

---

## 5. Testing Successful and Failed Submissions

### Test A — Successful Submission
1. Confirm `VITE_APPS_SCRIPT_URL` is set to your `/exec` URL and restart the dev server.
2. Open the website and fill out all required fields:
   - **Full Name**: `Abebe Bikila`
   - **Phone Number**: `0911223344` (or `+251 911 223 344`)
   - **Location**: `Addis Ababa, Bole`
   - **Target Customers**: `Local mini-markets and hotels`
   - **Preferred Sales Arrangement**: `Independent Sales Partner`
   - **Weekly Availability**: `10 hours per week`
   - **Communication Languages**: Check both `Amharic` and `Afaan Oromo`
   - **Consent**: Check `"I agree to be contacted by UBAX regarding my application."`
3. Click **Submit Application**.
4. **Expected Result**:
   - The button disables and displays `"Submitting Application..."` (clicking repeatedly does not create duplicate rows).
   - Within a few seconds, the success message appears with a `UBAX-YYYYMMDD-XXXX` reference ID.
   - Open your Google Sheet (`Applications` tab) and verify a new row was created with:
     - Phone number preserved intact (leading `0` or `+251` not stripped)
     - Languages stored in one cell as `Amharic, Afaan Oromo`
     - `Application Status` set to `Pending`

### Test B — Validation & Failed Submission Handling
1. **Client-side validation test**: Leave **Full Name** blank, enter an invalid phone number like `12345`, or uncheck all languages, then click **Submit Application**. Verify clear inline error messages appear and no network request is sent.
2. **Unconfigured endpoint test**: Leave `VITE_APPS_SCRIPT_URL` empty, fill out valid data, and click **Submit Application**. Verify the form honestly reports that the Google Sheets backend is not configured yet rather than faking a success.
3. **Network / Server failure test**: Temporarily set `VITE_APPS_SCRIPT_URL` to an invalid URL (or turn off internet connection in browser DevTools → Network → Offline) and submit valid data. Verify:
   - A helpful error banner is shown.
   - All typed form values remain intact so the applicant does not lose their work.
   - The button changes to **Retry Submission** so the applicant can retry once connectivity is restored.
