# Phase 4 Preflight — Controlled 20-User Pilot (AUDIT ONLY)

## Commit
- `df790ce` Phase 3 controlled staging pilot — `275727f` Phase 2 — `874728e` Phase 1 — `20c3a14` Separation — local `HEAD` `df790ce`, `origin/master` `24a3583` (2 local commits `20c3a14..df790ce` ahead due to remote `Repository not found` 404, not pushed yet)
- `git status` clean (no uncommitted changes before this preflight doc)

## Database migration status
- `npx prisma migrate status` → `7/7` `Database schema is up to date!` on `ep-quiet-shadow-axnzs2i9` (quiet-shadow)
- `npx prisma validate` → `valid 🚀`
- `npx prisma generate` → `Generated Prisma Client v6.7.0`
- No `migrate reset`, no history edit, forward-only preserved

## Test status
- `npx tsc --noEmit` → PASS (exit 0)
- `npx vitest run` → **70 passed** (11 files: `rbac 8, security 4, phase3 6, phase4 10, phase5 6, phase6 6, phase7 7, idor 5, rbac-reg 6, file-session 8`) — duration 4.17s
- Previous `npm run build` → PASS 55 routes (○ static + ƒ dynamic `api/v1/*`, health), `next 14.2.35`
- `node scripts/verify-neon-isolation.cjs` (180s) previously **PASS** `Isolation verified: orgA cannot access orgB` (quiet-shadow, temp `nestora-verify-*`, cleaned)

## Build status
- Last `next build` 55 routes PASS (see `docs/phase3-completion-report.md`). No build after separation `20c3a14` — `tsc` PASS indicates no type break, but fresh `npm run build` will be run before pilot Stage 1 deploy per `deployment-checklist.md`.

## Known risks
- `AUTH_SECRET` placeholder `replace-with...` in local `.env` (must rotate per env, `src/server/config/env.ts` rejects in prod)
- `next 14.2.35` 2 high `postcss` (GHSA-qx2v) — `fix --force` to `16.3.3` breaking, mitigated via CSP `default-src 'self'`
- In-memory rate-limit for >1 instance, MOCK pay/email/whatsapp/Nova until secrets, no scheduled `OVERDUE` job

## Known mocks
- `PAYSTACK` → `MOCK` deterministic `mock_<key>` if `PAYSTACK_SECRET_KEY` empty
- `RESEND` → `MOCK` `mock_email_` if `RESEND_API_KEY` empty (currently `a795...` in local `.env`, placeholder in `.env.example`)
- `WHATSAPP` → `MOCK` dispatch, `WhatsAppChannel isEnabled false`
- `NOVA` → `MOCK` `[MOCK Nova — deterministic]` if `OPENAI_API_KEY` empty
- `CLOUDINARY_URL` empty placeholder — evidence `storageKey` is internal path, not URL

## Known limitations
- `LeaseDocument`/`Expense` missing per `NO FEATURE CREEP`, no Playwright E2E (API script covers), Upstash not yet, 3D Nova CSS mock, `clienthub/school/greenhub/real-estate` legacy folders remain as `docs/architectural-debt.md` (not routed, not deleted)

## Deployment status
- Local `http://localhost:3000` was `LISTENING 18808` (previous), `quiet-shadow` DB, `7/7` migrated, `PILOT_MAX_USERS=20`, `PILOT_CURRENT_PHASE=20-users`, `.env` gitignored, `.env.example` placeholders only
- Vercel `master@24a3583` last pushed, `d38c022` Vercel build fix applied, but `874728e..df790ce` not yet pushed due to remote 404 — needs remote verify before staging deploy
- Health `GET /api/v1/health` is `SELECT 1` safe, `x-correlation-id` via `middleware.ts`

## Inspection (no code modified during audit except this doc)
- Auth: Prisma `User+Session+argon2id+jose` authoritative, `__Host-nestora_session` httpOnly Secure Lax 7d, Supabase `ssr` optional refresh only
- RBAC 12 roles, tenant `session→membership` via `resolveTenantContext`, IDOR 403/404, audit `AuditLog` + correlationId, security headers, rate-limit, file MIME allowlist, error sanitization, observability `logger.ts`
- Domains: Properties/People/Leases/Maintenance/Invoices/Payments/Statements/Messages/Notifications/Nova all tenant-isolated, real DB, empty states
- No fake business data, no GreenHub/Greenie merge, NESTORA standalone, Nova is NESTORA AI

**STOP — wait for explicit approval before Phase 4 implementation changes. No production data modified, no migration modified.**
