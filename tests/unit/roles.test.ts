import { describe, expect, it } from 'vitest';
import { FAMILY_ROLES, isAdmin, isMinor, isTrustedAdult, mayContact, type FamilyRole } from '@/lib/roles';

describe('role helpers', () => {
  it('classifies roles', () => {
    expect(FAMILY_ROLES.filter(isAdmin)).toEqual(['owner', 'parent']);
    expect(FAMILY_ROLES.filter(isTrustedAdult)).toEqual(['owner', 'parent', 'guardian']);
    expect(FAMILY_ROLES.filter(isMinor)).toEqual(['teen', 'child']);
  });

  it('children can always reach trusted adults under every policy', () => {
    for (const policy of ['trusted_adults_only', 'trusted_adults_and_minors', 'whole_family'] as const) {
      for (const adult of ['owner', 'parent', 'guardian'] as FamilyRole[]) {
        expect(mayContact('child', adult, policy)).toBe(true);
        expect(mayContact(adult, 'teen', policy)).toBe(true);
      }
    }
  });

  it('non-guardian adults cannot privately contact children unless the family allows it', () => {
    expect(mayContact('adult', 'child', 'trusted_adults_only')).toBe(false);
    expect(mayContact('adult', 'child', 'trusted_adults_and_minors')).toBe(false);
    expect(mayContact('adult', 'child', 'whole_family')).toBe(true);
  });

  it('siblings depend on policy', () => {
    expect(mayContact('child', 'teen', 'trusted_adults_only')).toBe(false);
    expect(mayContact('child', 'teen', 'trusted_adults_and_minors')).toBe(true);
  });
});
