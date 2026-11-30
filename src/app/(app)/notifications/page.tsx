import type { Metadata } from 'next';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { Card, EmptyState, PageHeader } from '@/components/ui/primitives';
import { requireFamily } from '@/server/session';
import { cn, formatDay, formatTime } from '@/lib/utils';
import { markNotificationsReadAction } from '../actions';

export const metadata: Metadata = { title: 'Notifications' };

const href = (n: { ref_type: string | null; ref_id: string | null }) =>
  n.ref_type === 'conversation' ? `/chat/${n.ref_id}` : n.ref_type === 'task' ? '/tasks' : n.ref_type === 'event' ? '/calendar' : '/home';

export default async function NotificationsPage() {
  const ctx = await requireFamily();
  const { data } = await ctx.supabase.from('notifications').select('*').eq('family_id', ctx.family.id).eq('user_id', ctx.user.id)
    .order('created_at', { ascending: false }).limit(60);
  const list = data ?? [];
  return (
    <>
      <PageHeader title="Notifications" action={list.some((n) => !n.read_at) ? (
        <form action={markNotificationsReadAction}><button className="rounded-pill border border-line px-4 py-2 text-sm hover:border-gold">Mark all read</button></form>
      ) : undefined} />
      <Card>
        {list.length === 0 ? <EmptyState icon={<Bell className="h-8 w-8" />} title="You’re all caught up" /> : (
          <ul className="divide-y divide-line">
            {list.map((n) => (
              <li key={n.id}>
                <Link href={href(n)} className={cn('flex items-center gap-3 px-5 py-3.5 hover:bg-sunken/60', !n.read_at && 'font-medium')}>
                  <span className={cn('h-2 w-2 shrink-0 rounded-full', n.read_at ? 'bg-transparent' : n.priority === 'high' ? 'bg-danger' : 'bg-gold')} aria-hidden />
                  <span className={cn('flex-1', n.priority === 'high' && !n.read_at && 'text-danger')}>{n.title}</span>
                  <span className="text-xs font-normal text-muted">{formatDay(n.created_at, ctx.family.timezone)} {formatTime(n.created_at, ctx.family.timezone)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
