# Turn on payments (Termux)
Test with Paystack TEST keys first.
1. Create a Supabase project and a Paystack account.
2. In Supabase > SQL Editor, run the files in supabase/migrations in number order (006 last).
3. Deploy the functions. If the Supabase CLI won't run in Termux, use Supabase > Edge Functions > create in the browser and paste each file.
   - checkout
   - paystack-webhook (turn OFF "Verify JWT" for this one)
4. Edge Function secrets: PAYSTACK_SECRET_KEY, SITE_URL (your website address).
5. Paystack > Settings > Webhooks: https://YOUR-PROJECT.supabase.co/functions/v1/paystack-webhook
6. On your host (Vercel/Netlify) set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then redeploy.
7. Create a real listing, add it to cart, pay with a Paystack test card, and check the orders table says "paid".

## Phases 1-3
- Run 007_phases.sql after 006, then redeploy the checkout function.
- Delivery fee: set listings.delivery_fee in the Supabase table editor.
- Payouts: open the payouts_due view, pay the seller yourself, then set paid_out_at on that order_items row.
- Refunds: check orders with needs_refund and items marked disputed. Refund in the Paystack dashboard, then set the order to refunded (this hides the whole order from sellers).
- Fill in the [brackets] in public/terms.html and public/privacy.html.
