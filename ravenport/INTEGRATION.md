# RAVENPORT Upgrade Package — Integration Guide

This package completes the remaining work on top of your existing repo:
https://github.com/mulwa-pixel/ravenport

## 1. Run migration 004 in Supabase

1. Open Supabase → SQL Editor
2. Paste and run: `supabase/migrations/004_ravenport_remaining.sql`
3. Confirm tables: `disputes`, `notifications`, `reviews`, `verification_records`, `delivery_evidence`, `audit_logs`

## 2. Copy files into your repo

```
ravenport-upgrade/
├── .env.example                          → project root
├── netlify.toml                          → project root
├── vercel.json                           → project root
├── supabase/migrations/004_...sql        → supabase/migrations/
└── src/
    ├── services/ravenportDbExtended.ts   → src/services/
    └── pages/
        ├── ProfilePage.tsx               → src/pages/
        ├── WalletPage.tsx                → src/pages/
        ├── DisputesPage.tsx              → src/pages/
        └── AnalyticsPage.tsx             → src/pages/
```

Also ensure `src/lib/supabase.ts` and `src/types/ravenport.ts` already exist (they do in your repo).

## 3. Wire pages into App.tsx

Your App uses `activeNav` state. Import the new pages and render them:

```tsx
import ProfilePage from './pages/ProfilePage';
import WalletPage from './pages/WalletPage';
import DisputesPage from './pages/DisputesPage';
import AnalyticsPage from './pages/AnalyticsPage';
```

In the main content switch (where you render sections by `activeNav`):

```tsx
{activeNav === 'profile' && (
  <ProfilePage user={currentUser} notify={notify} />
)}
{activeNav === 'wallet' && (
  <WalletPage
    user={currentUser}
    transactions={transactions}
    notify={notify}
    onAdvanceStage={advanceTransactionStage}
  />
)}
{activeNav === 'disputes' && (
  <DisputesPage user={currentUser} transactions={transactions} notify={notify} />
)}
{activeNav === 'analytics' && (
  <AnalyticsPage user={currentUser} />
)}
```

Add nav items if missing:

```ts
// In your nav config / buttons:
{ key: 'disputes', label: 'Disputes' },
{ key: 'analytics', label: 'Analytics' },
```

Extend `NavSection` type in `src/types/ravenport.ts`:

```ts
export type NavSection =
  | 'home' | 'explore' | 'categories' | 'wanted' | 'messages'
  | 'my_marketplace' | 'transactions' | 'logistics' | 'wallet'
  | 'profile' | 'disputes' | 'analytics';
```

## 4. Optional: merge extended DB into main service

You can either:
- Import from `ravenportDbExtended.ts` (as the pages do), or
- Copy the functions into `ravenportDb.ts` for a single service file.

## 5. Env & deploy

```bash
cp .env.example .env
# fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
```

**Netlify:** connect repo → build `npm run build` → publish `dist`  
**Vercel:** same; `vercel.json` handles SPA routing

## 6. What this unlocks

| Area | Status after integration |
|------|--------------------------|
| Profile + verification submit | Live against Supabase |
| Wallet + demo/M-Pesa/Pesapal payment stubs | Live payment_attempts + stage advance |
| Disputes open + list | Live |
| Analytics from real listing/tx counts | Live |
| Migration 004 tables + RLS | Ready |
| Netlify / Vercel SPA config | Ready |

## 7. Still recommended next (after this merge)

1. Extract more of the giant `App.tsx` into page components (Explore, Wanted, Messages, Logistics) the same way
2. Wire real M-Pesa Daraja / Pesapal credentials behind Edge Functions (never put secrets in Vite)
3. Add image upload to Supabase Storage for listings
4. Add realtime subscriptions on `messages` and `offers`

---
RAVENPORT — Where commerce finds its way.
