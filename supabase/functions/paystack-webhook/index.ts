import { createClient } from 'npm:@supabase/supabase-js@2';
import { createHmac } from 'node:crypto';

Deno.serve(async (req) => {
  const raw = await req.text();
  const sig = createHmac('sha512', Deno.env.get('PAYSTACK_SECRET_KEY')!).update(raw).digest('hex');
  if (sig !== req.headers.get('x-paystack-signature')) return new Response('bad signature', { status: 401 });
  const { event, data } = JSON.parse(raw);
  if (event === 'charge.success') {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { error } = await db.rpc('mark_order_paid', { p_order: data.reference, p_amount: data.amount, p_currency: data.currency });
    if (error) return new Response('retry', { status: 500 });
  }
  return new Response('ok');
});
