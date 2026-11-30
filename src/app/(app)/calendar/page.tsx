import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, MapPin, MessageCircle, Repeat, ThumbsDown, ThumbsUp, Trash2, CalendarPlus } from 'lucide-react';
import { Badge, Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { ActionForm, SubmitButton } from '@/components/ui/action-form';
import { requireFamily } from '@/server/session';
import { expandOccurrences } from '@/lib/recurrence';
import { addDaysYmd, upcomingWeekend, ymdInZone, zonedToUtcIso } from '@/lib/dates';
import { cn, formatDay, formatTime } from '@/lib/utils';
import { isAdmin } from '@/lib/roles';
import {
  createEventAction, createIdeaAction, declineIdeaAction, deleteEventAction, shareEventToChatAction, voteIdeaAction,
} from './actions';

export const metadata: Metadata = { title: 'Calendar' };

interface EventRow {
  id: string; title: string; description: string | null; location: string | null; starts_at: string; ends_at: string | null;
  all_day: boolean; recurrence_rule: string | null; visibility: 'family' | 'private'; created_by: string;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const RECURRENCE = [
  { v: '', l: 'Does not repeat' }, { v: 'FREQ=DAILY', l: 'Every day' }, { v: 'FREQ=WEEKLY', l: 'Every week' },
  { v: 'FREQ=WEEKLY;INTERVAL=2', l: 'Every two weeks' }, { v: 'FREQ=MONTHLY', l: 'Every month' }, { v: 'FREQ=YEARLY', l: 'Every year' },
];

export default async function CalendarPage({ searchParams }: { searchParams: { month?: string; idea?: string } }) {
  const ctx = await requireFamily();
  const tz = ctx.family.timezone;
  const today = ymdInZone(new Date(), tz);
  const month = /^\d{4}-\d{2}$/.test(searchParams.month ?? '') ? searchParams.month! : today.slice(0, 7);
  const [y, m] = month.split('-').map(Number);
  const firstOfMonth = `${month}-01`;
  const firstDow = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Monday-first
  const gridStart = addDaysYmd(firstOfMonth, -firstDow);
  const gridDays = Array.from({ length: 42 }, (_, i) => addDaysYmd(gridStart, i));
  const rangeFrom = new Date(zonedToUtcIso(gridStart, '00:00', tz));
  const rangeTo = new Date(zonedToUtcIso(addDaysYmd(gridStart, 42), '00:00', tz));
  const prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
  const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);

  const agendaTo = new Date(zonedToUtcIso(addDaysYmd(today, 21), '00:00', tz));
  const [{ data: single }, { data: recurring }, { data: ideas }, { data: votes }] = await Promise.all([
    ctx.supabase.from('events').select('*').eq('family_id', ctx.family.id).is('recurrence_rule', null)
      .gte('starts_at', new Date(Math.min(rangeFrom.getTime(), Date.now() - 86400000)).toISOString())
      .lt('starts_at', new Date(Math.max(rangeTo.getTime(), agendaTo.getTime())).toISOString()).order('starts_at').limit(500),
    ctx.supabase.from('events').select('*').eq('family_id', ctx.family.id).not('recurrence_rule', 'is', null)
      .lt('starts_at', new Date(Math.max(rangeTo.getTime(), agendaTo.getTime())).toISOString()).limit(200),
    ctx.supabase.from('plan_ideas').select('*').eq('family_id', ctx.family.id).eq('status', 'idea').order('created_at', { ascending: false }).limit(30),
    ctx.supabase.from('plan_votes').select('idea_id, user_id, value').eq('family_id', ctx.family.id),
  ]);
  const events = [...(single ?? []), ...(recurring ?? [])] as EventRow[];

  const occurrences = (from: Date, to: Date) =>
    events.flatMap((e) => expandOccurrences(e.starts_at, e.ends_at, e.recurrence_rule, from, to).map((o) => ({ e, ...o })))
      .sort((a, b) => a.start.getTime() - b.start.getTime());

  const byDay = new Map<string, ReturnType<typeof occurrences>>();
  for (const o of occurrences(rangeFrom, rangeTo)) {
    const k = ymdInZone(o.start, tz);
    byDay.set(k, [...(byDay.get(k) ?? []), o]);
  }
  const agenda = occurrences(new Date(zonedToUtcIso(today, '00:00', tz)), agendaTo).slice(0, 25);

  const tally = new Map<string, { up: number; down: number; mine: number }>();
  for (const v of votes ?? []) {
    const t = tally.get(v.idea_id) ?? { up: 0, down: 0, mine: 0 };
    if (v.value > 0) t.up++; else t.down++;
    if (v.user_id === ctx.user.id) t.mine = v.value;
    tally.set(v.idea_id, t);
  }
  const weekend = upcomingWeekend(today);
  const promoting = (ideas ?? []).find((i) => i.id === searchParams.idea);
  const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));
  const canManage = (e: EventRow) => e.created_by === ctx.user.id || (e.visibility === 'family' && isAdmin(ctx.role));

  return (
    <>
      <PageHeader eyebrow="Plan together" title="Family calendar" description={`Times shown in ${tz.replace('_', ' ')}.`} />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="text-2xl font-semibold">{monthLabel}</h2>
              <div className="flex items-center gap-1">
                <Link href={`/calendar?month=${prev}`} className="rounded-full p-2 hover:bg-sunken" aria-label="Previous month"><ChevronLeft className="h-5 w-5" /></Link>
                <Link href="/calendar" className="rounded-pill px-3 py-1.5 text-sm hover:bg-sunken">Today</Link>
                <Link href={`/calendar?month=${next}`} className="rounded-full p-2 hover:bg-sunken" aria-label="Next month"><ChevronRight className="h-5 w-5" /></Link>
              </div>
            </div>
            <div className="grid grid-cols-7 border-t border-line text-center text-xs font-medium text-muted" aria-hidden>
              {WEEKDAYS.map((d) => <div key={d} className="py-2">{d}</div>)}
            </div>
            <ol className="grid grid-cols-7 border-t border-line" aria-label={`Days in ${monthLabel}`}>
              {gridDays.map((d) => {
                const items = byDay.get(d) ?? [];
                const inMonth = d.startsWith(month);
                return (
                  <li key={d} className={cn('min-h-[76px] border-b border-r border-line p-1.5 sm:min-h-[104px]', !inMonth && 'bg-sunken/50')}>
                    <span className={cn('inline-flex h-6 w-6 items-center justify-center rounded-full text-xs',
                      d === today ? 'bg-primary font-semibold text-primary-fg' : inMonth ? 'text-ink' : 'text-muted')}>
                      {Number(d.slice(8))}
                    </span>
                    <ul className="mt-1 space-y-0.5">
                      {items.slice(0, 3).map(({ e, start }) => (
                        <li key={e.id + start.toISOString()} className="truncate rounded-md bg-gold/15 px-1.5 py-0.5 text-[11px] text-cognac" title={e.title}>
                          <span className="hidden sm:inline">{e.all_day ? '' : formatTime(start.toISOString(), tz) + ' '}</span>{e.title}
                        </li>
                      ))}
                      {items.length > 3 && <li className="px-1 text-[11px] text-muted">+{items.length - 3} more</li>}
                    </ul>
                  </li>
                );
              })}
            </ol>
          </Card>

          <Card>
            <h2 className="px-5 pt-5 text-xl font-semibold">Coming up</h2>
            {agenda.length === 0 ? (
              <EmptyState icon={<CalendarPlus className="h-8 w-8" />} title="A quiet few weeks">Add Sunday service, a family dinner or a birthday so everyone is on the same page.</EmptyState>
            ) : (
              <ul className="divide-y divide-line py-2">
                {agenda.map(({ e, start, end }) => (
                  <li key={e.id + start.toISOString()} className="flex gap-4 px-5 py-3">
                    <div className="w-14 shrink-0 text-center">
                      <p className="text-xs uppercase text-muted">{formatDay(start, tz, { weekday: 'short', month: undefined, day: undefined })}</p>
                      <p className="font-serif text-2xl font-semibold">{Number(ymdInZone(start, tz).slice(8))}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{e.title}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                        <span>{e.all_day ? 'All day' : `${formatTime(start.toISOString(), tz)}${end ? ' – ' + formatTime(end.toISOString(), tz) : ''}`}</span>
                        {e.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{e.location}</span>}
                        {e.recurrence_rule && <span className="inline-flex items-center gap-1"><Repeat className="h-3.5 w-3.5" aria-hidden />Repeats</span>}
                        {e.visibility === 'private' && <Badge>Private</Badge>}
                      </p>
                      {e.description && <p className="mt-1 line-clamp-2 text-sm">{e.description}</p>}
                    </div>
                    <div className="flex shrink-0 items-start gap-1">
                      {e.visibility === 'family' && ctx.settings.enabled_modules.includes('chat') && (
                        <form action={shareEventToChatAction}>
                          <input type="hidden" name="id" value={e.id} />
                          <button className="rounded-full p-2 text-muted hover:bg-sunken hover:text-ink" aria-label={`Share "${e.title}" in family chat`}><MessageCircle className="h-4 w-4" /></button>
                        </form>
                      )}
                      {canManage(e) && (
                        <form action={deleteEventAction}>
                          <input type="hidden" name="id" value={e.id} />
                          <button className="rounded-full p-2 text-muted hover:bg-sunken hover:text-danger" aria-label={`Delete "${e.title}"`}><Trash2 className="h-4 w-4" /></button>
                        </form>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card id="weekend">
            <div className="px-5 pt-5">
              <p className="eyebrow">This weekend · {formatDay(weekend.saturday + 'T12:00:00Z', 'UTC')} – {formatDay(weekend.sunday + 'T12:00:00Z', 'UTC')}</p>
              <h2 className="mt-1 text-xl font-semibold">Weekend ideas</h2>
              <p className="mt-1 text-sm text-muted">Anyone can suggest. Vote on what sounds good, then make it the plan.</p>
            </div>
            <ul className="divide-y divide-line py-2">
              {(ideas ?? []).map((i) => {
                const t = tally.get(i.id) ?? { up: 0, down: 0, mine: 0 };
                return (
                  <li key={i.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{i.title}</p>
                      <p className="text-sm text-muted">{i.proposed_for ? formatDay(i.proposed_for + 'T12:00:00Z', 'UTC') : 'Any day'}{i.notes ? ` · ${i.notes}` : ''}</p>
                    </div>
                    <form action={voteIdeaAction} className="flex items-center gap-1">
                      <input type="hidden" name="ideaId" value={i.id} />
                      <button name="value" value="1" aria-pressed={t.mine === 1} aria-label={`Vote for ${i.title}`}
                        className={cn('inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-sm', t.mine === 1 ? 'bg-sage/20 text-sage-ink' : 'hover:bg-sunken')}>
                        <ThumbsUp className="h-4 w-4" aria-hidden />{t.up}
                      </button>
                      <button name="value" value="-1" aria-pressed={t.mine === -1} aria-label={`Vote against ${i.title}`}
                        className={cn('inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-sm', t.mine === -1 ? 'bg-rose/30 text-cognac' : 'hover:bg-sunken')}>
                        <ThumbsDown className="h-4 w-4" aria-hidden />{t.down}
                      </button>
                    </form>
                    <Link href={`/calendar?idea=${i.id}#new-event`} className="rounded-pill border border-line px-3 py-1 text-sm hover:border-gold">Plan it</Link>
                    {(i.created_by === ctx.user.id || isAdmin(ctx.role)) && (
                      <form action={declineIdeaAction}>
                        <input type="hidden" name="ideaId" value={i.id} />
                        <button className="text-xs text-muted hover:text-ink">Dismiss</button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
            <ActionForm action={createIdeaAction} resetOnSuccess className="grid gap-3 border-t border-line px-5 py-4 sm:grid-cols-[1fr_160px_auto] sm:items-end">
              <Field label="Suggest an idea" htmlFor="idea-title"><Input id="idea-title" name="title" placeholder="Picnic at the park after church" maxLength={140} /></Field>
              <Field label="Day" htmlFor="idea-day"><Input id="idea-day" name="proposedFor" type="date" defaultValue={weekend.saturday} /></Field>
              <SubmitButton variant="secondary" pendingText="Sharing…">Suggest</SubmitButton>
            </ActionForm>
          </Card>
        </div>

        <Card className="h-fit p-5" id="new-event">
          <h2 className="text-xl font-semibold">{promoting ? 'Make it the plan' : 'New event'}</h2>
          <ActionForm action={createEventAction} resetOnSuccess className="mt-4 space-y-3">
            {promoting && <input type="hidden" name="ideaId" value={promoting.id} />}
            <Field label="Title" htmlFor="ev-title"><Input id="ev-title" name="title" required maxLength={140} defaultValue={promoting?.title ?? ''} /></Field>
            <Field label="Date" htmlFor="ev-date"><Input id="ev-date" name="date" type="date" required defaultValue={promoting?.proposed_for ?? today} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="allDay" className="h-4 w-4 accent-[rgb(var(--primary))]" /> All day</label>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Starts" htmlFor="ev-start"><Input id="ev-start" name="startTime" type="time" defaultValue="10:00" /></Field>
              <Field label="Ends" htmlFor="ev-end"><Input id="ev-end" name="endTime" type="time" /></Field>
            </div>
            <Field label="Repeats" htmlFor="ev-rec">
              <Select id="ev-rec" name="recurrence" defaultValue="">{RECURRENCE.map((r) => <option key={r.v} value={r.v}>{r.l}</option>)}</Select>
            </Field>
            <Field label="Location" htmlFor="ev-loc"><Input id="ev-loc" name="location" maxLength={300} /></Field>
            <Field label="Notes" htmlFor="ev-desc"><Textarea id="ev-desc" name="description" maxLength={4000} className="min-h-[72px]" defaultValue={promoting?.notes ?? ''} /></Field>
            <Field label="Who can see it" htmlFor="ev-vis">
              <Select id="ev-vis" name="visibility" defaultValue="family">
                <option value="family">The whole family</option>
                <option value="private">Only me</option>
              </Select>
            </Field>
            <SubmitButton className="w-full">Add to calendar</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
