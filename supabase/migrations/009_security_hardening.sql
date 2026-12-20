-- Distinguish a merchant-account charge from a regulated escrow deposit.
ALTER TABLE payment_records
  DROP CONSTRAINT IF EXISTS payment_records_entry_type_check;
ALTER TABLE payment_records
  ADD CONSTRAINT payment_records_entry_type_check
  CHECK (entry_type IN ('escrow_deposit', 'payment_received', 'adjustment_credit', 'adjustment_debit', 'refund'));
CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_received_per_attempt
  ON payment_records(payment_attempt_id)
  WHERE payment_attempt_id IS NOT NULL AND entry_type = 'payment_received';

-- 009: tighten participant and administrator access.
-- Apply after 008_business_ready.sql and the 008b/008c compatibility migrations.
-- The service-role key remains server-only; service-role Edge Functions bypass RLS.


-- Transaction creation is buyer-initiated and must reference the actual seller's
-- currently available listing. Client-provided totals are checked against that row.
DROP POLICY IF EXISTS "Authenticated users insert transactions" ON transactions;
CREATE POLICY "Buyers create valid facilitated transactions" ON transactions
FOR INSERT TO authenticated
WITH CHECK (
  buyer_user_id = auth.uid()
  AND buyer_user_id <> seller_user_id
  AND transaction_mode = 'facilitated'
  AND listing_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM listings l
    WHERE l.id = transactions.listing_id
      AND l.seller_user_id = transactions.seller_user_id
      AND l.availability_status = 'available'
      AND transactions.quantity > 0
      AND transactions.quantity <= l.quantity_available
      AND transactions.subtotal_amount = ROUND(l.unit_price * transactions.quantity, 2)
      AND transactions.platform_fee_amount >= 0
      AND transactions.total_payable_amount =
          transactions.subtotal_amount + transactions.platform_fee_amount
  )
);

-- Audit entries are written by trusted server-side workflows, not arbitrary clients.
DROP POLICY IF EXISTS "Authenticated users insert audit logs" ON audit_logs;

-- Conversations are readable only by their participants and platform administrators.
CREATE POLICY "Conversation participants read conversations" ON conversations
FOR SELECT TO authenticated
USING (
  auth.uid() IN (initiator_user_id, counterparty_user_id)
  OR EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid())
);

-- Messages are visible only to the two participants in their conversation.
DROP POLICY IF EXISTS "Authenticated users read messages" ON messages;
DROP POLICY IF EXISTS "Authenticated users send messages" ON messages;
CREATE POLICY "Conversation participants read messages" ON messages
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversations c
    WHERE c.id = messages.conversation_id
      AND auth.uid() IN (c.initiator_user_id, c.counterparty_user_id)
  )
  OR EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid())
);
CREATE POLICY "Conversation participants send messages" ON messages
FOR INSERT TO authenticated
WITH CHECK (
  sender_user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM conversations c
    WHERE c.id = messages.conversation_id
      AND auth.uid() IN (c.initiator_user_id, c.counterparty_user_id)
  )
);

-- Offers must be addressed to the owner of the referenced listing or wanted request.
DROP POLICY IF EXISTS "Participants view offers" ON offers;
DROP POLICY IF EXISTS "Authenticated users create offers" ON offers;
CREATE POLICY "Offer participants read offers" ON offers
FOR SELECT TO authenticated
USING (
  auth.uid() IN (sender_user_id, recipient_user_id)
  OR EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid())
);
CREATE POLICY "Valid participants create offers" ON offers
FOR INSERT TO authenticated
WITH CHECK (
  sender_user_id = auth.uid()
  AND (
    (listing_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM listings l
      WHERE l.id = offers.listing_id
        AND l.seller_user_id = offers.recipient_user_id
        AND l.availability_status = 'available'
    ))
    OR
    (wanted_request_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM wanted_requests w
      WHERE w.id = offers.wanted_request_id
        AND w.buyer_user_id = offers.recipient_user_id
        AND w.status IN ('open', 'negotiating')
    ))
  )
);

-- Shipment details and evidence are limited to transaction participants and admins.
DROP POLICY IF EXISTS "Authenticated users view shipments" ON shipments;
DROP POLICY IF EXISTS "Authenticated users create shipments" ON shipments;
DROP POLICY IF EXISTS "Authenticated users update shipments" ON shipments;
CREATE POLICY "Transaction participants read shipments" ON shipments
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM transactions t
    WHERE t.id = shipments.transaction_id
      AND auth.uid() IN (t.buyer_user_id, t.seller_user_id)
  )
  OR EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid())
);
CREATE POLICY "Transaction participants create shipments" ON shipments
FOR INSERT TO authenticated
WITH CHECK (
  transporter_user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM transactions t
    WHERE t.id = shipments.transaction_id
      AND auth.uid() IN (t.buyer_user_id, t.seller_user_id)
  )
);
DROP POLICY IF EXISTS "Authenticated users view delivery evidence" ON delivery_evidence;
DROP POLICY IF EXISTS "Authenticated users insert delivery evidence" ON delivery_evidence;
CREATE POLICY "Transaction participants read delivery evidence" ON delivery_evidence
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM shipments s
    JOIN transactions t ON t.id = s.transaction_id
    WHERE s.id = delivery_evidence.shipment_id
      AND auth.uid() IN (t.buyer_user_id, t.seller_user_id)
  )
  OR EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid())
);
CREATE POLICY "Transaction participants submit delivery evidence" ON delivery_evidence
FOR INSERT TO authenticated
WITH CHECK (
  submitted_by_user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM shipments s
    JOIN transactions t ON t.id = s.transaction_id
    WHERE s.id = delivery_evidence.shipment_id
      AND auth.uid() IN (t.buyer_user_id, t.seller_user_id)
  )
);

-- Payment attempts and ledger records are written by trusted server-side functions only.
DROP POLICY IF EXISTS "Authenticated users insert payment attempts" ON payment_attempts;
DROP POLICY IF EXISTS "Authenticated users view payment attempts" ON payment_attempts;
CREATE POLICY "Transaction parties read payment attempts" ON payment_attempts
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM transactions t
    WHERE t.id = payment_attempts.transaction_id
      AND auth.uid() IN (t.buyer_user_id, t.seller_user_id)
  )
  OR EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid())
);
DROP POLICY IF EXISTS "Authenticated users insert payment records" ON payment_records;
DROP POLICY IF EXISTS "Authenticated users view payment records" ON payment_records;
CREATE POLICY "Transaction parties read payment records" ON payment_records
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM transactions t
    WHERE t.id = payment_records.transaction_id
      AND auth.uid() IN (t.buyer_user_id, t.seller_user_id)
  )
  OR EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid())
);

-- Transactions can be read by their parties or administrators. Only administrators
-- can update lifecycle/financial fields until narrowly scoped RPC transitions exist.
CREATE POLICY "Platform admins read all transactions" ON transactions
FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid()));
DROP POLICY IF EXISTS "Transaction parties update own transactions" ON transactions;
CREATE POLICY "Platform admins update transactions" ON transactions
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid()));

-- Audit log visibility is restricted to the actor, transaction participants, or admins.
DROP POLICY IF EXISTS "Authenticated users read audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Users see related audit" ON audit_logs;
CREATE POLICY "Related users read audit logs" ON audit_logs
FOR SELECT TO authenticated
USING (
  actor_user_id = auth.uid()
  OR (entity_table = 'transactions' AND EXISTS (
    SELECT 1 FROM transactions t
    WHERE t.id = audit_logs.entity_id
      AND auth.uid() IN (t.buyer_user_id, t.seller_user_id)
  ))
  OR EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid())
);

-- Administrative review actions are not available to ordinary users.
CREATE POLICY "Platform admins read verification requests" ON verification_requests
FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid()));
CREATE POLICY "Platform admins review verification requests" ON verification_requests
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid()));
CREATE POLICY "Platform admins update user profiles" ON user_profiles
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid()));
CREATE POLICY "Platform admins read disputes" ON disputes
FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM platform_admins a WHERE a.user_id = auth.uid()));
