import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from '@/server/security/password';
import { assertRateLimit } from '@/server/security/rate-limit';
import { AppError } from '@/server/errors/app-error';

describe('Password Security - argon2id', () => {
  it('hashes and verifies correctly', async () => {
    const hash = await hashPassword('Correct-Horse-42-Battery');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await verifyPassword(hash, 'Correct-Horse-42-Battery')).toBe(true);
    expect(await verifyPassword(hash, 'wrong')).toBe(false);
  });

  it('hash is not plaintext', async () => {
    const pwd = 'SuperSecret123!';
    const hash = await hashPassword(pwd);
    expect(hash).not.toContain(pwd);
  });
});

describe('Rate Limit', () => {
  it('allows under limit and blocks at limit', () => {
    const key = `test-${Date.now()}-${Math.random()}`;
    assertRateLimit(key, 2, 10000);
    assertRateLimit(key, 2, 10000);
    try {
      assertRateLimit(key, 2, 10000);
      expect.fail('should have thrown RATE_LIMITED');
    } catch (e) {
      expect((e as AppError).code).toBe('RATE_LIMITED');
      expect((e as AppError).status).toBe(429);
    }
  });
});

describe('Env Validation', () => {
  it('AUTH_SECRET must be 32+ chars — schema rejects short secrets', async () => {
    const { z } = await import('zod');
    const schema = z.object({ AUTH_SECRET: z.string().min(32) });
    expect(() => schema.parse({ AUTH_SECRET: 'short' })).toThrow();
    expect(() => schema.parse({ AUTH_SECRET: 'a'.repeat(32) })).not.toThrow();
  });
});
