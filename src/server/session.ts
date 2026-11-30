import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { FAMILY_COOKIE } from '@/lib/constants';
import type { FamilyRole, MinorContactPolicy } from '@/lib/roles';

export interface FamilySummary {
  id: string;
  name: string;
  lifecycle_stage: string | null;
  timezone: string;
  role: FamilyRole;
}

export interface FamilySettings {
  enabled_modules: string[];
  minor_contact_policy: MinorContactPolicy;
  help_prompts: string[];
  ai_enabled: boolean;
}

/** The verified Supabase user for this request (validated with the Auth server, not just the cookie). */
export const getUser = cache(async () => {
  const supabase = supabaseServer();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect('/sign-in');
  return user;
}

/** Families the user actively belongs to — answered by RLS, not by client input. */
export const getMyFamilies = cache(async (): Promise<FamilySummary[]> => {
  const user = await getUser();
  if (!user) return [];
  const { data, error } = await supabaseServer()
    .from('family_members')
    .select('role, families!inner(id, name, lifecycle_stage, timezone)')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .order('joined_at', { ascending: true });
  if (error) throw new Error('Could not load your families');
  return (data ?? []).map((row: any) => ({ ...row.families, role: row.role }));
});

export const requireFamily = cache(async () => {
  const user = await requireUser();
  const families = await getMyFamilies();
  if (families.length === 0) redirect('/onboarding');
  const wanted = cookies().get(FAMILY_COOKIE)?.value;
  const family = families.find((f) => f.id === wanted) ?? families[0];

  const supabase = supabaseServer();
  const [{ data: settings }, { data: profile }] = await Promise.all([
    supabase
      .from('family_settings')
      .select('enabled_modules, minor_contact_policy, help_prompts, ai_enabled')
      .eq('family_id', family.id)
      .single(),
    supabase.from('profiles').select('display_name, avatar_path').eq('id', user.id).single(),
  ]);

  return {
    supabase,
    user,
    profile: { display_name: profile?.display_name ?? '', avatar_path: profile?.avatar_path ?? null },
    family,
    families,
    role: family.role,
    settings: (settings ?? {
      enabled_modules: [],
      minor_contact_policy: 'trusted_adults_and_minors',
      help_prompts: [],
      ai_enabled: false,
    }) as FamilySettings,
  };
});

export type FamilyContext = Awaited<ReturnType<typeof requireFamily>>;

export interface MemberRow {
  user_id: string;
  role: FamilyRole;
  relationship_label: string | null;
  display_name: string;
}

export async function getMembers(ctx: FamilyContext): Promise<MemberRow[]> {
  const { data: members } = await ctx.supabase
    .from('family_members')
    .select('user_id, role, relationship_label')
    .eq('family_id', ctx.family.id)
    .eq('status', 'active');
  const ids = (members ?? []).map((m: any) => m.user_id);
  const { data: profiles } = ids.length
    ? await ctx.supabase.from('profiles').select('id, display_name').in('id', ids)
    : { data: [] as any[] };
  const names = new Map((profiles ?? []).map((p: any) => [p.id, p.display_name as string]));
  return (members ?? []).map((m: any) => ({ ...m, display_name: names.get(m.user_id) || 'Family member' }));
}

/** Maps Postgres/RPC errors to calm, user-facing text without leaking internals. */
export function friendlyError(err: { message?: string; code?: string } | null | undefined, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  const m = err.message ?? '';
  const known = [
    'only family admins can invite', 'member limit reached for this plan', 'invitation is invalid or expired',
    'invitation was issued to a different email address', 'you cannot start a conversation with this member',
    'help can only be sent to a parent or guardian', 'no parent or guardian is available in this family',
    'transfer ownership before the owner leaves', 'only the owner can delete the family', 'confirmation name does not match',
    'family creation limit reached', 'only adult members can create group chats', 'one or more members cannot be added by you',
    'assignee must be an active family member', 'prayers can only be shared with family members', 'invalid email',
    'new owner must be an adult member', 'the owner\'s role cannot be changed',
  ];
  const hit = known.find((k) => m.includes(k));
  if (hit) return hit.charAt(0).toUpperCase() + hit.slice(1) + '.';
  if (err.code === '42501' || /row-level security|permission denied/.test(m)) return 'You don’t have permission to do that.';
  return fallback;
}
