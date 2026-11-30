import { describe, expect, it } from 'vitest';
import { buildContext, evaluateAccess, estimateCostMicros, selectModel } from '@/server/ai/policy';

const base = { providerConfigured: true, familyAiEnabled: true, userConsented: true, role: 'adult' as const, monthlyUsed: 0, monthlyLimit: 10 };

describe('Eden access policy', () => {
  it('allows a consenting adult within quota', () => {
    expect(evaluateAccess(base)).toEqual({ allowed: true });
  });
  it.each([
    [{ providerConfigured: false }, 'unavailable'],
    [{ familyAiEnabled: false }, 'family_disabled'],
    [{ userConsented: false }, 'no_consent'],
    [{ role: 'child' }, 'not_for_minors'],
    [{ role: 'teen' }, 'not_for_minors'],
    [{ role: null }, 'not_member'],
    [{ monthlyUsed: 10 }, 'quota'],
  ])('blocks %o', (override, reason) => {
    expect(evaluateAccess({ ...base, ...(override as object) })).toEqual({ allowed: false, reason });
  });
  it('free plan (limit 0) never reaches the provider', () => {
    expect(evaluateAccess({ ...base, monthlyLimit: 0 })).toEqual({ allowed: false, reason: 'quota' });
  });
  it('blocks minors even if everything else is enabled', () => {
    expect(evaluateAccess({ ...base, role: 'child', monthlyLimit: 1e9 }).allowed).toBe(false);
  });
});

describe('Eden context minimisation', () => {
  it('only includes categories the member allowed', () => {
    const text = buildContext(['tasks'], { tasks: ['Buy milk'], calendar: ['Dentist'] });
    expect(text).toContain('Buy milk');
    expect(text).not.toContain('Dentist');
  });
  it('drops categories that are not representable (messages, prayers, journals)', () => {
    const sneaky = { messages: ['secret chat'], prayers: ['private prayer'], tasks: ['ok'] } as any;
    const text = buildContext(['messages', 'prayers', 'tasks'], sneaky);
    expect(text).not.toMatch(/secret chat|private prayer/);
    expect(text).toContain('ok');
  });
  it('returns nothing without consent to any category', () => {
    expect(buildContext([], { calendar: ['x'] })).toBe('');
  });
  it('caps size', () => {
    const many = Array.from({ length: 100 }, (_, i) => 'x'.repeat(300) + i);
    const text = buildContext(['tasks'], { tasks: many }, 12, 500);
    expect(text.length).toBeLessThanOrEqual(501);
  });
});

describe('model routing & cost', () => {
  it('uses the light model for quick tasks', () => {
    expect(selectModel('quick', {}).model).toBe('gemini-2.5-flash-lite');
    expect(selectModel('plan', { EDEN_MODEL_STANDARD: 'custom' }).model).toBe('custom');
    expect(selectModel('quick', {}).maxOutputTokens).toBeLessThan(selectModel('research', {}).maxOutputTokens);
  });
  it('estimates cost deterministically', () => {
    expect(estimateCostMicros(1_000_000, 0, {})).toBe(100_000);
    expect(estimateCostMicros(0, 1_000_000, {})).toBe(400_000);
  });
});
