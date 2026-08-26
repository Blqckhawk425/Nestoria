# Pilot Workflow Results — Controlled 20-User Pilot

## Business Workflow: Full Lifecycle

### Test Scenario: "No water in the apartment"

**Actor:** Tenant (Chi, Unit 1A)
**Org:** pilot-alpha

| Step | Action | Actor | Expected | Actual | Status |
|------|--------|-------|----------|--------|--------|
| 1 | Create property | PROPERTY_MANAGER | 201 Created | | |
| 2 | Create building | PROPERTY_MANAGER | 201 Created | | |
| 3 | Create unit | PROPERTY_MANAGER | 201 Created | | |
| 4 | Create person (landlord) | PROPERTY_MANAGER | 201 Created | | |
| 5 | Create person (tenant) | PROPERTY_MANAGER | 201 Created | | |
| 6 | Create lease | PROPERTY_MANAGER | 201 Created | | |
| 7 | Create invoice | ACCOUNTANT | 201 Created | | |
| 8 | Create payment | TENANT | 201 Created | | |
| 9 | Verify payment | ACCOUNTANT | 200 OK | | |
| 10 | Create maintenance request | TENANT | 201 Created | | |
| 11 | Add evidence | TENANT | 201 Created | | |
| 12 | Triaged status | PROPERTY_MANAGER | 200 OK | | |
| 13 | Assigned status | PROPERTY_MANAGER | 200 OK | | |
| 14 | Accepted status | SERVICE_PROVIDER | 200 OK | | |
| 15 | In progress status | MAINTENANCE | 200 OK | | |
| 16 | Completed status | MAINTENANCE | 200 OK | | |
| 17 | Tenant confirmed | TENANT | 200 OK | | |
| 18 | Closed | PROPERTY_MANAGER | 200 OK | | |
| 19 | Send message | TENANT | 201 Created | | |
| 20 | NOVA query | ANY | 200 OK | | |
| 21 | Verify audit log | OWNER | 200 OK | | |

## Tenant Isolation Test

| Step | Action | Actor | Expected | Actual | Status |
|------|--------|-------|----------|--------|--------|
| 1 | Create ORG_B user | ORGB_OWNER | 201 Created | | |
| 2 | ORGB user lists ORGA properties | ORGB_USER | 403/404 | | |
| 3 | ORGB user gets ORGA maintenance | ORGB_USER | 403/404 | | |
| 4 | ORGB user lists ORGA invoices | ORGB_USER | 403/404 | | |
| 5 | ORGA user lists ORGB properties | ORGA_USER | 403/404 | | |
| 6 | ORGA user gets ORGB maintenance | ORGA_USER | 403/404 | | |

## RBAC Test Matrix

| Role | Can Create Property | Can Create Invoice | Can Create Maintenance | Can View Finance | Can Manage Members |
|------|--------------------|--------------------|----------------------|-----------------|-------------------|
| OWNER | YES | YES | YES | YES | YES |
| COMPANY_EXECUTIVE | YES | YES | YES | YES | YES |
| PROPERTY_MANAGER | YES | NO | YES | NO | YES |
| ADMIN | NO | NO | NO | NO | YES |
| MANAGER | NO | NO | NO | NO | NO |
| AGENT | NO | NO | NO | NO | NO |
| LANDLORD | NO | NO | NO | YES (own) | NO |
| TENANT | NO | NO | YES (own) | NO | NO |
| SERVICE_PROVIDER | NO | NO | YES (assigned) | NO | NO |
| STAFF | NO | NO | NO | NO | NO |
| VIEWER | NO | NO | NO | NO | NO |
| ACCOUNTANT | NO | YES | NO | YES | NO |

## Maintenance Lifecycle Test

| Step | From | To | Valid Actor | Expected |
|------|------|----|-------------|----------|
| 1 | — | REPORTED | TENANT | VALID |
| 2 | REPORTED | TRIAGED | PROPERTY_MANAGER | VALID |
| 3 | TRIAGED | ASSIGNED | PROPERTY_MANAGER | VALID |
| 4 | ASSIGNED | ACCEPTED | SERVICE_PROVIDER | VALID |
| 5 | ACCEPTED | IN_PROGRESS | MAINTENANCE | VALID |
| 6 | IN_PROGRESS | COMPLETED | MAINTENANCE | VALID |
| 7 | COMPLETED | TENANT_CONFIRMED | TENANT | VALID |
| 8 | TENANT_CONFIRMED | CLOSED | PROPERTY_MANAGER | VALID |

### Invalid Transitions (must reject)

| From | To | Expected |
|------|----|----------|
| REPORTED | COMPLETED | REJECT |
| COMPLETED | REPORTED | REJECT |
| CLOSED | REPORTED | REJECT |
| ASSIGNED | CLOSED | REJECT |
