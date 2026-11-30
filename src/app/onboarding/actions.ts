'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { createFamilySchema, firstError } from '@/lib/validation';
import { FAMILY_COOKIE } from '@/lib/constants';
import { friendlyError, requireUser } from '@/server/session';
import type { ActionState } from '@/components/ui/action-form';

export async function createFamilyAction(_: ActionState, form: FormData): Promise<ActionState> {
  await requireUser();
  const parsed = createFamilySchema.safeParse({
    name: form.get('name'),
    stage: form.get('stage') || null,
    timezone: form.get('timezone') || 'UTC',
    modules: form.getAll('modules'),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = supabaseServer();
  const { data: familyId, error } = await supabase.rpc('create_family', {
    p_name: parsed.data.name,
    p_stage: parsed.data.stage,
    p_timezone: parsed.data.timezone,
    p_modules: parsed.data.modules,
  });
  if (error || !familyId) return { error: friendlyError(error, 'We could not create your family home.') };

  const user = (await supabase.auth.getUser()).data.user!;
  const aiConsent = form.get('aiConsent') === 'on';
  const readReceipts = form.get('readReceipts') !== 'off';
  await Promise.all([
    supabase.from('privacy_settings').update({ share_read_receipts: readReceipts }).eq('user_id', user.id),
    supabase.from('ai_preferences').upsert({
      family_id: familyId,
      user_id: user.id,
      ai_enabled: aiConsent,
      allowed_contexts: aiConsent ? ['calendar', 'tasks', 'goals'] : [],
      consented_at: aiConsent ? new Date().toISOString() : null,
    }),
    aiConsent ? supabase.from('family_settings').update({ ai_enabled: true }).eq('family_id', familyId) : Promise.resolve(),
  ]);

  cookies().set(FAMILY_COOKIE, familyId as string, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
  redirect('/onboarding/invite');
}
