'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { AI_CONTEXT_CATEGORIES } from '@/server/ai/policy';
import { friendlyError, requireFamily } from '@/server/session';
import type { ActionState } from '@/components/ui/action-form';

export async function saveProfileAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const name = String(form.get('displayName') ?? '').trim();
  if (!name || name.length > 80) return { error: 'Name must be 1–80 characters.' };
  const { error } = await ctx.supabase.from('profiles').update({ display_name: name }).eq('id', ctx.user.id);
  if (error) return { error: friendlyError(error) };
  revalidatePath('/', 'layout');
  return { ok: true, message: 'Profile saved.' };
}

export async function savePrivacyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const { error } = await ctx.supabase.from('privacy_settings').upsert({
    user_id: ctx.user.id,
    share_read_receipts: form.get('readReceipts') === 'on',
    share_typing: form.get('typing') === 'on',
  });
  if (error) return { error: friendlyError(error) };
  const theme = String(form.get('theme') ?? 'system');
  if (theme === 'light' || theme === 'dark') cookies().set('oe_theme', theme, { sameSite: 'lax', path: '/', maxAge: 31536000 });
  else cookies().delete('oe_theme');
  revalidatePath('/', 'layout');
  return { ok: true, message: 'Preferences saved.' };
}

export async function saveAiPreferencesAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const enabled = form.get('aiEnabled') === 'on';
  const contexts = form.getAll('contexts').map(String).filter((c) => (AI_CONTEXT_CATEGORIES as readonly string[]).includes(c));
  const { error } = await ctx.supabase.from('ai_preferences').upsert({
    family_id: ctx.family.id,
    user_id: ctx.user.id,
    ai_enabled: enabled,
    allowed_contexts: enabled ? contexts : [],
    consented_at: enabled ? new Date().toISOString() : null,
  });
  if (error) return { error: friendlyError(error) };
  revalidatePath('/settings');
  return { ok: true, message: enabled ? 'Eden is on for you.' : 'Eden is off for you.' };
}
