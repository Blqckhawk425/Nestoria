'use server';
import { revalidatePath } from 'next/cache';
import { eventSchema, ideaSchema, firstError } from '@/lib/validation';
import { zonedToUtcIso } from '@/lib/dates';
import { friendlyError, requireFamily } from '@/server/session';
import type { ActionState } from '@/components/ui/action-form';

function refresh() {
  revalidatePath('/calendar');
  revalidatePath('/home');
}

export async function createEventAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const parsed = eventSchema.safeParse({
    title: form.get('title'),
    description: form.get('description') ?? undefined,
    location: form.get('location') ?? undefined,
    date: form.get('date'),
    startTime: form.get('startTime') ?? '',
    endTime: form.get('endTime') ?? '',
    allDay: form.get('allDay') === 'on',
    visibility: form.get('visibility') ?? 'family',
    recurrence: form.get('recurrence') ?? '',
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const v = parsed.data;
  const tz = ctx.family.timezone;
  const startsAt = zonedToUtcIso(v.date, v.allDay ? '00:00' : v.startTime!, tz);
  const endsAt = v.allDay ? zonedToUtcIso(v.date, '23:59', tz) : v.endTime ? zonedToUtcIso(v.date, v.endTime, tz) : null;

  const { data, error } = await ctx.supabase.from('events').insert({
    family_id: ctx.family.id,
    title: v.title,
    description: v.description,
    location: v.location,
    starts_at: startsAt,
    ends_at: endsAt,
    all_day: v.allDay,
    visibility: v.visibility,
    recurrence_rule: v.recurrence || null,
    created_by: ctx.user.id,
  }).select('id').single();
  if (error) return { error: friendlyError(error) };

  const ideaId = String(form.get('ideaId') ?? '');
  if (ideaId) await ctx.supabase.from('plan_ideas').update({ status: 'planned', event_id: data.id }).eq('id', ideaId);
  refresh();
  return { ok: true, message: 'Added to the family calendar.' };
}

export async function deleteEventAction(form: FormData) {
  const ctx = await requireFamily();
  await ctx.supabase.from('events').delete().eq('id', String(form.get('id') ?? '')).eq('family_id', ctx.family.id);
  refresh();
}

export async function shareEventToChatAction(form: FormData) {
  const ctx = await requireFamily();
  const eventId = String(form.get('id') ?? '');
  const { data: event } = await ctx.supabase.from('events').select('id, title').eq('id', eventId).single();
  const { data: conv } = await ctx.supabase.from('conversations').select('id').eq('family_id', ctx.family.id).eq('kind', 'family').single();
  if (event && conv) {
    await ctx.supabase.from('messages').insert({ conversation_id: conv.id, kind: 'event', ref_event_id: event.id, body: `📅 ${event.title}` });
  }
  revalidatePath(`/chat/${conv?.id ?? ''}`);
}

export async function createIdeaAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const parsed = ideaSchema.safeParse({ title: form.get('title'), notes: form.get('notes') ?? undefined, proposedFor: form.get('proposedFor') ?? '' });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { error } = await ctx.supabase.from('plan_ideas').insert({
    family_id: ctx.family.id, title: parsed.data.title, notes: parsed.data.notes,
    proposed_for: parsed.data.proposedFor || null, created_by: ctx.user.id,
  });
  if (error) return { error: friendlyError(error) };
  refresh();
  return { ok: true, message: 'Idea shared with the family.' };
}

export async function voteIdeaAction(form: FormData) {
  const ctx = await requireFamily();
  const ideaId = String(form.get('ideaId') ?? '');
  const value = Number(form.get('value')) === -1 ? -1 : 1;
  const { data: existing } = await ctx.supabase.from('plan_votes').select('value').eq('idea_id', ideaId).eq('user_id', ctx.user.id).maybeSingle();
  if (existing?.value === value) {
    await ctx.supabase.from('plan_votes').delete().eq('idea_id', ideaId).eq('user_id', ctx.user.id);
  } else {
    await ctx.supabase.from('plan_votes').upsert({ idea_id: ideaId, user_id: ctx.user.id, value, family_id: ctx.family.id });
  }
  refresh();
}

export async function declineIdeaAction(form: FormData) {
  const ctx = await requireFamily();
  await ctx.supabase.from('plan_ideas').update({ status: 'declined' }).eq('id', String(form.get('ideaId') ?? '')).eq('family_id', ctx.family.id);
  refresh();
}
