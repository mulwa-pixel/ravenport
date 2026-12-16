-- ============================================================================
-- RAVENPORT — Migration 004: Remaining Phase 4–7 hardening
-- Run this in Supabase SQL Editor after 001–003
-- ============================================================================

-- Ensure audit_logs exists (idempotent)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_user_id UUID REFERENCES users(id),
    entity_table TEXT NOT NULL,
    entity_id UUID,
    action TEXT NOT NULL,
    payload_snapshot JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Disputes (Phase 4)
CREATE TABLE IF NOT EXISTS disputes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID NOT NULL REFERENCES transactions(id),
    opened_by_user_id UUID NOT NULL REFERENCES users(id),
    reason TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'resolved', 'closed')),
    resolution_notes TEXT,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dispute_evidence (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispute_id UUID NOT NULL REFERENCES disputes(id) ON DELETE CASCADE,
    submitted_by_user_id UUID NOT NULL REFERENCES users(id),
    evidence_type TEXT NOT NULL,
    storage_url TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    body TEXT,
    link_path TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reviews tied to completed transactions
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID NOT NULL REFERENCES transactions(id),
    reviewer_user_id UUID NOT NULL REFERENCES users(id),
    reviewed_user_id UUID NOT NULL REFERENCES users(id),
    rating NUMERIC(2,1) CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(transaction_id, reviewer_user_id)
);

-- Verification records
CREATE TABLE IF NOT EXISTS verification_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    verification_type TEXT NOT NULL CHECK (verification_type IN ('identity', 'phone', 'business', 'payment_method')),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    document_url TEXT,
    notes TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Delivery evidence (if missing from earlier migration)
CREATE TABLE IF NOT EXISTS delivery_evidence (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shipment_id UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
    submitted_by_user_id UUID NOT NULL REFERENCES users(id),
    evidence_type TEXT NOT NULL,
    storage_url TEXT,
    notes TEXT,
    verified_status TEXT DEFAULT 'submitted',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for new tables
ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispute_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own disputes" ON disputes FOR SELECT
  USING (auth.uid() = opened_by_user_id OR auth.uid() IN (
    SELECT buyer_user_id FROM transactions WHERE id = transaction_id
    UNION
    SELECT seller_user_id FROM transactions WHERE id = transaction_id
  ));

CREATE POLICY "Users open disputes on own txs" ON disputes FOR INSERT
  WITH CHECK (auth.uid() = opened_by_user_id);

CREATE POLICY "Users see own notifications" ON notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users update own notifications" ON notifications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users see reviews" ON reviews FOR SELECT USING (true);

CREATE POLICY "Users create reviews on own txs" ON reviews FOR INSERT
  WITH CHECK (auth.uid() = reviewer_user_id);

CREATE POLICY "Users see own verification" ON verification_records FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users submit verification" ON verification_records FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users see related audit" ON audit_logs FOR SELECT
  USING (auth.uid() = actor_user_id);

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_disputes_tx ON disputes(transaction_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewed ON reviews(reviewed_user_id);
CREATE INDEX IF NOT EXISTS idx_listings_dept ON listings(department_slug);
CREATE INDEX IF NOT EXISTS idx_wanted_status ON wanted_requests(status);
CREATE INDEX IF NOT EXISTS idx_transactions_stage ON transactions(lifecycle_stage);
