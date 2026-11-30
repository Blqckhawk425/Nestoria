# Initial assessment (30 Nov 2026)

## What was in the repository

A single commit ("Add files via upload") holding **only root configuration files** for a different product,
*Nestora*, a property-operations SaaS: `package.json` (Next 14, Prisma, Supabase, argon2, jose, Vitest), Tailwind and TS
config, `middleware.ts`, a 24-month Nestora blueprint, and a README describing `src/`, `prisma/`, `tests/` and "70
tests". **None of that source code was present.** There was no Our Eden code, schema, UI or tests.

## Critical findings

| # | Finding | Severity | Action taken |
|---|---|---|---|
| 1 | `.env` was committed and contains what appear to be **live** database connection strings (Neon/Supabase) and a Resend API key. | Critical | Removed from tracking (`git rm --cached`). **Keys remain in git history: rotate them now.** History rewrite was not done without the owner's approval. |
| 2 | `middleware.ts` sat at the repo root while the project uses `src/`; Next.js ignores it there, so **none of the security headers were ever applied**. | High | Moved to `src/middleware.ts`; verified headers in a running build. |
| 3 | Middleware CSP `default-src 'self'` would have blocked Next.js runtime scripts and every Supabase connection once the middleware actually ran. | High | Replaced with a per-request nonce CSP (`strict-dynamic`) allowing only the configured Supabase origin. |
| 4 | README claimed completed security phases and passing tests that did not exist. | Medium | README rewritten to describe only what exists and is verified. |
| 5 | `tsconfig.tsbuildinfo` (build artefact) committed. | Low | Removed. |

## Decisions

- **Keep** Next.js 14, React 18, TypeScript, Tailwind, Zod, Vitest and Supabase (already dependencies). They suit the product.
- **Use Supabase Postgres RLS as the tenant boundary** (spec §3), instead of Prisma with app-level `where family_id = …`
  filters. Prisma connects as a privileged role and bypasses RLS, which would make isolation depend on every query
  being written correctly. With RLS the database refuses cross-tenant access even if application code is wrong, and
  Supabase Realtime and Storage enforce the same policies. Prisma, argon2 and jose were removed: Supabase Auth handles
  password hashing, sessions, refresh-token revocation and MFA.
- Archive the Nestora blueprint in `docs/legacy/` rather than delete it.

## Built in this pass

**Phase 0, Foundation**
- Multi-tenant schema: families, memberships with 6 roles, invitations (hashed, single-use, email-bound, expiring),
  settings, vision, audit trail, plan/entitlement catalog (no hardcoded pricing), subscriptions, billing-event
  idempotency ledger, AI consent and metering tables.
- RLS on every table, explicit least-privilege grants (Supabase's default grants revoked), audited SECURITY DEFINER
  RPCs for every membership change.
- Private storage bucket with path-based tenant and conversation policies.
- Royal Heritage design system (WCAG-checked tokens, light/dark), responsive app shell, onboarding.
- Security middleware, rate limiting, data export, account deletion, family deletion with storage purge.
- AI provider abstraction + Gemini adapter + policy layer (consent, minors excluded, quotas, context minimisation).
- Test harness running every migration on real PostgreSQL, plus CI.

**Phase 1, Family core**
- Family chat: family group, private 1:1 chats, groups, realtime, replies, edit/soft-delete, attachments, read-receipt privacy.
- Child safety: database-enforced contact rules, immutable high-priority help messages that bypass mute.
- Calendar (month + agenda, recurrence, timezone-correct), share-to-chat, weekend ideas with voting, promote to event.
- Tasks & chores, goals with milestones, family vision & values, prayer (private by default), in-app notifications.
- Dashboard adapting to enabled modules; Bible page with verse of the day and licence-gated translation registry.

## Verified

- 51 database tests and 34 unit tests pass (`npm test`); typecheck and production build pass.
- Public pages checked in Chromium at desktop, mobile (iPhone 13) and dark mode: no console/CSP errors, no
  horizontal overflow, server-action round-trip works under the strict CSP.

## Not yet verified

- The authenticated app has **not been exercised end-to-end against a live Supabase project** (none was available to
  this environment). Pages typecheck and build, and the SQL they rely on is tested directly, but the first deployment
  should include a manual walk-through: sign up → onboarding → invite → accept → chat → calendar → tasks → prayers.
