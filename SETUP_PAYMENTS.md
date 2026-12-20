# Paystack + escrow-style checklist

1. Run migrations 001–008.
2. Deploy `checkout` and `paystack-webhook` edge functions.
3. Secrets: `PAYSTACK_SECRET_KEY`, `SITE_URL`.
4. Webhook URL in Paystack; JWT verification OFF on webhook function.
5. Vercel env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
6. User A publishes listing (signed in).
7. User B starts Facilitated transaction (not own listing).
8. B pays with Paystack test card.
9. Webhook sets stage `payment_confirmed` and `paid_at`.
10. Seller marks fulfilment; buyer confirms receipt → `completion_confirmed`.
11. Admin marks settled after paying seller (Admin → Seller payouts due).

Test cards: see Paystack docs (e.g. 4084084084084081).
