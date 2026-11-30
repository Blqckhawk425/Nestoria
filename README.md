# Our Eden

**A home for every family.** Rooted in faith. Growing in love. Built for generations.

Our Eden is a private, faith-centred, multi-tenant family platform. Each family gets its own sealed workspace for
family-only chat, a shared calendar and weekend planning, tasks, goals and vision, prayer, Scripture, and (optionally)
Eden, an AI companion that only ever sees what you allow.

| Layer | Choice |
|---|---|
| App | Next.js 14 (App Router, Server Actions), React 18, TypeScript |
| UI | Tailwind CSS with the *Royal Heritage* token system (light + dark), Cormorant Garamond + DM Sans (self-hosted) |
| Backend | Supabase: Postgres with Row-Level Security, Auth, private Storage, Realtime |
| AI | Provider abstraction, with Google Gemini as the first adapter (server-side only, opt-in) |
| Tests | Vitest: unit tests + RLS/tenant-isolation tests against real PostgreSQL |

## Getting started

```bash
npm install                     # .npmrc sets legacy-peer-deps (npm 10 arborist bug with vitest peers)
cp .env.example .env.local      # fill in your Supabase project values
```

Apply the database migrations to your Supabase project (in order):

```bash
supabase link --project-ref <ref>
supabase db push                # applies supabase/migrations/*.sql
```

In the Supabase dashboard: enable email confirmations, set the Site URL / redirect URLs to `APP_URL` +
`/auth/callback`, and enable MFA (TOTP) under Auth settings.

```bash
npm run dev                     # http://localhost:3000
```

## Scripts

| Command | What it does |
|---|---|
| `npm test` | Unit tests **and** database security tests |
| `npm run test:db` | Starts a throwaway PostgreSQL, applies all migrations, runs RLS/tenant-isolation tests |
| `npm run typecheck` | TypeScript |
| `npm run build` | Production build |

The DB tests need PostgreSQL binaries (`initdb`, `pg_ctl`) on the machine, or `TEST_DATABASE_URL` pointing to an empty
database. They are skipped (not failed) if neither is available.

## Project layout

```
supabase/migrations/      Schema, RLS policies, audited RPCs, storage policies (source of truth for security)
supabase/tests/           Supabase platform shim used only by the test harness
src/middleware.ts         CSP nonce, security headers, session refresh, route gating
src/app/                  Pages: landing, auth, onboarding, invite, and the (app) family home
src/server/               Session/family context, AI policy + Gemini adapter, storage, rate limiting
src/lib/                  Design-agnostic helpers: roles, validation, dates, recurrence, Bible registry
tests/unit/               Pure logic tests
tests/db/                 Tenant isolation, permissions, child safety, prayer privacy, storage tests
docs/                     Assessment, architecture, security & privacy, roadmap
```

## Documentation

- [docs/ASSESSMENT.md](docs/ASSESSMENT.md): the initial codebase assessment and decisions
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): system design, data model, request flow
- [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md): threat model, guarantees, **honest limitations**
- [docs/ROADMAP.md](docs/ROADMAP.md): phase status and what comes next

The previous "Nestora" property-management blueprint is archived in `docs/legacy/`.
