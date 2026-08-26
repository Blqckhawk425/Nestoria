# Pilot Incidents — Controlled 20-User Pilot

## Incident Log

Track every issue discovered during the pilot.

### Template

```
INC-XXX:
  Date:
  Reported by:
  Severity: P0 / P1 / P2 / P3 / P4
  Category: [BUG | SECURITY | USABILITY | PERFORMANCE | DATA | INFRA]
  Description:
  Steps to reproduce:
  Expected behavior:
  Actual behavior:
  Affected users:
  Affected organizations:
  Root cause:
  Resolution:
  Status: OPEN / INVESTIGATING / FIXED / WONTFIX / DUPLICATE
  Fix commit:
```

### P0 Stop Conditions

STOP PHASE 4 immediately if any P0 is discovered:
- Cross-tenant data access
- Unauthorized mutation
- Authentication bypass
- Data-integrity failure
- Destructive migration requirement
- Secret exposure

### Existing Known Issues

| ID | Severity | Description | Status |
|----|----------|-------------|--------|
| KNOWN-001 | P2 | `AUTH_SECRET` placeholder in local `.env` | OPEN |
| KNOWN-002 | P2 | `next 14.2.35` high-sev `postcss` CVE | MITIGATED (CSP) |
| KNOWN-003 | P3 | In-memory rate-limit (single instance only) | KNOWN |
| KNOWN-004 | P3 | `LeaseDocument`/`Expense` not implemented | OUT OF SCOPE |
| KNOWN-005 | P4 | 3D NOVA CSS mock | OUT OF SCOPE |
