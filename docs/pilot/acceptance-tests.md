# Acceptance Tests — Phase 9 Pilot (Real DB)

## Tenant Happy Path (PROPERTY_MANAGER → TENANT)
1. Register org + login → 201 + httpOnly cookie
2. POST /properties → 201, GET /properties only own
3. POST /people type TENANT → 201
4. POST /leases → 201, unit OCCUPIED
5. POST /maintenance (TENANT) → REPORTED, POST evidence PHOTO image/jpeg 1MB → 201, POST status TRIAGED (MANAGER) → 200
6. POST /invoices → 201, GET /invoices?arrears true (if dueDate past)
7. POST /payments {idempotencyKey} → PENDING, POST /payments/:id/verify → VERIFIED, invoice PAID + receipt created, second verify idempotent VERIFIED
8. POST /conversations → 201, POST /messages → 201, non-participant GET → 403
9. POST /nova/chat "portfolio summary" → 200 with toolOutputs + MOCK label

## Cross-Tenant Must Fail
- UserB (org-b) GET /properties/:id (org-a) → 404
- UserB GET /conversations/:id (org-a) → 403
- Tenant POST /properties → 403

## Finance Idempotency
- POST /payments same idempotencyKey twice → same payment.id both times, second verify still VERIFIED, invoice not double-credited.

Run via `scripts/verify-neon-core.cjs` + new `scripts/pilot-acceptance.cjs` (Phase 9).
