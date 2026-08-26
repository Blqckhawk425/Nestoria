# Phase 3 Readiness Report — 20-User Controlled Staging (16 Questions)

1. **Can NESTORA support 20 controlled users?** Yes — `PILOT_MAX_USERS=20` (` .env.example`), single instance in-memory rate-limit sufficient, 70 tests PASS, build 55 routes, `quiet-shadow` 7/7, no fake data.

2. **Is tenant isolation verified?** Yes — live `scripts/verify-neon-isolation.cjs` 180s PASS (orgA↔B 403/404 for properties/people/leases/maintenance/invoices/payments/conversations/nova), unit `tenant-isolation` 4 tests.

3. **Is RBAC verified?** Yes — 12 roles least-privilege `rolePermissions` (`OWNER/*`, `TENANT maintenance:create:own`, `VIEWER property:read`), `rbac-regression` 6 + `rbac` 8 PASS, `user-roles.md` matrix.

4. **Is authentication verified?** Yes — `argon2id` + `__Host-nestora_session` httpOnly/Secure/Lax 7d, `jwtVerify` + `revokedAt/expiry`, `session-security.md`, `verify:neon` register/login/logout.

5. **Is the core property workflow verified?** Yes — `business-workflow.md` PROPERTY→UNIT→TENANT→LEASE via `acceptance-tests.md` F-K (real DB).

6. **Is maintenance verified?** Yes — L-O lifecycle `REPORTED→CLOSED` with `validateEvidence` MIME/size, history audited.

7. **Is invoicing verified?** Yes — P-S invoice lines, dueDate, `SENT` audit, arrears query.

8. **Is payment integrity verified?** Yes — Q-R idempotency `@@unique org+key` duplicate returns same id, server `verify` only, receipt `RCP-`, invoice PAID.

9. **Is communication verified?** Yes — T-U conversation participant 403, message 1-5000, notification userId scoped, system of record in_app.

10. **Is Nova safely usable?** Yes — `nova/provider.ts` MOCK labeled, 8 tools `ensureMember`, `phase7-nova` 7 tests, insufficientData not fake, confirmation flow.

11. **Is audit logging working?** Yes — every mutation `AuditLog` with `actorId, orgId, action, resourceId, correlationId` (W), no secrets.

12. **Are backups understood?** Yes — `runbooks/backup-dr.md` RPO 7d PITR Neon, branch `pre-pilot-*`, RTO ~1h, not destructively run on prod (documented).

13. **What remains MOCK?** Payment `MOCK` (if `PAYSTACK_SECRET_KEY` empty), email `MOCK`, WhatsApp `MOCK`, Nova `MOCK`, Cloudinary upload `MISSING` (storageKey placeholder) — see `mock-boundary.md`.

14. **What remains partially implemented?** `LeaseDocument`/`Expense` missing (per `NO FEATURE CREEP`), no Playwright e2e (API script covers), in-memory rate-limit, `SUPABASE_SERVICE_ROLE_KEY` empty.

15. **What are the P0/P1 blockers?** None P0, none P1 — see `blockers.md` P2 `AUTH_SECRET` placeholder local (must rotate per env), P2 `next 14` high-sev mitigated.

16. **Is NESTORA ready for:** `READY FOR 20-USER PILOT` (controlled staging) — not yet `50/200`, requires `AUTH_SECRET` rotation per env + Vercel `quiet-shadow` deploy + 2-week 20-user pilot metrics. `NOT READY` is false, `READY FOR STAGING` already passed, `READY FOR 50` needs Upstash + real providers.

