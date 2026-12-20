-- ============================================================================
-- RAVENPORT 008 — Business-ready extensions
-- transaction_mode, verification, disputes evidence, admin helpers, Paystack refs
-- Run after 001–007 in Supabase SQL Editor.
-- ============================================================================

-- Transaction mode (facilitated vs direct)
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS transaction_mode TEXT DEFAULT 'facilitated'
    CHECK (transaction_mode IN ('facilitated', 'direct'));
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS listing_id UUID REFERENCES listings(id);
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

-- Profile verification
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'unverified'
    CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected'));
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

-- Disputes
CREATE TABLE IF NOT EXISTS disputes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id UUID REFERENCES transactions(id),
  order_item_id BIGINT,
  opened_by UUID NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'resolved_buyer', 'resolved_seller', 'closed')),
  resolution_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);
ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Parties view related disputes" ON disputes;
CREATE POLICY "Parties view related disputes"
  ON disputes FOR SELECT
  USING (
    auth.uid() = opened_by
    OR EXISTS (
      SELECT 1 FROM transactions t
      WHERE t.id = disputes.transaction_id
        AND (t.buyer_user_id = auth.uid() OR t.seller_user_id = auth.uid())
    )
  );
DROP POLICY IF EXISTS "Users open disputes" ON disputes;
CREATE POLICY "Users open disputes"
  ON disputes FOR INSERT
  WITH CHECK (auth.uid() = opened_by);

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

-- Platform admins (simple allow-list by user id; set your admin UUID after first signup)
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

-- Seller payouts view for facilitated transactions marked settled
CREATE OR REPLACE VIEW seller_payouts_due AS
SELECT
  t.id AS transaction_id,
  t.transaction_reference,
  t.seller_user_id,
  t.original_currency AS currency,
  ROUND((t.subtotal_amount - COALESCE(t.platform_fee_amount, 0))::numeric, 2) AS amount,
  t.lifecycle_stage,
  t.paid_at,
  t.settled_at
FROM transactions t
WHERE t.transaction_mode = 'facilitated'
  AND t.lifecycle_stage IN ('completion_confirmed', 'settled')
  AND t.settled_at IS NULL
  AND t.paid_at IS NOT NULL;

REVOKE ALL ON seller_payouts_due FROM anon, authenticated;

-- Storage buckets notes (create in Dashboard if missing):
-- listing-images (public read), dispute-evidence (private), kyc-documents (private)

-- Helpful index
CREATE INDEX IF NOT EXISTS idx_transactions_parties
  ON transactions (buyer_user_id, seller_user_id);
CREATE INDEX IF NOT EXISTS idx_listings_seller
  ON listings (seller_user_id);
