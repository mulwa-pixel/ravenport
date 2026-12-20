# Paystack integration and launch checklist

This project currently initializes Paystack checkout for a facilitated transaction and processes signed `charge.success` webhooks. It does not provide regulated escrow, split settlement or automatic seller payouts.

## Required configuration

1. Apply and review migrations `001` through `009` in order. Apply `008b` and `008c` only as compatibility fixes if your existing project requires them; review your current schema first.
2. Deploy the `checkout` and `paystack-webhook` Supabase Edge Functions.
3. Set these Supabase Edge Function secrets:
   - `PAYSTACK_SECRET_KEY`
   - `SITE_URL` (the exact public production origin, e.g. `https://your-domain.example`)
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Keep `SUPABASE_SERVICE_ROLE_KEY` and `PAYSTACK_SECRET_KEY` server-side only. Never add them to Vercel `VITE_*` variables.
5. Configure the Paystack webhook URL to the deployed `paystack-webhook` function. Disable Supabase JWT verification for this webhook endpoint only; the function verifies the Paystack signature.
6. Set Vercel's public environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
7. Test using Paystack test credentials and a non-production Supabase project before enabling live payments.

## What the payment functions validate

- The buyer must be authenticated and must own the transaction as buyer.
- The transaction must be a facilitated transaction in an allowed payment stage.
- Amount, currency and payer email are read from trusted server-side records/session, not trusted from browser input.
- A webhook must have a valid Paystack signature and match a payment attempt created for that transaction.
- Amount and currency are checked against the transaction before the payment is recorded.
- Duplicate successful webhook deliveries are handled idempotently.

## Important operational limitation

A successful Paystack charge means the merchant/payment account received a successful charge notification. It does not mean funds are held in a legally compliant escrow arrangement. The Admin page's payout action records an operator-confirmed payout; it does not send money. Confirm the settlement model, refunds, disputes, chargebacks, seller payouts and regulatory permissions with Paystack and qualified legal/compliance advisers before real-money launch.
