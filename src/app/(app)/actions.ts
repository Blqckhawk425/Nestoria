'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { FAMILY_COOKIE } from '@/lib/constants';
import { getMyFamilies, requireFamily } from '@/server/session';

export async function switchFamilyAction(form: FormData) {
  const id = String(form.get('familyId') ?? '');
  const families = await getMyFamilies();
  // Only switch to a family the server confirms you belong to.
  if (families.some((f) => f.id === id)) {
    cookies().set(FAMILY_COOKIE, id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
  }
  redirect('/home');
}

export async function markNotificationsReadAction() {
  const ctx = await requireFamily();
  await ctx.supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('family_id', ctx.family.id)
    .eq('user_id', ctx.user.id)
    .is('read_at', null);
  revalidatePath('/', 'layout');
}
