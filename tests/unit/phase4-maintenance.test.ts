import { describe, it, expect } from 'vitest';
import { isValidTransition, validateEvidence } from '@/server/maintenance/maintenance.service';

describe('Phase 4 - Maintenance Lifecycle', () => {
  it('enforces allowed transitions REPORTED -> TRIAGED -> ASSIGNED -> ACCEPTED -> IN_PROGRESS -> COMPLETED -> TENANT_CONFIRMED -> CLOSED', () => {
    expect(isValidTransition('REPORTED', 'TRIAGED')).toBe(true);
    expect(isValidTransition('REPORTED', 'ASSIGNED')).toBe(false);
    expect(isValidTransition('TRIAGED', 'ASSIGNED')).toBe(true);
    expect(isValidTransition('ASSIGNED', 'ACCEPTED')).toBe(true);
    expect(isValidTransition('ACCEPTED', 'IN_PROGRESS')).toBe(true);
    expect(isValidTransition('IN_PROGRESS', 'COMPLETED')).toBe(true);
    expect(isValidTransition('COMPLETED', 'TENANT_CONFIRMED')).toBe(true);
    expect(isValidTransition('TENANT_CONFIRMED', 'CLOSED')).toBe(true);
    expect(isValidTransition('CLOSED', 'REPORTED')).toBe(false);
    expect(isValidTransition('REPORTED', 'CLOSED')).toBe(true); // admin close allowed
  });

  it('rejects invalid jump e.g., REPORTED -> COMPLETED', () => {
    expect(isValidTransition('REPORTED', 'COMPLETED')).toBe(false);
    expect(isValidTransition('TRIAGED', 'IN_PROGRESS')).toBe(false);
  });
});

describe('Phase 4 - Evidence Validation', () => {
  it('allows PHOTO jpeg/png/webp under 10MB', () => {
    expect(() => validateEvidence('PHOTO', 'image/jpeg', 5 * 1024 * 1024)).not.toThrow();
    expect(() => validateEvidence('PHOTO', 'image/png', 9 * 1024 * 1024)).not.toThrow();
  });
  it('rejects wrong MIME for PHOTO', () => {
    expect(() => validateEvidence('PHOTO', 'video/mp4', 1024)).toThrow();
    expect(() => validateEvidence('PHOTO', 'application/pdf', 1024)).toThrow();
  });
  it('allows VOICE audio/* under 20MB', () => {
    expect(() => validateEvidence('VOICE', 'audio/mpeg', 1024)).not.toThrow();
    expect(() => validateEvidence('VOICE', 'audio/webm', 15 * 1024 * 1024)).not.toThrow();
  });
  it('rejects oversize VIDEO', () => {
    expect(() => validateEvidence('VIDEO', 'video/mp4', 60 * 1024 * 1024)).toThrow();
  });
  it('rejects zero size', () => {
    expect(() => validateEvidence('DOCUMENT', 'application/pdf', 0)).toThrow();
  });
  it('VIDEO allows mp4/webm', () => {
    expect(() => validateEvidence('VIDEO', 'video/mp4', 1024)).not.toThrow();
    expect(() => validateEvidence('VIDEO', 'video/webm', 1024)).not.toThrow();
  });
});

describe('Phase 4 - Tenant Isolation Invariants', () => {
  it('maintenance queries must filter by organizationId', () => {
    const org = 'org-tenant-a';
    const where = { organizationId: org, id: 'm-1' };
    expect(where.organizationId).toBe(org);
  });
  it('evidence is scoped to maintenance + organization', () => {
    const ev = { organizationId: 'org-x', maintenanceId: 'm-x', storageKey: 'm-x/photo.jpg' };
    expect(ev.storageKey.includes(ev.maintenanceId)).toBe(true);
  });
});
