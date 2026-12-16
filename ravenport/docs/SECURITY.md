# Security baseline

- Supabase Auth manages credentials. `profiles.id` references `auth.users.id`.
- Browser code receives only the anon/publishable key. Service-role credentials
  remain server-side and must never be committed.
- RLS is enabled on user/business/marketplace tables. RLS is defense in depth,
  not a substitute for API authorization.
- Every API request accessing private data must verify the access token and
  resource membership/permission. Prevent insecure direct object references.
- Private identity documents and transaction evidence belong in private storage
  buckets with short-lived signed URLs and access checks.
- Audit sensitive operations, including membership changes, verification,
  payment state changes, refunds, disputes and administrative actions.
- Payment webhooks require signature verification, idempotency and reconciliation.
- Apply rate limits to login, messaging, search, uploads and transaction actions.
- Add MFA for privileged roles and sensitive actions.
- Define retention, deletion, legal hold and data-subject request processes per
  jurisdiction before public international launch.
