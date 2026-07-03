'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export default function SuccessPage() {
  const router = useRouter();
  const [submissionId, setSubmissionId] = useState('');
  const [entrepreneurName, setEntrepreneurName] = useState('');
  const [orgType, setOrgType] = useState('');
  const [pan, setPan] = useState('');

  useEffect(() => {
    const id = sessionStorage.getItem('udyam_submission_id');
    const name = sessionStorage.getItem('udyam_name');
    const org = sessionStorage.getItem('udyam_org_type');
    const panNum = sessionStorage.getItem('udyam_pan');

    // If no submission data, redirect to home
    if (!id && !name) {
      router.replace('/');
      return;
    }

    setSubmissionId(id || '');
    setEntrepreneurName(name || '');
    setOrgType(org || '');
    setPan(panNum || '');
  }, [router]);

  const handleNewRegistration = () => {
    // Clear session storage and start fresh
    sessionStorage.clear();
    router.push('/');
  };

  return (
    <div className="page-wrapper">
      <SiteHeader />

      <main className="main-content" id="main-content" style={{ alignItems: 'center' }}>
        <div className="success-page" style={{ width: '100%' }}>
          {/* Success Icon */}
          <div className="success-icon-wrap" aria-hidden="true">
            🎉
          </div>

          {/* Success Card */}
          <div className="success-card">
            <h2>Registration Successful!</h2>
            <p className="subtitle">
              Your Udyam Registration application has been submitted successfully.
            </p>

            {/* Submission Details */}
            <div className="submission-details" aria-label="Submission details">
              <h4>Application Summary</h4>

              {submissionId && (
                <div className="detail-row">
                  <span className="detail-label">Reference ID</span>
                  <span className="detail-value mono">{submissionId.slice(0, 8).toUpperCase()}</span>
                </div>
              )}

              {entrepreneurName && (
                <div className="detail-row">
                  <span className="detail-label">Entrepreneur Name</span>
                  <span className="detail-value">{entrepreneurName}</span>
                </div>
              )}

              {orgType && (
                <div className="detail-row">
                  <span className="detail-label">Organisation Type</span>
                  <span className="detail-value">{orgType}</span>
                </div>
              )}

              {pan && (
                <div className="detail-row">
                  <span className="detail-label">PAN Number</span>
                  <span className="detail-value mono">{pan}</span>
                </div>
              )}

              <div className="detail-row">
                <span className="detail-label">Registration Date</span>
                <span className="detail-value">
                  {new Date().toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Status</span>
                <span className="detail-value" style={{ color: 'var(--color-india-green)' }}>
                  ✅ Verified & Submitted
                </span>
              </div>
            </div>

            {/* Next Steps */}
            <div className="alert alert-info mb-4">
              <span className="alert-icon">ℹ️</span>
              <div>
                <strong>What&apos;s next?</strong>
                <ul style={{ marginTop: '8px', paddingLeft: '1rem', fontSize: '0.875rem' }}>
                  <li>Your Udyam Registration Certificate will be generated.</li>
                  <li>It will be sent to your registered email address.</li>
                  <li>The certificate is valid for lifetime with no renewal required.</li>
                </ul>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '12px', flexDirection: 'column' }}>
              <button
                id="btn-print-certificate"
                className="btn btn-primary btn-full btn-lg"
                onClick={() => window.print()}
              >
                🖨️ Print / Download Certificate
              </button>

              <button
                id="btn-new-registration"
                className="btn btn-secondary btn-full"
                onClick={handleNewRegistration}
              >
                📋 New Registration
              </button>
            </div>

            <p className="text-center text-sm text-gray mt-4">
              For queries, call{' '}
              <strong style={{ color: 'var(--color-navy)' }}>1800-11-4000</strong>
              {' '}or visit{' '}
              <Link
                href="https://udyamregistration.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--color-navy)', textDecoration: 'underline' }}
              >
                udyamregistration.gov.in
              </Link>
            </p>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
