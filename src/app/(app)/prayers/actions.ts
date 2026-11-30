'use server';
import { revalidatePath } from 'next/cache';
import { prayerSchema, firstError } from '@/lib/validation';
import { friendlyError, requireFamily } from '@/server/session';
import type { ActionState } from '@/components/ui/action-form';

export async function createPrayerAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const parsed = prayerSchema.safeParse({
    title: form.get('title'), body: form.get('body') ?? undefined, topic: form.get('topic') ?? undefined,
    visibility: form.get('visibility') ?? 'private', sharedWith: form.getAll('sharedWith').map(String),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const v = parsed.data;
  if (v.visibility === 'shared' && v.sharedWith.length === 0) return { error: 'Choose who to share this prayer with.' };
  const { error } = await ctx.supabase.from('prayers').insert({
    family_id: ctx.family.id, author_id: ctx.user.id, title: v.title, body: v.body, topic: v.topic,
    visibility: v.visibility, shared_with: v.visibility === 'shared' ? v.sharedWith : [],
  });
  if (error) return { error: friendlyError(error) };
  revalidatePath('/prayers');
  revalidatePath('/home');
  return { ok: true, message: v.visibility === 'private' ? 'Saved to your private journal.' : 'Prayer shared.' };
}

export async function answerPrayerAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const testimony = String(form.get('testimony') ?? '').trim().slice(0, 8000) || null;
  const { error } = await ctx.supabase.from('prayers').update({ status: 'answered', testimony })
    .eq('id', String(form.get('id'))).eq('author_id', ctx.user.id).select('id').single();
  if (error) return { error: friendlyError(error) };
  revalidatePath('/prayers');
  return { ok: true, message: 'Praise God! Marked as answered.' };
}

export async function deletePrayerAction(form: FormData) {
  const ctx = await requireFamily();
  await ctx.supabase.from('prayers').delete().eq('id', String(form.get('id'))).eq('author_id', ctx.user.id);
  revalidatePath('/prayers');
}
