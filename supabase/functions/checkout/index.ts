import { createClient } from 'npm:@supabase/supabase-js@2';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: { user } } = await db.auth.getUser(req.headers.get('Authorization')?.replace('Bearer ', '') ?? '');
  if (!user?.email) return reply({ error: 'Please sign in' }, 401);
  const { items, address, phone } = await req.json();
  if (!Array.isArray(items) || !items.length || items.length > 50 || !address || !phone) return reply({ error: 'Cart, address and phone are required' }, 400);

  // The database sets prices and reserves stock.
  const { data: order, error } = await db.rpc('create_order', { p_buyer: user.id, p_items: items, p_address: address, p_phone: phone });
  if (error) return reply({ error: error.message }, 400);
  const currency = order.currency;
  const total = Math.round(Number(order.total) * 100);

  const res = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('PAYSTACK_SECRET_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user.email, amount: total, currency, reference: order.id, callback_url: Deno.env.get('SITE_URL') }),
  });
  const out = await res.json();
  return out.status ? reply({ url: out.data.authorization_url }) : reply({ error: out.message }, 502);
});
