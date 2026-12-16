# A — Exact App.tsx wiring

## 1. Update type (`src/types/ravenport.ts`)

Replace `NavSection` with:

```ts
export type NavSection =
  | 'home'
  | 'explore'
  | 'categories'
  | 'wanted'
  | 'messages'
  | 'my_marketplace'
  | 'transactions'
  | 'logistics'
  | 'wallet'
  | 'profile'
  | 'disputes'
  | 'analytics';
```

## 2. Add imports at top of `App.tsx`

```tsx
import ProfilePage from './pages/ProfilePage';
import WalletPage from './pages/WalletPage';
import DisputesPage from './pages/DisputesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import { ensureUserProfile } from './services/ensureProfile';
```

(Copy Profile/Wallet/Disputes/Analytics from the previous **ravenport-upgrade** zip if you have not already.)

## 3. After auth session loads — ensure profile

Find the `useEffect` that calls `supabase.auth.getSession` / `onAuthStateChange`.
After `setCurrentUser(...)`, add:

```tsx
if (session?.user) {
  ensureUserProfile({
    userId: session.user.id,
    email: session.user.email || '',
    fullName: session.user.user_metadata?.full_name,
  }).catch(console.warn);
}
```

## 4. Nav buttons

In your sidebar / top nav where you map sections, add:

```tsx
{ key: 'profile', label: 'Profile' },
{ key: 'wallet', label: 'Wallet' },
{ key: 'disputes', label: 'Disputes' },
{ key: 'analytics', label: 'Analytics' },
```

## 5. Render switch (main content area)

Next to your existing `{activeNav === 'home' && ...}` blocks, add:

```tsx
{activeNav === 'profile' && (
  <ProfilePage user={currentUser} notify={notify} />
)}

{activeNav === 'wallet' && (
  <WalletPage
    user={currentUser}
    transactions={transactions}
    notify={notify}
    onAdvanceStage={(txId) => advanceTransactionStage(txId)}
  />
)}

{activeNav === 'disputes' && (
  <DisputesPage
    user={currentUser}
    transactions={transactions}
    notify={notify}
  />
)}

{activeNav === 'analytics' && (
  <AnalyticsPage user={currentUser} />
)}
```

## 6. Publish listing — attach images (C)

In the publish-listing form state, add:

```tsx
const [listingImageUrls, setListingImageUrls] = useState<string[]>([]);
```

Inside the form JSX (before submit button):

```tsx
import ListingImageUpload from './components/ListingImageUpload';
import { attachListingImages } from './services/storage';

// ...

<ListingImageUpload
  userId={currentUser?.id}
  onUploaded={setListingImageUrls}
/>
```

After `createLiveListing(...)` succeeds and you have `created.id`:

```tsx
if (listingImageUrls.length > 0 && created?.id) {
  await attachListingImages(String(created.id), listingImageUrls);
}
setListingImageUrls([]);
```

---

# B — Signup → profile + CRUD checklist

## After replacing AuthModal + adding ensureProfile

| Action | Expected result |
|--------|-----------------|
| Sign up | Row in `auth.users`, `users`, `user_profiles` |
| Sign in | Profile loaded / created if missing |
| Create listing (signed in) | Row in `listings` (+ optional `listing_images`) |
| Create wanted | Row in `wanted_requests` |
| Initiate transaction | Row in `transactions` + `audit_logs` |
| Advance stage | `lifecycle_stage` updates |
| Demo pay (Wallet) | `payment_attempts` + `payment_records`, stage → payment_confirmed |
| Open dispute | Row in `disputes`, tx stage → disputed |
| Submit verification | Row in `verification_records` |

## Supabase checklist

1. Run migrations **001 → 004** (and **005_storage.sql**)
2. Auth → Providers → Email enabled
3. If sign-up “works” but no profile: check RLS on `users` / `user_profiles` — allow INSERT for `auth.uid() = id`
4. Storage bucket `listing-images` public + policies from 005

### Suggested RLS for profile bootstrap (run if inserts fail)

```sql
CREATE POLICY "Users insert own users row"
ON users FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users insert own profile"
ON user_profiles FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own profile"
ON user_profiles FOR UPDATE TO authenticated
USING (auth.uid() = user_id);
```

---

# C — Storage setup (one-time)

1. Supabase → SQL Editor → run `005_storage.sql`
2. Or UI: Storage → New bucket → `listing-images` → **Public**
3. Use `ListingImageUpload` in publish form as above

---

Copy files from this zip into your repo, then follow steps 1–6.
