'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import StepTracker from '@/components/StepTracker';

/* ── Organisation types (from form-schema.json) ───────────────────────────── */
const ORGANIZATION_TYPES = [
  'Proprietorship',
  'Partnership',
  'HUF',
  'Private Limited Company',
  'Public Limited Company',
  'LLP',
  'Co-operative Society',
  'Society or Trust',
  'One Person Company',
];

const ORG_LABELS: Record<string, string> = {
  HUF: 'Hindu Undivided Family (HUF)',
  LLP: 'Limited Liability Partnership (LLP)',
};

/* ── PAN Validation ───────────────────────────────────────────────────────── */
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

function validatePAN(val: string): string {
  if (!val) return 'PAN number is required';
  const upper = val.toUpperCase().trim();
  if (upper.length !== 10) return 'PAN must be exactly 10 characters';
  if (!PAN_REGEX.test(upper))
    return 'Invalid PAN format. Expected: ABCDE1234F (5 letters, 4 digits, 1 letter)';
  return '';
}

function validateOrgType(val: string): string {
  if (!val) return 'Please select your organisation type';
  if (!ORGANIZATION_TYPES.includes(val)) return 'Invalid organisation type selected';
  return '';
}

/* ── Component ─────────────────────────────────────────────────────────────── */
export default function Step2Page() {
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  const [orgType, setOrgType] = useState('');
  const [pan, setPan] = useState('');
  const [touched, setTouched] = useState({ orgType: false, pan: false });
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionToken, setSessionToken] = useState('');
  const [entrepreneurName, setEntrepreneurName] = useState('');

  // Load session data from sessionStorage
  useEffect(() => {
    const token = sessionStorage.getItem('udyam_session');
    const storedName = sessionStorage.getItem('udyam_name');

    if (!token) {
      // No valid session – redirect back to Step 1
      router.replace('/');
      return;
    }
    setSessionToken(token);
    setEntrepreneurName(storedName || '');
  }, [router]);

  // Derived validation
  const orgTypeError = touched.orgType ? validateOrgType(orgType) : '';
  const panError = touched.pan ? validatePAN(pan) : '';
  const isFormValid = !validateOrgType(orgType) && !validatePAN(pan);

  // PAN: auto-uppercase
  const handlePanChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const upper = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    setPan(upper);
    setApiError('');
  };

  /* ── Submit Step 2 ─────────────────────────────────────────────────────── */
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setTouched({ orgType: true, pan: true });

      const orgErr = validateOrgType(orgType);
      const panErr = validatePAN(pan);
      if (orgErr || panErr) return;

      setIsLoading(true);
      setApiError('');

      try {
        // Step 1: Validate PAN
        const panRes = await fetch(`${API_URL}/api/validate-pan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_token: sessionToken,
            organization_type: orgType,
            pan_number: pan.toUpperCase(),
          }),
        });

        const panData = await panRes.json();

        if (!panRes.ok || !panData.success) {
          const errors = panData.errors || {};
          setApiError(
            errors.pan_number || errors.organization_type || panData.message || 'PAN validation failed.'
          );
          return;
        }

        // Step 2: Full submit
        const submitRes = await fetch(`${API_URL}/api/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_token: sessionToken,
            aadhaar_number: sessionStorage.getItem('udyam_aadhaar') || '000000000000',
            entrepreneur_name: entrepreneurName || 'Applicant',
            organization_type: orgType,
            pan_number: pan.toUpperCase(),
          }),
        });

        const submitData = await submitRes.json();

        if (submitRes.ok && submitData.success) {
          // Store submission ID for success page
          sessionStorage.setItem('udyam_submission_id', submitData.submission_id);
          sessionStorage.setItem('udyam_org_type', orgType);
          sessionStorage.setItem('udyam_pan', pan.toUpperCase());
          router.push('/success');
        } else {
          setApiError(submitData.message || 'Submission failed. Please try again.');
        }
      } catch {
        setApiError('Network error. Please ensure the backend server is running.');
      } finally {
        setIsLoading(false);
      }
    },
    [orgType, pan, sessionToken, entrepreneurName, router, API_URL]
  );

  return (
    <div className="page-wrapper">
      <SiteHeader />
      <StepTracker currentStep={2} step1Completed={true} />

      <main className="main-content" id="main-content">
        <div className="form-card">
          {/* Card Header */}
          <div className="form-card-header">
            <div className="step-badge">
              <span>📋</span>
              Step 2 of 2
            </div>
            <h2>PAN Verification</h2>
            <p>
              {entrepreneurName ? `Welcome, ${entrepreneurName}! ` : ''}
              Select your organisation type and enter your PAN number.
              It will be verified against the Income Tax Department records.
            </p>
          </div>

          {/* Card Body */}
          <div className="form-card-body">
            {/* Success from Step 1 */}
            <div className="alert alert-success mb-4">
              <span className="alert-icon">✅</span>
              <span>
                <strong>Aadhaar verified successfully!</strong> Please complete your PAN details.
              </span>
            </div>

            {/* API Error */}
            {apiError && (
              <div className="alert alert-error mb-4" role="alert">
                <span className="alert-icon">❌</span>
                <span>{apiError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate aria-label="PAN verification form">
              {/* Organisation Type */}
              <div className="form-group">
                <label htmlFor="org-type" className="form-label">
                  Type of Organisation <span className="required" aria-hidden="true">*</span>
                </label>
                <select
                  id="org-type"
                  name="organization_type"
                  className={`form-select ${
                    touched.orgType
                      ? orgTypeError ? 'invalid' : orgType ? 'valid' : ''
                      : ''
                  }`}
                  value={orgType}
                  onChange={(e) => {
                    setOrgType(e.target.value);
                    setApiError('');
                  }}
                  onBlur={() => setTouched((t) => ({ ...t, orgType: true }))}
                  aria-required="true"
                  aria-invalid={!!orgTypeError}
                  aria-describedby={orgTypeError ? 'org-type-error' : undefined}
                  disabled={isLoading}
                >
                  <option value="">-- Select Organisation Type --</option>
                  {ORGANIZATION_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {ORG_LABELS[type] || type}
                    </option>
                  ))}
                </select>

                {orgTypeError ? (
                  <p id="org-type-error" className="field-error" role="alert">
                    <span aria-hidden="true">⚠️</span> {orgTypeError}
                  </p>
                ) : orgType ? (
                  <p className="field-success">
                    <span aria-hidden="true">✅</span> Organisation type selected
                  </p>
                ) : (
                  <p className="field-hint">
                    Select the legal structure of your enterprise
                  </p>
                )}
              </div>

              {/* PAN Number */}
              <div className="form-group">
                <label htmlFor="pan-number" className="form-label">
                  PAN Number <span className="required" aria-hidden="true">*</span>
                </label>
                <div className="input-wrapper">
                  <span className="input-icon" aria-hidden="true">🪪</span>
                  <input
                    id="pan-number"
                    name="pan_number"
                    type="text"
                    className={`form-input has-icon ${
                      touched.pan
                        ? panError ? 'invalid' : pan.length === 10 && PAN_REGEX.test(pan) ? 'valid' : ''
                        : ''
                    }`}
                    placeholder="e.g., ABCDE1234F"
                    value={pan}
                    onChange={handlePanChange}
                    onBlur={() => setTouched((t) => ({ ...t, pan: true }))}
                    maxLength={10}
                    autoComplete="off"
                    aria-required="true"
                    aria-invalid={!!panError}
                    aria-describedby={panError ? 'pan-error' : 'pan-hint'}
                    disabled={isLoading}
                    style={{ letterSpacing: '0.1em', fontFamily: 'monospace', fontSize: '1.1rem' }}
                  />
                </div>
                {panError ? (
                  <p id="pan-error" className="field-error" role="alert">
                    <span aria-hidden="true">⚠️</span> {panError}
                  </p>
                ) : pan.length === 10 && PAN_REGEX.test(pan) ? (
                  <p className="field-success">
                    <span aria-hidden="true">✅</span> Valid PAN format
                  </p>
                ) : (
                  <p id="pan-hint" className="field-hint">
                    Format: 5 uppercase letters + 4 digits + 1 uppercase letter (e.g., ABCDE1234F)
                  </p>
                )}

                {/* PAN format visualiser */}
                <div style={{
                  display: 'flex',
                  gap: '4px',
                  marginTop: '8px',
                  fontSize: '0.7rem',
                  color: 'var(--color-gray-400)',
                }}>
                  {['A','B','C','D','E','1','2','3','4','F'].map((ch, i) => {
                    const actual = pan[i];
                    const isCorrect = actual &&
                      (i < 5 ? /[A-Z]/.test(actual) : i < 9 ? /[0-9]/.test(actual) : /[A-Z]/.test(actual));
                    return (
                      <span key={i} style={{
                        width: '22px', textAlign: 'center', padding: '2px',
                        borderRadius: '3px', border: '1px solid',
                        borderColor: actual ? (isCorrect ? 'var(--color-india-green)' : 'var(--color-error)') : 'var(--color-gray-300)',
                        background: actual ? (isCorrect ? 'var(--color-success-bg)' : 'var(--color-error-bg)') : 'transparent',
                        color: actual ? (isCorrect ? 'var(--color-india-green)' : 'var(--color-error)') : 'var(--color-gray-400)',
                        fontWeight: 600,
                      }}>
                        {actual || ch}
                      </span>
                    );
                  })}
                  <span style={{ margin: 'auto 4px', color: 'var(--color-gray-400)' }}>
                    ← Type to see live validation
                  </span>
                </div>
              </div>

              {/* Buttons */}
              <div style={{ display: 'flex', gap: '12px', flexDirection: 'column' }}>
                <button
                  id="btn-validate-pan"
                  type="submit"
                  className="btn btn-success btn-full btn-lg"
                  disabled={isLoading || (!isFormValid && (touched.orgType || touched.pan))}
                  aria-busy={isLoading}
                >
                  {isLoading ? (
                    <>
                      <span className="btn-spinner" aria-hidden="true" />
                      Validating PAN...
                    </>
                  ) : (
                    <>✅ Validate &amp; Submit</>
                  )}
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-full"
                  onClick={() => router.push('/')}
                  disabled={isLoading}
                >
                  ← Back to Step 1
                </button>
              </div>

              <p className="field-hint text-center mt-4">
                🔒 PAN is verified against the Income Tax Department database.
              </p>
            </form>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
