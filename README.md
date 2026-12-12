# RAVENPORT — Master Blueprint v1.0
**Where commerce finds its way.**

International Commercial Marketplace & Transaction Facilitation Network  
- **Initial Operating Market:** Kenya  
- **Long-Term Market:** International  
- **Repository:** `https://github.com/mulwa-pixel/ravenport`

## Architecture Included in This Package
1. **Frontend (`src/`)**: React 18, TypeScript, Vite, and Tailwind CSS implementing all 10 core navigation modules (`Home`, `Explore`, `Categories`, `Wanted`, `Messages`, `My Marketplace`, `Transactions`, `Logistics`, `Wallet & Payments`, `Profile`), two-directional commerce (`What I Have` + `What I Need`), multi-role account switching, and live multi-currency conversion (`KES`, `USD`, `EUR`, `GBP`, `UGX`, `TZS`, `AED`).
2. **Database Foundation (`supabase/migrations/001_ravenport_core_schema.sql`)**: Complete PostgreSQL schema for all 30 core entities (`users`, `user_profiles`, `businesses`, `business_members`, `roles`, `countries`, `currencies`, `categories`, `listings`, `listing_images`, `listing_locations`, `wanted_requests`, `offers`, `conversations`, `messages`, `transactions`, `transaction_items`, `transaction_agreements`, `payment_attempts`, `payment_records`, `settlements`, `shipments`, `delivery_evidence`, `verification_records`, `disputes`, `reviews`, `notifications`, `platform_fees`, `audit_logs`), Row Level Security (RLS), and database triggers enforcing immutability on financial ledger tables.
3. **Seed Data (`supabase/seed.sql`)**: Initial Kenya & East Africa/International currency and country corridors.

## Quick Start in VS Code
```bash
npm install
cp .env.example .env
npm run dev
```
