# Acceptance Tests — Pilot (Phase 1 Security Closure)

## AUTH
- registration 201, login 200 sets `__Host-nestora_session` httpOnly, logout clears, session restoration via `GET /api/v1/auth/me` 200, expired session 401.

## ORGANIZATION
- isolation: `GET /properties` only own org, `X-Organization-Id: evil` → 403 via membership, verify via `scripts/verify-neon-isolation.cjs`.

## PROPERTY
- `POST /properties {name,address}` 201, `GET /properties/:id` 200 own, `GET` cross-tenant 404, `POST /properties/:id/units` unique per property.

## TENANT
- `POST /people {type:TENANT}` 201, assign via lease, `TENANT` role cannot `POST /properties` (403).

## LEASE
- `POST /leases {propertyId, tenantId, startDate, endDate, rentAmount}` 201, `GET /leases` own only.

## MAINTENANCE
- tenant `POST /maintenance` REPORTED 201, `POST /maintenance/:id/evidence {type:PHOTO, mimeType:image/jpeg, sizeBytes<=10MB}` 201, invalid MIME 400, manager `POST /maintenance/:id/status {toStatus:TRIAGED}` 200, invalid jump 400, history audited.

## FINANCE
- `POST /invoices {tenantId, lines}` 201, `POST /payments {idempotencyKey}` PENDING 201, duplicate key same id, `POST /payments/:id/verify` VERIFIED, second verify idempotent, invoice PAID + receipt.

## COMMUNICATION
- `POST /conversations {participantUserIds}` 201, `POST /conversations/:id/messages` 201, non-participant `GET` 403, `GET /notifications` only own userId.

## NOVA
- `POST /nova/chat {message:"portfolio summary"}` 200 with `toolOutputs` + `provider MOCK` label, cross-tenant `conversationId` reuse 404, insufficient data returns `insufficientData` not fake, `POST /nova/confirm` PENDING→CONFIRMED flow.

## SECURITY
- CSRF: cross-site POST with Lax blocked, missing session 401, revoked 401, malformed 401.
- IDOR: all `where {organizationId}` verified `scripts/verify-neon-isolation.cjs` 403/404.
- RBAC: `VIEWER` cannot mutate finance 403, `ACCOUNTANT` (if mapped to STAFF) cannot maintenance admin unless `maintenance:manage`, `LANDLORD` cannot other landlord's invoices 403.
- Session revocation, tenant isolation live.
