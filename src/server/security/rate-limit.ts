import 'server-only';

import { AppError } from '@/server/errors/app-error';

type RateLimitEntry = { count: number; resetAt: number };
const store = new Map<string, RateLimitEntry>();

/** An adapter boundary: replace this local implementation with Redis/Upstash when horizontally scaled. */
export function assertRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const current = store.get(key);
  if (!current || current.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (current.count >= limit) throw new AppError('RATE_LIMITED', 429, 'Too many requests. Please try again later.');
  current.count += 1;
}
