# Pilot User Roles — Nestora RBAC (existing 12 roles, no second model)

**Source of truth:** `src/server/authorization/organization-access.ts:14` `rolePermissions` + `schema.prisma:11` `OrganizationRole`.

| WHO | CAN SEE WHAT | CAN CREATE WHAT | CAN EDIT WHAT | CAN APPROVE WHAT | CAN PAY | CAN MANAGE TENANTS | CAN MANAGE PROPERTY | CAN USE NOVA |
|---|---|---|---|---|---|---|---|---|
| **PLATFORM_ADMIN** | all orgs (wildcard) | — | — | — | — | — | — | yes (all tools) |
| **OWNER / COMPANY_EXECUTIVE** | own org all | properties, people, leases, maintenance, invoices | all | all | yes (init+verify) | yes | yes | yes |
| **ADMIN** | own org all | same as OWNER | same | same | yes | yes | yes | yes |
| **PROPERTY_MANAGER** | own org properties/leases/maintenance/finance | properties, leases, maintenance | same | maintenance TRIAGED/ASSIGNED | yes | yes | yes | yes |
| **MANAGER** | `members:read` + `property:read` | — | — | — | — | view | read | limited (property/tenant/rent tools) |
| **AGENT** | `property:read, tenant:read` | — | maintenance:update | — | — | read | read | yes (property/tenant) |
| **ACCOUNTANT** *(maps to ADMIN/PROPERTY_MANAGER finance perms, no new enum)* | finance `SENT/PAID` | invoices | — | — | verify | — | — | finance tools |
| **LANDLORD** | `property:read:own, finance:read:own` | — | own notes | — | — | own | own | own property tools |
| **TENANT** | `property:read:own, lease:read:own` | `maintenance:create:own` evidence | own maintenance | TENANT_CONFIRMED | — | — | — | own data tools |
| **SERVICE_PROVIDER** | `maintenance:read:assigned` | — | assigned `IN_PROGRESS` | — | — | — | — | assigned maintenance |
| **VIEWER** | `property:read` | — | — | — | — | — | — | read-only tools |
| **STAFF** | `property:read, maintenance:read` | — | — | — | — | — | — | no |

**Rules:** Organization context derives `session→user→membership` (`resolveTenantContext`), never `X-Organization-Id` alone. Cross-tenant `403/404` per `verify-neon-isolation`. All mutations audit `AuditLog` with `correlationId`.
