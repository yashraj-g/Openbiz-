/**
 * Validation middleware for Udyam Registration form fields.
 * 
 * All regex patterns are derived from the official Udyam portal
 * and UIDAI/Income Tax guidelines.
 */

'use strict';

// ─── Constants ────────────────────────────────────────────────────────────────
const PATTERNS = {
  AADHAAR: /^\d{12}$/,
  NAME: /^[A-Za-z .]{2,100}$/,
  OTP: /^\d{6}$/,
  PAN: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
};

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

// ─── Field validators ─────────────────────────────────────────────────────────

/**
 * Validate Aadhaar number.
 * Rules: exactly 12 digits, cannot start with 0 or 1.
 * @param {string} aadhaar
 * @returns {{ valid: boolean, message?: string }}
 */
function validateAadhaar(aadhaar) {
  if (!aadhaar || typeof aadhaar !== 'string') {
    return { valid: false, message: 'Aadhaar number is required' };
  }
  const trimmed = aadhaar.trim();
  if (!PATTERNS.AADHAAR.test(trimmed)) {
    return { valid: false, message: 'Aadhaar must be exactly 12 numeric digits' };
  }
  if (/^[01]/.test(trimmed)) {
    return { valid: false, message: 'Aadhaar number cannot begin with 0 or 1' };
  }
  return { valid: true };
}

/**
 * Validate entrepreneur name.
 * Rules: 2–100 characters, alphabets and spaces/dots only.
 * @param {string} name
 * @returns {{ valid: boolean, message?: string }}
 */
function validateName(name) {
  if (!name || typeof name !== 'string') {
    return { valid: false, message: 'Entrepreneur name is required' };
  }
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { valid: false, message: 'Name must be at least 2 characters long' };
  }
  if (trimmed.length > 100) {
    return { valid: false, message: 'Name must not exceed 100 characters' };
  }
  if (!PATTERNS.NAME.test(trimmed)) {
    return { valid: false, message: 'Name must contain only alphabets, spaces, and dots' };
  }
  return { valid: true };
}

/**
 * Validate OTP.
 * Rules: exactly 6 numeric digits.
 * @param {string} otp
 * @returns {{ valid: boolean, message?: string }}
 */
function validateOTP(otp) {
  if (!otp || typeof otp !== 'string') {
    return { valid: false, message: 'OTP is required' };
  }
  const trimmed = otp.trim();
  if (!PATTERNS.OTP.test(trimmed)) {
    return { valid: false, message: 'OTP must be exactly 6 numeric digits' };
  }
  return { valid: true };
}

/**
 * Validate PAN number.
 * Rules: [A-Z]{5}[0-9]{4}[A-Z]{1}
 * @param {string} pan
 * @returns {{ valid: boolean, message?: string }}
 */
function validatePAN(pan) {
  if (!pan || typeof pan !== 'string') {
    return { valid: false, message: 'PAN number is required' };
  }
  const trimmed = pan.trim().toUpperCase();
  if (!PATTERNS.PAN.test(trimmed)) {
    return {
      valid: false,
      message: 'Invalid PAN format. Must be in format ABCDE1234F (5 uppercase letters, 4 digits, 1 uppercase letter)',
    };
  }
  return { valid: true };
}

/**
 * Validate organisation type.
 * Must be one of the allowed enum values.
 * @param {string} orgType
 * @returns {{ valid: boolean, message?: string }}
 */
function validateOrganizationType(orgType) {
  if (!orgType || typeof orgType !== 'string') {
    return { valid: false, message: 'Organisation type is required' };
  }
  if (!ORGANIZATION_TYPES.includes(orgType.trim())) {
    return { valid: false, message: `Invalid organisation type. Must be one of: ${ORGANIZATION_TYPES.join(', ')}` };
  }
  return { valid: true };
}

// ─── Express middleware factories ──────────────────────────────────────────────

/**
 * Middleware: validate Aadhaar request body.
 * Expects: { aadhaar_number, entrepreneur_name }
 */
function validateAadhaarRequest(req, res, next) {
  const { aadhaar_number, entrepreneur_name } = req.body;
  const errors = {};

  const aadhaarResult = validateAadhaar(aadhaar_number);
  if (!aadhaarResult.valid) errors.aadhaar_number = aadhaarResult.message;

  const nameResult = validateName(entrepreneur_name);
  if (!nameResult.valid) errors.entrepreneur_name = nameResult.message;

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, errors });
  }
  next();
}

/**
 * Middleware: validate OTP verification request.
 * Expects: { session_token, otp }
 */
function validateOTPRequest(req, res, next) {
  const { session_token, otp } = req.body;
  const errors = {};

  if (!session_token || typeof session_token !== 'string' || session_token.trim().length === 0) {
    errors.session_token = 'Session token is required';
  }

  const otpResult = validateOTP(otp);
  if (!otpResult.valid) errors.otp = otpResult.message;

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, errors });
  }
  next();
}

/**
 * Middleware: validate PAN request body.
 * Expects: { session_token, organization_type, pan_number }
 */
function validatePANRequest(req, res, next) {
  const { session_token, organization_type, pan_number } = req.body;
  const errors = {};

  if (!session_token || typeof session_token !== 'string' || session_token.trim().length === 0) {
    errors.session_token = 'Session token is required';
  }

  const orgResult = validateOrganizationType(organization_type);
  if (!orgResult.valid) errors.organization_type = orgResult.message;

  const panResult = validatePAN(pan_number);
  if (!panResult.valid) errors.pan_number = panResult.message;

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, errors });
  }
  next();
}

/**
 * Middleware: validate full submission body.
 * Expects all Step 1 + Step 2 fields.
 */
function validateSubmitRequest(req, res, next) {
  const { aadhaar_number, entrepreneur_name, organization_type, pan_number } = req.body;
  const errors = {};

  const aadhaarResult = validateAadhaar(aadhaar_number);
  if (!aadhaarResult.valid) errors.aadhaar_number = aadhaarResult.message;

  const nameResult = validateName(entrepreneur_name);
  if (!nameResult.valid) errors.entrepreneur_name = nameResult.message;

  const orgResult = validateOrganizationType(organization_type);
  if (!orgResult.valid) errors.organization_type = orgResult.message;

  const panResult = validatePAN(pan_number);
  if (!panResult.valid) errors.pan_number = panResult.message;

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, errors });
  }
  next();
}

module.exports = {
  // Validators (pure functions – used in tests)
  validateAadhaar,
  validateName,
  validateOTP,
  validatePAN,
  validateOrganizationType,
  ORGANIZATION_TYPES,
  PATTERNS,
  // Express middleware
  validateAadhaarRequest,
  validateOTPRequest,
  validatePANRequest,
  validateSubmitRequest,
};
