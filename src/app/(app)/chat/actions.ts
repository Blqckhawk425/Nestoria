'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { friendlyError, requireFamily } from '@/server/session';
import type { ActionState } from '@/components/ui/action-form';

export async function startDirectChatAction(form: FormData) {
  const ctx = await requireFamily();
  const other = String(form.get('userId') ?? '');
  const { data, error } = await ctx.supabase.rpc('get_or_create_direct_conversation', { p_family: ctx.family.id, p_other: other });
  if (error || !data) redirect(`/chat?error=${encodeURIComponent(friendlyError(error))}`);
  redirect(`/chat/${data}`);
}

export async function sendHelpAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const prompt = String(form.get('prompt') ?? '').trim();
  const note = String(form.get('note') ?? '').trim() || null;
  const to = String(form.get('to') ?? '') || null;
  if (!prompt) return { error: 'Choose what you want to say.' };
  const { data, error } = await ctx.supabase.rpc('send_help_message', { p_family: ctx.family.id, p_prompt: prompt, p_note: note, p_to: to });
  if (error) return { error: friendlyError(error, 'Your message could not be sent. Please try again or call a parent.') };
  revalidatePath('/chat');
  return { ok: true, message: `Sent to ${data} ${data === 1 ? 'person' : 'people'}. They have been notified.` };
}

export async function markConversationReadAction(conversationId: string) {
  const ctx = await requireFamily();
  await Promise.all([
    ctx.supabase.from('conversation_members').update({ last_read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId).eq('user_id', ctx.user.id),
    ctx.supabase.from('notifications').update({ read_at: new Date().toISOString() })
      .eq('user_id', ctx.user.id).eq('ref_id', conversationId).is('read_at', null),
  ]);
}
