-- ============================================================================
-- RAVENPORT PHASES 3–7 — NEGOTIATIONS, PAYMENTS, LOGISTICS & COMPLIANCE
-- ============================================================================

DROP POLICY IF EXISTS "Authenticated users create shipments" ON shipments;
CREATE POLICY "Authenticated users create shipments" ON shipments
FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users update shipments" ON shipments;
CREATE POLICY "Authenticated users update shipments" ON shipments
FOR UPDATE USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users insert delivery evidence" ON delivery_evidence;
CREATE POLICY "Authenticated users insert delivery evidence" ON delivery_evidence
FOR INSERT WITH CHECK (auth.uid() = submitted_by_user_id);

DROP POLICY IF EXISTS "Authenticated users view delivery evidence" ON delivery_evidence;
CREATE POLICY "Authenticated users view delivery evidence" ON delivery_evidence
FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users insert payment attempts" ON payment_attempts;
CREATE POLICY "Authenticated users insert payment attempts" ON payment_attempts
FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users view payment attempts" ON payment_attempts;
CREATE POLICY "Authenticated users view payment attempts" ON payment_attempts
FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users insert payment records" ON payment_records;
CREATE POLICY "Authenticated users insert payment records" ON payment_records
FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users view payment records" ON payment_records;
CREATE POLICY "Authenticated users view payment records" ON payment_records
FOR SELECT USING (auth.uid() IS NOT NULL);
