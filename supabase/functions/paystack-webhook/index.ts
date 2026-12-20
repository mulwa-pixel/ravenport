// Paystack webhook. Configure this function with JWT verification disabled;
// Paystack authenticity is verified using x-paystack-signature.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createHmac, timingSafeEqual } from 'https://deno.land/std@0.168.0/node/crypto.ts';

const textResponse = (body: string, status = 200) =>
  new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

serve(async (req) => {
  if (req.method !== 'POST') return textResponse('Method not allowed', 405);

  try {
    const secret = Deno.env.get('PAYSTACK_SECRET_KEY') || '';
    const signature = req.headers.get('x-paystack-signature') || '';
    const raw = await req.text();
    if (!secret || !signature) return textResponse('Unauthorized', 401);

    const expectedSignature = createHmac('sha512', secret).update(raw).digest('hex');
    const received = new TextEncoder().encode(signature);
    const expected = new TextEncoder().encode(expectedSignature);
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      return textResponse('Invalid signature', 401);
    }

    const event = JSON.parse(raw);
    if (event.event !== 'charge.success') return textResponse('ignored');

    const data = event.data || {};
    const reference = typeof data.reference === 'string' ? data.reference : '';
    const amountSubunit = Number(data.amount);
    const currency = String(data.currency || '').toUpperCase();
    const transactionId = typeof data.metadata?.transaction_id === 'string'
      ? data.metadata.transaction_id : '';
    if (!reference || !transactionId || !Number.isFinite(amountSubunit) || amountSubunit <= 0) {
      return textResponse('Invalid payment payload', 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) return textResponse('Webhook not configured', 500);

    const admin = createClient(supabaseUrl, serviceRoleKey);
    const { data: tx, error: txError } = await admin
      .from('transactions')
      .select('id,buyer_user_id,total_payable_amount,original_currency,lifecycle_stage,paystack_reference')
      .eq('id', transactionId)
      .maybeSingle();
    if (txError || !tx) return textResponse('Transaction not found', 404);

    // A signed webhook must also match a payment attempt created by Ravenport.
    const { data: attempt, error: attemptError } = await admin
      .from('payment_attempts')
      .select('id,amount,currency_code,status')
      .eq('transaction_id', tx.id)
      .eq('provider', 'paystack')
      .eq('provider_reference', reference)
      .maybeSingle();
    if (attemptError || !attempt) return textResponse('Payment attempt not found', 409);

    const expectedAmount = Math.round(Number(tx.total_payable_amount) * 100);
    const expectedCurrency = String(tx.original_currency || '').toUpperCase();
    if (!Number.isFinite(expectedAmount) || expectedAmount <= 0 ||
        Math.abs(expectedAmount - amountSubunit) > 1 || currency !== expectedCurrency ||
        Number(attempt.amount) !== Number(tx.total_payable_amount) ||
        String(attempt.currency_code).toUpperCase() !== expectedCurrency) {
      await admin.from('audit_logs').insert({
        actor_user_id: tx.buyer_user_id,
        entity_table: 'transactions',
        entity_id: tx.id,
        action: 'PAYMENT_VALIDATION_FAILED',
        payload_snapshot: { reference, expectedAmount, receivedAmount: amountSubunit, expectedCurrency, receivedCurrency: currency },
      });
      return textResponse('Payment validation failed', 422);
    }

    // Idempotency: make each payment attempt produce at most one payment ledger row.
    const { data: existingRecord, error: recordLookupError } = await admin
      .from('payment_records')
      .select('id')
      .eq('payment_attempt_id', attempt.id)
      .eq('entry_type', 'payment_received')
      .maybeSingle();
    if (recordLookupError) return textResponse('Could not verify payment ledger', 500);

    if (!existingRecord) {
      const { error: recordError } = await admin.from('payment_records').insert({
        transaction_id: tx.id,
        payment_attempt_id: attempt.id,
        entry_type: 'payment_received',
        amount: amountSubunit / 100,
        currency_code: currency,
        external_receipt_no: reference,
      });
      if (recordError) return textResponse('Could not record payment', 500);
    }

    if (attempt.status !== 'succeeded') {
      const { error: attemptUpdateError } = await admin.from('payment_attempts')
        .update({ status: 'succeeded' })
        .eq('id', attempt.id);
      if (attemptUpdateError) return textResponse('Could not update payment attempt', 500);
    }

    if (tx.lifecycle_stage !== 'payment_confirmed' || tx.paystack_reference !== reference) {
      const { error: updateError } = await admin.from('transactions').update({
        lifecycle_stage: 'payment_confirmed',
        paid_at: new Date().toISOString(),
        paystack_reference: reference,
      }).eq('id', tx.id).eq('buyer_user_id', tx.buyer_user_id);
      if (updateError) return textResponse('Could not update transaction', 500);
    }

    if (attempt.status !== 'succeeded') {
      await admin.from('audit_logs').insert({
        actor_user_id: tx.buyer_user_id,
        entity_table: 'transactions',
        entity_id: tx.id,
        action: 'PAYMENT_CONFIRMED',
        payload_snapshot: { reference, amount: amountSubunit / 100, currency },
      });
    }

    return textResponse('ok');
  } catch {
    return textResponse('Webhook processing failed', 500);
  }
});
