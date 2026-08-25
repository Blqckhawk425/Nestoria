# Security Checklist — Pilot Gate

- [ ] Auth: httpOnly `__Host-nestora_session`, Secure prod, SameSite Lax, 7d TTL, revokedAt/expiry checked
- [ ] RBAC: 12 roles mapped, least-privilege tested (`tests/security/rbac-regression.test.ts`)
- [ ] IDOR: all queries `where {organizationId}` — regression in `idor-regression.test.ts`
- [ ] File: evidence MIME allowlist per EvidenceType + size caps — test `file-session.test.ts`
- [ ] Rate limit: 10/min login, 5/min register (`x-forwarded-for` key), adapter for Upstash documented
- [ ] Headers: middleware sets nosniff, DENY, HSTS, CSP
- [ ] Error: `api-response.ts` never leaks stack, 500 logs correlationId only
- [ ] Secrets: `.env` gitignored, `.env.example` has placeholders only
- [ ] Dependencies: `npm audit` 2 high (Next 14 postcss) — documented in `hardening-report.md`, upgrade to Next 16 post-pilot
- [ ] Audit: every mutation writes `AuditLog` with correlationId
