/**
 * Udyam Registration – Submission Routes
 *
 * POST /api/validate-aadhaar  – Step 1: validate Aadhaar + name, issue session, send OTP
 * POST /api/verify-otp        – Step 1: verify OTP
 * POST /api/validate-pan      – Step 2: validate organisation type + PAN
 * POST /api/submit            – Final: store complete submission
 * GET  /api/submissions       – List all submissions (admin)
 * GET  /api/health            – Health check
 */

'use strict';

const express = require('express');
const crypto = require('crypto');
const { prisma } = require('../lib/prisma');
const {
  validateAadhaarRequest,
  validateOTPRequest,
  validatePANRequest,
  validateSubmitRequest,
} = require('../middleware/validation');

const router = express.Router();

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Generate a cryptographically secure session token */
function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

/** Generate a 6-digit OTP */
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/** Hash Aadhaar for secure storage (never store plaintext in OTP table) */
function hashAadhaar(aadhaar) {
  return crypto.createHash('sha256').update(aadhaar + process.env.AADHAAR_SALT || 'udyam-salt').digest('hex');
}

/** OTP expiry in seconds (from env, default 5 min) */
const OTP_EXPIRY_MS = (parseInt(process.env.OTP_EXPIRY_SECONDS, 10) || 300) * 1000;

/** Demo mode: accept 123456 as valid OTP regardless */
const DEMO_MODE = process.env.OTP_DEMO_MODE === 'true';

// ─── In-memory store (fallback when DB not configured) ───────────────────────
// In production, everything goes to Supabase via Prisma.
// In demo/test mode, we use a Map to avoid DB dependency.
const memStore = new Map();

function isDbConfigured() {
  const url = process.env.DATABASE_URL;
  if (!url) return false;
  if (url.includes('your-project')) return false;
  if (url.includes('placeholder')) return false;
  return true;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

/**
 * POST /api/validate-aadhaar
 * Step 1a: Validate Aadhaar + Name, create session, return session_token.
 * In demo mode, OTP is always 123456.
 */
router.post('/validate-aadhaar', validateAadhaarRequest, async (req, res) => {
  try {
    const { aadhaar_number, entrepreneur_name } = req.body;
    const sessionToken = generateSessionToken();
    const otp = DEMO_MODE ? '123456' : generateOTP();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    if (isDbConfigured()) {
      // Persist session and initial submission record to DB
      await prisma.$transaction([
        prisma.udyamSubmission.create({
          data: {
            aadhaar_number: aadhaar_number.trim(),
            entrepreneur_name: entrepreneur_name.trim(),
            session_token: sessionToken,
            status: 'otp_pending',
            ip_address: req.ip || null,
          },
        }),
        prisma.otpSession.create({
          data: {
            session_token: sessionToken,
            aadhaar_hash: hashAadhaar(aadhaar_number.trim()),
            otp_value: otp,
            expires_at: expiresAt,
          },
        }),
      ]);
    } else {
      // In-memory fallback
      memStore.set(`session:${sessionToken}`, {
        aadhaar_number: aadhaar_number.trim(),
        entrepreneur_name: entrepreneur_name.trim(),
        otp,
        otpExpiry: expiresAt,
        otpVerified: false,
      });
    }

    console.log(`[validate-aadhaar] Session created: ${sessionToken.substring(0, 8)}... OTP: ${DEMO_MODE ? '123456 (demo)' : '****'}`);

    return res.status(200).json({
      success: true,
      message: `OTP sent to your Aadhaar-registered mobile number${DEMO_MODE ? ' (Demo: use 123456)' : ''}`,
      session_token: sessionToken,
      demo_mode: DEMO_MODE,
      otp_hint: DEMO_MODE ? '123456' : undefined,
      expires_in_seconds: OTP_EXPIRY_MS / 1000,
    });
  } catch (err) {
    console.error('[validate-aadhaar] Error:', err.message);
    return res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
  }
});

/**
 * POST /api/verify-otp
 * Step 1b: Verify the OTP for a session.
 */
router.post('/verify-otp', validateOTPRequest, async (req, res) => {
  try {
    const { session_token, otp } = req.body;

    let storedOtp, otpExpiry, otpUsed;

    if (isDbConfigured()) {
      const otpRecord = await prisma.otpSession.findUnique({
        where: { session_token },
      });

      if (!otpRecord) {
        return res.status(404).json({ success: false, errors: { session_token: 'Session not found or expired' } });
      }

      storedOtp = otpRecord.otp_value;
      otpExpiry = otpRecord.expires_at;
      otpUsed = otpRecord.used;
    } else {
      const session = memStore.get(`session:${session_token}`);
      if (!session) {
        return res.status(404).json({ success: false, errors: { session_token: 'Session not found or expired' } });
      }
      storedOtp = session.otp;
      otpExpiry = session.otpExpiry;
      otpUsed = session.otpVerified;
    }

    if (otpUsed) {
      return res.status(400).json({ success: false, errors: { otp: 'OTP has already been used' } });
    }

    if (new Date() > new Date(otpExpiry)) {
      return res.status(400).json({ success: false, errors: { otp: 'OTP has expired. Please request a new one.' } });
    }

    if (otp.trim() !== storedOtp) {
      return res.status(400).json({ success: false, errors: { otp: 'Invalid OTP. Please try again.' } });
    }

    // Mark OTP as used and submission as aadhaar_verified
    if (isDbConfigured()) {
      await prisma.$transaction([
        prisma.otpSession.update({ where: { session_token }, data: { used: true } }),
        prisma.udyamSubmission.updateMany({
          where: { session_token },
          data: { aadhaar_verified: true, status: 'pan_pending' },
        }),
      ]);
    } else {
      const session = memStore.get(`session:${session_token}`);
      session.otpVerified = true;
      memStore.set(`session:${session_token}`, session);
    }

    return res.status(200).json({
      success: true,
      message: 'Aadhaar verified successfully. Proceed to Step 2.',
      session_token,
    });
  } catch (err) {
    console.error('[verify-otp] Error:', err.message);
    return res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
  }
});

/**
 * POST /api/validate-pan
 * Step 2: Validate organisation type + PAN number.
 */
router.post('/validate-pan', validatePANRequest, async (req, res) => {
  try {
    const { session_token, organization_type, pan_number } = req.body;

    // Verify session is Aadhaar-verified
    if (isDbConfigured()) {
      const submission = await prisma.udyamSubmission.findFirst({
        where: { session_token, aadhaar_verified: true },
      });
      if (!submission) {
        return res.status(403).json({
          success: false,
          message: 'Aadhaar verification required before PAN validation.',
        });
      }

      await prisma.udyamSubmission.updateMany({
        where: { session_token },
        data: {
          organization_type: organization_type.trim(),
          pan_number: pan_number.trim().toUpperCase(),
          pan_verified: true,
          status: 'complete',
        },
      });
    } else {
      const session = memStore.get(`session:${session_token}`);
      if (!session || !session.otpVerified) {
        return res.status(403).json({
          success: false,
          message: 'Aadhaar verification required before PAN validation.',
        });
      }
      session.organization_type = organization_type.trim();
      session.pan_number = pan_number.trim().toUpperCase();
      session.panVerified = true;
      memStore.set(`session:${session_token}`, session);
    }

    return res.status(200).json({
      success: true,
      message: 'PAN validated successfully. Registration complete.',
      session_token,
      pan_number: pan_number.trim().toUpperCase(),
    });
  } catch (err) {
    console.error('[validate-pan] Error:', err.message);
    return res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
  }
});

/**
 * POST /api/submit
 * Final: validate all fields and create/update full submission.
 */
router.post('/submit', validateSubmitRequest, async (req, res) => {
  try {
    const { aadhaar_number, entrepreneur_name, organization_type, pan_number, session_token } = req.body;

    let submissionId;

    if (isDbConfigured()) {
      let submission;
      if (session_token) {
        // Update existing session
        const existing = await prisma.udyamSubmission.findFirst({ where: { session_token } });
        if (existing) {
          submission = await prisma.udyamSubmission.update({
            where: { id: existing.id },
            data: {
              aadhaar_number: aadhaar_number.trim(),
              entrepreneur_name: entrepreneur_name.trim(),
              organization_type: organization_type.trim(),
              pan_number: pan_number.trim().toUpperCase(),
              aadhaar_verified: true,
              pan_verified: true,
              status: 'complete',
            },
          });
        }
      }

      if (!submission) {
        submission = await prisma.udyamSubmission.create({
          data: {
            aadhaar_number: aadhaar_number.trim(),
            entrepreneur_name: entrepreneur_name.trim(),
            organization_type: organization_type.trim(),
            pan_number: pan_number.trim().toUpperCase(),
            aadhaar_verified: true,
            pan_verified: true,
            status: 'complete',
            ip_address: req.ip || null,
            session_token: session_token || generateSessionToken(),
          },
        });
      }
      submissionId = submission.id;
    } else {
      // In-memory fallback
      submissionId = crypto.randomUUID();
      memStore.set(`submission:${submissionId}`, {
        id: submissionId,
        aadhaar_number: aadhaar_number.trim(),
        entrepreneur_name: entrepreneur_name.trim(),
        organization_type: organization_type.trim(),
        pan_number: pan_number.trim().toUpperCase(),
        status: 'complete',
        created_at: new Date().toISOString(),
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Udyam Registration application submitted successfully!',
      submission_id: submissionId,
      data: {
        entrepreneur_name: entrepreneur_name.trim(),
        organization_type: organization_type.trim(),
        pan_number: pan_number.trim().toUpperCase(),
        status: 'complete',
      },
    });
  } catch (err) {
    console.error('[submit] Error:', err.message);
    return res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
  }
});

/**
 * GET /api/submissions
 * List submissions (for admin/demo purposes).
 */
router.get('/submissions', async (req, res) => {
  try {
    if (isDbConfigured()) {
      const submissions = await prisma.udyamSubmission.findMany({
        orderBy: { created_at: 'desc' },
        take: 50,
        select: {
          id: true,
          entrepreneur_name: true,
          organization_type: true,
          pan_number: true,
          status: true,
          aadhaar_verified: true,
          pan_verified: true,
          created_at: true,
          // Never expose aadhaar_number in listings
        },
      });
      return res.json({ success: true, count: submissions.length, data: submissions });
    }

    // In-memory fallback
    const all = [];
    for (const [key, val] of memStore.entries()) {
      if (key.startsWith('submission:')) {
        const { aadhaar_number, ...safe } = val; // mask Aadhaar
        all.push(safe);
      }
    }
    return res.json({ success: true, count: all.length, data: all });
  } catch (err) {
    console.error('[submissions] Error:', err.message);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
