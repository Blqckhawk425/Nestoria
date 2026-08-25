# Onboarding — Controlled Pilot (20–50 users)

## Day 0: Organization Setup (Admin)
1. Register via `/register` — creates User + Organization (OWNER).
2. Verify email (field `emailVerifiedAt` — manual for pilot, automated later).
3. Invite members via `/organizations` → RBAC: assign `PROPERTY_MANAGER`, `AGENT`, `TENANT`, `LANDLORD`.
4. Confirm `GET /api/v1/organizations/[id]/members` lists correct roles.

## Day 1: First Property Walkthrough (PROPERTY_MANAGER)
1. Create property: `POST /properties {name, address}` — tenant-isolated.
2. Add unit: `POST /properties/:id/units {unitNumber}` — unique per property.
3. Add people: `POST /people {type: LANDLORD|TENANT}`.
4. Create lease: `POST /leases {propertyId, tenantId, startDate, endDate, rentAmount}`.

## Day 2: Maintenance & Finance (TENANT + MANAGER)
1. Tenant reports maintenance: `POST /maintenance {propertyId, title, description, category}`.
2. Add evidence: `POST /maintenance/:id/evidence {type: PHOTO, mimeType: image/jpeg, sizeBytes, storageKey}`.
3. Manager triages: `POST /maintenance/:id/status {toStatus: TRIAGED → ASSIGNED}`.
4. Create invoice: `POST /invoices {tenantId, leaseId, lines}`.
5. Initiate pay: `POST /payments {invoiceId, amount, idempotencyKey}` then `POST /payments/:id/verify`.

## Day 3: Communication & Nova
1. Create conversation: `POST /conversations {participantUserIds}` — only members.
2. Send message: `POST /conversations/:id/messages {body}` — participant check.
3. Nova: `POST /nova/chat {message: "outstanding rent summary"}` — uses real tools, MOCK label if no OPENAI key.

## Verification per User
- Each new user must pass: login 200, `GET /properties` only own org, `GET /maintenance` only own, `GET /invoices` only own.
- Log correlationId for any failure — check `AuditLog` + server logs.
