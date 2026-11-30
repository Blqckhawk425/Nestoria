'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { FAMILY_COOKIE } from '@/lib/constants';
import { friendlyError, requireUser } from '@/server/session';
import type { ActionState } from '@/components/ui/action-form';

export async function acceptInviteAction(_: ActionState, form: FormData): Promise<ActionState> {
  await requireUser();
  const token = String(form.get('token') ?? '');
  if (!/^[0-9a-f]{64}$/.test(token)) return { error: 'This invitation link is not valid.' };
  const { data: familyId, error } = await supabaseServer().rpc('accept_invitation', { p_token: token });
  if (error || !familyId) return { error: friendlyError(error, 'We could not accept this invitation.') };
  cookies().set(FAMILY_COOKIE, familyId as string, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
  redirect('/home');
}
