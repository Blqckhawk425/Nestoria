# Deployment Validation Checklist — Phase 9

## Staging Deploy
- [ ] `.env.staging` has `DATABASE_URL` staging branch, `AUTH_SECRET` staging 32+, `APP_URL` staging
- [ ] `npx prisma validate` PASS
- [ ] `npx prisma migrate deploy` on staging (never `migrate reset`)
- [ ] `GET /api/v1/health` → 200 `{"checks":{"database":"ok"}}`
- [ ] Tenant isolation: UserA (org-a) `GET /properties` does NOT see org-b (403 via verify script)
- [ ] RBAC: `TENANT` POST /properties → 403, `PROPERTY_MANAGER` can
- [ ] No secrets in image: `grep -r AUTH_SECRET` in build output empty

## Production Deploy (after staging 20-user OK)
- [ ] `.env.production` distinct DB + secret
- [ ] Same checks as staging
- [ ] Backup: Neon branch `pre-pilot-prod-<date>` created
- [ ] Monitoring: logger correlationId visible, health polled externally
- [ ] Pilot phase flag: `PILOT_CURRENT_PHASE=20-users` then ramp 50→100→200 with re-checks
