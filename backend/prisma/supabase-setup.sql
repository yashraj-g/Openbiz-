-- ─── Udyam Registration Database Schema ─────────────────────────────────────
-- Run this SQL in your Supabase SQL Editor after creating your project.
-- Supabase Dashboard → SQL Editor → New Query → Paste & Run

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── udyam_submissions ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS udyam_submissions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Step 1: Aadhaar
  aadhaar_number    VARCHAR(12) NOT NULL,
  entrepreneur_name VARCHAR(100) NOT NULL,
  aadhaar_verified  BOOLEAN DEFAULT FALSE,
  
  -- Step 2: PAN
  organization_type VARCHAR(50),
  pan_number        VARCHAR(10),
  pan_verified      BOOLEAN DEFAULT FALSE,
  
  -- Metadata
  status            VARCHAR(20) DEFAULT 'pending',
  ip_address        VARCHAR(45),
  session_token     VARCHAR(64),
  
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_submissions_aadhaar  ON udyam_submissions(aadhaar_number);
CREATE INDEX IF NOT EXISTS idx_submissions_pan       ON udyam_submissions(pan_number);
CREATE INDEX IF NOT EXISTS idx_submissions_session   ON udyam_submissions(session_token);
CREATE INDEX IF NOT EXISTS idx_submissions_status    ON udyam_submissions(status);

-- ─── otp_sessions ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS otp_sessions (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_token  VARCHAR(64) UNIQUE NOT NULL,
  aadhaar_hash   VARCHAR(64) NOT NULL,
  otp_value      VARCHAR(6) NOT NULL,
  used           BOOLEAN DEFAULT FALSE,
  expires_at     TIMESTAMPTZ NOT NULL,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_otp_session_token ON otp_sessions(session_token);

-- ─── Auto-update updated_at trigger ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_udyam_submissions_updated_at
  BEFORE UPDATE ON udyam_submissions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ─── Row Level Security (RLS) ─────────────────────────────────────────────────
-- Enable RLS on both tables
ALTER TABLE udyam_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE otp_sessions ENABLE ROW LEVEL SECURITY;

-- Allow service role full access (used by backend)
CREATE POLICY "Service role full access on submissions"
  ON udyam_submissions
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access on otp_sessions"
  ON otp_sessions
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- ─── Verify ───────────────────────────────────────────────────────────────────
SELECT 'Tables created successfully!' AS status;
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('udyam_submissions', 'otp_sessions');
