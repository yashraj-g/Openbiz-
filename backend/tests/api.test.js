/**
 * Integration / API tests for Udyam Registration API endpoints.
 *
 * Tests use supertest against the Express app without a real DB
 * (in-memory fallback is automatically used when DATABASE_URL is not set).
 *
 * Coverage:
 *   GET  /api/health
 *   POST /api/validate-aadhaar
 *   POST /api/verify-otp
 *   POST /api/validate-pan
 *   POST /api/submit
 *   GET  /api/submissions
 */

'use strict';

// Force demo mode + strict in-memory mode for tests
process.env.OTP_DEMO_MODE = 'true';
process.env.NODE_ENV = 'test';
// Use a clearly invalid URL so isDbConfigured() returns false
delete process.env.DATABASE_URL;

const request = require('supertest');
const app = require('../src/index');

// ─── /api/health ─────────────────────────────────────────────────────────────
describe('GET /api/health', () => {
  it('returns 200 with healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('healthy');
  });
});

// ─── /api/validate-aadhaar ───────────────────────────────────────────────────
describe('POST /api/validate-aadhaar', () => {
  it('returns 200 and session_token for valid input', async () => {
    const res = await request(app).post('/api/validate-aadhaar').send({
      aadhaar_number: '234567890123',
      entrepreneur_name: 'Rajesh Kumar',
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.session_token).toBeDefined();
    expect(typeof res.body.session_token).toBe('string');
    expect(res.body.session_token.length).toBe(64); // 32 bytes hex
  });

  it('returns 400 for missing aadhaar_number', async () => {
    const res = await request(app).post('/api/validate-aadhaar').send({
      entrepreneur_name: 'Rajesh Kumar',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.aadhaar_number).toBeDefined();
  });

  it('returns 400 for invalid aadhaar (11 digits)', async () => {
    const res = await request(app).post('/api/validate-aadhaar').send({
      aadhaar_number: '23456789012', // 11 digits
      entrepreneur_name: 'Rajesh Kumar',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.aadhaar_number).toMatch(/12 numeric digits/i);
  });

  it('returns 400 for Aadhaar starting with 0', async () => {
    const res = await request(app).post('/api/validate-aadhaar').send({
      aadhaar_number: '023456789012',
      entrepreneur_name: 'Rajesh Kumar',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.aadhaar_number).toMatch(/cannot begin with 0 or 1/i);
  });

  it('returns 400 for missing entrepreneur name', async () => {
    const res = await request(app).post('/api/validate-aadhaar').send({
      aadhaar_number: '234567890123',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.entrepreneur_name).toBeDefined();
  });

  it('returns 400 for invalid name (single character)', async () => {
    const res = await request(app).post('/api/validate-aadhaar').send({
      aadhaar_number: '234567890123',
      entrepreneur_name: 'A',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.entrepreneur_name).toBeDefined();
  });
});

// ─── /api/verify-otp ─────────────────────────────────────────────────────────
describe('POST /api/verify-otp', () => {
  let sessionToken;

  beforeEach(async () => {
    // Acquire a fresh session for each test
    const res = await request(app).post('/api/validate-aadhaar').send({
      aadhaar_number: '234567890123',
      entrepreneur_name: 'Test User',
    });
    sessionToken = res.body.session_token;
  });

  it('returns 200 for correct OTP (demo: 123456)', async () => {
    const res = await request(app).post('/api/verify-otp').send({
      session_token: sessionToken,
      otp: '123456',
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('returns 400 for incorrect OTP', async () => {
    const res = await request(app).post('/api/verify-otp').send({
      session_token: sessionToken,
      otp: '000000',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.otp).toMatch(/invalid otp/i);
  });

  it('returns 400 for invalid OTP format (5 digits)', async () => {
    const res = await request(app).post('/api/verify-otp').send({
      session_token: sessionToken,
      otp: '12345',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.otp).toMatch(/exactly 6/i);
  });

  it('returns 400 for missing session_token', async () => {
    const res = await request(app).post('/api/verify-otp').send({ otp: '123456' });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.session_token).toBeDefined();
  });

  it('returns 404 for unknown session token', async () => {
    const res = await request(app).post('/api/verify-otp').send({
      session_token: 'deadbeef'.repeat(8),
      otp: '123456',
    });
    expect(res.statusCode).toBe(404);
  });
});

// ─── /api/validate-pan ───────────────────────────────────────────────────────
describe('POST /api/validate-pan', () => {
  let sessionToken;

  beforeEach(async () => {
    // Full Step 1 flow
    const step1 = await request(app).post('/api/validate-aadhaar').send({
      aadhaar_number: '234567890123',
      entrepreneur_name: 'Test User',
    });
    sessionToken = step1.body.session_token;

    await request(app).post('/api/verify-otp').send({
      session_token: sessionToken,
      otp: '123456',
    });
  });

  it('returns 200 for valid PAN + org type', async () => {
    const res = await request(app).post('/api/validate-pan').send({
      session_token: sessionToken,
      organization_type: 'Proprietorship',
      pan_number: 'ABCDE1234F',
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.pan_number).toBe('ABCDE1234F');
  });

  it('returns 400 for invalid PAN format', async () => {
    const res = await request(app).post('/api/validate-pan').send({
      session_token: sessionToken,
      organization_type: 'Proprietorship',
      pan_number: 'INVALID',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.pan_number).toMatch(/invalid pan format/i);
  });

  it('returns 400 for invalid organisation type', async () => {
    const res = await request(app).post('/api/validate-pan').send({
      session_token: sessionToken,
      organization_type: 'FakeOrg',
      pan_number: 'ABCDE1234F',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.organization_type).toBeDefined();
  });

  it('returns 400 for missing session_token', async () => {
    const res = await request(app).post('/api/validate-pan').send({
      organization_type: 'Proprietorship',
      pan_number: 'ABCDE1234F',
    });
    expect(res.statusCode).toBe(400);
  });
});

// ─── /api/submit ─────────────────────────────────────────────────────────────
describe('POST /api/submit', () => {
  const validPayload = {
    aadhaar_number: '234567890123',
    entrepreneur_name: 'Rajesh Kumar',
    organization_type: 'Proprietorship',
    pan_number: 'ABCDE1234F',
  };

  it('returns 201 for valid complete payload', async () => {
    const res = await request(app).post('/api/submit').send(validPayload);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.submission_id).toBeDefined();
    expect(res.body.data.pan_number).toBe('ABCDE1234F');
  });

  it('returns 400 for invalid PAN in submit', async () => {
    const res = await request(app).post('/api/submit').send({
      ...validPayload,
      pan_number: 'BADPAN',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.pan_number).toBeDefined();
  });

  it('returns 400 for invalid Aadhaar in submit', async () => {
    const res = await request(app).post('/api/submit').send({
      ...validPayload,
      aadhaar_number: '123',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.aadhaar_number).toBeDefined();
  });

  it('returns 400 for empty body', async () => {
    const res = await request(app).post('/api/submit').send({});
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('stores PAN in uppercase even if submitted lowercase', async () => {
    const res = await request(app).post('/api/submit').send({
      ...validPayload,
      pan_number: 'abcde1234f',
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.pan_number).toBe('ABCDE1234F');
  });
});

// ─── /api/submissions ─────────────────────────────────────────────────────────
describe('GET /api/submissions', () => {
  it('returns 200 with array of submissions', async () => {
    const res = await request(app).get('/api/submissions');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

// ─── 404 handler ─────────────────────────────────────────────────────────────
describe('Unknown routes', () => {
  it('returns 404 for unknown GET route', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res.statusCode).toBe(404);
  });

  it('returns 404 for unknown POST route', async () => {
    const res = await request(app).post('/api/nonexistent').send({});
    expect(res.statusCode).toBe(404);
  });
});
