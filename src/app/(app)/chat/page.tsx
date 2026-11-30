import type { Metadata } from 'next';
import Link from 'next/link';
import { MessageCircle, Users } from 'lucide-react';
import { Avatar, Card, EmptyState, Notice, PageHeader } from '@/components/ui/primitives';
import { getMembers, requireFamily } from '@/server/session';
import { mayContact, ROLE_LABELS } from '@/lib/roles';
import { formatDay, formatTime } from '@/lib/utils';
import { ymdInZone } from '@/lib/dates';
import { startDirectChatAction } from './actions';

export const metadata: Metadata = { title: 'Family chat' };

export default async function ChatList({ searchParams }: { searchParams: { error?: string } }) {
  const ctx = await requireFamily();
  const tz = ctx.family.timezone;
  const [{ data: convs }, { data: memberships }, members, { data: unread }] = await Promise.all([
    ctx.supabase.from('conversations').select('id, kind, title, last_message_at, created_at').eq('family_id', ctx.family.id)
      .order('last_message_at', { ascending: false, nullsFirst: false }),
    ctx.supabase.from('conversation_members').select('conversation_id, user_id').eq('family_id', ctx.family.id),
    getMembers(ctx),
    ctx.supabase.from('notifications').select('ref_id').eq('user_id', ctx.user.id).in('kind', ['message', 'help']).is('read_at', null),
  ]);
  const names = new Map(members.map((m) => [m.user_id, m.display_name]));
  const unreadBy = new Map<string, number>();
  for (const n of unread ?? []) unreadBy.set(n.ref_id, (unreadBy.get(n.ref_id) ?? 0) + 1);

  const ids = (convs ?? []).map((c) => c.id);
  const { data: recent } = ids.length
    ? await ctx.supabase.from('messages').select('conversation_id, body, kind, sender_id, created_at, deleted_at')
        .in('conversation_id', ids).order('created_at', { ascending: false }).limit(300)
    : { data: [] as any[] };
  const latest = new Map<string, any>();
  for (const m of recent ?? []) if (!latest.has(m.conversation_id)) latest.set(m.conversation_id, m);

  const label = (c: { id: string; kind: string; title: string | null }) => {
    if (c.kind === 'family') return 'Whole family';
    if (c.kind === 'group') return c.title ?? 'Group';
    const other = (memberships ?? []).find((m) => m.conversation_id === c.id && m.user_id !== ctx.user.id);
    return other ? names.get(other.user_id) ?? 'Family member' : 'Conversation';
  };
  const today = ymdInZone(new Date(), tz);
  const directWith = new Set((memberships ?? []).filter((m) => m.user_id !== ctx.user.id &&
    (convs ?? []).some((c) => c.id === m.conversation_id && c.kind === 'direct')).map((m) => m.user_id));
  const contactable = members.filter((m) => m.user_id !== ctx.user.id && !directWith.has(m.user_id)
    && mayContact(ctx.role, m.role, ctx.settings.minor_contact_policy));

  return (
    <>
      <PageHeader eyebrow="Only your family" title="Family chat" description="Private conversations that only your family can join." />
      {searchParams.error && <div className="mb-4"><Notice tone="error">{searchParams.error}</Notice></div>}
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Card>
          {(convs ?? []).length === 0 ? (
            <EmptyState icon={<MessageCircle className="h-8 w-8" />} title="No conversations yet" />
          ) : (
            <ul className="divide-y divide-line">
              {(convs ?? []).map((c) => {
                const last = latest.get(c.id);
                const n = unreadBy.get(c.id) ?? 0;
                const name = label(c);
                return (
                  <li key={c.id}>
                    <Link href={`/chat/${c.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-sunken/60">
                      {c.kind === 'family' ? (
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-fg"><Users className="h-5 w-5" aria-hidden /></span>
                      ) : <Avatar name={name} size={44} />}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate font-medium">{name}</span>
                          {last && <span className="shrink-0 text-xs text-muted">{ymdInZone(last.created_at, tz) === today ? formatTime(last.created_at, tz) : formatDay(last.created_at, tz)}</span>}
                        </span>
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm text-muted">
                            {!last ? 'Say hello' : last.deleted_at ? 'Message deleted' : last.kind === 'help' ? '🛟 Help request' : last.kind === 'image' ? '📷 Photo' : last.kind === 'file' ? '📎 File' : last.body}
                          </span>
                          {n > 0 && <span className="rounded-pill bg-gold/25 px-2 text-xs font-semibold text-cognac">{n}<span className="sr-only"> unread</span></span>}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card className="h-fit p-5">
          <h2 className="text-xl font-semibold">Start a private chat</h2>
          {contactable.length === 0 ? (
            <p className="mt-2 text-sm text-muted">You already have a chat with everyone you can message. Invite more family members from the Family page.</p>
          ) : (
            <ul className="mt-3 space-y-1">
              {contactable.map((m) => (
                <li key={m.user_id}>
                  <form action={startDirectChatAction}>
                    <input type="hidden" name="userId" value={m.user_id} />
                    <button className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-sunken">
                      <Avatar name={m.display_name} />
                      <span><span className="block text-sm font-medium">{m.display_name}</span><span className="block text-xs text-muted">{m.relationship_label ?? ROLE_LABELS[m.role]}</span></span>
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
