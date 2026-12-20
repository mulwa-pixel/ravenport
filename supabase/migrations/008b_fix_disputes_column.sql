-- ============================================================================
-- FIX: existing disputes table uses opened_by_user_id (from 001/004)
-- Run this in Supabase SQL Editor after the failed 008 policies.
-- Safe to re-run.
-- ============================================================================

-- Drop policies that referenced the wrong column name
DROP POLICY IF EXISTS "Parties view related disputes" ON disputes;
DROP POLICY IF EXISTS "Users open disputes" ON disputes;
DROP POLICY IF EXISTS "Users see own disputes" ON disputes;
DROP POLICY IF EXISTS "Users open disputes on own txs" ON disputes;

-- Ensure useful columns exist on the *existing* disputes table
ALTER TABLE disputes
  ADD COLUMN IF NOT EXISTS reason TEXT;
ALTER TABLE disputes
  ADD COLUMN IF NOT EXISTS resolution_notes TEXT;
ALTER TABLE disputes
  ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ;
ALTER TABLE disputes
  ADD COLUMN IF NOT EXISTS order_item_id BIGINT;

-- Align status values if needed (ignore error if constraint name differs)
DO $$
BEGIN
  -- ensure reason is usable (some older rows may need a default)
  UPDATE disputes SET reason = COALESCE(reason, 'Unspecified') WHERE reason IS NULL;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

-- Policies using the real column: opened_by_user_id
CREATE POLICY "Users see own disputes"
  ON disputes FOR SELECT
  USING (
    auth.uid() = opened_by_user_id
    OR EXISTS (
      SELECT 1 FROM transactions t
      WHERE t.id = disputes.transaction_id
        AND (t.buyer_user_id = auth.uid() OR t.seller_user_id = auth.uid())
    )
  );

CREATE POLICY "Users open disputes"
  ON disputes FOR INSERT
  WITH CHECK (auth.uid() = opened_by_user_id);

CREATE POLICY "Users update own open disputes"
  ON disputes FOR UPDATE
  USING (auth.uid() = opened_by_user_id);

-- Rest of 008 that may not have run after the error
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS transaction_mode TEXT DEFAULT 'facilitated';
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS listing_id UUID;
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS quantity NUMERIC DEFAULT 1;
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS item_title TEXT;
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS origin_location TEXT;
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS destination_location TEXT;
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS paystack_reference TEXT;
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS settled_at TIMESTAMPTZ;

ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'unverified';
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS verification_submitted_at TIMESTAMPTZ;
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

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

CREATE TABLE IF NOT EXISTS dispute_evidence (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dispute_id UUID NOT NULL REFERENCES disputes(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES users(id),
  storage_url TEXT NOT NULL,
  caption TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE dispute_evidence ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Evidence by participants" ON dispute_evidence;
CREATE POLICY "Evidence by participants"
  ON dispute_evidence FOR ALL
  USING (auth.uid() = uploaded_by)
  WITH CHECK (auth.uid() = uploaded_by);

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

CREATE INDEX IF NOT EXISTS idx_transactions_parties
  ON transactions (buyer_user_id, seller_user_id);
CREATE INDEX IF NOT EXISTS idx_listings_seller
  ON listings (seller_user_id);
