'use server';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { signInSchema, signUpSchema, firstError } from '@/lib/validation';
import { safeNext } from '@/lib/utils';
import type { ActionState } from '@/components/ui/action-form';

function appUrl() {
  // Never derive redirect origins from request headers (host-header injection).
  return (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}

export async function signUpAction(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = signUpSchema.safeParse({
    displayName: form.get('displayName'),
    email: form.get('email'),
    password: form.get('password'),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const next = safeNext(form.get('next')?.toString(), '/onboarding');

  const supabase = supabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: `${appUrl()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  // Do not reveal whether an email is already registered.
  if (error && !/registered|exists/i.test(error.message)) {
    return { error: /password/i.test(error.message) ? 'Please choose a stronger password.' : 'We could not create your account. Please try again.' };
  }
  if (data?.session) redirect(next);
  return { ok: true, message: 'Check your email for a link to confirm your account.' };
}

export async function signInAction(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = signInSchema.safeParse({ email: form.get('email'), password: form.get('password') });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { error } = await supabaseServer().auth.signInWithPassword(parsed.data);
  if (error) return { error: 'That email and password do not match our records.' };
  redirect(safeNext(form.get('next')?.toString()));
}

export async function resetPasswordAction(_: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  if (!email.includes('@')) return { error: 'Enter your email first.' };
  await supabaseServer().auth.resetPasswordForEmail(email, { redirectTo: `${appUrl()}/auth/callback?next=/settings` });
  return { ok: true, message: 'If an account exists for that email, a reset link is on its way.' };
}
