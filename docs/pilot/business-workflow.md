# Real Business Workflow — First Client Simulation (Phase 3, O6)

**Scenario:** `REAL ESTATE COMPANY (Organization)` → `PROPERTY` → `BUILDING` → `UNIT` → `LANDLORD` → `TENANT` → `LEASE` → `INVOICE` → `PAYMENT` → `RECEIPT` → `MAINTENANCE REQUEST` → `EVIDENCE` → `ASSIGNMENT` → `WORK` → `TENANT CONFIRMATION` → `CLOSURE` → `AUDIT`

**Steps (real DB, `quiet-shadow`):**
1. **Company:** `POST /organizations {name:"Oakmont Homes"}` → OWNER, audit `ORGANIZATION_CREATED`
2. **Property:** `POST /properties {name:"Oakmont Gardens", address:"1 Test St", city:"Lagos"}` → `PROPERTY_CREATED`
3. **Building:** `POST /properties/:id/buildings {name:"Block A", floors:3}`
4. **Unit:** `POST /properties/:id/units {unitNumber:"A101", rentAmount:500000}` → `@@unique`
5. **Landlord:** `POST /people {type:LANDLORD, firstName:"Jane", lastName:"Doe"}`
6. **Tenant:** `POST /people {type:TENANT, firstName:"John", lastName:"Doe"}`
7. **Lease:** `POST /leases {propertyId, unitId, tenantId, landlordId, startDate, endDate, rentAmount:500000}` → unit `OCCUPIED`
8. **Invoice:** `POST /invoices {tenantId, leaseId, dueDate, lines:[{description:"Monthly Rent", quantity:1, unitPrice:500000}]}` → SENT, `INVOICE_CREATED`
9. **Payment:** `POST /payments {invoiceId, amount:500000, idempotencyKey:"oak-001"}` → PENDING, `PAYMENT_INITIATED`
10. **Verification:** `POST /payments/:id/verify` → VERIFIED, invoice PAID, receipt `RCP-...`, `PAYMENT_VERIFIED`
11. **Maintenance:** `POST /maintenance {propertyId, unitId, tenantId, title:"Leaking pipe", description:"Kitchen...", category:PLUMBING}` → REPORTED
12. **Evidence:** `POST /maintenance/:id/evidence {type:PHOTO, fileName:"leak.jpg", mimeType:image/jpeg, sizeBytes:800000, storageKey:"nestora/<org>/maintenance/<id>/leak.jpg"}` → `MAINTENANCE_EVIDENCE_ADDED`
13. **Assignment:** `POST /maintenance/:id/status {toStatus:TRIAGED}` → `ASSIGNED` with `assignedToId:SERVICE_PROVIDER`
14. **Work:** `ACCEPTED→IN_PROGRESS→COMPLETED` each `POST /status`
15. **Tenant Confirmation:** `POST /status {toStatus:TENANT_CONFIRMED}` (TENANT role)
16. **Closure:** `POST /status {toStatus:CLOSED}` → `MAINTENANCE_STATUS_CHANGED` history
17. **Audit:** `SELECT * FROM AuditLog WHERE organizationId=?` shows 17 actions with `correlationId`, no `password/token`.

**Consistency:** Every metric `stats` (`/maintenance?stats=true`, `/invoices?arrears=true`) comes from `COUNT`/`SUM` over real tables, not `₦48.5M+` fake. No fake dashboard numbers.

**Isolation:** All steps `where {organizationId}` from `session→membership`; cross-tenant `GET` returns 404.
