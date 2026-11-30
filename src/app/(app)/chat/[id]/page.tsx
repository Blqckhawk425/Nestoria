import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getMembers, requireFamily } from '@/server/session';
import { ChatRoom, type ChatMessage } from './room';
import { markConversationReadAction } from '../actions';

export const metadata: Metadata = { title: 'Conversation' };

export default async function ConversationPage({ params }: { params: { id: string } }) {
  const ctx = await requireFamily();
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  // RLS returns nothing unless the caller is a member of this conversation.
  const { data: conv } = await ctx.supabase.from('conversations').select('id, kind, title, family_id').eq('id', params.id).maybeSingle();
  if (!conv || conv.family_id !== ctx.family.id) notFound();

  const [{ data: seats }, members, { data: msgs }, { data: limit }] = await Promise.all([
    ctx.supabase.from('conversation_members').select('user_id').eq('conversation_id', conv.id),
    getMembers(ctx),
    ctx.supabase.from('messages').select('id, sender_id, kind, body, attachment_path, reply_to_id, ref_event_id, is_safeguarding, created_at, edited_at, deleted_at')
      .eq('conversation_id', conv.id).order('created_at', { ascending: false }).limit(100),
    ctx.supabase.rpc('family_entitlement', { fid: ctx.family.id, p_key: 'max_upload_mb' }),
  ]);
  await markConversationReadAction(conv.id);

  const names = Object.fromEntries(members.map((m) => [m.user_id, m.display_name]));
  const others = (seats ?? []).map((s) => s.user_id).filter((u) => u !== ctx.user.id);
  const title = conv.kind === 'family' ? 'Whole family' : conv.kind === 'group' ? conv.title ?? 'Group' : names[others[0]] ?? 'Conversation';

  return (
    <div className="-mt-2 flex h-[calc(100dvh-11rem)] flex-col lg:h-[calc(100dvh-8rem)]">
      <div className="mb-3 flex items-center gap-3">
        <Link href="/chat" className="rounded-full p-2 hover:bg-sunken" aria-label="Back to conversations"><ArrowLeft className="h-5 w-5" /></Link>
        <div>
          <h1 className="text-2xl font-semibold leading-tight">{title}</h1>
          <p className="text-xs text-muted">{(seats ?? []).length} member{(seats ?? []).length === 1 ? '' : 's'} · Only these people can read this conversation</p>
        </div>
      </div>
      <ChatRoom
        conversationId={conv.id}
        familyId={ctx.family.id}
        me={ctx.user.id}
        names={names}
        tz={ctx.family.timezone}
        maxUploadMb={Number(limit ?? 25)}
        initial={((msgs ?? []) as ChatMessage[]).reverse()}
      />
    </div>
  );
}
