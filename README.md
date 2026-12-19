# RAVENPORT

A marketplace for cross-border commerce. Suppliers list what they have, buyers post what they need, and both sides negotiate, pay and track delivery in one place.

## Stack

React, TypeScript, Vite, Tailwind CSS and Supabase (Postgres, Auth, Storage).

## Run locally

```bash
npm install
cp .env.example .env   # add your Supabase URL and anon key
npm run dev
```

Without Supabase keys the app runs in demo mode and keeps data in the browser.

## Database

Run the files in `supabase/migrations` in numeric order from the Supabase SQL Editor. `supabase/seed.sql` adds optional sample data.

## Deploy

Vercel or Netlify: build command `npm run build`, output directory `dist`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables.

## Security

Never commit `.env` or a service-role key. See `docs/SECURITY.md`.
