import 'server-only';

import { z } from 'zod';

const environmentSchema = z.object({
  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url().optional(),
  AUTH_SECRET: z.string().min(32),
  APP_URL: z.string().url().default('http://localhost:3000'),
});

export type Environment = z.infer<typeof environmentSchema>;

export function getEnvironment(): Environment {
  // During Next build (phase-production-build), Vercel may not have env yet — return dummy to avoid build crash
  // Runtime will re-validate with real env and throw if missing
  if (process.env.NEXT_PHASE === 'phase-production-build' && !process.env.DATABASE_URL) {
    return {
      DATABASE_URL: 'postgresql://dummy:dummy@localhost/dummy?sslmode=require',
      DIRECT_URL: undefined,
      AUTH_SECRET: 'dummy-32-char-secret-for-build-only-1234',
      APP_URL: 'http://localhost:3000',
    } as Environment;
  }
  const parsed = environmentSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
    AUTH_SECRET: process.env.AUTH_SECRET,
    APP_URL: process.env.APP_URL,
  });
  // Reject insecure placeholders in production — fail safe, never log value
  if (process.env.NODE_ENV === 'production') {
    const insecure = ['replace-with', 'changeme', 'secret', 'password', 'dummy-32'];
    const lower = parsed.AUTH_SECRET.toLowerCase();
    if (insecure.some((p) => lower.includes(p))) {
      throw new Error('AUTH_SECRET is insecure placeholder — generate 32+ random bytes per docs/security/secrets-management.md');
    }
  }
  return parsed;
}
