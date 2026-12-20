// Supabase Edge Function: start Paystack transaction for a facilitated deal.
// Secrets: PAYSTACK_SECRET_KEY, SITE_URL
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const PAYSTACK_SECRET_KEY = Deno.env.get('PAYSTACK_SECRET_KEY');
    const SITE_URL = Deno.env.get('SITE_URL') || 'http://localhost:5173';
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    if (!PAYSTACK_SECRET_KEY) {
      return new Response(JSON.stringify({ error: 'PAYSTACK_SECRET_KEY not set' }), {
        status: 500,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const { transaction_id, email, amount, currency, callback_url } = body;
    if (!transaction_id || !email || !amount) {
      return new Response(JSON.stringify({ error: 'transaction_id, email, amount required' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: tx, error: txErr } = await admin
      .from('transactions')
      .select('*')
      .eq('id', transaction_id)
      .single();

    if (txErr || !tx) {
      return new Response(JSON.stringify({ error: 'Transaction not found' }), {
        status: 404,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }
    if (tx.buyer_user_id !== user.id) {
      return new Response(JSON.stringify({ error: 'Only the buyer can pay' }), {
        status: 403,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }
    if (tx.transaction_mode === 'direct') {
      return new Response(JSON.stringify({ error: 'Direct deals are not paid through the platform' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    // Paystack expects amount in subunits (kobo/cents)
    const amountSubunit = Math.round(Number(amount) * 100);
    const reference = `RVP-${tx.transaction_reference}-${Date.now()}`;

    const paystackRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: amountSubunit,
        currency: (currency || tx.original_currency || 'KES').toUpperCase(),
        reference,
        callback_url: callback_url || `${SITE_URL}/#/transactions`,
        metadata: {
          transaction_id,
          buyer_id: user.id,
          seller_id: tx.seller_user_id,
          platform: 'ravenport',
        },
      }),
    });

    const paystackJson = await paystackRes.json();
    if (!paystackJson.status) {
      return new Response(JSON.stringify({ error: paystackJson.message || 'Paystack error' }), {
        status: 502,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    await admin.from('transactions').update({
      paystack_reference: reference,
      lifecycle_stage: 'payment_initiated',
    }).eq('id', transaction_id);

    await admin.from('payment_attempts').insert({
      user_id: user.id,
      transaction_id,
      amount: Number(amount),
      currency: currency || tx.original_currency,
      provider: 'paystack',
      provider_reference: reference,
      status: 'initiated',
    });

    return new Response(
      JSON.stringify({
        authorization_url: paystackJson.data.authorization_url,
        access_code: paystackJson.data.access_code,
        reference,
      }),
      { headers: { ...cors, 'Content-Type': 'application/json' } }
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  }
});
