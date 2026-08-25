# Nestora Backup & Disaster Recovery — Phase 8

## Database (Neon Postgres)
- **Engine:** Neon (separate `DATABASE_URL` pooled + `DIRECT_URL` direct)
- **Backups:** Neon automatic PITR (Point-in-Time Recovery). Verify in Neon dashboard: retention 7 days (pilot) / 30 days (production). Branch before destructive migrations.
- **Pre-migration:** `npx prisma migrate deploy` only after `prisma validate` + branch snapshot.
- **Restore drill:** quarterly branch restore test — document in `docs/runbooks/restore-test.md`.

## Secrets
- `.env` never committed (`.gitignore:4`). Required: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` (32+), `APP_URL`. Optional: `PAYSTACK_SECRET_KEY`, `RESEND_API_KEY`, `OPENAI_API_KEY`, `WHATSAPP_ACCESS_TOKEN`, `UPSTASH_REDIS_REST_URL/TOKEN`.
- Rotate `AUTH_SECRET` invalidates all sessions (users re-login).

## Monitoring
- `GET /api/v1/health` — checks `SELECT 1` on Prisma. Use for uptime checks (Vercel, Neon).
- Structured logs with `correlationId` via `src/server/observability/logger.ts` and `middleware.ts` + `handleRoute`.
- Audit trail: `AuditLog` for every mutation (actor, org, action, resource, correlationId).

## Incident Response
1. Identify via health check / logs (correlationId).
2. Isolate tenant — verify `organizationId` scoping in affected service.
3. Rotate secrets if leaked.
4. Restore from Neon branch if data loss.
5. Post-mortem: add regression test in `tests/security/*`.

## Rate Limit Scaling
- Pilot 20-50 users: in-memory Map (`rate-limit.ts`) sufficient.
- Horizontal scale: set `UPSTASH_REDIS_REST_URL` + `TOKEN` and replace `assertRateLimit` with Upstash `Ratelimit` (documented adapter boundary).

## Known Remaining Risk (Phase 8)
- Next.js 14.2.35 has high-severity postcss vulnerabilities — mitigated by restricting Image Optimizer remotePatterns and upgrading to Next 16 post-pilot (breaking). Not fixing via `npm audit fix --force` in pilot.
