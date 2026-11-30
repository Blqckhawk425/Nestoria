/**
 * Role vocabulary shared by UI code. These helpers only decide what to SHOW;
 * the database (RLS + RPCs in supabase/migrations) is the authority and
 * enforces the same rules server-side. Keep the two in sync — tests in
 * tests/unit/roles.test.ts and tests/db/permissions.test.ts cover both.
 */
export const FAMILY_ROLES = ['owner', 'parent', 'guardian', 'adult', 'teen', 'child'] as const;
export type FamilyRole = (typeof FAMILY_ROLES)[number];

export const INVITABLE_ROLES: FamilyRole[] = ['parent', 'guardian', 'adult', 'teen', 'child'];

export const ROLE_LABELS: Record<FamilyRole, string> = {
  owner: 'Owner',
  parent: 'Parent',
  guardian: 'Guardian',
  adult: 'Adult',
  teen: 'Teen',
  child: 'Child',
};

export const ROLE_DESCRIPTIONS: Record<FamilyRole, string> = {
  owner: 'Created the family home. Manages members, settings and billing.',
  parent: 'Manages members and settings. A trusted adult for children.',
  guardian: 'A trusted adult children can always reach, without admin rights.',
  adult: 'A grown family member: spouse, grandparent, adult child, relative.',
  teen: 'A teenager. Protected contact rules and age-appropriate features.',
  child: 'A child. Simple interface, help prompts, protected contact rules.',
};

export type MinorContactPolicy = 'trusted_adults_only' | 'trusted_adults_and_minors' | 'whole_family';

export const isAdmin = (r: FamilyRole | null | undefined) => r === 'owner' || r === 'parent';
export const isTrustedAdult = (r: FamilyRole | null | undefined) => r === 'owner' || r === 'parent' || r === 'guardian';
export const isMinor = (r: FamilyRole | null | undefined) => r === 'teen' || r === 'child';

/** Mirrors public.may_contact() — who may start a private conversation with whom. */
export function mayContact(a: FamilyRole, b: FamilyRole, policy: MinorContactPolicy): boolean {
  if (!isMinor(a) && !isMinor(b)) return true;
  if (isTrustedAdult(a) || isTrustedAdult(b)) return true;
  if (policy === 'whole_family') return true;
  if (policy === 'trusted_adults_and_minors' && isMinor(a) && isMinor(b)) return true;
  return false;
}
