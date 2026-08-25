# Phase 8 Hardening Report

## Tenant Isolation
- Every domain service `where {organizationId}` — verified via `tests/security/idor-regression.test.ts` + `tenant-isolation.test.ts`.
- `resolveTenantContext` always calls `requireOrganizationAccess` — header not trusted.

## RBAC
- 12 roles with least-privilege map in `organization-access.ts`. Tests in `rbac-regression.test.ts`.

## IDOR
- Property/unit/lease/maintenance/conversation/payment all scoped; cross-tenant returns 404/403, not data.

## File Security
- `validateEvidence` MIME allowlist + size caps per type; storageKey is internal path, not public URL. No unrestricted file serving.

## Session
- httpOnly `__Host-nestora_session`, Secure prod, SameSite Lax, HS256 jwtVerify + DB revokedAt/expiry check. `revokeCurrentSession` clears both legacy + new cookie.

## Rate Limit
- Sync in-memory with documented Upstash adapter; regression test ensures block + window.

## Headers
- `middleware.ts` sets nosniff, DENY, referrer-policy, permissions-policy, HSTS, CSP.

## Error Handling
- `api-response.ts` never leaks stack; 500 logs correlationId server-side only.

## Dependencies
- `npm audit` 2 high (Next 14 postcss) — documented, not forced to Next 16 breaking in pilot. zod 3.24.3 pinned.

## Performance
- Indexes on all `(organizationId, *)` foreign keys, pagination `take min(limit,100)`, no N+1 (single findMany per list).

## Observability
- Health `/api/v1/health`, structured logger, AuditLog per mutation.

## Backup
- See `docs/runbooks/backup-dr.md`.
