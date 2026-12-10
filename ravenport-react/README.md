# RAVENPORT (React + Supabase)

**Where commerce finds its way.**

React + TypeScript + Vite frontend with Supabase ready for auth, database and storage.

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Connect Supabase
cp .env.example .env
# Edit .env with your Supabase URL and anon key

# 3. Run locally
npm run dev
```

Open http://localhost:5173

Without Supabase keys the app runs in **demo mode** (login/register still work and take you to the dashboard).

## Project structure

```
src/
  components/   Navbar, Sidebar, Layout
  pages/        Home, Explore, Wanted, Login, Register, Dashboard, ...
  lib/          supabase.ts client
  types/        TypeScript interfaces (Profile, Listing, Transaction, ...)
  styles/       global.css design system
```

## Supabase setup (when ready)

1. Create a project at https://supabase.com
2. Copy Project URL + anon key into `.env`
3. Create tables matching `src/types/index.ts` (users/profiles, listings, wanted_requests, transactions, offers, messages, ...)
4. Enable Email auth in Authentication → Providers

Suggested core tables: `profiles`, `listings`, `wanted_requests`, `offers`, `transactions`, `messages`, `shipments`, `disputes`, `reviews`

## Deploy

- **Vercel / Netlify**: connect the repo, build command `npm run build`, publish `dist`
- Set the same `VITE_SUPABASE_*` env vars in the host dashboard

## Relationship to HTML prototype

The earlier pure-HTML package (`ravenport.zip`) contains the full visual design for every screen.
This React app implements the architecture, routing, auth flow and key pages.
Port remaining UI from the HTML prototype into the Placeholder routes as needed.

---
© 2026 RAVENPORT
