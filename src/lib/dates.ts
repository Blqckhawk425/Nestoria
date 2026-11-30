/** Timezone-aware date helpers (family timezone drives "today"). */
export function ymdInZone(d: Date | string, timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d));
}

/** Offset (ms) of `timeZone` from UTC at instant `at`. */
function zoneOffsetMs(timeZone: string, at: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(at).filter((p) => p.type !== 'literal').map((p) => [p.type, Number(p.value)]),
  ) as Record<string, number>;
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return asUtc - at.getTime();
}

/** Converts a wall-clock date+time in `timeZone` to a UTC ISO string. */
export function zonedToUtcIso(ymd: string, hm: string, timeZone: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  const [hh, mm] = hm.split(':').map(Number);
  const guess = new Date(Date.UTC(y, m - 1, d, hh, mm));
  const offset = zoneOffsetMs(timeZone, guess);
  const corrected = new Date(guess.getTime() - offset);
  // second pass handles DST boundaries
  const offset2 = zoneOffsetMs(timeZone, corrected);
  return new Date(guess.getTime() - offset2).toISOString();
}

export function addDaysYmd(ymd: string, days: number) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/** Upcoming Saturday & Sunday (or today/tomorrow if already the weekend). */
export function upcomingWeekend(todayYmd: string) {
  const [y, m, d] = todayYmd.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 Sun .. 6 Sat
  if (dow === 0) return { saturday: addDaysYmd(todayYmd, -1), sunday: todayYmd };
  const toSat = (6 - dow + 7) % 7;
  const saturday = addDaysYmd(todayYmd, toSat);
  return { saturday, sunday: addDaysYmd(saturday, 1) };
}

export function greeting(timeZone: string, now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(now));
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}
