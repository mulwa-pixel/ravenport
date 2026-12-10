# RAVENPORT — The Global Exchange

RAVENPORT is a web-first, international, multi-category commercial exchange.
This repository is a substantial foundation for the platform: React web app,
NestJS API, PostgreSQL/Supabase schema, local development configuration,
and engineering documentation.

## Architecture

- `apps/web`: React + TypeScript + Vite frontend
- `apps/api`: NestJS REST API
- `database/migrations`: versioned PostgreSQL migrations
- `docs`: architecture, security, domain and delivery notes
- `infra`: local development configuration

## Prerequisites

- Node.js 22 LTS
- npm 10+
- Git
- Supabase project (for hosted Auth, PostgreSQL and Storage)
- Docker Desktop is optional for local services

## Setup

1. Copy `.env.example` to `.env` and fill in your Supabase project values.
2. Install dependencies from the repository root:

   ```bash
   npm install
   ```

3. Start the web app and API:

   ```bash
   npm run dev
   ```

4. Apply SQL migrations to a Supabase development project in numeric order.
   Do not apply to production before reviewing the migration and testing it.

Web: http://localhost:5173  
API: http://localhost:3000/api/v1  
Health: http://localhost:3000/api/v1/health

## Important security notes

- Never put a Supabase service-role key in browser code.
- The browser uses the Supabase anon/publishable key for authentication.
- Trusted operations belong in the API and must verify the caller's JWT.
- Payment custody, escrow and conditional settlement must be provided by
  appropriately licensed providers in each supported jurisdiction. RAVENPORT
  must not claim to hold customer funds unless legally authorized.
- This is an engineering foundation, not a compliance certification.

## Current implementation boundary

The initial release establishes identity, organizations, permissions,
international reference data, categories, listings, wanted requests, and
basic access controls. Transaction, payment, logistics, dispute and ledger
domains are documented for the next integrated release and should not be
represented in the UI as completed services yet.
