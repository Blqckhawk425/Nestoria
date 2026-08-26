# Logging / Monitoring — Prod

- Logger: `src/server/observability/logger.ts:1` `logInfo/Warn/Error(correlationId, msg, meta)` → `JSON.stringify {level, correlationId, message, timestamp}` with `[REDACTED]` for `password/token/AUTH_SECRET/DATABASE_URL`.
- Route: `handleRoute` generates `correlationId` from `x-correlation-id` or `randomUUID`, `api-response.ts:17` logs 500 with `correlationId, code, status`.
- Headers: `middleware.ts` sets `x-correlation-id` per request.
- Contains: `timestamp`, `correlationId`, `method`, `route` (via Next), `status`, `duration` (via Next), error classification `code`.
- Never logs: passwords, tokens, `AUTH_SECRET`, `DATABASE_URL`, API keys, private evidence URLs.
- Monitoring: recommend Vercel logs + Neon health `GET /api/v1/health` (200 ok) polled, Sentry if `SENTRY_DSN` set.
