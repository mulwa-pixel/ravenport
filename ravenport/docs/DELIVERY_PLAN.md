# Integrated delivery plan

## Foundation (repository package 0.1)
- Responsive public web shell and product identity
- API application and health endpoint
- Supabase-compatible identity and organization schema
- International reference tables
- Universal category/listing/wanted-request schema
- Initial RLS policies and migration order

## Commerce core
- JWT verification and profile provisioning
- Business onboarding and invitations
- Listing CRUD, media upload and category-schema validation
- Search, filters, location and matching
- Wanted request publishing and supplier responses
- Conversations, offers, quotations and revision history

## Transaction operations
- Immutable transaction agreements and participants
- Payment provider adapters and webhook inbox
- Double-entry ledger and reconciliation
- Partial fulfilment, delivery evidence and settlement states
- Cancellation, refunds and disputes

## Trust, growth and operations
- Verification workflows and risk signals
- Reviews and reporting
- Subscriptions, promoted listings and advertising
- Admin console, analytics, audit and support tooling
- Localization, accessibility, performance and resilience

Each release should pass type checks, automated tests, migration checks,
authorization tests and a staging acceptance review before production.
