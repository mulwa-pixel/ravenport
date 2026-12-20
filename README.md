# RAVENPORT

RAVENPORT is an international commercial marketplace connecting buyers, suppliers and service providers. Users can publish supply listings, post procurement requests, communicate about opportunities and, where enabled, use facilitated transaction workflows.

## Technology

- React 18 + TypeScript
- Vite
- Tailwind CSS
- Supabase Auth, PostgreSQL and Storage
- Paystack payment initialization and webhook integration

## Local development

Requirements: Node.js 20 LTS (or a currently supported LTS release) and npm.

```bash
npm ci
cp .env.example .env
```

Set the public client configuration in `.env`:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
VITE_SUPPORT_EMAIL=support@example.com
VITE_PLATFORM_NAME=RAVENPORT
```

Then run:

```bash
npm run dev
```

Without a valid Supabase configuration, the app does not load fabricated marketplace listings or persist demo records. Authentication, publishing and other account-backed actions require the live backend.

## Production setup

1. Create and configure the Supabase project.
2. Review every SQL migration in `supabase/migrations/` against the target database before applying it. Apply migrations in the documented numeric order; do not run migrations blindly against an existing production database.
3. Configure Supabase Auth redirect URLs and email confirmation settings.
4. Configure Storage buckets and policies from `005_storage.sql`.
5. Deploy the `checkout` and `paystack-webhook` Supabase Edge Functions.
6. Set Edge Function secrets in Supabase: `PAYSTACK_SECRET_KEY`, `SITE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
7. Configure Vercel environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (plus optional public support/branding values).
8. Configure the Paystack webhook URL to point to the deployed `paystack-webhook` function. Disable JWT verification for that webhook only; signature validation is performed in the function.
9. Run payment tests in Paystack test mode before enabling live keys.

Never put `PAYSTACK_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, database passwords, or other server secrets in `VITE_*` variables or client-side code. `VITE_*` values are bundled into the public browser application.

## Demo data policy

The public application starts with empty marketplace results. The previous hard-coded sample listings, wanted requests, transactions, shipment records and conversations have been removed from the runtime defaults. Do not reintroduce fictitious customer activity into production.

For local UI development, use a separate non-production Supabase project and clearly marked test records. Never seed production with fabricated sellers, reviews, verification badges, transaction history or performance statistics.

`supabase/seed.sql` contains reference data (currencies, countries and roles), not customer listings. Review exchange rates before relying on them; the current values are static reference rates and are not a live FX feed.

## Payment and transaction limitations

The current Paystack integration initializes a charge and records a successful payment event. This alone does **not** constitute regulated escrow, trust custody, split settlement or automatic seller payout. The Admin payout screen records an operator-confirmed payout; it does not transfer money. Do not describe funds as held in escrow or promise automatic release until the legal, regulatory, provider and operational arrangements are independently implemented and verified.

Before real-money launch, confirm the payment account's settlement model, permitted business activity, refund/dispute process, reconciliation, chargeback handling, seller payout controls and applicable Kenyan/international regulatory obligations with qualified advisers and the payment provider.

## Legal documents

Draft Terms and Privacy documents have been moved to `docs/legal-drafts/` so unfinished placeholder documents are not served as public policies. Have the documents completed and reviewed for the actual operating entity, jurisdictions, data flows, retention periods, fees, payment model and dispute process before publishing them.

## Build and test

```bash
npm ci
npm run build
npm run preview
```

The build command runs TypeScript checking before creating the production bundle.
