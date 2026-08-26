# Acceptance Tests — Phase 3 Controlled Staging (A-Z, real DB, no demo data)

**Precondition:** `quiet-shadow` 7/7, `AUTH_SECRET` per env 32+, `GET /api/v1/health` 200.

| # | Test | Precondition | Action | Expected | Security | Severity |
|---|---|---|---|---|---|---|
| A | Registration | No session | `POST /auth/register {email, password 12+, firstName, lastName}` | 201 + `__Host-nestora_session` | `argon2id` hash, audit `USER_REGISTERED` | P0 |
| B | Login | Registered | `POST /auth/login {email,password}` | 200 cookie | `verifyPassword` | P0 |
| C | Logout | Logged in | `POST /auth/logout` | 200 + `maxAge 0`, `revokedAt` set | httpOnly cleared | P0 |
| D | Session expiry | Session 7d | Wait or set `expiresAt` past | `GET /auth/me` 401 | `expiresAt>now` check | P1 |
| E | Organization membership | UserA in orgA | `GET /properties` with `X-Organization-Id: orgA` | 200 own only | `session→membership` | P0 |
| F | Property creation | Manager in org | `POST /properties {name,address}` | 201 + `PROPERTY_CREATED` audit | `property:manage` | P1 |
| G | Building creation | Property exists | `POST /properties/:id/buildings {name}` | 201 | org check | P2 |
| H | Unit creation | Property exists | `POST /properties/:id/units {unitNumber}` | 201 unique per property | `@@unique` | P1 |
| I | Tenant creation | Manager | `POST /people {type:TENANT, firstName,lastName}` | 201 | tenant isolation | P1 |
| J | Landlord creation | Manager | `POST /people {type:LANDLORD}` | 201 | — | P2 |
| K | Lease creation | Property+Tenant+Unit | `POST /leases {propertyId, tenantId, startDate, endDate, rentAmount}` + unit `OCCUPIED` | 201 | org check | P1 |
| L | Maintenance request | Tenant | `POST /maintenance {propertyId,title,description}` | REPORTED 201 | tenant `maintenance:create:own` | P1 |
| M | Evidence submission | Maintenance exists | `POST /maintenance/:id/evidence {type:PHOTO, mime:image/jpeg, size<=10MB, storageKey}` | 201 else 400 MIME/size | allowlist, tenant `storageKey` private | P1 |
| N | Assignment | `TRIAGED` | `POST /maintenance/:id/status {toStatus:ASSIGNED, assignedToId:SERVICE_PROVIDER}` | 200 | `TRIAGED→ASSIGNED` only | P1 |
| O | Work-order progression | Assigned | `ASSIGNED→ACCEPTED→IN_PROGRESS→COMPLETED→TENANT_CONFIRMED→CLOSED` each `POST /status` | 200 per step, history audited | invalid jump 400 | P1 |
| P | Invoice creation | Lease+Tenant | `POST /invoices {tenantId, leaseId, lines:[{description, quantity, unitPrice}]}` | 201 SENT, `INVOICE_CREATED` | org check | P1 |
| Q | Payment creation | Invoice SENT | `POST /payments {invoiceId, amount, idempotencyKey}` | PENDING 201, duplicate key same id | `@@unique org+key` | P0 |
| R | Payment verification | Payment PENDING | `POST /payments/:id/verify` | VERIFIED, invoice PAID + receipt `RCP-` | server `provider.verify` only | P0 |
| S | Receipt | Payment VERIFIED | `GET /invoices/:id` shows `amountPaid` + `receipt` | receipt `@@unique invoiceId` | — | P2 |
| T | Tenant communication | `POST /conversations {participantUserIds}` | 201 participants must be members | tenant isolation | P1 |
| U | Notifications | Message sent | `GET /notifications` only own `userId` | isRead filter | userId scoped | P2 |
| V | Nova | Auth user | `POST /nova/chat {message:"portfolio summary"}` | 200 `toolOutputs` + `MOCK` label if no key, `insufficientData` when 0 | `ensureMember`, no cross-tenant | P1 |
| W | Audit logging | Any mutation | Check `AuditLog` has `actorId, orgId, action, resourceId, correlationId` | no `password/token` | P0 |
| X | Unauthorized access | VIEWER tries `POST /properties` | 403 `AUTHORIZATION_DENIED` | least-privilege | P0 |
| Y | Cross-tenant | UserB orgB `GET /properties/:id` orgA | 404 (hide) or 403 per contract | `where {organizationId}` | P0 |
| Z | Account/session security | Revoked session `GET /auth/me` | 401, malformed 401, missing 401 | `revokedAt`/`jwtVerify` | P0 |

**All tests use `quiet-shadow` controlled `nestora-verify-*` temp orgs, cleaned FK-order, no prod data wiped. See `scripts/verify-neon-isolation.cjs` for automated X,Y.**
