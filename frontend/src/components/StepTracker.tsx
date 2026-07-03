'use client';

import React from 'react';

type StepStatus = 'pending' | 'active' | 'completed';

interface Step {
  number: number;
  label: string;
  icon: string;
  status: StepStatus;
}

interface StepTrackerProps {
  currentStep: 1 | 2;
  step1Completed?: boolean;
}

const StepTracker: React.FC<StepTrackerProps> = ({ currentStep, step1Completed = false }) => {
  const steps: Step[] = [
    {
      number: 1,
      label: 'Aadhaar Verification',
      icon: step1Completed ? '✓' : '🪪',
      status: step1Completed ? 'completed' : currentStep === 1 ? 'active' : 'pending',
    },
    {
      number: 2,
      label: 'PAN Verification',
      icon: currentStep === 2 && !step1Completed ? '📋' : currentStep > 2 ? '✓' : '📋',
      status: currentStep === 2 ? 'active' : currentStep > 2 ? 'completed' : 'pending',
    },
  ];

  return (
    <nav className="step-tracker" aria-label="Registration progress">
      <div className="step-tracker-inner">
        <div className="steps-row" role="list">
          {steps.map((step, idx) => (
            <React.Fragment key={step.number}>
              <div
                className="step-item"
                role="listitem"
                aria-current={step.status === 'active' ? 'step' : undefined}
              >
                <div className="step-icon-wrap">
                  <div
                    className={`step-bubble ${step.status}`}
                    aria-label={`Step ${step.number}: ${step.label} – ${step.status}`}
                  >
                    {step.status === 'completed' ? '✓' : step.number}
                  </div>
                  <span className={`step-label ${step.status}`}>{step.label}</span>
                </div>
              </div>

              {/* Connector between steps */}
              {idx < steps.length - 1 && (
                <div
                  className={`step-connector ${step.status === 'completed' ? 'completed' : ''}`}
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default StepTracker;
