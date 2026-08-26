# Secrets Management — NESTORA Pilot

## Variables (names only, values never committed)
- `DATABASE_URL` (Neon pooled, `sslmode=require`)
- `DIRECT_URL` (Neon direct, migrations only)
- `AUTH_SECRET` (≥32 random bytes, per env)
- `APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable, safe for client; `SUPABASE_SERVICE_ROLE_KEY` server-only if used)
- `RESEND_API_KEY` (`a795...` in local `.env`, placeholder in `.env.example`)
- `PAYSTACK_SECRET_KEY`, `CLOUDINARY_URL`, `SENTRY_DSN`, `OPENAI_API_KEY`, `WHATSAPP_ACCESS_TOKEN`, `UPSTASH_REDIS_REST_URL/TOKEN`
- `PILOT_MAX_USERS`, `PILOT_CURRENT_PHASE`

## Generation (operator)
```bash
# 32+ bytes base64 (Node)
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
# or
openssl rand -base64 32
```
- Must be per environment (dev ≠ staging ≠ prod). Rotate invalidates all sessions (users re-login).

## Files
- `.env` is gitignored (`.gitignore:4` `.env`, `5` `.env.*`, `6` `!.env.example`). `git check-ignore -v .env` confirms.
- `.env.example:1` contains placeholders only (`https://your-project.supabase.co`, `sb_publishable_...`, `replace-with-a-32...`), never real keys.
- `CLOUDINARY_URL`, `PAYSTACK_SECRET_KEY` etc. empty placeholders in example.

## Vercel
- Set in Dashboard → Project → Settings → Environment Variables → Production/Preview, distinct `DATABASE_URL` (pooler) + `DIRECT_URL` (direct) + `AUTH_SECRET` (≥32). Never commit `.env`.

## Startup Validation
- `src/server/config/env.ts:5` `zod` `AUTH_SECRET min32` — throws `400` at runtime if insecure placeholder. Build uses `NEXT_PHASE` dummy `dummy-32...` to avoid build crash, but runtime rejects placeholder (verify via `getEnvironment()`).
- Logs via `src/server/observability/logger.ts:1` redact `AUTH_SECRET/DATABASE_URL/password/token` as `[REDACTED]`.

## Rotation Procedure
1. Generate new `AUTH_SECRET`.
2. Update Vercel env + local `.env`.
3. Redeploy — old JWTs fail `jwtVerify`, users re-login.
4. Verify health `GET /api/v1/health`.

## Pitfall
- `AUTH_SECRET` still `replace-with-a-32...` in local `.env` (from template) — must replace before pilot beyond localhost (documented, not auto-rotated to avoid breaking dev).
