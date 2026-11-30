import { describe, expect, it } from 'vitest';
import { enabledTranslations, isTranslationEnabled, TRANSLATIONS } from '@/lib/bible/registry';
import { DAILY_VERSES, verseForDate } from '@/lib/bible/verses';
import { safeNext } from '@/lib/utils';
import { eventSchema, inviteSchema, signUpSchema } from '@/lib/validation';
import { rateLimit } from '@/server/rate-limit';

describe('Bible licensing gate', () => {
  it('lists every requested translation', () => {
    expect(TRANSLATIONS.map((t) => t.abbreviation)).toEqual(expect.arrayContaining(['KJV', 'NKJV', 'NIV', 'NLT', 'AMP', 'MSG', 'TPT', 'Mirror']));
  });
  it('enables only public-domain translations by default', () => {
    expect(enabledTranslations('').map((t) => t.id)).toEqual(['kjv', 'web']);
  });
  it('enables a copyrighted translation only when a licence is configured', () => {
    expect(isTranslationEnabled('niv', '')).toBe(false);
    expect(isTranslationEnabled('niv', 'niv, nlt')).toBe(true);
  });
  it('verse of the day is stable per day and rotates', () => {
    const a = verseForDate(new Date('2026-05-01T08:00:00Z'), 'UTC');
    expect(verseForDate(new Date('2026-05-01T20:00:00Z'), 'UTC')).toEqual(a);
    expect(verseForDate(new Date('2026-05-02T08:00:00Z'), 'UTC')).not.toEqual(a);
    expect(DAILY_VERSES.length).toBeGreaterThan(14);
  });
});

describe('security helpers', () => {
  it('safeNext blocks open redirects', () => {
    expect(safeNext('/calendar')).toBe('/calendar');
    for (const bad of ['//evil.com', 'https://evil.com', '/\\evil.com', '', null]) expect(safeNext(bad as any)).toBe('/home');
  });
  it('validation rejects inviting an owner and weak passwords', () => {
    expect(inviteSchema.safeParse({ email: 'a@b.co', role: 'owner' }).success).toBe(false);
    expect(inviteSchema.safeParse({ email: 'A@B.CO', role: 'child' }).data?.email).toBe('a@b.co');
    expect(signUpSchema.safeParse({ displayName: 'A', email: 'a@b.co', password: 'short1' }).success).toBe(false);
    expect(signUpSchema.safeParse({ displayName: 'A', email: 'a@b.co', password: 'longenough1' }).success).toBe(true);
  });
  it('event validation requires a start time unless all-day', () => {
    const base = { title: 'Church', date: '2026-12-06', allDay: false, visibility: 'family' };
    expect(eventSchema.safeParse({ ...base, startTime: '' }).success).toBe(false);
    expect(eventSchema.safeParse({ ...base, allDay: true }).success).toBe(true);
    expect(eventSchema.safeParse({ ...base, startTime: '10:00', endTime: '09:00' }).success).toBe(false);
    expect(eventSchema.safeParse({ ...base, startTime: '10:00', recurrence: 'FREQ=SECONDLY' }).success).toBe(false);
  });
  it('rate limiter blocks after the limit and resets', () => {
    const t = 1_000;
    for (let i = 0; i < 3; i++) expect(rateLimit('k', 3, 1000, t).ok).toBe(true);
    expect(rateLimit('k', 3, 1000, t).ok).toBe(false);
    expect(rateLimit('k', 3, 1000, t + 1001).ok).toBe(true);
  });
});
