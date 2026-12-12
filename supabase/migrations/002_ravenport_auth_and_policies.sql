-- ============================================================================
-- RAVENPORT PHASE 2 — AUTH PROFILE TRIGGER, EXTENDED RLS & HELPER FUNCTIONS
-- ============================================================================

-- Automatically provision users + user_profiles + default 'buyer' & 'seller' roles on auth signup
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_full_name TEXT;
    v_role_id INT;
BEGIN
    v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));

    INSERT INTO public.users (id, email, phone, account_status)
    VALUES (NEW.id, NEW.email, NEW.phone, 'active')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.user_profiles (
        user_id, full_name, display_name, country_code, preferred_currency, preferred_language
    )
    VALUES (
        NEW.id, v_full_name, v_full_name, 'KE', 'KES', 'en'
    )
    ON CONFLICT (user_id) DO NOTHING;

    SELECT id INTO v_role_id FROM public.roles WHERE slug = 'buyer' LIMIT 1;
    IF v_role_id IS NOT NULL THEN
        INSERT INTO public.user_roles (user_id, role_id)
        VALUES (NEW.id, v_role_id)
        ON CONFLICT DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Ensure RLS is enabled on key operational tables and policies allow authenticated CRUD
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Profiles & Users
DROP POLICY IF EXISTS "Users read own user record" ON users;
CREATE POLICY "Users read own user record" ON users FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Public read profiles" ON user_profiles;
CREATE POLICY "Public read profiles" ON user_profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users update own profile" ON user_profiles;
CREATE POLICY "Users update own profile" ON user_profiles FOR ALL USING (auth.uid() = user_id);

-- Listings & Wanted Requests
DROP POLICY IF EXISTS "Authenticated users insert listings" ON listings;
CREATE POLICY "Authenticated users insert listings" ON listings FOR INSERT WITH CHECK (auth.uid() = seller_user_id);

DROP POLICY IF EXISTS "Authenticated users update own listings" ON listings;
CREATE POLICY "Authenticated users update own listings" ON listings FOR UPDATE USING (auth.uid() = seller_user_id);

DROP POLICY IF EXISTS "Authenticated users insert wanted" ON wanted_requests;
CREATE POLICY "Authenticated users insert wanted" ON wanted_requests FOR INSERT WITH CHECK (auth.uid() = buyer_user_id);

DROP POLICY IF EXISTS "Authenticated users update own wanted" ON wanted_requests;
CREATE POLICY "Authenticated users update own wanted" ON wanted_requests FOR UPDATE USING (auth.uid() = buyer_user_id);

-- Offers & Messages
DROP POLICY IF EXISTS "Participants view offers" ON offers;
CREATE POLICY "Participants view offers" ON offers FOR SELECT USING (auth.uid() = sender_user_id OR auth.uid() = recipient_user_id);

DROP POLICY IF EXISTS "Authenticated users create offers" ON offers;
CREATE POLICY "Authenticated users create offers" ON offers FOR INSERT WITH CHECK (auth.uid() = sender_user_id);

DROP POLICY IF EXISTS "Authenticated users send messages" ON messages;
CREATE POLICY "Authenticated users send messages" ON messages FOR INSERT WITH CHECK (auth.uid() = sender_user_id);

DROP POLICY IF EXISTS "Authenticated users read messages" ON messages;
CREATE POLICY "Authenticated users read messages" ON messages FOR SELECT USING (auth.uid() IS NOT NULL);

-- Transactions, Shipments & Audit Logs
DROP POLICY IF EXISTS "Authenticated users insert transactions" ON transactions;
CREATE POLICY "Authenticated users insert transactions" ON transactions FOR INSERT WITH CHECK (auth.uid() = buyer_user_id OR auth.uid() = seller_user_id);

DROP POLICY IF EXISTS "Transaction parties update own transactions" ON transactions;
CREATE POLICY "Transaction parties update own transactions" ON transactions FOR UPDATE USING (auth.uid() = buyer_user_id OR auth.uid() = seller_user_id);

DROP POLICY IF EXISTS "Authenticated users view shipments" ON shipments;
CREATE POLICY "Authenticated users view shipments" ON shipments FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users create shipments" ON shipments;
CREATE POLICY "Authenticated users create shipments" ON shipments FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users insert audit logs" ON audit_logs;
CREATE POLICY "Authenticated users insert audit logs" ON audit_logs FOR INSERT WITH CHECK (auth.uid() = actor_user_id);

DROP POLICY IF EXISTS "Authenticated users read audit logs" ON audit_logs;
CREATE POLICY "Authenticated users read audit logs" ON audit_logs FOR SELECT USING (auth.uid() IS NOT NULL);
