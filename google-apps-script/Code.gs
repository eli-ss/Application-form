/**
 * UBAX Sales Network — Google Apps Script Backend
 *
 * Receives application submissions via HTTP POST (doPost), validates fields,
 * runs basic anti-spam & idempotency checks, sanitizes cell values against
 * spreadsheet formula injection, and appends a row to the "Applications" sheet.
 *
 * Security:
 * - Public visitors can ONLY submit new applications via doPost.
 * - doGet does NOT return any applicant records or spreadsheet data.
 */

var SHEET_NAME = 'Applications';
var MIN_FILL_TIME_MS = 2000;
var TOKEN_CACHE_TTL_SECONDS = 600; // 10 minutes

var HEADERS = [
  'Application ID',
  'Submission Date',
  'Full Name',
  'Phone Number',
  'Location',
  'Sales Experience',
  'Target Customers',
  'Preferred Sales Arrangement',
  'Weekly Availability',
  'Preferred Days / Time',
  'Communication Languages',
  'Application Status',
];

var ALLOWED_ARRANGEMENTS = [
  'Independent Sales Partner',
  'Wholesale / Reseller',
  'Area Sales Representative',
  'Other',
];

var ALLOWED_AVAILABILITIES = [
  '5 hours per week',
  '10 hours per week',
  '15 hours per week',
  '20 hours per week',
  'More than 20 hours per week',
  'Flexible / Not sure yet',
];

var ALLOWED_LANGUAGES = ['Amharic', 'Afaan Oromo', 'Somali'];

/**
 * Handles GET requests without exposing any spreadsheet records.
 */
function doGet() {
  return createJsonResponse({
    ok: true,
    service: 'UBAX Sales Network Application Endpoint',
    message: 'Use POST to submit a sales partner application.',
  });
}

/**
 * Handles POST requests from the UBAX Sales Network frontend form.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return createJsonResponse({
        ok: false,
        error: 'Empty request payload.',
      });
    }

    var payload;
    try {
      payload = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      return createJsonResponse({
        ok: false,
        error: 'Invalid JSON request payload.',
      });
    }

    // 1. Basic anti-spam checks (honeypot & minimum form completion time)
    var honeypot = sanitizeString(payload.website);
    if (honeypot !== '') {
      return createJsonResponse({
        ok: false,
        error: 'Submission rejected by spam filter.',
      });
    }

    var formLoadedAt = Number(payload.formLoadedAt);
    var submittedAtClient = Number(payload.submittedAtClient);
    if (
      isFinite(formLoadedAt) &&
      isFinite(submittedAtClient) &&
      submittedAtClient - formLoadedAt < MIN_FILL_TIME_MS
    ) {
      return createJsonResponse({
        ok: false,
        error: 'Submission completed too quickly. Please review your details and try again.',
      });
    }

    // 2. Validate required and optional fields
    var fullName = sanitizeString(payload.fullName);
    var phoneNumber = sanitizeString(payload.phoneNumber);
    var location = sanitizeString(payload.location);
    var salesExperience = sanitizeString(payload.salesExperience);
    var targetCustomers = sanitizeString(payload.targetCustomers);
    var preferredArrangement = sanitizeString(payload.preferredArrangement);
    var weeklyAvailability = sanitizeString(payload.weeklyAvailability);
    var preferredSchedule = sanitizeString(payload.preferredSchedule);
    var consent = payload.consent === true;
    var submissionToken = sanitizeString(payload.submissionToken);

    if (fullName.length < 2 || fullName.length > 120) {
      return createJsonResponse({ ok: false, error: 'Please provide a valid full name.' });
    }

    if (!isValidEthiopianPhone(phoneNumber)) {
      return createJsonResponse({
        ok: false,
        error: 'Please provide a valid Ethiopian phone number.',
      });
    }

    if (location.length < 2 || location.length > 150) {
      return createJsonResponse({ ok: false, error: 'Please provide a valid location.' });
    }

    if (salesExperience.length > 1000) {
      return createJsonResponse({
        ok: false,
        error: 'Sales experience must be 1000 characters or fewer.',
      });
    }

    if (targetCustomers.length < 3 || targetCustomers.length > 1000) {
      return createJsonResponse({
        ok: false,
        error: 'Please describe your target customers.',
      });
    }

    if (ALLOWED_ARRANGEMENTS.indexOf(preferredArrangement) === -1) {
      return createJsonResponse({
        ok: false,
        error: 'Please select a valid sales arrangement.',
      });
    }

    if (ALLOWED_AVAILABILITIES.indexOf(weeklyAvailability) === -1) {
      return createJsonResponse({
        ok: false,
        error: 'Please select a valid weekly availability.',
      });
    }

    if (preferredSchedule.length > 500) {
      return createJsonResponse({
        ok: false,
        error: 'Preferred days/time must be 500 characters or fewer.',
      });
    }

    var languages = Array.isArray(payload.languages)
      ? payload.languages.filter(function (lang) {
          return ALLOWED_LANGUAGES.indexOf(lang) !== -1;
        })
      : [];

    if (languages.length === 0) {
      return createJsonResponse({
        ok: false,
        error: 'Please select at least one communication language.',
      });
    }

    if (!consent) {
      return createJsonResponse({
        ok: false,
        error: 'Consent to be contacted is required.',
      });
    }

    // 3. Acquire lock for safe concurrent writes & idempotency
    lock.waitLock(15000);

    var cache = CacheService.getScriptCache();
    if (submissionToken) {
      var cachedAppId = cache.get('token_' + submissionToken);
      if (cachedAppId) {
        return createJsonResponse({
          ok: true,
          applicationId: cachedAppId,
          message:
            'Thank you for applying to UBAX Sales Network! Your application has been submitted successfully. We will contact you if your application matches our sales partnership opportunities.',
        });
      }
    }

    var sheet = getOrCreateApplicationsSheet();
    var now = new Date();
    var applicationId = generateApplicationId(now);
    var submissionDate = Utilities.formatDate(
      now,
      Session.getScriptTimeZone() || 'Africa/Addis_Ababa',
      'yyyy-MM-dd HH:mm:ss'
    );

    var rowValues = [
      applicationId,
      submissionDate,
      preventFormulaInjection(fullName),
      phoneNumber, // formatted as plain text (@) below to preserve leading 0 and +251
      preventFormulaInjection(location),
      preventFormulaInjection(salesExperience),
      preventFormulaInjection(targetCustomers),
      preferredArrangement,
      weeklyAvailability,
      preventFormulaInjection(preferredSchedule),
      languages.join(', '),
      'Pending',
    ];

    var nextRow = sheet.getLastRow() + 1;
    var range = sheet.getRange(nextRow, 1, 1, rowValues.length);
    // Format Phone Number column (col 4) as plain text before setting value
    sheet.getRange(nextRow, 4).setNumberFormat('@');
    range.setValues([rowValues]);

    if (submissionToken) {
      cache.put('token_' + submissionToken, applicationId, TOKEN_CACHE_TTL_SECONDS);
    }

    return createJsonResponse({
      ok: true,
      applicationId: applicationId,
      message:
        'Thank you for applying to UBAX Sales Network! Your application has been submitted successfully. We will contact you if your application matches our sales partnership opportunities.',
    });
  } catch (err) {
    return createJsonResponse({
      ok: false,
      error: 'Unable to save application right now. Please try again shortly.',
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (releaseErr) {
      // Lock was not held
    }
  }
}

function getOrCreateApplicationsSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setValues([HEADERS]);
    headerRange.setFontWeight('bold');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function generateApplicationId(dateObj) {
  var datePart = Utilities.formatDate(
    dateObj,
    Session.getScriptTimeZone() || 'Africa/Addis_Ababa',
    'yyyyMMdd'
  );
  var randomPart = Math.floor(1000 + Math.random() * 9000);
  return 'UBAX-' + datePart + '-' + randomPart;
}

function sanitizeString(value) {
  if (typeof value !== 'string') return '';
  return value.trim();
}

function preventFormulaInjection(value) {
  if (!value) return '';
  if (/^[=+\-@\t\r]/.test(value)) {
    return "'" + value;
  }
  return value;
}

function isValidEthiopianPhone(rawPhone) {
  if (!rawPhone) return false;
  var compact = rawPhone.replace(/[\s\-().]/g, '');
  var localRegex = /^0(9\d{8}|7\d{8}|[1-5]\d{8})$/;
  var intlRegex = /^(\+251|251|00251)(9\d{8}|7\d{8}|[1-5]\d{8})$/;
  return localRegex.test(compact) || intlRegex.test(compact);
}

function createJsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
