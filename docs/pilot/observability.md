# Observability — Pilot (Phase 3)

**Monitored:**
- `GET /api/v1/health` `SELECT 1` — DB health, safe (no secrets, no schema), polled externally
- `middleware.ts` `x-correlation-id` per request → `handleRoute` → `api-response.ts` + `logger.ts`
- `AuditLog` per mutation `actorId, organizationId, action, resourceId, correlationId`

**Logged (structured JSON via `logger.ts:1`):**
- `timestamp, correlationId, level, message, route, status, duration` — no `password, token, AUTH_SECRET, DATABASE_URL, API keys, evidence URLs`
- Redacted `[REDACTED]` for `password, token, secret`

**Critical (immediate):**
- `health` 503, `tenant isolation` 403/404 failure, `AUTH_SECRET` insecure placeholder in prod, `PAYMENT_FAILED` audit spike, `NOVA_TOOL_INVOKED` cross-tenant attempt

**Can wait:**
- `PILOT_MAX_USERS` approaching, `postcss` audit 2 high after pilot, `MOCK` provider fallbacks

**Retention:** Vercel logs + Neon audit, 7d PITR.
