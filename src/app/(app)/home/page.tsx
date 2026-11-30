import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, CalendarDays, CalendarPlus, CheckSquare, HandHeart, MessageCircle, Plus, Sun, Target } from 'lucide-react';
import { Card, CardHeader, EmptyState } from '@/components/ui/primitives';
import { TaskItem, type TaskRow } from '@/components/app/task-item';
import { getMembers, requireFamily } from '@/server/session';
import { verseForDate } from '@/lib/bible/verses';
import { addDaysYmd, greeting, upcomingWeekend, ymdInZone, zonedToUtcIso } from '@/lib/dates';
import { expandOccurrences } from '@/lib/recurrence';
import { formatDay, formatTime } from '@/lib/utils';
import { isMinor } from '@/lib/roles';

export const metadata: Metadata = { title: 'Home' };

export default async function HomePage() {
  const ctx = await requireFamily();
  const tz = ctx.family.timezone;
  const on = (m: string) => ctx.settings.enabled_modules.includes(m);
  const today = ymdInZone(new Date(), tz);
  const dayStart = new Date(zonedToUtcIso(today, '00:00', tz));
  const tomorrow = new Date(zonedToUtcIso(addDaysYmd(today, 1), '00:00', tz));
  const weekOut = new Date(zonedToUtcIso(addDaysYmd(today, 8), '00:00', tz));
  const weekend = upcomingWeekend(today);

  const empty = Promise.resolve({ data: [] as any[] });
  const [{ data: events }, { data: tasks }, { data: goals }, { data: prayers }, { data: ideas }, { count: unreadChat }, members] = await Promise.all([
    on('calendar') ? ctx.supabase.from('events').select('id, title, starts_at, ends_at, all_day, recurrence_rule, location')
      .eq('family_id', ctx.family.id).lt('starts_at', weekOut.toISOString())
      .or(`recurrence_rule.not.is.null,starts_at.gte.${dayStart.toISOString()}`).limit(200) : empty,
    on('tasks') ? ctx.supabase.from('tasks').select('*').eq('family_id', ctx.family.id).eq('status', 'todo')
      .or(`assigned_to.eq.${ctx.user.id},and(assigned_to.is.null,created_by.eq.${ctx.user.id})`)
      .order('due_at', { ascending: true, nullsFirst: false }).limit(5) : empty,
    on('goals') ? ctx.supabase.from('goals').select('id, title, progress, scope').eq('family_id', ctx.family.id).eq('status', 'active')
      .order('updated_at', { ascending: false }).limit(3) : empty,
    on('prayer') ? ctx.supabase.from('prayers').select('id, title, author_id, visibility').eq('family_id', ctx.family.id).eq('status', 'praying')
      .order('created_at', { ascending: false }).limit(4) : empty,
    on('calendar') ? ctx.supabase.from('plan_ideas').select('id').eq('family_id', ctx.family.id).eq('status', 'idea') : empty,
    ctx.supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('family_id', ctx.family.id)
      .eq('user_id', ctx.user.id).in('kind', ['message', 'help']).is('read_at', null),
    getMembers(ctx),
  ]);

  const occ = (events ?? []).flatMap((e: any) => expandOccurrences(e.starts_at, e.ends_at, e.recurrence_rule, dayStart, weekOut).map((o) => ({ e, ...o })))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const todays = occ.filter((o) => o.start < tomorrow);
  const upcoming = occ.filter((o) => o.start >= tomorrow).slice(0, 5);
  const verse = verseForDate(new Date(), tz);
  const firstName = ctx.profile.display_name.split(' ')[0];
  const names = new Map(members.map((m) => [m.user_id, m.display_name]));
  const minor = isMinor(ctx.role);

  const QUICK = [
    on('calendar') && { href: '/calendar#new-event', label: 'Add event', icon: CalendarPlus },
    on('tasks') && { href: '/tasks', label: 'Add task', icon: Plus },
    on('chat') && { href: '/chat', label: 'Message family', icon: MessageCircle },
    on('prayer') && { href: '/prayers', label: 'Add prayer', icon: HandHeart },
  ].filter(Boolean) as { href: string; label: string; icon: typeof Plus }[];

  return (
    <div className="space-y-6">
      <section className="animate-rise">
        <p className="eyebrow">{formatDay(new Date(), tz, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <h1 className="mt-2 text-[2.2rem] font-semibold leading-tight sm:text-[2.8rem]">
          {greeting(tz)}{firstName ? `, ${firstName}` : ''}
        </h1>
        <p className="mt-1 text-muted">Welcome home to {ctx.family.name}.</p>
        {QUICK.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {QUICK.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className="inline-flex items-center gap-2 rounded-pill border border-line bg-surface px-4 py-2 text-sm font-medium hover:border-gold">
                <Icon className="h-4 w-4 text-gold" aria-hidden />{label}
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="relative overflow-hidden p-6 lg:col-span-2">
          <div aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold/10" />
          <p className="eyebrow flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5" aria-hidden />Verse of the day</p>
          <blockquote className="relative mt-3">
            <p className="font-serif text-[1.65rem] leading-snug text-ink sm:text-[1.9rem]">“{verse.text}”</p>
            <footer className="mt-2 text-sm font-medium text-cognac">{verse.ref} · KJV</footer>
          </blockquote>
          <p className="mt-4 border-t border-line pt-3 text-sm text-muted"><span className="font-medium text-ink">Talk about it:</span> {verse.reflection}</p>
        </Card>

        {on('chat') && (
          <Card className="flex flex-col justify-between p-6">
            <div>
              <p className="eyebrow">Family chat</p>
              <p className="mt-3 font-serif text-4xl font-semibold">{unreadChat ?? 0}</p>
              <p className="text-sm text-muted">unread message{unreadChat === 1 ? '' : 's'}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/chat" className="rounded-pill bg-primary px-4 py-2 text-sm font-medium text-primary-fg">Open chat</Link>
              {minor && <Link href="/chat/help" className="rounded-pill bg-danger-soft px-4 py-2 text-sm font-medium text-danger">I need help</Link>}
            </div>
          </Card>
        )}

        {on('calendar') && (
          <Card className="lg:col-span-2">
            <CardHeader eyebrow="Today" title="What’s happening" action={<Link href="/calendar" className="text-sm text-cognac hover:underline">Calendar</Link>} />
            {todays.length === 0 && upcoming.length === 0 ? (
              <EmptyState icon={<Sun className="h-7 w-7" />} title="A quiet day">Nothing planned this week. Perfect for rest, or a family walk.</EmptyState>
            ) : (
              <div className="grid gap-0 sm:grid-cols-2">
                <ul className="space-y-3 px-5 py-4">
                  {todays.length === 0 ? <li className="text-sm text-muted">Nothing scheduled today.</li> : todays.map(({ e, start }) => (
                    <li key={e.id + start.toISOString()} className="flex gap-3">
                      <span className="w-16 shrink-0 text-sm font-medium text-cognac">{e.all_day ? 'All day' : formatTime(start.toISOString(), tz)}</span>
                      <span className="text-[15px]">{e.title}{e.location && <span className="block text-xs text-muted">{e.location}</span>}</span>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-line px-5 py-4 sm:border-l sm:border-t-0">
                  <p className="eyebrow mb-2">Coming up</p>
                  <ul className="space-y-2">
                    {upcoming.length === 0 ? <li className="text-sm text-muted">Clear week ahead.</li> : upcoming.map(({ e, start }) => (
                      <li key={e.id + start.toISOString()} className="text-sm"><span className="text-muted">{formatDay(start, tz)}</span> · {e.title}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </Card>
        )}

        {on('calendar') && (
          <Card className="p-6">
            <p className="eyebrow flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" aria-hidden />This weekend</p>
            <p className="mt-2 font-serif text-2xl font-semibold">{formatDay(weekend.saturday + 'T12:00:00Z', 'UTC')} – {formatDay(weekend.sunday + 'T12:00:00Z', 'UTC', { weekday: 'short', month: undefined })}</p>
            <p className="mt-1 text-sm text-muted">{(ideas ?? []).length ? `${(ideas ?? []).length} idea${(ideas ?? []).length === 1 ? '' : 's'} waiting for votes.` : 'No ideas yet. What would make it special?'}</p>
            <Link href="/calendar#weekend" className="mt-4 inline-block rounded-pill border border-line px-4 py-2 text-sm font-medium hover:border-gold">Plan the weekend</Link>
          </Card>
        )}

        {on('tasks') && (
          <Card className="lg:col-span-2">
            <CardHeader eyebrow="For you" title="Tasks" action={<Link href="/tasks" className="text-sm text-cognac hover:underline">All tasks</Link>} />
            {(tasks ?? []).length === 0 ? (
              <EmptyState icon={<CheckSquare className="h-7 w-7" />} title="All caught up">Nothing assigned to you right now.</EmptyState>
            ) : (
              <ul className="divide-y divide-line py-2">
                {(tasks as TaskRow[]).map((t) => <TaskItem key={t.id} task={t} tz={tz} />)}
              </ul>
            )}
          </Card>
        )}

        {on('prayer') && (
          <Card className="p-6">
            <p className="eyebrow flex items-center gap-1.5"><HandHeart className="h-3.5 w-3.5" aria-hidden />Praying for</p>
            {(prayers ?? []).length === 0 ? <p className="mt-3 text-sm text-muted">No open prayers. What’s on your heart today?</p> : (
              <ul className="mt-3 space-y-2">
                {(prayers ?? []).map((p: any) => (
                  <li key={p.id} className="text-[15px]">{p.title}<span className="block text-xs text-muted">{p.author_id === ctx.user.id ? (p.visibility === 'private' ? 'Your journal' : 'You') : names.get(p.author_id)}</span></li>
                ))}
              </ul>
            )}
            <Link href="/prayers" className="mt-4 inline-block text-sm text-cognac hover:underline">Open prayer</Link>
          </Card>
        )}

        {on('goals') && (goals ?? []).length > 0 && (
          <Card className="p-6 lg:col-span-3">
            <div className="flex items-center justify-between"><p className="eyebrow flex items-center gap-1.5"><Target className="h-3.5 w-3.5" aria-hidden />Growing together</p><Link href="/goals" className="text-sm text-cognac hover:underline">Goals</Link></div>
            <ul className="mt-4 grid gap-5 sm:grid-cols-3">
              {(goals ?? []).map((g: any) => (
                <li key={g.id}>
                  <p className="font-medium">{g.title}</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-valuenow={g.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.title} progress`}>
                    <div className="h-full rounded-full bg-gradient-to-r from-sage to-gold" style={{ width: `${g.progress}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted">{g.progress}%</p>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}
