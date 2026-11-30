# NESTORA MASTER BLUEPRINT
## Codenza Property Operations Platform
### 24-Month Production-Grade Build Program

> CODE WITH PURPOSE. BUILD WITH EXCELLENCE.

## 0. Executive Directive

Nestora is a multi-tenant SaaS property operations platform built by Codenza.

Nestora is **not** a property-listing website. Its purpose is to give real estate companies, property managers, landlords, agents, tenants, and service providers one secure operational system for managing the complete property relationship.

Core relationship:

**Organization -> Property -> Building -> Unit -> Landlord -> Tenant -> Lease -> Invoice -> Payment -> Maintenance -> Communication -> Documents -> Analytics -> Nova**

The initial commercial objective is a controlled production pilot of approximately **200 real participants**, with an identified first client waiting to operate the system.

The product must therefore be built as a real product, not a visual prototype.

### Non-negotiable principles

1. Security before convenience.
2. Real data before fake metrics.
3. Server-side authorization before UI hiding.
4. Tenant isolation at every data-access boundary.
5. Auditability for important actions.
6. Incremental implementation.
7. No destructive migrations without explicit approval.
8. No secrets in source control.
9. No invented AI capabilities.
10. No dead navigation.
11. No endless loading states.
12. No claiming production readiness without evidence.
13. Preserve working functionality unless there is a documented reason to change it.
14. Every phase must leave the repository buildable and testable.
15. Do not build future features merely because they look impressive.

---

# 1. Product Vision

Nestora should make property operations feel effortless.

Many property businesses operate through disconnected spreadsheets, paper records, phone calls, WhatsApp conversations, email, PDFs, manual invoices, manual rent tracking, physical maintenance reporting, and separate accounting tools.

Nestora brings the operational relationship into one controlled system.

### Core promise

> **Run your property business from one intelligent system.**

---

# 2. Primary Users

Nestora initially supports:

- **PLATFORM_ADMIN** - Codenza platform administration
- **COMPANY_EXECUTIVE** - CEO/director/owner
- **PROPERTY_MANAGER** - portfolio operations
- **AGENT** - assigned property and tenant operations
- **LANDLORD** - authorized property and financial information
- **TENANT** - tenancy, rent, maintenance, documents and communication
- **SERVICE_PROVIDER** - authorized maintenance/service assignments

Roles must be permission-based, not scattered frontend conditionals.

---

# 3. Multi-Tenant Model

An organization is a tenant boundary.

Company A must never access Company B's private records.

### Critical rule

Never trust an organization ID supplied by the browser as authorization proof.

Tenant context must be derived from:

**authenticated session -> authorized membership -> server-side scope**

Every organization-owned database query must apply tenant scope.

---

# 4. Security Philosophy

Security is a product feature, not a final phase.

Required areas include:

- secure authentication
- opaque server-side sessions
- secure cookies
- CSRF protection appropriate to the authentication model
- RBAC and permission checks
- tenant isolation
- IDOR prevention
- server-side validation
- file validation and upload authorization
- rate limiting
- audit logging
- safe error handling
- secret management
- dependency monitoring
- security headers
- abuse protection
- secure password hashing
- session expiration/revocation
- least privilege
- authorization tests
- cross-tenant tests

Never expose password hashes, session tokens, API secrets, private tenant data, internal stack traces, private financial records, or unauthorized documents/evidence.

---

# 5. Core Domain Model

The exact schema must be designed after repository/domain analysis. The architecture should support:

```text
User
Session
Organization
OrganizationMember
Role
Permission

Property
Building
Unit

Landlord
Tenant
Agent
ServiceProvider

Lease
LeaseDocument

Invoice
InvoiceLine
Payment
Receipt
Expense

MaintenanceRequest
MaintenanceEvidence
MaintenanceAssignment
MaintenanceStatusHistory

Conversation
Message
Notification

FileAsset
Document
Inspection
InspectionFinding

AuditLog

AIConversation
AIToolInvocation
AIUsageRecord
```

Do not blindly create every model on day one. Add models according to the phase that needs them.

---

# 6. Property Digital Model

A property must have a meaningful operational identity.

```text
Property
 ├── Building
 │    ├── Floor
 │    │    ├── Unit
 │    │    └── Unit
 │    └── Unit
 │
 ├── Ownership
 ├── Tenancy
 ├── Maintenance
 ├── Financial records
 ├── Documents
 └── History
```

The architecture should eventually support smart meters, utilities, access control, sensors, and building systems. These are future integrations, not MVP requirements.

---

# 7. Tenant Experience

Primary navigation:

- Home
- Rent
- Maintenance
- Documents
- Messages
- Notifications
- Profile
- Nova

### Tenant maintenance workflow

Tenant may attach photo, video, voice recording, and description.

Lifecycle:

```text
REPORTED
   ->
TRIAGED
   ->
ASSIGNED
   ->
ACCEPTED
   ->
IN_PROGRESS
   ->
COMPLETED
   ->
TENANT_CONFIRMED
   ->
CLOSED
```

Important transitions must be permission-controlled and audited.

---

# 8. Company Operations

Company executives and property managers require an operational center.

Possible metrics:

- occupied units
- vacant units
- rent due
- rent collected
- overdue rent
- open maintenance
- overdue maintenance
- leases expiring
- pending tasks
- property performance

All metrics must come from authorized database data.

If there is no data, show 0, an empty state, or insufficient data. Never fabricate numbers.

---

# 9. Landlord Experience

Landlord dashboard:

- My Properties
- Occupancy
- Rent
- Arrears
- Expenses
- Maintenance
- Tenants
- Documents
- Statements
- Notifications
- Nova

Landlords must only see authorized properties and records.

---

# 10. Agent Experience

Agent dashboard should answer:

> **What do I need to do today?**

Show:

- assigned properties
- assigned tenants
- open maintenance
- inspections
- lease tasks
- communications
- overdue tasks
- upcoming appointments

Do not overload agents with executive analytics.

---

# 11. Executive Experience

Executive dashboard should answer:

- WHAT IS HAPPENING?
- WHAT NEEDS ATTENTION?
- WHERE IS MONEY BEING LOST?
- WHICH PROPERTIES ARE PERFORMING?
- WHERE ARE OPERATIONS SLOW?
- WHAT IS GETTING WORSE?
- WHAT IS IMPROVING?

Executive analytics must be authorization-aware and distinguish current operational data, historical analytics, calculated metrics, and forecasts if forecasts are actually implemented.

---

# 12. Finance

MVP finance should support:

- rent schedules
- invoices
- invoice lines
- payment status
- receipts
- arrears
- landlord statements
- basic expenses

Payment providers must be abstracted:

```text
Nestora Payment Service
       |
       +-- Provider A
       +-- Provider B
       +-- Provider C
```

Use server-side payment verification and idempotency. Financial mutations must be auditable.

---

# 13. Communication

Nestora should provide controlled communication:

- tenant <-> agent
- tenant <-> property manager
- landlord <-> company
- service provider <-> assigned manager

Future channels may include email, WhatsApp, and push notifications.

**Nestora remains the system of record.** WhatsApp is a communication channel, not the source of truth.

---

# 14. Documents

Documents may include:

- lease agreements
- invoices
- receipts
- inspection reports
- property documents
- maintenance evidence

Every file must have ownership, tenant scope, MIME validation, size validation, storage metadata, access control, and auditability.

Never expose unrestricted private storage URLs when controlled access is required.

---

# 15. Nova - Nestora AI

Nova is the intelligent assistant inside Nestora.

Nova is **not** a decorative chatbot.

Architecture:

```text
Nova
 |
 +-- Identity / Role
 |
 +-- Context Builder
 |
 +-- Authorization Filter
 |
 +-- Tool Registry
 |
 +-- Domain Services
 |
 +-- AI Provider
 |
 +-- Response Formatter
 |
 +-- Audit / AI Usage
```

Possible tools:

```text
getPropertySummary()
getUnitSummary()
getTenantSummary()
getOutstandingRent()
getLeaseExpirations()
getMaintenanceSummary()
getMaintenanceDetails()
getPropertyPerformance()
getPortfolioSummary()
getTaskSummary()
getDocumentMetadata()
```

Every tool must enforce authorization independently.

Nova must never bypass tenant boundaries.

---

# 16. Nova Action Safety

For consequential mutations:

```text
User request
    ->
Authorization
    ->
Action preview
    ->
User confirmation
    ->
Server execution
    ->
Audit record
```

Nova must not execute sensitive bulk financial, communication, or administrative actions merely because a user asked conversationally.

---

# 17. Nova Voice + Character

After the intelligence architecture works, Nova may have:

- text interaction
- voice input
- speech output
- animated 3D character
- listening state
- thinking state
- speaking state
- alert state
- reduced-motion behavior

Do not let visual AI work delay core business workflows.

---

# 18. Design System

Nestora should feel:

- premium
- trustworthy
- modern
- calm
- operational
- intelligent
- simple

Support:

- light mode
- dark mode
- responsive design
- accessibility
- keyboard navigation
- visible focus states
- reduced motion
- sufficient contrast

Avoid generic SaaS-template design.

---

# 19. Performance

Never load the entire portfolio into the browser.

Use pagination, server-side filtering/sorting, indexes, caching where justified, background jobs, optimized queries, lazy loading, image transformations, and efficient tables.

Avoid N+1 queries.

---

# 20. Observability

Production systems require:

- structured logging
- request IDs/correlation IDs
- error monitoring
- health endpoints
- database health
- background job monitoring
- performance metrics
- audit trails

Never expose internal errors to users.

---

# 21. Testing Standard

Every major feature needs:

- unit tests
- integration tests
- authorization tests
- tenant isolation tests
- end-to-end tests for critical workflows
- security regression tests
- lint
- typecheck
- build
- database validation/migration checks

---

# 22. 24-Month Roadmap

## PHASE 0 - MONTH 1
### Product + Architecture Audit

No large feature implementation.

Inspect repository, framework, authentication, database, migrations, API, integrations, deployment, environment variables, UI, and data.

Produce:

- architecture map
- domain map
- security threat summary
- migration plan
- MVP scope
- technical risks

Make no destructive edits.

---

## PHASE 1 - MONTH 2
### Foundation

Establish:

- application architecture
- database foundation
- authentication
- session management
- organizations
- memberships
- RBAC
- tenant context
- audit foundation
- validation
- error handling

Security tests are mandatory.

---

## PHASE 2 - MONTH 3
### Design System + Application Shell

Build:

- routing
- navigation
- responsive shell
- role-aware layouts
- dark/light mode
- reusable components
- accessibility foundation
- loading/error/empty states

No fake operational metrics.

---

## PHASE 3 - MONTHS 4-6
### Property + People + Lease Engine

Month 4:
- properties
- buildings
- units

Month 5:
- landlords
- tenants
- agents
- service providers
- relationships

Month 6:
- leases
- lease lifecycle
- documents
- tenant onboarding

Definition of done: a company can create and manage a real property portfolio and tenancy relationships.

---

## PHASE 4 - MONTHS 7-9
### Tenant + Maintenance Operations

Month 7:
- tenant dashboard
- property view
- rent view
- documents

Month 8:
- maintenance reporting
- evidence upload
- assignment
- status workflow

Month 9:
- operations dashboard
- tasks
- notifications
- maintenance analytics

Definition of done: a tenant can report a real problem and the company can manage it end-to-end.

---

## PHASE 5 - MONTHS 10-12
### Finance + Pilot MVP

Month 10:
- rent schedules
- invoices
- receipts

Month 11:
- payment provider abstraction
- payment integration
- idempotency
- payment verification

Month 12:
- landlord financial dashboard
- company financial dashboard
- arrears
- statements

Pilot gate:
Start with 20-50 users and measure actual usage and failures.

---

## PHASE 6 - MONTHS 13-15
### Communication

Month 13:
- in-app conversations
- message permissions
- conversation history

Month 14:
- email notifications
- notification preferences
- templates

Month 15:
- WhatsApp integration architecture
- controlled implementation
- message/event synchronization

Nestora remains the system of record.

---

## PHASE 7 - MONTHS 16-18
### Nova Intelligence

Month 16:
- Nova service
- context builder
- authorization
- tool registry
- AI provider abstraction

Month 17:
- property intelligence
- tenant intelligence
- maintenance intelligence
- finance intelligence

Month 18:
- voice
- speech output
- animated character
- action confirmation
- AI audit records

No fabricated AI responses.

---

## PHASE 8 - MONTHS 19-21
### Enterprise Hardening

Month 19:
- security review
- tenant isolation testing
- RBAC review
- IDOR testing
- file security
- session security
- rate limiting

Month 20:
- performance
- caching
- indexes
- queues
- background jobs

Month 21:
- backups
- disaster recovery
- monitoring
- incident response
- deployment hardening

---

## PHASE 9 - MONTHS 22-24
### 200-User Production Pilot

Month 22:
Target 50-100 real users.

Month 23:
Target 100-200 real users.

Month 24:
Target approximately 200 participants.

Evaluate:

- adoption
- retention
- maintenance efficiency
- rent collection
- communication usage
- reliability
- Nova usefulness
- customer satisfaction

Then decide commercial scaling.

---

# 23. Pilot Definition

The first client is a real customer, not a test account.

Before onboarding:

- verify database backups
- verify tenant isolation
- verify authentication
- verify role permissions
- verify file security
- verify audit logging
- verify monitoring
- verify rollback procedures
- verify incident response
- verify data migration
- verify support process

Scale:

**20 -> 50 -> 100 -> 150 -> 200**

Use feature flags where appropriate.

---

# 24. Definition of Done

Nestora is not complete because the UI looks beautiful or Nova talks.

It is complete when:

### Tenant
Can log in, view authorized property/rent information, report maintenance, upload evidence, communicate, access documents, and receive notifications.

### Agent
Can see assigned work, manage authorized tenants, process maintenance, and communicate.

### Landlord
Can see authorized properties, rent, arrears, maintenance, statements, and documents.

### Property company
Can manage properties, people, leases, maintenance, invoices, payments, and analytics.

### Executive
Can see authorized portfolio intelligence.

### Nova
Can answer authorized questions using real data.

### Security
Cross-tenant access is prevented. Unauthorized actions are rejected. Important mutations are audited. Files are protected. Sessions are secure.

### Production
Build succeeds, monitoring exists, backups exist, errors are handled, and the system survives real usage.

---

# 25. Master Prompt for the AI Coding Assistant

## NESTORA CODENZA MASTER ENGINEERING PROMPT

You are the lead product engineer, senior software architect, security engineer, database architect, UX engineer, QA engineer, and AI systems engineer responsible for building Nestora.

Your task is to transform the repository into a production-grade multi-tenant property operations platform.

### Non-negotiable rules

DO NOT build a property listing website.

DO NOT build a fake dashboard.

DO NOT invent metrics.

DO NOT hard-code production behavior.

DO NOT bypass authorization.

DO NOT trust organization IDs supplied by the browser.

DO NOT expose cross-tenant data.

DO NOT commit secrets.

DO NOT perform destructive database resets.

DO NOT silently change architecture.

DO NOT remove working functionality without documenting why.

DO NOT claim production readiness without testing.

DO NOT implement future roadmap features ahead of the current phase.

Work incrementally.

Before changing architecture, inspect the existing repository.

Preserve working behavior wherever practical.

Security is mandatory in every phase.

### Phase execution rule

Implement only the phase explicitly authorized by the user.

At the start:

1. Inspect repository.
2. Inspect current architecture.
3. Identify dependencies.
4. Identify database state.
5. Identify migrations.
6. Identify current authentication.
7. Identify current authorization.
8. Identify current data.
9. Identify security risks.
10. Identify existing tests.

Then create a short implementation plan.

Do not begin unrelated phases.

### Change control

Before modifying files, explain:

- what will change
- why it must change
- files likely affected
- database implications
- API implications
- security implications
- rollback considerations

For migrations:

Never reset production databases.
Never delete unknown tables.
Never modify already-applied migrations.
Use forward-only migrations.

If migration drift exists, STOP and report it before destructive action.

### Security gate

For every feature ask:

1. Who can access this?
2. Which organization owns the data?
3. What role is required?
4. What permission is required?
5. Can an attacker alter an ID and access another tenant?
6. Is the action auditable?
7. Can the request be replayed?
8. Does it require CSRF protection?
9. Does it require rate limiting?
10. Could sensitive information leak through errors/logs?

If unclear, do not implement the feature as production-ready.

### Data reality rule

Every operational metric must originate from the database.

No fake users, tenants, properties, revenue, rent, maintenance statistics, performance statistics, or AI predictions.

If insufficient data exists, show an empty state or clearly state insufficient data.

### AI rule

Nova must never pretend to know something it cannot access.

Nova must never bypass authorization.

Nova must never fabricate database facts.

Nova must never execute sensitive mutations without appropriate authorization and confirmation.

AI providers must be abstracted.

If no AI provider is configured, use an explicitly labeled deterministic fallback only where appropriate.

### Testing rule

At the end of every phase run appropriate:

- lint
- typecheck
- build
- unit tests
- integration tests
- authorization tests
- tenant isolation tests
- migration validation

Do not continue after a failing gate unless the failure is explicitly documented and the user authorizes continuation.

### Phase report

At the end of every phase provide:

WHAT CHANGED

FILES CHANGED

DATABASE CHANGES

MIGRATIONS

API CHANGES

SECURITY IMPACT

TESTS RUN

TEST RESULTS

KNOWN LIMITATIONS

REMAINING RISKS

RECOMMENDED NEXT PHASE

Never say production-ready unless the evidence supports it.

---

# 26. Phase Prompts

## PHASE 0 PROMPT

Perform the Nestora repository, architecture, database, security, and product audit described in the Master Blueprint. Make no code changes. Identify the actual state of the system, real versus mock functionality, database state, migration state, authentication, authorization, tenant isolation, integrations, deployment assumptions, and security risks. Produce an architecture map and a Phase 0 assessment. Stop and wait for approval.

## PHASE 1 PROMPT

Implement only the Nestora technical foundation. Establish secure authentication, sessions, organizations, memberships, roles, permissions, tenant context, validation, audit foundations, and secure API boundaries. Do not implement property workflows yet. Preserve existing functionality. Add security and tenant-isolation tests. Run the full phase gate and stop.

## PHASE 2 PROMPT

Implement only the Nestora application shell and design-system foundation. Establish routing, role-aware navigation, responsive layouts, dark/light mode, reusable components, accessibility foundations, and application structure. Do not implement later business domains. Do not use fake operational metrics. Run the phase gate and stop.

## PHASE 3 PROMPT

Implement only the property, building, unit, people, relationship, and lease domains. Build real database-backed workflows for organizations to manage properties, landlords, tenants, agents, service providers, units, and leases. Enforce tenant isolation and role permissions at the server boundary. Add audit records and tests. Run the phase gate and stop.

## PHASE 4 PROMPT

Implement only the tenant experience and maintenance operations. A tenant must be able to report a real maintenance issue with authorized photo/video/voice evidence. The organization must be able to triage, assign, manage, resolve, and close the request. Build the maintenance lifecycle, evidence authorization, notifications, audit trail, and operational dashboard. No fake metrics. Test the complete workflow end-to-end. Stop after the phase gate.

## PHASE 5 PROMPT

Implement only finance and pilot MVP functionality. Build rent schedules, invoices, invoice lines, receipts, arrears, landlord statements, and payment integration behind a provider abstraction. Implement server-side payment verification and idempotency. Ensure financial records are tenant-scoped and auditable. Prepare the application for a controlled 20-50 user pilot. Run the full phase gate and stop.

## PHASE 6 PROMPT

Implement only Nestora communication. Build authorized in-app conversations, message history, notification preferences, email notifications, and the architecture required for WhatsApp integration. Nestora must remain the system of record. Do not duplicate business state across communication channels. Audit important communication actions and protect private conversations. Run the phase gate and stop.

## PHASE 7 PROMPT

Implement only Nova intelligence. Build the Nova service architecture, context builder, authorization filter, tool registry, domain intelligence tools, AI provider abstraction, response handling, AI usage records, and safe mutation confirmation flow. Nova must use real authorized Nestora data and never fabricate facts. After the intelligence layer is stable, implement voice interaction and the animated character without coupling the core intelligence to the visual layer. Run extensive authorization tests. Stop after the phase gate.

## PHASE 8 PROMPT

Implement only enterprise hardening. Perform a comprehensive security, tenant-isolation, RBAC, IDOR, file-security, session-security, rate-limit, dependency, performance, backup, monitoring, logging, and disaster-recovery review. Add regression tests for discovered vulnerabilities. Optimize database queries and background processing where justified. Do not add unrelated product features. Run the full production hardening gate and stop.

## PHASE 9 PROMPT

Prepare Nestora for the 200-user production pilot. Do not redesign the product unnecessarily. Configure staging and production environments, monitoring, backups, operational documentation, onboarding, support workflows, deployment validation, security checks, performance testing, and acceptance testing. Run controlled pilot tests with increasing user groups. Document actual usage, failures, reliability, and remaining risks. Do not claim production readiness without evidence.

---

# 27. Final Principle

Nestora should become a product that a real property company can trust with:

**their people, properties, money, documents, communication, and operational history.**

The objective is not to build everything.

The objective is:

> **Build the right things correctly.**

---

## CODENZA

### CODE WITH PURPOSE.
### BUILD WITH EXCELLENCE.

**Nestora - Property operations, intelligently connected.**
