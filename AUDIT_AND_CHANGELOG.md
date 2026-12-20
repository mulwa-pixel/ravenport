# Ravenport production-cleanup handoff

This ZIP is a source-code cleanup package based on the repository archive supplied for review. It has not been pushed to GitHub or deployed to Vercel/Supabase.

## Changes made

### Public data and interface
- Removed all hard-coded sample listings, wanted requests, transactions, shipment records and negotiation threads from the runtime seed exports.
- Removed browser-local demo persistence. The UI now starts with empty collections and displays live backend records only.
- Removed fabricated trust/review scores and hard-coded seller verification claims.
- Removed prefilled sample quantity, price, location and deadline values from listing/request forms.
- Added empty states for supply listings and logistics records.
- Removed customer-facing navigation entries for unfinished messaging, logistics and admin surfaces.
- Removed the public admin SQL snippet that exposed the current user's ID and instructed users to grant themselves admin access.
- Moved unfinished Terms and Privacy drafts out of `public/` into `docs/legal-drafts/`; they are not served as public legal policies.

### Security and backend
- Removed the tracked `.env` file from the deliverable and added `.gitignore` rules for local environment files, dependencies and build output. `.env.example` remains as a safe template.
- Updated Paystack checkout so the server derives the payer email from the authenticated user and amount/currency from the database transaction. Client-supplied amount, currency and callback URL are ignored.
- Added payment-attempt checks, amount/currency validation, duplicate webhook handling and constant-time signature comparison.
- Corrected payment attempt and payment ledger field names to match the supplied SQL schema.
- Recorded a successful merchant-account charge as `payment_received`, not `escrow_deposit`.
- Added `009_security_hardening.sql` to restrict conversation messages, offers, shipments, delivery evidence, payment records, audit logs and transaction administration to relevant participants or platform administrators. It also restricts transaction creation to a buyer and a valid available listing.
- Removed the fake instant-confirmation demo payment helper.
- Disabled local-only transaction progression and misleading local shipment/message/quotation success paths. These features should be re-enabled only after their server-side workflows exist.
- Updated the wallet and payment setup documentation to make clear that a Paystack charge is not a regulated escrow service and that the admin payout control only records an operator-confirmed payout; it does not transfer funds.
- Added image MIME-type and file-size validation and fixed image preview cleanup.

## Validation performed

- TypeScript check passed with the bundled TypeScript compiler: `tsc --noEmit`.
- A complete Vite production bundle could not be verified in this environment because the uploaded `node_modules` contains Windows-only Rollup native binaries, while the build environment is Linux. Run `npm ci` on your own machine/CI runner and then `npm run build`.
- SQL migration `009_security_hardening.sql` has been authored against the supplied migrations but has not been executed against your Supabase project. Review and apply it to a staging project first.

## Important launch blockers still requiring your accounts / external setup

1. Rotate any server credentials that may have been committed to GitHub in the past. The `.env` in the supplied archive contained client-side `VITE_*` settings only; these are bundled into the browser by design and are not a substitute for secret server credentials. Still keep local `.env` files untracked.
2. Inspect Git history and remove any historical secret exposure if present. Deleting `.env` in this ZIP does not erase previous Git commits.
3. Configure and test Supabase Auth, RLS, Storage buckets, Vercel environment variables and the Paystack test/live webhook secrets.
4. Apply migrations to staging first and verify the new RLS policies with separate buyer, seller and administrator accounts.
5. Finish and legally review the Terms and Privacy policies for the actual operating entity and jurisdictions.
6. Implement the unfinished messaging, offer/quotation and logistics integrations before advertising those features as available.
7. Confirm the Paystack settlement model, refunds, disputes, seller payout process and regulatory permissions before accepting real money.

## What this package does not do

- It does not modify your GitHub repository or deployment.
- It does not configure your Supabase or Paystack accounts.
- It does not create regulated escrow, automatically release funds or execute seller payouts.
- It does not constitute a legal or security certification.
