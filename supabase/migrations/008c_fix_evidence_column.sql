-- ============================================================================
-- FIX: dispute_evidence uses submitted_by_user_id (from 004), not uploaded_by
-- ============================================================================

DROP POLICY IF EXISTS "Evidence by participants" ON dispute_evidence;

-- Ensure columns we need exist
ALTER TABLE dispute_evidence ADD COLUMN IF NOT EXISTS storage_url TEXT;
ALTER TABLE dispute_evidence ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE dispute_evidence ADD COLUMN IF NOT EXISTS evidence_type TEXT;
ALTER TABLE dispute_evidence ADD COLUMN IF NOT EXISTS caption TEXT;

-- Backfill evidence_type if null (required in 004)
UPDATE dispute_evidence SET evidence_type = COALESCE(evidence_type, 'photo') WHERE evidence_type IS NULL;

CREATE POLICY "Evidence by participants"
  ON dispute_evidence FOR ALL
  USING (auth.uid() = submitted_by_user_id)
  WITH CHECK (auth.uid() = submitted_by_user_id);

-- Also finish anything else that may have failed
CREATE TABLE IF NOT EXISTS verification_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  document_url TEXT,
  notes TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewer_id UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE verification_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own verification requests" ON verification_requests;
CREATE POLICY "Users manage own verification requests"
  ON verification_requests FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS platform_admins (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'admin',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE platform_admins ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins read self" ON platform_admins;
CREATE POLICY "Admins read self" ON platform_admins FOR SELECT USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM platform_admins WHERE user_id = auth.uid());
$$;
