# Support Workflow — Pilot

## Contact
- Pilot lead: engineering on-call (rotate). All reports require `x-correlation-id` header value from failed request.

## Triage
1. Reproduce with same `organizationId` + `userId` — never use cross-tenant ID.
2. Check `AuditLog` for action, `AIUsageRecord` for Nova, `Payment` idempotencyKey for finance.
3. Check health: `GET /api/v1/health` — if DB error, check Neon.

## Escalation
- Data isolation suspected → freeze writes, branch DB, run `scripts/verify-neon-core.cjs` tenant test.
- Auth bypass suspected → rotate `AUTH_SECRET`, revoke sessions (`Session.revokedAt`).

## SLAs (pilot 20–50)
- P1 (data leak): < 1h ack, branch + fix.
- P2 (blocked workflow): < 4h.
- P3 (cosmetic): next release.

## Feature Flags
- `PILOT_MAX_USERS` env caps invites; `PILOT_CURRENT_PHASE` gates ramp. Do not exceed without security check.
