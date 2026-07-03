'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';

interface OTPModalProps {
  isOpen: boolean;
  aadhaarNumber: string;
  sessionToken: string;
  onVerified: () => void;
  onClose: () => void;
  onResendOTP: () => Promise<void>;
  demoMode?: boolean;
}

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 30; // seconds

const OTPModal: React.FC<OTPModalProps> = ({
  isOpen,
  aadhaarNumber,
  sessionToken,
  onVerified,
  onClose,
  onResendOTP,
  demoMode = true,
}) => {
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  // Mask Aadhaar for display (show only last 4 digits)
  const maskedAadhaar = aadhaarNumber
    ? 'XXXX XXXX ' + aadhaarNumber.slice(-4)
    : '';

  // Countdown timer
  useEffect(() => {
    if (!isOpen) return;
    setCountdown(RESEND_COOLDOWN);
    setCanResend(false);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  // Auto-focus first input when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } else {
      // Reset OTP when modal closes
      setOtp(Array(OTP_LENGTH).fill(''));
      setError('');
    }
  }, [isOpen]);

  const handleChange = useCallback(
    (index: number, value: string) => {
      // Accept only digits
      const digit = value.replace(/\D/g, '').slice(-1);
      const newOtp = [...otp];
      newOtp[index] = digit;
      setOtp(newOtp);
      setError('');

      // Auto-advance to next input
      if (digit && index < OTP_LENGTH - 1) {
        inputRefs.current[index + 1]?.focus();
      }

      // Auto-submit when all digits entered
      if (digit && index === OTP_LENGTH - 1 && newOtp.every(Boolean)) {
        handleVerify(newOtp.join(''));
      }
    },
    [otp]
  );

  const handleKeyDown = useCallback(
    (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Backspace') {
        if (!otp[index] && index > 0) {
          inputRefs.current[index - 1]?.focus();
          const newOtp = [...otp];
          newOtp[index - 1] = '';
          setOtp(newOtp);
        }
      } else if (e.key === 'ArrowLeft' && index > 0) {
        inputRefs.current[index - 1]?.focus();
      } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    },
    [otp]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      e.preventDefault();
      const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
      if (pasted.length === OTP_LENGTH) {
        setOtp(pasted.split(''));
        inputRefs.current[OTP_LENGTH - 1]?.focus();
        handleVerify(pasted);
      }
    },
    []
  );

  const handleVerify = useCallback(
    async (otpValue?: string) => {
      const otpString = otpValue || otp.join('');
      if (otpString.length < OTP_LENGTH) {
        setError('Please enter all 6 digits of the OTP.');
        return;
      }

      setIsLoading(true);
      setError('');

      try {
        const res = await fetch(`${API_URL}/api/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_token: sessionToken, otp: otpString }),
        });

        const data = await res.json();

        if (res.ok && data.success) {
          onVerified();
        } else {
          const errorMsg =
            data.errors?.otp || data.message || 'OTP verification failed. Please try again.';
          setError(errorMsg);
          // Reset OTP on failure
          setOtp(Array(OTP_LENGTH).fill(''));
          setTimeout(() => inputRefs.current[0]?.focus(), 100);
        }
      } catch {
        setError('Network error. Please check your connection and try again.');
      } finally {
        setIsLoading(false);
      }
    },
    [otp, sessionToken, onVerified, API_URL]
  );

  const handleResend = useCallback(async () => {
    if (!canResend) return;
    setOtp(Array(OTP_LENGTH).fill(''));
    setError('');
    setCanResend(false);
    setCountdown(RESEND_COOLDOWN);

    try {
      await onResendOTP();
    } catch {
      setError('Failed to resend OTP. Please try again.');
    }

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [canResend, onResendOTP]);

  // Close on overlay click
  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="otp-modal-title"
      onClick={handleOverlayClick}
    >
      <div className="modal-box">
        {/* Modal Header */}
        <div className="modal-header">
          <span className="modal-icon" aria-hidden="true">📱</span>
          <h3 id="otp-modal-title">OTP Verification</h3>
          <p>
            Enter the 6-digit OTP sent to your Aadhaar-registered mobile
            {maskedAadhaar && ` (${maskedAadhaar})`}
          </p>
        </div>

        {/* Modal Body */}
        <div className="modal-body">
          {/* Demo hint */}
          {demoMode && (
            <div className="demo-hint" role="note">
              🧪 Demo Mode – Use this OTP to verify:
              <strong>1 2 3 4 5 6</strong>
            </div>
          )}

          {/* OTP Boxes */}
          <div className="otp-boxes" role="group" aria-label="OTP input">
            {otp.map((digit, index) => (
              <input
                key={index}
                id={`otp-box-${index}`}
                ref={(el) => { inputRefs.current[index] = el; }}
                className={`otp-box ${digit ? 'filled' : ''}`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                aria-label={`OTP digit ${index + 1}`}
                disabled={isLoading}
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
              />
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="alert alert-error mb-4" role="alert">
              <span className="alert-icon">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Timer / Resend */}
          <div className="otp-timer">
            {canResend ? (
              <span>
                Didn&apos;t receive OTP?{' '}
                <button
                  className="resend-btn"
                  onClick={handleResend}
                  aria-label="Resend OTP"
                >
                  Resend OTP
                </button>
              </span>
            ) : (
              <span>
                Resend OTP in{' '}
                <span className="countdown" aria-live="polite">
                  {countdown}s
                </span>
              </span>
            )}
          </div>

          {/* Verify Button */}
          <button
            id="btn-verify-otp"
            className="btn btn-saffron btn-full btn-lg"
            onClick={() => handleVerify()}
            disabled={isLoading || otp.filter(Boolean).length < OTP_LENGTH}
            aria-busy={isLoading}
          >
            {isLoading ? (
              <>
                <span className="btn-spinner" aria-hidden="true" />
                Verifying...
              </>
            ) : (
              <>✅ Verify OTP</>
            )}
          </button>

          {/* Cancel */}
          <div className="text-center mt-4">
            <button
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              style={{ border: 'none', color: 'var(--color-gray-500)' }}
            >
              ← Go back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OTPModal;
