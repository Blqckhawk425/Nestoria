'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { inviteSchema, firstError } from '@/lib/validation';
import { FAMILY_COOKIE, LIFECYCLE_STAGES, MODULES } from '@/lib/constants';
import { FAMILY_ROLES } from '@/lib/roles';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { purgePrefix } from '@/server/storage';
import { friendlyError, requireFamily } from '@/server/session';
import type { ActionState } from '@/components/ui/action-form';

const appUrl = () => (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export async function inviteAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const parsed = inviteSchema.safeParse({ email: form.get('email'), role: form.get('role'), label: form.get('label') ?? undefined });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { data: token, error } = await ctx.supabase.rpc('create_invitation', {
    p_family: ctx.family.id, p_email: parsed.data.email, p_role: parsed.data.role, p_label: parsed.data.label,
  });
  if (error || !token) return { error: friendlyError(error) };
  const link = `${appUrl()}/invite/${token}`;

  // Email delivery is optional: if Supabase admin is configured, send via Supabase Auth's invite mail.
  let emailed = false;
  const admin = supabaseAdmin();
  if (admin && process.env.INVITE_EMAILS === 'supabase') {
    const { error: mailErr } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, { redirectTo: link });
    emailed = !mailErr;
  }
  revalidatePath('/family');
  return {
    ok: true,
    message: emailed ? 'Invitation emailed. You can also share the link below.' : 'Invitation created. Share this private link with them. It works only for that email address and expires in 7 days.',
    data: { link },
  };
}

export async function revokeInviteAction(form: FormData) {
  const ctx = await requireFamily();
  await ctx.supabase.rpc('revoke_invitation', { p_invitation: String(form.get('id')) });
  revalidatePath('/family');
}

export async function changeRoleAction(form: FormData) {
  const ctx = await requireFamily();
  const role = String(form.get('role'));
  if (!(FAMILY_ROLES as readonly string[]).includes(role)) return;
  await ctx.supabase.rpc('update_member_role', { p_family: ctx.family.id, p_user: String(form.get('userId')), p_role: role });
  revalidatePath('/family');
}

export async function removeMemberAction(form: FormData) {
  const ctx = await requireFamily();
  const userId = String(form.get('userId'));
  const { error } = await ctx.supabase.rpc('remove_member', { p_family: ctx.family.id, p_user: userId });
  if (error) redirect(`/family?error=${encodeURIComponent(friendlyError(error))}`);
  if (userId === ctx.user.id) {
    cookies().delete(FAMILY_COOKIE);
    redirect('/home');
  }
  revalidatePath('/family');
}

export async function saveFamilyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const name = String(form.get('name') ?? '').trim();
  const stage = String(form.get('stage') ?? '');
  const timezone = String(form.get('timezone') ?? 'UTC').slice(0, 64);
  if (!name || name.length > 80) return { error: 'Family name must be 1–80 characters.' };
  try { new Intl.DateTimeFormat('en', { timeZone: timezone }); } catch { return { error: 'Unknown time zone.' }; }
  const { error } = await ctx.supabase.from('families').update({
    name, timezone, lifecycle_stage: LIFECYCLE_STAGES.some((s) => s.id === stage) ? stage : null,
  }).eq('id', ctx.family.id).select('id').single();
  if (error) return { error: friendlyError(error, 'Only parents can change family details.') };
  revalidatePath('/', 'layout');
  return { ok: true, message: 'Family details saved.' };
}

export async function saveSafetyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const modules = form.getAll('modules').map(String).filter((m) => MODULES.some((x) => x.id === m));
  const policy = String(form.get('policy'));
  const prompts = String(form.get('prompts') ?? '').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 12).map((s) => s.slice(0, 200));
  if (!['trusted_adults_only', 'trusted_adults_and_minors', 'whole_family'].includes(policy)) return { error: 'Choose a contact rule.' };
  if (prompts.length === 0) return { error: 'Keep at least one help prompt.' };
  const { error } = await ctx.supabase.from('family_settings').update({
    enabled_modules: modules.length ? modules : ['chat'],
    minor_contact_policy: policy,
    help_prompts: prompts,
    ai_enabled: form.get('aiEnabled') === 'on',
  }).eq('family_id', ctx.family.id).select('family_id').single();
  if (error) return { error: friendlyError(error, 'Only parents can change these settings.') };
  revalidatePath('/', 'layout');
  return { ok: true, message: 'Settings saved.' };
}

export async function deleteFamilyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const ctx = await requireFamily();
  const confirmName = String(form.get('confirm') ?? '');
  const familyId = ctx.family.id;
  const { error } = await ctx.supabase.rpc('delete_family', { p_family: familyId, p_confirm_name: confirmName });
  if (error) return { error: friendlyError(error) };
  // Purge stored files (rows are already gone). Requires the service role.
  const admin = supabaseAdmin();
  if (admin) await purgePrefix(admin, familyId);
  cookies().delete(FAMILY_COOKIE);
  redirect('/home');
}
