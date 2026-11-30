/**
 * Minimal RRULE expansion for display (FREQ + optional INTERVAL/COUNT/UNTIL).
 * Stored rules are validated by a CHECK constraint in the database.
 */
export interface Occurrence { start: Date; end: Date | null }

export function parseRule(rule: string) {
  const map = Object.fromEntries(rule.split(';').map((p) => p.split('=') as [string, string]));
  const freq = map.FREQ as 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | undefined;
  if (!freq || !['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(freq)) return null;
  const interval = Math.max(1, Math.min(365, Number(map.INTERVAL ?? 1) || 1));
  const count = map.COUNT ? Math.max(1, Number(map.COUNT) || 1) : undefined;
  const until = map.UNTIL && /^\d{8}/.test(map.UNTIL)
    ? new Date(Date.UTC(+map.UNTIL.slice(0, 4), +map.UNTIL.slice(4, 6) - 1, +map.UNTIL.slice(6, 8), 23, 59, 59))
    : undefined;
  return { freq, interval, count, until };
}

function step(d: Date, freq: string, n: number) {
  const x = new Date(d);
  if (freq === 'DAILY') x.setUTCDate(x.getUTCDate() + n);
  else if (freq === 'WEEKLY') x.setUTCDate(x.getUTCDate() + 7 * n);
  else if (freq === 'MONTHLY') x.setUTCMonth(x.getUTCMonth() + n);
  else x.setUTCFullYear(x.getUTCFullYear() + n);
  return x;
}

export function expandOccurrences(startIso: string, endIso: string | null, rule: string | null, from: Date, to: Date, max = 400): Occurrence[] {
  const start = new Date(startIso);
  const duration = endIso ? new Date(endIso).getTime() - start.getTime() : null;
  const make = (s: Date): Occurrence => ({ start: s, end: duration === null ? null : new Date(s.getTime() + duration) });
  const parsed = rule ? parseRule(rule) : null;
  if (!parsed) return start >= from && start < to ? [make(start)] : [];

  const out: Occurrence[] = [];
  for (let i = 0, cur = start; i < 5000 && out.length < max; i++, cur = step(start, parsed.freq, i * parsed.interval)) {
    if (parsed.count !== undefined && i >= parsed.count) break;
    if (parsed.until && cur > parsed.until) break;
    if (cur >= to) break;
    if (cur >= from) out.push(make(cur));
  }
  return out;
}
