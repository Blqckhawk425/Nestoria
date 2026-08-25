# Nestora Pilot — 200-User Production Pilot (Phase 9)

> Do not claim production readiness without evidence.

## Ramp Plan (Controlled)
```
20 → 50 → 100 → 150 → 200 participants
```
- **Stage 1 (20 users):** Internal + first client core team (2 weeks). Measure login, property create, lease, maintenance, invoice flows. Rollback ready.
- **Stage 2 (50 users):** Add 30 tenants/agents. Enable finance pay-verify. Monitor arrears calc, payment idempotency.
- **Stage 3 (100 users):** Add service providers, landlords. Enable communication + Nova (MOCK fallback labeled).
- **Stage 4 (150–200):** Full pilot. Track adoption, retention, maintenance efficiency, rent collection, Nova usefulness, CSAT.

Each stage requires: health OK, typecheck/build/tests pass, tenant isolation 403 verified, audit logs present, backup branch exists.

## Pilot Gate Checklist
- [ ] `DATABASE_URL` staging ≠ production, `AUTH_SECRET` 32+ per env
- [ ] `GET /api/v1/health` 200 on staging & prod
- [ ] `npx prisma validate` + `migrate deploy` on target branch
- [ ] Tenant isolation: cross-tenant GET returns 403/404 (verify-neon script)
- [ ] RBAC: VIEWER cannot POST /properties (403), TENANT cannot manage invoices
- [ ] File MIME/size rejected (e.g., .exe as image → 400)
- [ ] Payment idempotency: duplicate key returns same payment id
- [ ] No secrets in git (`git log --all -p | grep AUTH_SECRET` empty)
- [ ] Backups: Neon branch exists, PITR enabled

## Current Pilot Status (2026-08-25)
- **Actual pilot users:** 0 (pilot not yet started — awaiting staging deploy)
- **Builds:** `next build` 55 routes PASS, `tsc --noEmit` PASS, `vitest` 70 passed
- **Health:** `/api/v1/health` returns `{"checks":{"database":"ok"}}` locally (when DB reachable)
- **Failures:** 0 pilot failures (no pilot traffic). Known build-time remaining risks in `docs/pilot/remaining-risks.md`
- **Reliability:** Local build stable; prod reliability not yet measured — do not claim ready

## Support Workflow
- **Onboarding:** `docs/pilot/onboarding.md` — org creation, role assignment, first property walkthrough.
- **Support:** `docs/pilot/support.md` — Slack/email triage, correlationId required, AuditLog lookup.
- **Incident:** `docs/runbooks/backup-dr.md` + `docs/hardening-report.md`
