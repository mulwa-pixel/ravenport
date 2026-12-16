# RAVENPORT — ABC Completion Pack

**A** App.tsx wiring · **B** Profile auto-create + CRUD · **C** Listing image upload

## Files to copy into https://github.com/mulwa-pixel/ravenport

```
src/components/AuthModal.tsx          ← replace existing
src/components/ListingImageUpload.tsx ← new
src/services/ensureProfile.ts         ← new
src/services/storage.ts               ← new
supabase/migrations/005_storage.sql   ← new
```

Also keep from **ravenport-upgrade** (previous zip):
```
src/pages/ProfilePage.tsx
src/pages/WalletPage.tsx
src/pages/DisputesPage.tsx
src/pages/AnalyticsPage.tsx
src/services/ravenportDbExtended.ts
supabase/migrations/004_ravenport_remaining.sql
```

## Order of operations

1. Run SQL: `004_ravenport_remaining.sql` then `005_storage.sql`
2. Copy all source files above
3. Follow **APP_WIRING.md** (types, imports, nav, render, images)
4. Replace AuthModal
5. Test checklist in APP_WIRING.md section B

## Quick test loop

1. Sign up new user → check `user_profiles` in Supabase Table Editor
2. Publish listing with 1–2 photos → check `listings` + `listing_images` + Storage
3. Open Wallet → Demo pay on a transaction
4. Open Disputes → open one
5. Profile → submit identity verification
