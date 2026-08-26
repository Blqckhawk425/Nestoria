# Rate Limiting — Pilot (Phase 1)

## Current
- `src/server/security/rate-limit.ts:8` in-memory `Map<string, {count, resetAt}>`.
- Routes: `auth/login` `10/min` key `login:<x-forwarded-for>`, `auth/register` `5/min`.
- `assertRateLimit(key, limit, windowMs)` throws `429 RATE_LIMITED`.

## Adapter Boundary
- Code comments `An adapter boundary: replace with Redis/Upstash when horizontally scaled`.
- `assertRateLimit` is sync; Upstash would be async — for pilot single instance sync is acceptable.

## Pilot Acceptability (20-50 users)
- In-memory sufficient for single Vercel instance pilot. Map clears on deploy — acceptable for controlled ramp.
- No Redis required for Phase 1 closure.

## Distributed Threshold
- When: >1 instance, or >100 concurrent users, or `429` false negatives observed.
- Then: set `UPSTASH_REDIS_REST_URL` + `TOKEN` and replace `assertRateLimit` with `Ratelimit` from `@upstash/ratelimit` (keep same throw `429`).

## Verification
- `tests/security/file-session.test.ts:35` asserts block after threshold and resets after window via `_clearRateLimitStore()`.
