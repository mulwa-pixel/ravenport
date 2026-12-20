// Supabase Edge Function: initialize a buyer-authorized Paystack payment.
// Required secrets: PAYSTACK_SECRET_KEY, SITE_URL, SUPABASE_URL,
// SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const json = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });

serve(async (req) => {
  const siteUrl = Deno.env.get('SITE_URL') || '';
  const allowedOrigin = (() => {
    try { return new URL(siteUrl).origin; } catch { return ''; }
  })();
  const requestOrigin = req.headers.get('origin') || '';
  const corsOrigin = requestOrigin && requestOrigin === allowedOrigin ? requestOrigin : allowedOrigin;
  const cors = {
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405, cors);
  if (requestOrigin && allowedOrigin && requestOrigin !== allowedOrigin) {
    return json({ error: 'Origin not allowed' }, 403, cors);
  }

  try {
    const paystackSecret = Deno.env.get('PAYSTACK_SECRET_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!paystackSecret || !supabaseUrl || !anonKey || !serviceRoleKey || !allowedOrigin) {
      return json({ error: 'Payment service is not configured' }, 503, cors);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Unauthorized' }, 401, cors);

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user?.email) return json({ error: 'Unauthorized' }, 401, cors);

    const body = await req.json().catch(() => null);
    const transactionId = typeof body?.transaction_id === 'string' ? body.transaction_id : '';
    if (!transactionId) return json({ error: 'transaction_id is required' }, 400, cors);

    const admin = createClient(supabaseUrl, serviceRoleKey);
    const { data: tx, error: txError } = await admin
      .from('transactions')
      .select('id,buyer_user_id,transaction_mode,lifecycle_stage,total_payable_amount,original_currency,transaction_reference')
      .eq('id', transactionId)
      .maybeSingle();

    if (txError || !tx) return json({ error: 'Transaction not found' }, 404, cors);
    if (tx.buyer_user_id !== user.id) return json({ error: 'Only the buyer can pay' }, 403, cors);
    if (tx.transaction_mode !== 'facilitated') {
      return json({ error: 'Direct deals cannot be paid through the platform' }, 400, cors);
    }
    if (!['agreement', 'payment_initiated'].includes(String(tx.lifecycle_stage))) {
      return json({ error: 'This transaction is not ready for payment' }, 409, cors);
    }

    // Amount and currency are always loaded from the trusted transaction row.
    // Never accept client-supplied amount, currency, email or callback URL.
    const amount = Number(tx.total_payable_amount);
    const currency = String(tx.original_currency || '').toUpperCase();
    if (!Number.isFinite(amount) || amount <= 0 || !/^[A-Z]{3}$/.test(currency)) {
      return json({ error: 'Transaction amount or currency is invalid' }, 422, cors);
    }
    const reference = `RVP-${tx.transaction_reference}-${crypto.randomUUID()}`;

    const paystackResponse = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${paystackSecret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: user.email,
        amount: Math.round(amount * 100),
        currency,
        reference,
        callback_url: `${allowedOrigin}/#/transactions`,
        metadata: { transaction_id: tx.id, buyer_id: user.id, platform: 'ravenport' },
      }),
    });

    const paystack = await paystackResponse.json();
    if (!paystackResponse.ok || !paystack?.status || !paystack?.data?.authorization_url) {
      return json({ error: paystack?.message || 'Payment provider initialization failed' }, 502, cors);
    }

    const { error: attemptError } = await admin.from('payment_attempts').insert({
      user_id: user.id,
      transaction_id: tx.id,
      amount,
      currency_code: currency,
      provider: 'paystack',
      payment_method: 'paystack_checkout',
      provider_reference: reference,
      status: 'initiated',
    });
    if (attemptError) {
      return json({ error: 'Could not record payment attempt' }, 500, cors);
    }

    const { error: updateError } = await admin.from('transactions').update({
      paystack_reference: reference,
      lifecycle_stage: 'payment_initiated',
    }).eq('id', tx.id).eq('buyer_user_id', user.id);
    if (updateError) return json({ error: 'Could not update transaction payment state' }, 500, cors);

    return json({
      authorization_url: paystack.data.authorization_url,
      access_code: paystack.data.access_code,
      reference,
    }, 200, cors);
  } catch {
    return json({ error: 'Unable to initialize payment' }, 500, cors);
  }
});
