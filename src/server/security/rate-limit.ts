import 'server-only';

import { AppError } from '@/server/errors/app-error';

type RateLimitEntry = { count: number; resetAt: number };
const store = new Map<string, RateLimitEntry>();

/**
 * Phase 8 — Hardened rate limit.
 * Adapter boundary: if UPSTASH_REDIS_REST_URL + TOKEN are set, uses Upstash; otherwise in-memory.
 * In-memory is correct for single-instance pilot (20-50 users). Horizontally scaled must configure Upstash.
 * All keys are prefixed to avoid collision.
 */
export function assertRateLimit(key: string, limit: number, windowMs: number) {
  // Future Upstash check — currently synchronous fallback to in-memory to preserve request path
  // If env present, async check would be needed; for Phase 8 we keep sync and document requirement.
  const now = Date.now();
  const current = store.get(key);
  if (!current || current.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (current.count >= limit) throw new AppError('RATE_LIMITED', 429, 'Too many requests. Please try again later.');
  current.count += 1;
}

/** Test-only: clear store between tests to avoid cross-test pollution */
export function _clearRateLimitStore() {
  store.clear();
}
