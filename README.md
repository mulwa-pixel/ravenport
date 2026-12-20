# RAVENPORT

International commercial marketplace & transaction facilitation network.  
Suppliers list what they have, buyers post what they need, and both sides can negotiate, pay (facilitated), and track delivery in one place.

**Stack:** React · TypeScript · Vite · Tailwind CSS · Supabase (Auth, Postgres, Storage) · Paystack

---

## Clean structure (this tree)

```
src/                 # React app only
  components/
  pages/             # Profile, Wallet, Disputes, Analytics, Admin
  services/          # DB, storage, profile, payments helpers
  lib/supabase.ts
  types/
  data/
supabase/
  migrations/        # 001–008 — run in order
  functions/         # checkout, paystack-webhook
public/              # terms.html, privacy.html
```

Nested legacy folders (`ravenport/`, `ravenport-react/`, `apps/`) were removed from this clean package. Keep only this layout on `main`.

---

## Local run

```bash
npm install
cp .env.example .env
# set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

Without Supabase keys the UI runs in **demo mode** (browser localStorage).

---

## Database setup (required for production)

In Supabase → SQL Editor, run in order:

1. `supabase/migrations/001_ravenport_core_schema.sql`
2. `002_ravenport_auth_and_policies.sql`
3. `003_ravenport_phases_3_to_7.sql`
4. `004_ravenport_remaining.sql`
5. `005_storage.sql`
6. `006_orders_and_security.sql`
7. `007_phases.sql`
8. `008_business_ready.sql`  ← transaction mode, verification, disputes, admin

Then create Storage buckets (Dashboard → Storage):

| Bucket            | Public |
|-------------------|--------|
| listing-images    | Yes    |
| dispute-evidence  | No     |
| kyc-documents     | No     |

Apply the storage policies from `005_storage.sql` (and equivalent for the private buckets).

Optional: `supabase/seed.sql`

---

## Paystack (facilitated payments)

1. Create a Paystack account; use **test keys** first.
2. Deploy Edge Functions (`checkout`, `paystack-webhook`):

```bash
# with Supabase CLI logged in
supabase functions deploy checkout
supabase functions deploy paystack-webhook
```

Or paste the code from `supabase/functions/*/index.ts` in the Dashboard → Edge Functions.

3. Function secrets:

- `PAYSTACK_SECRET_KEY`
- `SITE_URL` (e.g. `https://your-app.vercel.app`)
- (auto) `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`

4. **paystack-webhook:** turn **OFF** “Verify JWT”.
5. Paystack Dashboard → Settings → Webhooks:  
   `https://YOUR_PROJECT.supabase.co/functions/v1/paystack-webhook`

6. Test: create listing while signed in → another user starts **Facilitated** deal → Pay → webhook marks `payment_confirmed`.

---

## Vercel deployment

1. Import the GitHub repo in Vercel.
2. Framework: Vite · Build: `npm run build` · Output: `dist`
3. Environment variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

4. `vercel.json` already rewrites SPA routes to `index.html`.

---

## Business flows (what this package enables)

| Flow | Behaviour |
|------|-----------|
| Auth + profile | Auto profile on signup/login (`ensureUserProfile`) |
| Listings + images | Seller id stored; images → Storage + `listing_images` |
| Facilitated vs Direct | Facilitated uses Paystack + lifecycle; Direct is contact-only (no platform payment) |
| Buyer ≠ seller | Transaction creation rejects same user / missing seller id |
| Escrow-style lifecycle | agreement → payment_initiated → payment_confirmed → fulfilment → completion_confirmed → settled |
| Disputes | Open case + evidence upload |
| Identity verification | User submits docs; admin approves/rejects |
| Admin panel | `platform_admins` row required; payouts mark settled; KYC queue |
| Seller payout | Admin pays off-platform, then “Mark paid out” |

After first login, make yourself admin:

```sql
insert into platform_admins (user_id) values ('YOUR_AUTH_USER_UUID');
```

---

## Legal

`public/terms.html` and `public/privacy.html` are **drafts** with `[PLACEHOLDERS]`. Have a lawyer complete them before taking real fees or holding funds.

---

## Security notes

- Never commit `.env` or the service role key.
- RLS is enabled on core tables; review policies before launch.
- Paystack webhook must verify the signature (implemented in the function).
- Do not expose service role to the browser.

---

## License / ownership

Your commercial project. Keep credentials private.
