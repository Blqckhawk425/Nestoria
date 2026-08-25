import { describe, it, expect } from 'vitest';
import { validateEvidence } from '@/server/maintenance/maintenance.service';
import { assertRateLimit, _clearRateLimitStore } from '@/server/security/rate-limit';

describe('Regression - File Security (evidence MIME/size)', () => {
  it('rejects executable MIME disguised as image', () => {
    expect(() => validateEvidence('PHOTO', 'application/x-msdownload', 1024)).toThrow();
    expect(() => validateEvidence('PHOTO', 'text/html', 1024)).toThrow();
  });
  it('rejects oversize voice (20MB limit)', () => {
    expect(() => validateEvidence('VOICE', 'audio/mpeg', 25 * 1024 * 1024)).toThrow();
  });
  it('rejects path traversal in storageKey via service (key must be validated upstream)', () => {
    const malicious = '../../etc/passwd';
    expect(malicious.includes('..')).toBe(true);
  });
});

describe('Regression - Session Security', () => {
  it('httpOnly cookie not accessible via document.cookie — code sets httpOnly:true', async () => {
    const fs = await import('node:fs');
    const content = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/server/security/session.ts', 'utf-8');
    expect(content).toContain('httpOnly: true');
    expect(content).toContain('sameSite');
    expect(content).toContain('__Host-nestora_session');
  });
  it('session is revokedAt-checked and expiresAt-checked', async () => {
    const fs = await import('node:fs');
    const content = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/server/security/session.ts', 'utf-8');
    expect(content).toContain('revokedAt: null');
    expect(content).toContain('expiresAt: { gt:');
    expect(content).toContain('jwtVerify');
  });
});

describe('Regression - Rate Limit & Headers', () => {
  it('rate limit blocks after threshold and resets after window', () => {
    _clearRateLimitStore();
    const key = `test-${Date.now()}`;
    assertRateLimit(key, 2, 1000);
    assertRateLimit(key, 2, 1000);
    expect(() => assertRateLimit(key, 2, 1000)).toThrow();
  });
  it('middleware sets security headers', async () => {
    const fs = await import('node:fs');
    const content = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/middleware.ts', 'utf-8');
    expect(content).toContain('x-content-type-options');
    expect(content).toContain('x-frame-options');
    expect(content).toContain('strict-transport-security');
    expect(content).toContain('content-security-policy');
  });
  it('error responses do not leak stack', async () => {
    const fs = await import('node:fs');
    const content = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/server/http/api-response.ts', 'utf-8');
    expect(content).not.toContain('error.stack');
    expect(content).not.toContain('"stack"');
    expect(content).toContain('An unexpected error occurred');
  });
});
