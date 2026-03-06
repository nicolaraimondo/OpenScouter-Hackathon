# Technology Stack

**Analysis Date:** 2026-03-06

## Languages

**Primary:**
- TypeScript 5 - Platform (Next.js app), extension background/content scripts type definitions
- JavaScript (ES6+) - Chrome extension runtime (Manifest V3)

**Secondary:**
- SQL - Supabase database schema and migrations
- CSS/HTML - Extension UI, Tailwind styling

## Runtime

**Environment:**
- Node.js 20.20.0 (via nvm)
- Chrome/Chromium (extension target)
- Vercel (production deployment)

**Package Manager:**
- npm 11.0.0 (or higher)
- Lockfile: `package-lock.json` present

## Frameworks

**Core:**
- Next.js 14.2.35 - Web app framework (App Router, React Server Components)
- React 18 - UI component library and hooks
- Tailwind CSS 3.4.1 - Utility-first CSS styling
- TypeScript 5 - Type safety and development experience

**Testing:**
- Playwright 1.58.2 - E2E testing framework
  - Config: `platform/playwright.config.ts`
  - Run: `npm run test:platform`

**Build/Dev:**
- esbuild 0.24.0 - Extension bundling (extension/build.mjs)
- PostCSS 8 - CSS processing pipeline
- ESLint 8 - Code linting (extends `next/core-web-vitals`)

## Key Dependencies

**Critical:**
- `@supabase/supabase-js` 2.98.0 - Supabase client (Auth, DB, Realtime)
- `@supabase/ssr` 0.9.0 - Server-side Supabase auth helper (cookie management)
- `@supabase/auth-helpers-nextjs` 0.15.0 - Next.js Auth integration
- `stripe` 20.4.0 - Stripe SDK for Connect payouts (server-side)
- `@stripe/stripe-js` 8.8.0 - Stripe client-side library

**UI & Interactions:**
- `framer-motion` 12.34.4 - Animation library for transitions and effects
- `lucide-react` 0.576.0 - Icon library (SVG icons)
- `react-resizable-panels` 4.7.0 - Resizable panel component for session UI
- `recharts` 3.7.0 - Chart library for data visualization
- `class-variance-authority` 0.7.1 - Design token management
- `clsx` 2.1.1 - Conditional className utility
- `tailwind-merge` 3.5.0 - Merge Tailwind conflicting classes

**Styling:**
- `tailwindcss-animate` 1.0.7 - Animation utilities
- Design tokens via CSS variables (defined in `globals.css`)

## Configuration

**Environment:**
- `.env.local` (not committed, example at `.env.local.example`)
- Public variables prefixed `NEXT_PUBLIC_` (available in browser)
- Secret variables not prefixed (server-side only)

**Build:**
- `next.config.mjs` - Next.js config (minimal, empty export)
- `tsconfig.json` - TypeScript compiler options with path aliases:
  - `@/*` → `platform/src/*`
  - `@openscouter/shared/*` → `packages/shared/src/*`
- `.eslintrc.json` - ESLint extends `next/core-web-vitals` and `next/typescript`
- `playwright.config.ts` - Browser testing configuration

**Code Formatting:**
- ESLint for linting (configured for Next.js best practices)
- No explicit Prettier config detected (likely using Next.js defaults)

## Platform Requirements

**Development:**
- Node.js v20.20.0+
- npm v11+
- Chrome/Chromium browser (for extension development)
- Git (for version control)

**Production:**
- Vercel hosting (auto-deploys from `main` and `dev` branches)
- Supabase project (PostgreSQL database with Auth)
- Stripe account (for tester payouts via Connect)
- Telegram Bot Token (for job notifications)

**Database:**
- Supabase PostgreSQL with:
  - Row Level Security (RLS) policies
  - Real-time subscriptions enabled
  - 16+ tables with foreign keys and indexes
  - Custom enums: `user_role`, `session_status`, `job_status`, `nd_category`, etc.

**Extension Packaging:**
- Chrome Manifest V3 compliant
- Build output: `extension/dist/` (JavaScript bundles)
- Distribution: ZIP archive (`latch-extension.zip`)

---

*Stack analysis: 2026-03-06*
