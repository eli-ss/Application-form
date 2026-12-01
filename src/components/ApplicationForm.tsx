import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { ChangeEvent, FormEvent, RefObject, useRef, useState } from 'react';
import { submitApplication } from '../services/applicationService';
import {
  ApplicationFormData,
  COMMUNICATION_LANGUAGE_OPTIONS,
  CommunicationLanguage,
  FormErrors,
  FormFieldName,
  SALES_ARRANGEMENT_OPTIONS,
  WEEKLY_AVAILABILITY_OPTIONS,
} from '../types/application';
import { createSubmissionToken, validateApplicationForm } from '../utils/validation';

interface ApplicationFormProps {
  fullNameInputRef: RefObject<HTMLInputElement | null>;
}

const INITIAL_FORM_DATA: ApplicationFormData = {
  fullName: '',
  phoneNumber: '',
  location: '',
  salesExperience: '',
  targetCustomers: '',
  preferredArrangement: '',
  weeklyAvailability: '',
  preferredSchedule: '',
  languages: [],
  consent: false,
  website: '',
};

export function ApplicationForm({ fullNameInputRef }: ApplicationFormProps) {
  const [formData, setFormData] = useState<ApplicationFormData>(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    applicationId?: string;
    message: string;
  } | null>(null);

  const isSubmittingRef = useRef(false);
  const formLoadedAtRef = useRef<number>(Date.now());
  const submissionTokenRef = useRef<string>(createSubmissionToken());

  const clearFieldError = (field: FormFieldName) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleTextChange =
    (field: keyof Pick<ApplicationFormData, 'fullName' | 'phoneNumber' | 'location' | 'salesExperience' | 'targetCustomers' | 'preferredSchedule'>) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = e.target.value;
      setFormData((prev) => ({ ...prev, [field]: value }));
      clearFieldError(field);
      if (submitError) setSubmitError(null);
    };

  const handleSelectChange =
    (field: 'preferredArrangement' | 'weeklyAvailability') =>
    (e: ChangeEvent<HTMLSelectElement>) => {
      const value = e.target.value;
      setFormData((prev) => ({ ...prev, [field]: value }));
      clearFieldError(field);
      if (submitError) setSubmitError(null);
    };

  const handleLanguageToggle = (language: CommunicationLanguage) => {
    setFormData((prev) => {
      const exists = prev.languages.includes(language);
      const nextLanguages = exists
        ? prev.languages.filter((item) => item !== language)
        : [...prev.languages, language];
      return { ...prev, languages: nextLanguages };
    });
    clearFieldError('languages');
    if (submitError) setSubmitError(null);
  };

  const handleConsentChange = (e: ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setFormData((prev) => ({ ...prev, consent: checked }));
    clearFieldError('consent');
    if (submitError) setSubmitError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Prevent duplicate submissions caused by repeated clicks
    if (isSubmittingRef.current || isSubmitting) {
      return;
    }

    setSubmitError(null);
    const validationErrors = validateApplicationForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstErrorField = Object.keys(validationErrors)[0] as FormFieldName;
      const targetElement = document.getElementById(
        firstErrorField === 'languages' ? 'language-amharic' : firstErrorField
      );
      targetElement?.focus();
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await submitApplication(
        formData,
        formLoadedAtRef.current,
        submissionTokenRef.current
      );

      if (result.ok) {
        setSuccessInfo({
          applicationId: result.applicationId,
          message: result.message,
        });
        setErrors({});
        setSubmitError(null);
      } else {
        setSubmitError(result.error);
        // Generate a fresh token only if rejected for spam/validation; preserve on network retry
        if (result.code === 'SPAM_REJECTED' || result.code === 'VALIDATION_ERROR') {
          submissionTokenRef.current = createSubmissionToken();
        }
      }
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleResetForNewApplication = () => {
    setFormData(INITIAL_FORM_DATA);
    setErrors({});
    setSubmitError(null);
    setSuccessInfo(null);
    formLoadedAtRef.current = Date.now();
    submissionTokenRef.current = createSubmissionToken();
  };

  const inputBaseClass =
    'mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:ring-2 sm:text-base min-h-[44px]';

  const getInputClass = (hasError?: string) =>
    `${inputBaseClass} ${
      hasError
        ? 'border-red-500 focus:border-red-600 focus:ring-red-200'
        : 'border-slate-300 focus:border-blue-700 focus:ring-blue-100'
    }`;

  return (
    <section
      id="application-form"
      className="scroll-mt-20 bg-white py-14 sm:py-20"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-sm font-semibold text-blue-700">
            Partner Application
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Sales Partner Application Form
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Complete the form below to submit your application to UBAX. Required
            fields are marked with <span className="text-red-600">*</span>.
          </p>
        </div>

        {successInfo ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8"
          >
            <div className="flex items-start gap-3.5">
              <CheckCircle2
                className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-lg font-semibold text-emerald-950">
                  Application Submitted
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-emerald-900 sm:text-base">
                  Thank you for applying to UBAX Sales Network! Your application has
                  been submitted successfully. We will contact you if your application
                  matches our sales partnership opportunities.
                </p>

                {successInfo.applicationId && (
                  <p className="mt-4 text-sm text-emerald-900">
                    Reference ID:{' '}
                    <span className="font-mono font-medium tabular-nums">
                      {successInfo.applicationId}
                    </span>
                  </p>
                )}

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={handleResetForNewApplication}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-900 transition-colors duration-150 hover:bg-emerald-100/60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 cursor-pointer"
                  >
                    Submit Another Application
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-xl border border-slate-200 bg-white p-6 sm:p-9"
          >
            {/* Honeypot anti-spam field hidden from human users and screen readers */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
            >
              <label htmlFor="website">Website</label>
              <input
                id="website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={formData.website}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, website: e.target.value }))
                }
              />
            </div>

            {submitError && (
              <div
                role="alert"
                className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
                    aria-hidden="true"
                  />
                  <div className="flex-1">
                    <p className="font-semibold text-red-950">
                      Submission Could Not Be Completed
                    </p>
                    <p className="mt-1 leading-relaxed text-red-800">
                      {submitError}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-6">
              {/* 1. Full Name */}
              <div>
                <label
                  htmlFor="fullName"
                  className="block text-sm font-medium text-slate-900"
                >
                  Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  ref={fullNameInputRef}
                  id="fullName"
                  name="fullName"
                  type="text"
                  required
                  autoComplete="name"
                  value={formData.fullName}
                  onChange={handleTextChange('fullName')}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                  placeholder="Enter your full name"
                  className={getInputClass(errors.fullName)}
                />
                {errors.fullName && (
                  <p id="fullName-error" className="mt-1.5 text-sm text-red-700">
                    {errors.fullName}
                  </p>
                )}
              </div>

              {/* 2. Phone Number & 3. Location */}
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="phoneNumber"
                    className="block text-sm font-medium text-slate-900"
                  >
                    Phone Number <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="phoneNumber"
                    name="phoneNumber"
                    type="tel"
                    required
                    autoComplete="tel"
                    inputMode="tel"
                    value={formData.phoneNumber}
                    onChange={handleTextChange('phoneNumber')}
                    aria-invalid={Boolean(errors.phoneNumber)}
                    aria-describedby={
                      errors.phoneNumber ? 'phoneNumber-error' : 'phoneNumber-hint'
                    }
                    placeholder="e.g. 0911 234 567 or +251 911 234 567"
                    className={getInputClass(errors.phoneNumber)}
                  />
                  <p id="phoneNumber-hint" className="mt-1.5 text-xs text-slate-500">
                    Ethiopian mobile or landline number (09..., 07..., or +251...).
                  </p>
                  {errors.phoneNumber && (
                    <p
                      id="phoneNumber-error"
                      className="mt-1 text-sm text-red-700"
                    >
                      {errors.phoneNumber}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="location"
                    className="block text-sm font-medium text-slate-900"
                  >
                    Location <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="location"
                    name="location"
                    type="text"
                    required
                    value={formData.location}
                    onChange={handleTextChange('location')}
                    aria-invalid={Boolean(errors.location)}
                    aria-describedby={errors.location ? 'location-error' : undefined}
                    placeholder="City, Sub-city or Area"
                    className={getInputClass(errors.location)}
                  />
                  {errors.location && (
                    <p id="location-error" className="mt-1.5 text-sm text-red-700">
                      {errors.location}
                    </p>
                  )}
                </div>
              </div>

              {/* 4. Sales Experience (Optional) */}
              <div>
                <label
                  htmlFor="salesExperience"
                  className="block text-sm font-medium text-slate-900"
                >
                  Sales Experience{' '}
                  <span className="font-normal text-slate-500">(Optional)</span>
                </label>
                <textarea
                  id="salesExperience"
                  name="salesExperience"
                  rows={3}
                  value={formData.salesExperience}
                  onChange={handleTextChange('salesExperience')}
                  aria-invalid={Boolean(errors.salesExperience)}
                  aria-describedby={
                    errors.salesExperience ? 'salesExperience-error' : undefined
                  }
                  placeholder="Briefly describe your sales or business experience."
                  className={getInputClass(errors.salesExperience)}
                />
                {errors.salesExperience && (
                  <p
                    id="salesExperience-error"
                    className="mt-1.5 text-sm text-red-700"
                  >
                    {errors.salesExperience}
                  </p>
                )}
              </div>

              {/* 5. Target Customers (Required) */}
              <div>
                <label
                  htmlFor="targetCustomers"
                  className="block text-sm font-medium text-slate-900"
                >
                  Target Customers <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="targetCustomers"
                  name="targetCustomers"
                  rows={3}
                  required
                  value={formData.targetCustomers}
                  onChange={handleTextChange('targetCustomers')}
                  aria-invalid={Boolean(errors.targetCustomers)}
                  aria-describedby={
                    errors.targetCustomers ? 'targetCustomers-error' : undefined
                  }
                  placeholder="Where or to whom would you sell UBAX products? (shops, households, hotels, offices, etc.)"
                  className={getInputClass(errors.targetCustomers)}
                />
                {errors.targetCustomers && (
                  <p
                    id="targetCustomers-error"
                    className="mt-1.5 text-sm text-red-700"
                  >
                    {errors.targetCustomers}
                  </p>
                )}
              </div>

              {/* 6. Preferred Sales Arrangement */}
              <div>
                <label
                  htmlFor="preferredArrangement"
                  className="block text-sm font-medium text-slate-900"
                >
                  Preferred Sales Arrangement{' '}
                  <span className="text-red-600">*</span>
                </label>
                <select
                  id="preferredArrangement"
                  name="preferredArrangement"
                  required
                  value={formData.preferredArrangement}
                  onChange={handleSelectChange('preferredArrangement')}
                  aria-invalid={Boolean(errors.preferredArrangement)}
                  aria-describedby={
                    errors.preferredArrangement
                      ? 'preferredArrangement-error'
                      : undefined
                  }
                  className={getInputClass(errors.preferredArrangement)}
                >
                  <option value="" disabled>
                    Select a sales arrangement
                  </option>
                  {SALES_ARRANGEMENT_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {errors.preferredArrangement && (
                  <p
                    id="preferredArrangement-error"
                    className="mt-1.5 text-sm text-red-700"
                  >
                    {errors.preferredArrangement}
                  </p>
                )}
              </div>

              {/* 7. Weekly Availability */}
              <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
                <div>
                  <label
                    htmlFor="weeklyAvailability"
                    className="block text-sm font-medium text-slate-900"
                  >
                    How much time can you dedicate to UBAX sales activities per
                    week? <span className="text-red-600">*</span>
                  </label>
                  <p className="mt-1 text-xs text-slate-600">
                    Full-time commitment is not required. Availability is flexible
                    and based on the agreed sales arrangement.
                  </p>
                  <select
                    id="weeklyAvailability"
                    name="weeklyAvailability"
                    required
                    value={formData.weeklyAvailability}
                    onChange={handleSelectChange('weeklyAvailability')}
                    aria-invalid={Boolean(errors.weeklyAvailability)}
                    aria-describedby={
                      errors.weeklyAvailability
                        ? 'weeklyAvailability-error'
                        : undefined
                    }
                    className={getInputClass(errors.weeklyAvailability)}
                  >
                    <option value="" disabled>
                      Select weekly availability
                    </option>
                    {WEEKLY_AVAILABILITY_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  {errors.weeklyAvailability && (
                    <p
                      id="weeklyAvailability-error"
                      className="mt-1.5 text-sm text-red-700"
                    >
                      {errors.weeklyAvailability}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="preferredSchedule"
                    className="block text-sm font-medium text-slate-900"
                  >
                    Which days or time periods are convenient for you?{' '}
                    <span className="font-normal text-slate-500">(Optional)</span>
                  </label>
                  <textarea
                    id="preferredSchedule"
                    name="preferredSchedule"
                    rows={2}
                    value={formData.preferredSchedule}
                    onChange={handleTextChange('preferredSchedule')}
                    aria-invalid={Boolean(errors.preferredSchedule)}
                    aria-describedby={
                      errors.preferredSchedule
                        ? 'preferredSchedule-error'
                        : undefined
                    }
                    placeholder="Example: Monday to Friday, afternoons, 2–3 hours per day."
                    className={getInputClass(errors.preferredSchedule)}
                  />
                  {errors.preferredSchedule && (
                    <p
                      id="preferredSchedule-error"
                      className="mt-1.5 text-sm text-red-700"
                    >
                      {errors.preferredSchedule}
                    </p>
                  )}
                </div>
              </div>

              {/* 8. Communication Languages */}
              <fieldset
                aria-invalid={Boolean(errors.languages)}
                aria-describedby={
                  errors.languages ? 'languages-error' : 'languages-hint'
                }
              >
                <legend className="block text-sm font-medium text-slate-900">
                  Which language(s) can you comfortably communicate in?{' '}
                  <span className="text-red-600">*</span>
                </legend>
                <p id="languages-hint" className="mt-1 text-xs text-slate-600">
                  Select all languages that apply.
                </p>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {COMMUNICATION_LANGUAGE_OPTIONS.map((language) => {
                    const checked = formData.languages.includes(language);
                    const inputId = `language-${language
                      .toLowerCase()
                      .replace(/\s+/g, '-')}`;

                    return (
                      <label
                        key={language}
                        htmlFor={inputId}
                        className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
                          checked
                            ? 'border-blue-700 bg-blue-50/70 text-blue-950'
                            : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          id={inputId}
                          name="languages"
                          type="checkbox"
                          value={language}
                          checked={checked}
                          onChange={() => handleLanguageToggle(language)}
                          className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-2 focus:ring-blue-600"
                        />
                        <span>{language}</span>
                      </label>
                    );
                  })}
                </div>
                {errors.languages && (
                  <p id="languages-error" className="mt-1.5 text-sm text-red-700">
                    {errors.languages}
                  </p>
                )}
              </fieldset>

              {/* 9. Consent Checkbox */}
              <div className="border-t border-slate-200 pt-5">
                <label
                  htmlFor="consent"
                  className="flex min-h-[44px] cursor-pointer items-start gap-3"
                >
                  <input
                    id="consent"
                    name="consent"
                    type="checkbox"
                    required
                    checked={formData.consent}
                    onChange={handleConsentChange}
                    aria-invalid={Boolean(errors.consent)}
                    aria-describedby={errors.consent ? 'consent-error' : undefined}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-700 focus:ring-2 focus:ring-blue-600"
                  />
                  <span className="text-sm leading-snug text-slate-800">
                    I agree to be contacted by UBAX regarding my application.{' '}
                    <span className="text-red-600">*</span>
                  </span>
                </label>
                {errors.consent && (
                  <p id="consent-error" className="mt-1.5 text-sm text-red-700">
                    {errors.consent}
                  </p>
                )}
              </div>

              {/* 10. Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  aria-busy={isSubmitting}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-base font-semibold text-white transition-colors duration-150 hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:w-auto cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2
                        className="h-5 w-5 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Submitting Application...</span>
                    </>
                  ) : submitError ? (
                    <span>Retry Submission</span>
                  ) : (
                    <span>Submit Application</span>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
