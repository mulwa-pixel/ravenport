// Paystack webhook — set "Verify JWT" OFF for this function in Supabase Dashboard.
// Secrets: PAYSTACK_SECRET_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createHmac } from 'https://deno.land/std@0.168.0/node/crypto.ts';

serve(async (req) => {
  try {
    const secret = Deno.env.get('PAYSTACK_SECRET_KEY') || '';
    const hash = req.headers.get('x-paystack-signature') || '';
    const raw = await req.text();

    const computed = createHmac('sha512', secret).update(raw).digest('hex');
    if (hash !== computed) {
      return new Response('Invalid signature', { status: 401 });
    }

    const event = JSON.parse(raw);
    if (event.event !== 'charge.success') {
      return new Response('ignored', { status: 200 });
    }

    const data = event.data;
    const reference = data.reference as string;
    const amountSubunit = Number(data.amount);
    const currency = String(data.currency || '').toUpperCase();
    const meta = data.metadata || {};
    const transactionId = meta.transaction_id as string | undefined;

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    let txQuery = admin.from('transactions').select('*');
    if (transactionId) {
      txQuery = txQuery.eq('id', transactionId);
    } else {
      txQuery = txQuery.eq('paystack_reference', reference);
    }
    const { data: tx, error } = await txQuery.maybeSingle();
    if (error || !tx) {
      return new Response('transaction not found', { status: 200 });
    }

    const expected = Math.round(Number(tx.total_payable_amount) * 100);
    if (expected && Math.abs(expected - amountSubunit) > 1) {
      await admin.from('audit_logs').insert({
        actor_user_id: tx.buyer_user_id,
        entity_table: 'transactions',
        entity_id: tx.id,
        action: 'PAYMENT_AMOUNT_MISMATCH',
        payload_snapshot: { expected, got: amountSubunit, reference },
      });
      return new Response('amount mismatch logged', { status: 200 });
    }

    await admin.from('transactions').update({
      lifecycle_stage: 'payment_confirmed',
      paid_at: new Date().toISOString(),
      paystack_reference: reference,
    }).eq('id', tx.id);

    await admin.from('payment_attempts').update({
      status: 'success',
    }).eq('provider_reference', reference);

    await admin.from('payment_records').insert({
      transaction_id: tx.id,
      provider: 'paystack',
      provider_reference: reference,
      amount: amountSubunit / 100,
      currency,
      status: 'success',
      raw_payload: data,
    }).then(() => {}).catch(() => {});

    await admin.from('audit_logs').insert({
      actor_user_id: tx.buyer_user_id,
      entity_table: 'transactions',
      entity_id: tx.id,
      action: 'PAYMENT_CONFIRMED',
      payload_snapshot: { reference, amount: amountSubunit / 100, currency },
    });

    return new Response('ok', { status: 200 });
  } catch (e) {
    return new Response(String(e), { status: 500 });
  }
});
