import { describe, expect, it } from 'vitest';
import { expandOccurrences, parseRule } from '@/lib/recurrence';
import { addDaysYmd, upcomingWeekend, ymdInZone, zonedToUtcIso } from '@/lib/dates';

describe('recurrence', () => {
  it('parses supported rules and rejects others', () => {
    expect(parseRule('FREQ=WEEKLY;INTERVAL=2')).toMatchObject({ freq: 'WEEKLY', interval: 2 });
    expect(parseRule('FREQ=HOURLY')).toBeNull();
  });
  it('expands weekly events inside a window', () => {
    const occ = expandOccurrences('2026-01-04T09:00:00Z', '2026-01-04T11:00:00Z', 'FREQ=WEEKLY',
      new Date('2026-01-10T00:00:00Z'), new Date('2026-02-01T00:00:00Z'));
    expect(occ.map((o) => o.start.toISOString().slice(0, 10))).toEqual(['2026-01-11', '2026-01-18', '2026-01-25']);
    expect(occ[0].end!.getTime() - occ[0].start.getTime()).toBe(2 * 3600_000);
  });
  it('honours COUNT and UNTIL', () => {
    const from = new Date('2026-01-01T00:00:00Z');
    const to = new Date('2027-01-01T00:00:00Z');
    expect(expandOccurrences('2026-01-01T09:00:00Z', null, 'FREQ=DAILY;COUNT=3', from, to)).toHaveLength(3);
    expect(expandOccurrences('2026-01-01T09:00:00Z', null, 'FREQ=MONTHLY;UNTIL=20260331', from, to)).toHaveLength(3);
  });
  it('single events appear only inside the window', () => {
    expect(expandOccurrences('2026-03-01T09:00:00Z', null, null, new Date('2026-02-01'), new Date('2026-03-02'))).toHaveLength(1);
    expect(expandOccurrences('2026-03-05T09:00:00Z', null, null, new Date('2026-02-01'), new Date('2026-03-02'))).toHaveLength(0);
  });
});

describe('timezone helpers', () => {
  it('converts wall-clock time in a zone to UTC, including DST', () => {
    expect(zonedToUtcIso('2026-07-01', '10:00', 'Europe/London')).toBe('2026-07-01T09:00:00.000Z');
    expect(zonedToUtcIso('2026-01-15', '10:00', 'Europe/London')).toBe('2026-01-15T10:00:00.000Z');
    expect(zonedToUtcIso('2026-01-15', '10:00', 'Africa/Lagos')).toBe('2026-01-15T09:00:00.000Z');
    expect(zonedToUtcIso('2026-03-08', '12:00', 'America/New_York')).toBe('2026-03-08T16:00:00.000Z');
  });
  it('computes local dates and weekends', () => {
    expect(ymdInZone('2026-01-01T23:30:00Z', 'Africa/Lagos')).toBe('2026-01-02');
    expect(addDaysYmd('2026-02-28', 1)).toBe('2026-03-01');
    expect(upcomingWeekend('2026-12-02')).toEqual({ saturday: '2026-12-05', sunday: '2026-12-06' }); // Wednesday
    expect(upcomingWeekend('2026-12-06')).toEqual({ saturday: '2026-12-05', sunday: '2026-12-06' }); // Sunday
  });
});
