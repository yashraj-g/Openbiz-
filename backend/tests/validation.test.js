/**
 * Unit tests for form validation logic.
 *
 * Tests cover:
 *   - Aadhaar validation (valid/invalid formats, edge cases)
 *   - Name validation
 *   - OTP validation
 *   - PAN validation (valid/invalid formats, case sensitivity)
 *   - Organisation type validation
 */

'use strict';

const {
  validateAadhaar,
  validateName,
  validateOTP,
  validatePAN,
  validateOrganizationType,
  ORGANIZATION_TYPES,
} = require('../src/middleware/validation');

// ─── Aadhaar Tests ────────────────────────────────────────────────────────────
describe('validateAadhaar', () => {
  describe('valid Aadhaar numbers', () => {
    test('accepts valid 12-digit Aadhaar starting with 2', () => {
      expect(validateAadhaar('234567890123')).toEqual({ valid: true });
    });

    test('accepts valid 12-digit Aadhaar starting with 5', () => {
      expect(validateAadhaar('512345678901')).toEqual({ valid: true });
    });

    test('accepts valid 12-digit Aadhaar starting with 9', () => {
      expect(validateAadhaar('987654321098')).toEqual({ valid: true });
    });

    test('accepts Aadhaar with all identical digits (except 0/1 start)', () => {
      expect(validateAadhaar('222222222222')).toEqual({ valid: true });
    });
  });

  describe('invalid Aadhaar numbers', () => {
    test('rejects null', () => {
      const result = validateAadhaar(null);
      expect(result.valid).toBe(false);
      expect(result.message).toBeTruthy();
    });

    test('rejects empty string', () => {
      const result = validateAadhaar('');
      expect(result.valid).toBe(false);
    });

    test('rejects 11-digit number', () => {
      const result = validateAadhaar('12345678901');
      expect(result.valid).toBe(false);
      expect(result.message).toMatch(/12 numeric digits/i);
    });

    test('rejects 13-digit number', () => {
      const result = validateAadhaar('1234567890123');
      expect(result.valid).toBe(false);
    });

    test('rejects alphabetic characters', () => {
      const result = validateAadhaar('ABCD12345678');
      expect(result.valid).toBe(false);
    });

    test('rejects Aadhaar starting with 0', () => {
      const result = validateAadhaar('012345678901');
      expect(result.valid).toBe(false);
      expect(result.message).toMatch(/cannot begin with 0 or 1/i);
    });

    test('rejects Aadhaar starting with 1', () => {
      const result = validateAadhaar('123456789012');
      expect(result.valid).toBe(false);
      expect(result.message).toMatch(/cannot begin with 0 or 1/i);
    });

    test('rejects Aadhaar with spaces', () => {
      const result = validateAadhaar('1234 5678 9012');
      expect(result.valid).toBe(false);
    });

    test('rejects Aadhaar with special characters', () => {
      const result = validateAadhaar('2345-6789-0123');
      expect(result.valid).toBe(false);
    });
  });
});

// ─── Name Tests ───────────────────────────────────────────────────────────────
describe('validateName', () => {
  describe('valid names', () => {
    test('accepts simple name', () => {
      expect(validateName('Rajesh Kumar')).toEqual({ valid: true });
    });

    test('accepts name with dots (e.g., initials)', () => {
      expect(validateName('R. K. Sharma')).toEqual({ valid: true });
    });

    test('accepts single word name', () => {
      expect(validateName('Lakshmibai')).toEqual({ valid: true });
    });

    test('accepts exactly 2 characters', () => {
      expect(validateName('AB')).toEqual({ valid: true });
    });

    test('accepts mixed case name', () => {
      expect(validateName('PRIYA SHARMA')).toEqual({ valid: true });
    });
  });

  describe('invalid names', () => {
    test('rejects null', () => {
      expect(validateName(null).valid).toBe(false);
    });

    test('rejects empty string', () => {
      expect(validateName('').valid).toBe(false);
    });

    test('rejects single character', () => {
      const result = validateName('A');
      expect(result.valid).toBe(false);
      expect(result.message).toMatch(/at least 2 characters/i);
    });

    test('rejects names with numbers', () => {
      expect(validateName('Raj3sh Kumar').valid).toBe(false);
    });

    test('rejects names with special characters', () => {
      expect(validateName('Rajesh@Kumar').valid).toBe(false);
    });

    test('rejects name longer than 100 characters', () => {
      const longName = 'A'.repeat(101);
      const result = validateName(longName);
      expect(result.valid).toBe(false);
      expect(result.message).toMatch(/not exceed 100/i);
    });
  });
});

// ─── OTP Tests ────────────────────────────────────────────────────────────────
describe('validateOTP', () => {
  describe('valid OTPs', () => {
    test('accepts 6-digit OTP', () => {
      expect(validateOTP('123456')).toEqual({ valid: true });
    });

    test('accepts OTP starting with 0', () => {
      expect(validateOTP('012345')).toEqual({ valid: true });
    });

    test('accepts all-same-digit OTP', () => {
      expect(validateOTP('999999')).toEqual({ valid: true });
    });
  });

  describe('invalid OTPs', () => {
    test('rejects null', () => {
      expect(validateOTP(null).valid).toBe(false);
    });

    test('rejects 5-digit OTP', () => {
      const result = validateOTP('12345');
      expect(result.valid).toBe(false);
      expect(result.message).toMatch(/exactly 6/i);
    });

    test('rejects 7-digit OTP', () => {
      expect(validateOTP('1234567').valid).toBe(false);
    });

    test('rejects alphabetic OTP', () => {
      expect(validateOTP('ABCDEF').valid).toBe(false);
    });

    test('rejects OTP with spaces', () => {
      expect(validateOTP('12 456').valid).toBe(false);
    });

    test('rejects empty string', () => {
      expect(validateOTP('').valid).toBe(false);
    });
  });
});

// ─── PAN Tests ────────────────────────────────────────────────────────────────
describe('validatePAN', () => {
  describe('valid PAN numbers', () => {
    test('accepts standard valid PAN', () => {
      expect(validatePAN('ABCDE1234F')).toEqual({ valid: true });
    });

    test('accepts another valid PAN', () => {
      expect(validatePAN('PANPL1234Z')).toEqual({ valid: true });
    });

    test('accepts PAN with all letters uppercase', () => {
      expect(validatePAN('ZZZZZ9999Z')).toEqual({ valid: true });
    });

    test('converts lowercase to uppercase before validation', () => {
      // The validator auto-uppercases
      expect(validatePAN('abcde1234f')).toEqual({ valid: true });
    });
  });

  describe('invalid PAN numbers', () => {
    test('rejects null', () => {
      expect(validatePAN(null).valid).toBe(false);
    });

    test('rejects empty string', () => {
      expect(validatePAN('').valid).toBe(false);
    });

    test('rejects PAN with only 4 leading letters', () => {
      const result = validatePAN('ABCD12345F');
      expect(result.valid).toBe(false);
      expect(result.message).toMatch(/invalid pan format/i);
    });

    test('rejects PAN with numbers in first 5 positions', () => {
      expect(validatePAN('1BCDE1234F').valid).toBe(false);
    });

    test('rejects PAN with letters in digit positions', () => {
      expect(validatePAN('ABCDEABCDF').valid).toBe(false);
    });

    test('rejects PAN shorter than 10 characters', () => {
      expect(validatePAN('ABCDE123F').valid).toBe(false);
    });

    test('rejects PAN longer than 10 characters', () => {
      expect(validatePAN('ABCDE12345FF').valid).toBe(false);
    });

    test('rejects PAN ending with a digit', () => {
      expect(validatePAN('ABCDE12345').valid).toBe(false);
    });

    test('rejects PAN with special characters', () => {
      expect(validatePAN('ABCD-1234F').valid).toBe(false);
    });
  });
});

// ─── Organisation Type Tests ──────────────────────────────────────────────────
describe('validateOrganizationType', () => {
  describe('valid organisation types', () => {
    ORGANIZATION_TYPES.forEach((type) => {
      test(`accepts "${type}"`, () => {
        expect(validateOrganizationType(type)).toEqual({ valid: true });
      });
    });
  });

  describe('invalid organisation types', () => {
    test('rejects null', () => {
      expect(validateOrganizationType(null).valid).toBe(false);
    });

    test('rejects empty string', () => {
      expect(validateOrganizationType('').valid).toBe(false);
    });

    test('rejects invalid type', () => {
      const result = validateOrganizationType('Individual');
      expect(result.valid).toBe(false);
      expect(result.message).toMatch(/invalid organisation type/i);
    });

    test('rejects lowercase version of valid type', () => {
      expect(validateOrganizationType('proprietorship').valid).toBe(false);
    });

    test('rejects "--Select--" placeholder', () => {
      expect(validateOrganizationType('-- Select --').valid).toBe(false);
    });
  });
});
