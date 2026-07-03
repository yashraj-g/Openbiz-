'use client';

import { useRouter } from 'next/navigation';
import { useState, useCallback } from 'react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import StepTracker from '@/components/StepTracker';
import OTPModal from '@/components/OTPModal';

/* ── Validation helpers (client-side mirror of backend rules) ─────────────── */
const AADHAAR_REGEX = /^\d{12}$/;
const NAME_REGEX = /^[A-Za-z .]{2,100}$/;

function validateAadhaar(val: string): string {
  if (!val) return 'Aadhaar number is required';
  const cleaned = val.replace(/\s/g, '');
  if (!AADHAAR_REGEX.test(cleaned)) return 'Aadhaar must be exactly 12 numeric digits';
  if (/^[01]/.test(cleaned)) return 'Aadhaar number cannot begin with 0 or 1';
  return '';
}

function validateName(val: string): string {
  if (!val || !val.trim()) return 'Entrepreneur name is required';
  if (val.trim().length < 2) return 'Name must be at least 2 characters';
  if (val.trim().length > 100) return 'Name must not exceed 100 characters';
  if (!NAME_REGEX.test(val.trim())) return 'Name must contain only alphabets, spaces, and dots';
  return '';
}

/* ── Component ─────────────────────────────────────────────────────────────── */
export default function Step1Page() {
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  // Form state
  const [aadhaar, setAadhaar] = useState('');
  const [name, setName] = useState('');
  const [touched, setTouched] = useState({ aadhaar: false, name: false });
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // OTP Modal state
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [sessionToken, setSessionToken] = useState('');
  const [demoMode, setDemoMode] = useState(true);

  // Derived validation
  const aadhaarError = touched.aadhaar ? validateAadhaar(aadhaar.replace(/\s/g, '')) : '';
  const nameError = touched.name ? validateName(name) : '';

  const isFormValid =
    !validateAadhaar(aadhaar.replace(/\s/g, '')) && !validateName(name);

  /* ── Aadhaar input formatter (auto-spaces: XXXX XXXX XXXX) ─────────────── */
  const handleAadhaarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 12);
    // Format with spaces for display
    const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
    setAadhaar(formatted);
    setApiError('');
  };

  /* ── Submit Step 1: send to backend ─────────────────────────────────────── */
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setTouched({ aadhaar: true, name: true });

      const cleanedAadhaar = aadhaar.replace(/\s/g, '');
      const aadhaarErr = validateAadhaar(cleanedAadhaar);
      const nameErr = validateName(name);
      if (aadhaarErr || nameErr) return;

      setIsLoading(true);
      setApiError('');

      try {
        const res = await fetch(`${API_URL}/api/validate-aadhaar`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            aadhaar_number: cleanedAadhaar,
            entrepreneur_name: name.trim(),
          }),
        });

        const data = await res.json();

        if (res.ok && data.success) {
          setSessionToken(data.session_token);
          setDemoMode(data.demo_mode ?? true);
          // Store for Step 2
          sessionStorage.setItem('udyam_session', data.session_token);
          sessionStorage.setItem('udyam_name', name.trim());
          sessionStorage.setItem('udyam_aadhaar', cleanedAadhaar);
          setShowOTPModal(true);
        } else {
          const errors = data.errors || {};
          if (errors.aadhaar_number) {
            setApiError(`Aadhaar: ${errors.aadhaar_number}`);
          } else if (errors.entrepreneur_name) {
            setApiError(`Name: ${errors.entrepreneur_name}`);
          } else {
            setApiError(data.message || 'Failed to validate Aadhaar. Please try again.');
          }
        }
      } catch {
        setApiError('Unable to connect to server. Please ensure the backend is running on port 5000.');
      } finally {
        setIsLoading(false);
      }
    },
    [aadhaar, name, API_URL]
  );

  /* ── OTP verified: go to Step 2 ──────────────────────────────────────────── */
  const handleOTPVerified = useCallback(() => {
    setShowOTPModal(false);
    router.push('/step2');
  }, [router]);

  /* ── Resend OTP ──────────────────────────────────────────────────────────── */
  const handleResendOTP = useCallback(async () => {
    const cleanedAadhaar = aadhaar.replace(/\s/g, '');
    const res = await fetch(`${API_URL}/api/validate-aadhaar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        aadhaar_number: cleanedAadhaar,
        entrepreneur_name: name.trim(),
      }),
    });
    const data = await res.json();
    if (data.session_token) {
      setSessionToken(data.session_token);
      sessionStorage.setItem('udyam_session', data.session_token);
    }
  }, [aadhaar, name, API_URL]);

  return (
    <div className="page-wrapper">
      <SiteHeader />
      <StepTracker currentStep={1} />

      <main className="main-content" id="main-content">
        <div className="form-card" role="main">
          {/* Card Header */}
          <div className="form-card-header">
            <div className="step-badge">
              <span>📋</span>
              Step 1 of 2
            </div>
            <h2>Aadhaar Verification</h2>
            <p>
              Enter your 12-digit Aadhaar number and your name as on the Aadhaar card.
              An OTP will be sent to your registered mobile number.
            </p>
          </div>

          {/* Card Body */}
          <div className="form-card-body">
            {/* Info alert */}
            <div className="alert alert-info mb-4">
              <span className="alert-icon">ℹ️</span>
              <div>
                <strong>Before you begin:</strong> Your Aadhaar must be linked to a valid mobile number
                to receive the OTP for verification.
              </div>
            </div>

            {/* API Error */}
            {apiError && (
              <div className="alert alert-error mb-4" role="alert">
                <span className="alert-icon">❌</span>
                <span>{apiError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate aria-label="Aadhaar verification form">
              {/* Aadhaar Number */}
              <div className="form-group">
                <label htmlFor="aadhaar" className="form-label">
                  Aadhaar Number <span className="required" aria-hidden="true">*</span>
                </label>
                <div className="input-wrapper">
                  <span className="input-icon" aria-hidden="true">🪪</span>
                  <input
                    id="aadhaar"
                    name="aadhaar"
                    type="text"
                    inputMode="numeric"
                    className={`form-input has-icon ${
                      touched.aadhaar
                        ? aadhaarError ? 'invalid' : aadhaar.replace(/\s/g,'').length === 12 ? 'valid' : ''
                        : ''
                    }`}
                    placeholder="XXXX XXXX XXXX"
                    value={aadhaar}
                    onChange={handleAadhaarChange}
                    onBlur={() => setTouched((t) => ({ ...t, aadhaar: true }))}
                    maxLength={14} // 12 digits + 2 spaces
                    autoComplete="off"
                    aria-required="true"
                    aria-invalid={!!aadhaarError}
                    aria-describedby={aadhaarError ? 'aadhaar-error' : 'aadhaar-hint'}
                    disabled={isLoading}
                  />
                </div>
                {aadhaarError ? (
                  <p id="aadhaar-error" className="field-error" role="alert">
                    <span aria-hidden="true">⚠️</span> {aadhaarError}
                  </p>
                ) : aadhaar.replace(/\s/g,'').length === 12 ? (
                  <p className="field-success">
                    <span aria-hidden="true">✅</span> Valid Aadhaar format
                  </p>
                ) : (
                  <p id="aadhaar-hint" className="field-hint">
                    Enter your 12-digit Aadhaar number (digits only)
                  </p>
                )}
              </div>

              {/* Entrepreneur Name */}
              <div className="form-group">
                <label htmlFor="entrepreneur-name" className="form-label">
                  Name of Entrepreneur <span className="required" aria-hidden="true">*</span>
                </label>
                <div className="input-wrapper">
                  <span className="input-icon" aria-hidden="true">👤</span>
                  <input
                    id="entrepreneur-name"
                    name="entrepreneur_name"
                    type="text"
                    className={`form-input has-icon ${
                      touched.name
                        ? nameError ? 'invalid' : name.trim().length >= 2 ? 'valid' : ''
                        : ''
                    }`}
                    placeholder="Enter name as on Aadhaar card"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setApiError('');
                    }}
                    onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                    maxLength={100}
                    autoComplete="name"
                    aria-required="true"
                    aria-invalid={!!nameError}
                    aria-describedby={nameError ? 'name-error' : 'name-hint'}
                    disabled={isLoading}
                  />
                </div>
                {nameError ? (
                  <p id="name-error" className="field-error" role="alert">
                    <span aria-hidden="true">⚠️</span> {nameError}
                  </p>
                ) : name.trim().length >= 2 ? (
                  <p className="field-success">
                    <span aria-hidden="true">✅</span> Name looks good
                  </p>
                ) : (
                  <p id="name-hint" className="field-hint">
                    Enter name exactly as it appears on your Aadhaar card
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button
                id="btn-generate-otp"
                type="submit"
                className="btn btn-primary btn-full btn-lg"
                disabled={isLoading || (!isFormValid && (touched.aadhaar || touched.name))}
                aria-busy={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="btn-spinner" aria-hidden="true" />
                    Sending OTP...
                  </>
                ) : (
                  <>📨 Validate &amp; Generate OTP</>
                )}
              </button>

              <p className="field-hint text-center mt-4">
                🔒 Your data is secured and processed as per the UIDAI guidelines.
              </p>
            </form>
          </div>
        </div>
      </main>

      <SiteFooter />

      {/* OTP Verification Modal */}
      <OTPModal
        isOpen={showOTPModal}
        aadhaarNumber={aadhaar.replace(/\s/g, '')}
        sessionToken={sessionToken}
        onVerified={handleOTPVerified}
        onClose={() => setShowOTPModal(false)}
        onResendOTP={handleResendOTP}
        demoMode={demoMode}
      />
    </div>
  );
}
