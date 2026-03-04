# OpenScouter (Latch) — Setup Guide

## Prerequisites

- Node.js 18+ (use nvm: `nvm use`)
- A [Supabase](https://supabase.com) project (free tier works)

## 1. Environment Variables

Copy the example env file and fill in your values:

```bash
cp .env.local.example .env.local
```

### Required Supabase Variables

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard > Project Settings > API > Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard > Project Settings > API > anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard > Project Settings > API > service_role key |

> **Note:** The app will build with placeholder values but Supabase features (auth, data) won't work until real credentials are set.

## 2. Deploy the Database Schema

The schema file is at `supabase/schema.sql`. Run it against your Supabase project using one of these methods:

### Option A: Supabase Dashboard (Recommended for first setup)

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Click **New query**
4. Paste the contents of `supabase/schema.sql`
5. Click **Run**

### Option B: Supabase CLI

```bash
# Install Supabase CLI if you haven't
npm install -g supabase

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF

# Run the schema
supabase db push
```

### Option C: psql (direct connection)

```bash
# Find your connection string in Supabase Dashboard > Settings > Database
psql "postgresql://postgres:[PASSWORD]@db.[PROJECT_REF].supabase.co:5432/postgres" -f supabase/schema.sql
```

## 3. Install Dependencies & Run

```bash
npm install
npm run dev
```

The app runs at [http://localhost:3000](http://localhost:3000).

## 4. Optional: Stripe & AI Providers

See `.env.local.example` for additional environment variables for Stripe payments and AI providers (FLock, Claude, OpenAI). These are optional for local development.
