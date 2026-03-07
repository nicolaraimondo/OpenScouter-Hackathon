# OpenScouter Documentation Index

**Last Updated:** March 7, 2026

This document provides a roadmap through all OpenScouter documentation for developers, operators, and stakeholders.

## Quick Links

**New to OpenScouter?** Start here:
- [QUICKSTART.md](./QUICKSTART.md) — Get the platform running in 15 minutes
- [CHANGELOG.md](./CHANGELOG.md) — Recent security fixes and updates (March 5, 2026)

**Want to understand the system?**
- [Architecture Memory](https://claude.ai) → `memory/architecture.md` — Stack, database, API routes
- [Memory Files Overview](#memory-files) — Full architectural documentation

**Building or extending?**
- [platform/docs/API.md](./platform/docs/API.md) — Complete API reference with examples
- [platform/docs/SECURITY.md](./platform/docs/SECURITY.md) — Security architecture and auth patterns

**Deploying or troubleshooting?**
- [Memory: deployment.md](https://claude.ai) → `memory/deployment.md` — Vercel setup, branches, migrations
- [Memory: env-vars.md](https://claude.ai) → `memory/env-vars.md` — Environment variables and secrets

---

## Documentation Structure

### Root Level (Project)

| File | Purpose | Audience |
|---|---|---|
| [QUICKSTART.md](./QUICKSTART.md) | Setup and first test run | Developers, testers |
| [CHANGELOG.md](./CHANGELOG.md) | Recent changes and security fixes | Developers, ops |
| [DOCUMENTATION.md](./DOCUMENTATION.md) | This file | Everyone |
| [README.md](./README.md) | Project overview (hackathon showcase) | Public, stakeholders, judges |

### Platform (`platform/`)

| File | Purpose | Audience |
|---|---|---|
| `platform/README.md` | Platform-specific overview | Developers |
| `platform/SETUP.md` | Detailed local setup | Developers |
| `platform/CONTINUATION-PROMPT.md` | Claude context for continuation | AI assistants |
| [platform/docs/API.md](./platform/docs/API.md) | Complete API reference | Developers, API consumers |
| [platform/docs/SECURITY.md](./platform/docs/SECURITY.md) | Security architecture | Security team, developers |
| `platform/.env.local.example` | Environment template | Developers |

### Project Docs (`docs/`)

| File | Purpose | Audience |
|---|---|---|
| [docs/flock-multi-agent-architecture.md](./docs/flock-multi-agent-architecture.md) | 4-agent AI pipeline architecture | Judges, developers |
| [docs/CODEMAP.md](./docs/CODEMAP.md) | Directory tree, API routes, module reference | Developers |
| [docs/INTEGRATIONS.md](./docs/INTEGRATIONS.md) | OpenClaw, FLock, Telegram, Supabase, Stripe | Developers, integrators |

### Extension (`extension/`)

- Build instructions in `extension/package.json` scripts
- Architecture in Memory: `extension.md`
- Message types documented in `extension/src/background.js`

---

## Memory Files

**Location:** `/Users/nicolaraimondo/.claude/projects/-Users-nicolaraimondo-OpenScouter-VS-Code/memory/`

These files contain architectural decisions and setup details:

| File | Contains | Best For |
|---|---|---|
| **MEMORY.md** | Overview, naming, status, MCP servers | Quick reference |
| **architecture.md** | Stack, database tables, routes, design system | Understanding the system |
| **project-structure.md** | Complete file tree | Finding where things are |
| **deployment.md** | Vercel setup, branches, env vars, migrations | Deploying to production |
| **env-vars.md** | All environment variables with purposes | Configuration |
| **extension.md** | Extension architecture, data streams, API calls, session token threading | Extension development |
| **supabase-setup.md** | Clients, auth, schema, RLS, realtime | Database work |
| **telegram-integration.md** | Bot setup, webhook flow, API routes, security validation | Telegram features |
| **stripe-integration.md** | Connect accounts, payouts, webhooks | Payment features |

---

## Reading Paths by Role

### For New Developers

1. **[QUICKSTART.md](./QUICKSTART.md)** — Get platform running
2. **[Memory: MEMORY.md](https://claude.ai)** — Understand project layout
3. **[Memory: architecture.md](https://claude.ai)** — Learn the tech stack
4. **[platform/docs/API.md](./platform/docs/API.md)** — Understand available endpoints
5. **[Memory: extension.md](https://claude.ai)** — If working on extension

### For Security Reviewers

1. **[CHANGELOG.md](./CHANGELOG.md)** — Recent security changes
2. **[platform/docs/SECURITY.md](./platform/docs/SECURITY.md)** — Security architecture
3. **[Memory: env-vars.md](https://claude.ai)** — Secrets management
4. **[Memory: supabase-setup.md](https://claude.ai)** — RLS and database security

### For DevOps/Deployment

1. **[Memory: deployment.md](https://claude.ai)** — Vercel setup and branches
2. **[Memory: env-vars.md](https://claude.ai)** — Production environment variables
3. **[QUICKSTART.md](./QUICKSTART.md)** § 10 — Deployment steps

### For API Integrators

1. **[platform/docs/API.md](./platform/docs/API.md)** — All endpoints with examples
2. **[Memory: extension.md](https://claude.ai)** — Extension message types
3. **[Memory: telegram-integration.md](https://claude.ai)** — Telegram flows

### For Hackathon Judges

1. **[README.md](./README.md)** — Project overview and narrative
2. **[docs/flock-multi-agent-architecture.md](./docs/flock-multi-agent-architecture.md)** — 4-agent AI pipeline
3. **[docs/INTEGRATIONS.md](./docs/INTEGRATIONS.md)** — OpenClaw story, FLock integration
4. **[CHANGELOG.md](./CHANGELOG.md)** — Complete development timeline

### For Product/Stakeholders

1. **[README.md](./README.md)** — Product overview
2. **[MEMORY.md](./MEMORY.md)** — Current status and tech stack
3. **[Memory: architecture.md](https://claude.ai)** — Key features and capabilities

---

## Recent Changes (March 7, 2026)

**FLock Multi-Agent Architecture (March 6-7):**
- 4-agent AI pipeline with primary/fallback model strategy
- MiniMax M2.1 primary, Kimi K2 Thinking fallback via FLock API
- Report pipeline gated behind tester confirmation (human-in-the-loop)
- Auto-trigger chain: notes confirmed → Agent 3 → Agent 4
- OpenClaw auth retained for API route protection
- WhatsApp job queue for OpenClaw + Composio integration

**Security Fixes (March 5):**
- Token validation added to session completion endpoint
- User authentication required for job notification endpoint
- Middleware narrowed to exclude static assets
- Session tokens now threaded through extension lifecycle

**New Documentation:**
- `docs/flock-multi-agent-architecture.md` — 4-agent pipeline architecture
- `docs/CODEMAP.md` — Directory tree, API routes, module reference
- `docs/INTEGRATIONS.md` — OpenClaw, FLock, Telegram, Supabase, Stripe
- `README.md` — Complete hackathon showcase rewrite

See [CHANGELOG.md](./CHANGELOG.md) for complete details.

---

## Key Concepts

### Project Layout
```
OpenScouter/
├── platform/               # Next.js 14 web app
│   ├── src/app/           # Routes and pages
│   ├── src/lib/           # Reusable libraries
│   ├── docs/              # API and security documentation
│   └── .env.local.example # Environment template
├── extension/             # Chrome extension (Manifest v3)
├── supabase/              # Database schema and migrations
└── latch/                 # Symlink to platform (legacy)
```

### Tech Stack
- **Frontend:** Next.js 14, React 18, Tailwind CSS
- **Backend:** Next.js API routes, Node.js
- **Database:** Supabase PostgreSQL with RLS
- **Auth:** Supabase JWT + session tokens
- **Payment:** Stripe Connect
- **Messaging:** Telegram Bot API
- **AI:** FLock (hackathon), Claude, GPT-4o

### Security Layers
1. **User Auth:** Supabase JWT (httpOnly cookie)
2. **Session Tokens:** 24h hex tokens for extension-to-API
3. **Webhook Signatures:** Stripe webhook verification
4. **Row-Level Security:** PostgreSQL RLS policies
5. **API Auth:** Per-endpoint validation

---

## Common Tasks

### I want to...

**...add a new API endpoint**
→ Read `platform/docs/API.md` (examples), create route in `platform/src/app/api/`

**...modify database schema**
→ Read `Memory: supabase-setup.md`, edit `supabase/schema.sql`, run migration

**...change the extension**
→ Read `Memory: extension.md`, edit `extension/src/`, rebuild with `npm run build`

**...deploy to production**
→ Read `Memory: deployment.md`, push to `main` branch (auto-deploys via Vercel)

**...add environment variables**
→ Read `Memory: env-vars.md`, add to `platform/.env.local.example` and Vercel dashboard

**...understand session flow**
→ Read `Memory: extension.md` (session lifecycle) + `Memory: telegram-integration.md` (job notify flow)

**...troubleshoot security issues**
→ Read `platform/docs/SECURITY.md` (architecture) + `CHANGELOG.md` (recent fixes)

---

## Documentation Standards

All documentation should include:
- **Last Updated:** Date (YYYY-MM-DD)
- **Purpose:** What this doc explains
- **Audience:** Who should read it
- **Code Examples:** Runnable, tested snippets
- **Links:** Cross-references to related docs
- **Table of Contents:** For docs > 500 lines

When updating code:
1. Update relevant docs immediately
2. Update CHANGELOG.md with breaking changes
3. Update memory files for architectural decisions
4. Keep examples current with actual code

---

## Support

**Questions?**
- Check memory files in `/Users/nicolaraimondo/.claude/projects/.../memory/`
- Read relevant doc for your role (see "Reading Paths" above)
- Check code comments and JSDoc in source files

**Found an error in docs?**
- Update the file directly
- Update CHANGELOG.md
- Ensure cross-references are consistent

**Need to add new documentation?**
1. Use template above (Last Updated, Purpose, Audience)
2. Add to appropriate section of this index
3. Update CHANGELOG.md
4. Update memory files if architectural

---

## File Freshness Status

| File | Last Updated | Status |
|---|---|---|
| README.md | Mar 7, 2026 | Current |
| DOCUMENTATION.md | Mar 7, 2026 | Current |
| CHANGELOG.md | Mar 7, 2026 | Current |
| QUICKSTART.md | Mar 5, 2026 | Current |
| docs/flock-multi-agent-architecture.md | Mar 7, 2026 | Current |
| docs/CODEMAP.md | Mar 7, 2026 | Current |
| docs/INTEGRATIONS.md | Mar 7, 2026 | Current |
| platform/docs/API.md | Mar 5, 2026 | Current |
| platform/docs/SECURITY.md | Mar 5, 2026 | Current |
| Memory: MEMORY.md | Mar 5, 2026 | Current |
| Memory: architecture.md | Mar 5, 2026 | Current |
| Memory: extension.md | Mar 5, 2026 | Current |
| Memory: telegram-integration.md | Mar 5, 2026 | Current |
| Memory: env-vars.md | Mar 5, 2026 | Current |
| Memory: deployment.md | Mar 5, 2026 | Current |
| Memory: supabase-setup.md | Mar 5, 2026 | Current |

---

**Generated with Claude Code Documentation Specialist | Last Updated: March 7, 2026**
