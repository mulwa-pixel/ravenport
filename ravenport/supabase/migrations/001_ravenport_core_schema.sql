-- ============================================================================
-- RAVENPORT MASTER BLUEPRINT v1.0 — DATABASE FOUNDATION
-- Initial Operating Market: Kenya | Long-Term: International
-- Rule: Multi-role users, multi-country operations, immutable financial ledger
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. COUNTRIES & CURRENCIES (Section 7 & 10)
CREATE TABLE countries (
    code CHAR(2) PRIMARY KEY, -- e.g. 'KE', 'UG', 'TZ', 'AE', 'GB', 'US', 'CN'
    name TEXT NOT NULL,
    region TEXT NOT NULL,
    default_currency_code CHAR(3) NOT NULL,
    regulatory_tier TEXT DEFAULT 'standard',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE currencies (
    code CHAR(3) PRIMARY KEY, -- e.g. 'KES', 'USD', 'EUR', 'GBP', 'UGX', 'TZS', 'AED'
    name TEXT NOT NULL,
    symbol TEXT NOT NULL,
    exchange_rate_to_usd NUMERIC(18, 8) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. USERS, PROFILES, BUSINESSES & MULTI-ROLES (Section 2 & 10)
CREATE TABLE users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    phone TEXT UNIQUE,
    account_status TEXT DEFAULT 'active' CHECK (account_status IN ('active', 'restricted', 'suspended')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    country_code CHAR(2) REFERENCES countries(code) DEFAULT 'KE',
    city_town TEXT,
    preferred_currency CHAR(3) REFERENCES currencies(code) DEFAULT 'KES',
    preferred_language TEXT DEFAULT 'en',
    verification_status TEXT DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified')),
    reputation_score NUMERIC(3, 2) DEFAULT 5.00,
    completed_transactions_count INT DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL, -- 'buyer', 'seller', 'farmer', 'transporter', 'service_provider', 'broker', 'investor'
    label TEXT NOT NULL,
    category TEXT NOT NULL -- 'Buyers', 'Sellers', 'Service providers', 'Commercial participants'
);

CREATE TABLE user_roles (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role_id INT REFERENCES roles(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE businesses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_user_id UUID NOT NULL REFERENCES users(id),
    legal_name TEXT NOT NULL,
    trading_name TEXT NOT NULL,
    registration_number TEXT,
    tax_pin TEXT,
    country_code CHAR(2) REFERENCES countries(code) DEFAULT 'KE',
    operating_regions TEXT[] DEFAULT ARRAY['Kenya'],
    business_type TEXT NOT NULL,
    verification_status TEXT DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified')),
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE business_members (
    business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    member_role TEXT NOT NULL DEFAULT 'staff', -- 'owner', 'admin', 'trader', 'logistics_coordinator'
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (business_id, user_id)
);

-- 3. MARKETPLACE DEPARTMENTS & CATEGORIES (Section 3)
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_id UUID REFERENCES categories(id),
    department_slug TEXT NOT NULL, -- 'agriculture', 'merchandise', 'services', 'digital', 'property', 'opportunities'
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    workflow_type TEXT NOT NULL CHECK (workflow_type IN ('physical', 'agricultural', 'digital', 'service', 'property', 'opportunity')),
    metadata_schema JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE
);

-- 4. TWO-DIRECTIONAL MARKETPLACE: LISTINGS ("WHAT I HAVE") & WANTED REQUESTS ("WHAT I NEED") (Section 4)
CREATE TABLE listings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference_code TEXT UNIQUE NOT NULL,
    seller_user_id UUID NOT NULL REFERENCES users(id),
    business_id UUID REFERENCES businesses(id),
    category_id UUID REFERENCES categories(id),
    department_slug TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    quantity_available NUMERIC(14, 2) NOT NULL DEFAULT 1,
    unit_of_measure TEXT NOT NULL DEFAULT 'unit',
    unit_price NUMERIC(18, 2) NOT NULL,
    original_currency CHAR(3) REFERENCES currencies(code) DEFAULT 'KES',
    condition TEXT DEFAULT 'New',
    availability_status TEXT DEFAULT 'available' CHECK (availability_status IN ('available', 'reserved', 'sold_out', 'paused')),
    fulfilment_workflow TEXT NOT NULL DEFAULT 'physical',
    specs JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE listing_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    storage_url TEXT NOT NULL,
    document_type TEXT DEFAULT 'photo' CHECK (document_type IN ('photo', 'certificate', 'spec_sheet')),
    sort_order INT DEFAULT 0
);

CREATE TABLE listing_locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    country_code CHAR(2) REFERENCES countries(code) DEFAULT 'KE',
    county_state TEXT NOT NULL,
    city_town TEXT NOT NULL,
    cross_border_eligible BOOLEAN DEFAULT TRUE,
    shipping_restrictions TEXT[] DEFAULT ARRAY[]::TEXT[]
);

CREATE TABLE wanted_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference_code TEXT UNIQUE NOT NULL,
    buyer_user_id UUID NOT NULL REFERENCES users(id),
    business_id UUID REFERENCES businesses(id),
    category_id UUID REFERENCES categories(id),
    department_slug TEXT NOT NULL,
    title TEXT NOT NULL,
    quality_specifications TEXT NOT NULL,
    desired_quantity NUMERIC(14, 2) NOT NULL,
    unit_of_measure TEXT NOT NULL,
    target_budget NUMERIC(18, 2) NOT NULL,
    currency_code CHAR(3) REFERENCES currencies(code) DEFAULT 'KES',
    delivery_country_code CHAR(2) REFERENCES countries(code) DEFAULT 'KE',
    delivery_location TEXT NOT NULL,
    required_by_date DATE NOT NULL,
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'negotiating', 'fulfilled', 'expired', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. OFFERS, NEGOTIATIONS & MESSAGING (Section 4 & 5)
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    listing_id UUID REFERENCES listings(id),
    wanted_request_id UUID REFERENCES wanted_requests(id),
    initiator_user_id UUID NOT NULL REFERENCES users(id),
    counterparty_user_id UUID NOT NULL REFERENCES users(id),
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE offers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID REFERENCES conversations(id),
    listing_id UUID REFERENCES listings(id),
    wanted_request_id UUID REFERENCES wanted_requests(id),
    sender_user_id UUID NOT NULL REFERENCES users(id),
    recipient_user_id UUID NOT NULL REFERENCES users(id),
    offered_quantity NUMERIC(14, 2) NOT NULL,
    offered_unit_price NUMERIC(18, 2) NOT NULL,
    currency_code CHAR(3) REFERENCES currencies(code) DEFAULT 'KES',
    delivery_terms TEXT,
    notes TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'countered', 'accepted', 'rejected', 'withdrawn')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_user_id UUID NOT NULL REFERENCES users(id),
    offer_id UUID REFERENCES offers(id),
    body TEXT NOT NULL,
    is_system_event BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TRANSACTION FACILITATION ENGINE (Section 5 & 10)
-- Lifecycle: discovery -> enquiry -> negotiation -> offer_submitted -> agreement ->
-- payment_initiated -> payment_confirmed -> fulfilment -> completion_confirmed -> settled
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_reference TEXT UNIQUE NOT NULL, -- e.g. 'RVP-2026-KE-88412'
    buyer_user_id UUID NOT NULL REFERENCES users(id),
    seller_user_id UUID NOT NULL REFERENCES users(id),
    workflow_type TEXT NOT NULL CHECK (workflow_type IN ('physical', 'agricultural', 'digital', 'service', 'property', 'opportunity')),
    lifecycle_stage TEXT NOT NULL DEFAULT 'agreement' CHECK (lifecycle_stage IN (
        'discovery', 'enquiry', 'negotiation', 'offer_submitted', 'agreement',
        'payment_initiated', 'payment_confirmed', 'fulfilment',
        'completion_confirmed', 'settled', 'disputed', 'refunded'
    )),
    original_currency CHAR(3) REFERENCES currencies(code) NOT NULL,
    transaction_currency CHAR(3) REFERENCES currencies(code) NOT NULL,
    settlement_currency CHAR(3) REFERENCES currencies(code) NOT NULL,
    exchange_rate_locked NUMERIC(18, 8) NOT NULL DEFAULT 1.0,
    subtotal_amount NUMERIC(18, 2) NOT NULL,
    platform_fee_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    total_payable_amount NUMERIC(18, 2) NOT NULL,
    origin_country CHAR(2) REFERENCES countries(code) DEFAULT 'KE',
    destination_country CHAR(2) REFERENCES countries(code) DEFAULT 'KE',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE transaction_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    listing_id UUID REFERENCES listings(id),
    wanted_request_id UUID REFERENCES wanted_requests(id),
    description TEXT NOT NULL,
    quantity NUMERIC(14, 2) NOT NULL,
    unit_price NUMERIC(18, 2) NOT NULL,
    line_total NUMERIC(18, 2) NOT NULL
);

CREATE TABLE transaction_agreements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID UNIQUE NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    agreed_terms JSONB NOT NULL,
    milestones JSONB DEFAULT '[]'::jsonb,
    buyer_accepted_at TIMESTAMPTZ,
    seller_accepted_at TIMESTAMPTZ,
    agreement_hash TEXT NOT NULL
);

-- 7. IMMUTABLE FINANCIAL LEDGER: PAYMENTS, SETTLEMENTS & FEES (Section 5.1 & 10)
CREATE TABLE payment_attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID NOT NULL REFERENCES transactions(id),
    provider TEXT NOT NULL, -- 'mpesa_daraja', 'pesapal', 'flutterwave', 'stripe', 'swift_escrow'
    payment_method TEXT NOT NULL,
    amount NUMERIC(18, 2) NOT NULL,
    currency_code CHAR(3) REFERENCES currencies(code) NOT NULL,
    status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'pending_provider', 'succeeded', 'failed')),
    provider_reference TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE payment_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID NOT NULL REFERENCES transactions(id),
    payment_attempt_id UUID REFERENCES payment_attempts(id),
    entry_type TEXT NOT NULL CHECK (entry_type IN ('escrow_deposit', 'adjustment_credit', 'adjustment_debit', 'refund')),
    amount NUMERIC(18, 2) NOT NULL,
    currency_code CHAR(3) REFERENCES currencies(code) NOT NULL,
    external_receipt_no TEXT NOT NULL,
    recorded_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE settlements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID NOT NULL REFERENCES transactions(id),
    recipient_user_id UUID NOT NULL REFERENCES users(id),
    gross_amount NUMERIC(18, 2) NOT NULL,
    fee_deducted NUMERIC(18, 2) NOT NULL,
    net_settled_amount NUMERIC(18, 2) NOT NULL,
    settlement_currency CHAR(3) REFERENCES currencies(code) NOT NULL,
    payout_provider TEXT NOT NULL,
    payout_reference TEXT,
    status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'processing', 'completed', 'held_for_dispute')),
    settled_at TIMESTAMPTZ
);

CREATE TABLE platform_fees (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID NOT NULL REFERENCES transactions(id),
    fee_category TEXT NOT NULL, -- 'facilitation_fee', 'logistics_fee', 'digital_commission'
    rate_percentage NUMERIC(5, 4) NOT NULL,
    calculated_amount NUMERIC(18, 2) NOT NULL,
    currency_code CHAR(3) REFERENCES currencies(code) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. LOGISTICS & FULFILMENT (Section 5.2 & Phase 5)
CREATE TABLE shipments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID NOT NULL REFERENCES transactions(id),
    transporter_user_id UUID REFERENCES users(id),
    tracking_code TEXT UNIQUE NOT NULL,
    origin_address TEXT NOT NULL,
    destination_address TEXT NOT NULL,
    cargo_details TEXT NOT NULL,
    transport_fee NUMERIC(18, 2) DEFAULT 0,
    currency_code CHAR(3) REFERENCES currencies(code) DEFAULT 'KES',
    status TEXT DEFAULT 'awaiting_pickup' CHECK (status IN ('awaiting_pickup', 'in_transit', 'customs_clearance', 'delivered', 'issue_reported')),
    estimated_arrival TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE delivery_evidence (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shipment_id UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
    submitted_by_user_id UUID NOT NULL REFERENCES users(id),
    evidence_type TEXT NOT NULL CHECK (evidence_type IN ('waybill', 'weighbridge_ticket', 'photo_proof', 'digital_access_log', 'signed_receipt')),
    file_url TEXT NOT NULL,
    notes TEXT,
    verified_by_buyer BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. TRUST, VERIFICATION, DISPUTES, REVIEWS & AUDIT LOGS (Section 6 & 10)
CREATE TABLE verification_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    business_id UUID REFERENCES businesses(id),
    verification_type TEXT NOT NULL CHECK (verification_type IN ('national_id', 'passport', 'business_registry', 'tax_compliance', 'transporter_license')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'expired')),
    reviewer_notes TEXT,
    verified_at TIMESTAMPTZ
);

CREATE TABLE disputes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispute_reference TEXT UNIQUE NOT NULL,
    transaction_id UUID NOT NULL REFERENCES transactions(id),
    opened_by_user_id UUID NOT NULL REFERENCES users(id),
    reason_category TEXT NOT NULL,
    description TEXT NOT NULL,
    evidence_urls TEXT[] DEFAULT ARRAY[]::TEXT[],
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'mediation', 'resolved_refund', 'resolved_release')),
    resolution_summary TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID UNIQUE NOT NULL REFERENCES transactions(id), -- Tied strictly to completed transactions
    reviewer_user_id UUID NOT NULL REFERENCES users(id),
    reviewed_user_id UUID NOT NULL REFERENCES users(id),
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    link_route TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_user_id UUID REFERENCES users(id),
    entity_table TEXT NOT NULL,
    entity_id UUID NOT NULL,
    action TEXT NOT NULL,
    payload_snapshot JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- IMMUTABILITY GUARD ON FINANCIAL RECORDS (Section 10 Rule)
CREATE OR REPLACE FUNCTION prevent_financial_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Financial ledger records in % are immutable. Create an auditable adjustment entry instead.', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_immutable_payment_records
BEFORE UPDATE OR DELETE ON payment_records
FOR EACH ROW EXECUTE FUNCTION prevent_financial_mutation();

CREATE TRIGGER trg_immutable_platform_fees
BEFORE UPDATE OR DELETE ON platform_fees
FOR EACH ROW EXECUTE FUNCTION prevent_financial_mutation();

-- ROW LEVEL SECURITY (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE wanted_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active listings" ON listings FOR SELECT USING (availability_status = 'available');
CREATE POLICY "Sellers manage own listings" ON listings FOR ALL USING (auth.uid() = seller_user_id);
CREATE POLICY "Public can view open wanted requests" ON wanted_requests FOR SELECT USING (status IN ('open', 'negotiating'));
CREATE POLICY "Buyers manage own wanted requests" ON wanted_requests FOR ALL USING (auth.uid() = buyer_user_id);
CREATE POLICY "Transaction parties view own transactions" ON transactions FOR SELECT USING (auth.uid() = buyer_user_id OR auth.uid() = seller_user_id);
