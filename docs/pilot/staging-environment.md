# Staging Environment — Nestora (Phase 3)

## Required variables (staging & production, per env distinct)
- `DATABASE_URL` — Neon pooled `sslmode=require` — **required prod/staging**
- `DIRECT_URL` — Neon direct (migrations) — **required**
- `AUTH_SECRET` — 32+ random bytes, `staging ≠ prod` — **required**, startup rejects `replace-with/changeme/secret/password` in prod (`src/server/config/env.ts:14`)
- `APP_URL` — `https://staging.nestora.app` / `https://app.nestora.app` — **required**

## Optional / integration-specific
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — optional (Supabase SSR refresh only, not authoritative). If unset, `middleware.ts` falls back to `NextResponse.next`.
- `RESEND_API_KEY` — optional, `MOCK` email fallback labeled if empty
- `PAYSTACK_SECRET_KEY` — optional, `MOCK` pay fallback
- `CLOUDINARY_URL` — optional, evidence `storageKey` placeholder until wired
- `OPENAI_API_KEY` — optional, Nova `MOCK` labeled fallback
- `UPSTASH_REDIS_REST_URL/TOKEN` — optional, in-memory rate-limit for pilot 20, distributed when >1 instance / >100 users
- `SENTRY_DSN` — optional
- `PILOT_MAX_USERS="20"`, `PILOT_CURRENT_PHASE="20-users"` — required for pilot limit

## Security requirements
- `.env` gitignored (`.gitignore:4`), `.env.example` placeholders only (`sb_publishable_...`), never real `lcvpwkf...` or `npg_...`
- Per-env `AUTH_SECRET` via `openssl rand -base64 32`, Vercel `Production` ≠ `Preview`

## Deployment requirements
- `npx prisma validate` + `npx prisma migrate deploy` (never `reset`) on `quiet-shadow` (7/7)
- `npm run build` (`prisma generate && next build` + `force-dynamic` 27 routes) must pass
- `GET /api/v1/health` is `SELECT 1` safe, no secrets

## Rollback
- Neon branch `pre-pilot-staging-<date>` before `migrate deploy`; if fail, point `DATABASE_URL` back to branch, `migrate status` verify

## Health verification
- `curl https://staging.nestora.app/api/v1/health` → `200 {"checks":{"database":"ok"}}`
- Logs contain `correlationId` via `middleware.ts` + `handleRoute`, no secrets (see `logger.ts`)
