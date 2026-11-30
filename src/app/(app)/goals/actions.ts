'use server';
import { revalidatePath } from 'next/cache';
import { goalSchema, firstError } from '@/lib/validation';
import { friendlyError, requireFamily } from '@/server/session';
import type { ActionState } from '@/components/ui/action-form';

const lines = (v: FormDataEntryValue | null, max = 12) =>
  String(v ?? '').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, max).map((s) => s.slice(0, 200));

export async function createGoalAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const parsed = goalSchema.safeParse({
    title: form.get('title'), description: form.get('description') ?? undefined, scope: form.get('scope') ?? 'family',
    horizon: form.get('horizon') ?? 'monthly', targetDate: form.get('targetDate') ?? '', visibility: form.get('visibility') ?? 'family',
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const v = parsed.data;
  const { data, error } = await ctx.supabase.from('goals').insert({
    family_id: ctx.family.id, title: v.title, description: v.description, scope: v.scope, horizon: v.horizon,
    target_date: v.targetDate || null, visibility: v.visibility, created_by: ctx.user.id,
  }).select('id').single();
  if (error) return { error: friendlyError(error) };
  const milestones = lines(form.get('milestones'), 10);
  if (milestones.length) {
    await ctx.supabase.from('goal_milestones').insert(milestones.map((title, i) => ({ goal_id: data.id, family_id: ctx.family.id, title, sort_order: i })));
  }
  revalidatePath('/goals');
  revalidatePath('/home');
  return { ok: true, message: 'Goal created.' };
}

export async function updateGoalProgressAction(form: FormData) {
  const ctx = await requireFamily();
  const progress = Math.max(0, Math.min(100, Number(form.get('progress')) || 0));
  await ctx.supabase.from('goals').update({ progress, status: progress >= 100 ? 'achieved' : 'active' })
    .eq('id', String(form.get('id'))).eq('family_id', ctx.family.id);
  revalidatePath('/goals');
  revalidatePath('/home');
}

export async function toggleMilestoneAction(form: FormData) {
  const ctx = await requireFamily();
  await ctx.supabase.from('goal_milestones').update({ done: form.get('done') === 'true' })
    .eq('id', String(form.get('id'))).eq('family_id', ctx.family.id);
  revalidatePath('/goals');
}

export async function archiveGoalAction(form: FormData) {
  const ctx = await requireFamily();
  await ctx.supabase.from('goals').update({ status: 'archived' }).eq('id', String(form.get('id'))).eq('family_id', ctx.family.id);
  revalidatePath('/goals');
}

export async function saveVisionAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const { error } = await ctx.supabase.from('family_vision').update({
    vision: String(form.get('vision') ?? '').trim().slice(0, 2000) || null,
    mission: String(form.get('mission') ?? '').trim().slice(0, 2000) || null,
    core_values: lines(form.get('values')),
    scriptures: lines(form.get('scriptures')),
    commitments: lines(form.get('commitments')),
  }).eq('family_id', ctx.family.id).select('family_id').single();
  if (error) return { error: friendlyError(error, 'Only parents can edit the family vision.') };
  revalidatePath('/goals');
  return { ok: true, message: 'Family vision saved.' };
}
