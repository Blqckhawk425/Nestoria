'use server';
import { revalidatePath } from 'next/cache';
import { taskSchema, firstError } from '@/lib/validation';
import { zonedToUtcIso } from '@/lib/dates';
import { friendlyError, requireFamily } from '@/server/session';
import type { ActionState } from '@/components/ui/action-form';

export async function createTaskAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const parsed = taskSchema.safeParse({
    title: form.get('title'),
    notes: form.get('notes') ?? undefined,
    priority: form.get('priority') ?? 'normal',
    dueDate: form.get('dueDate') ?? '',
    assignedTo: form.get('assignedTo') ?? '',
    visibility: form.get('visibility') ?? 'family',
    category: form.get('category') ?? undefined,
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const v = parsed.data;
  const { error } = await ctx.supabase.from('tasks').insert({
    family_id: ctx.family.id,
    title: v.title,
    notes: v.notes,
    priority: v.priority,
    category: v.category,
    visibility: v.visibility,
    assigned_to: v.assignedTo || null,
    due_at: v.dueDate ? zonedToUtcIso(v.dueDate, '18:00', ctx.family.timezone) : null,
    created_by: ctx.user.id,
  });
  if (error) return { error: friendlyError(error) };
  revalidatePath('/tasks');
  revalidatePath('/home');
  return { ok: true, message: 'Task added.' };
}

export async function toggleTaskAction(form: FormData) {
  const ctx = await requireFamily();
  const id = String(form.get('id') ?? '');
  const done = form.get('done') === 'true';
  await ctx.supabase.from('tasks').update({ status: done ? 'done' : 'todo' }).eq('id', id).eq('family_id', ctx.family.id);
  revalidatePath('/tasks');
  revalidatePath('/home');
}

export async function deleteTaskAction(form: FormData) {
  const ctx = await requireFamily();
  await ctx.supabase.from('tasks').delete().eq('id', String(form.get('id') ?? '')).eq('family_id', ctx.family.id);
  revalidatePath('/tasks');
  revalidatePath('/home');
}
