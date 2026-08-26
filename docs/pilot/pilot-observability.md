# Pilot Observability — Controlled 20-User Pilot

## What to Monitor

### Request Level
- API response times (p50, p95, p99)
- Error rates by route
- 4xx vs 5xx distribution
- Correlation ID propagation (`x-correlation-id` header)

### Authentication
- Registration attempts (success/failure)
- Login attempts (success/failure)
- Session creation/revocation
- Invalid credential attempts (brute force detection)
- Rate limit hits (5/min register, 10/min login)

### Authorization
- RBAC denials (403 responses)
- IDOR attempts (cross-tenant access)
- Permission escalation attempts
- Unauthenticated access attempts (401)

### Database
- Query latency
- Connection pool usage
- Migration status (7/7)
- Slow query detection (>500ms)

### Provider Failures
- Paystack MOCK responses (should be deterministic)
- Resend email MOCK dispatches
- WhatsApp MOCK dispatches
- NOVA MOCK responses
- Cloudinary upload attempts (not configured)

### Business Metrics
- Properties created
- Leases signed
- Invoices generated
- Payments processed
- Maintenance requests opened/resolved
- Conversations started

## Logging

### Structured Log Format
Every log entry includes:
- `timestamp` — ISO 8601
- `level` — INFO / WARN / ERROR
- `correlationId` — request correlation ID
- `action` — what happened
- `resource` — what was affected
- `actor` — who did it (user ID or null)
- `organization` — org context

### What is Logged
- All mutations (CREATE, UPDATE, DELETE)
- All auth events (register, login, logout, revoke)
- All RBAC denials
- All provider calls (real or MOCK)
- All NOVA queries and tool invocations
- All errors with stack traces (server-side only)

### What is NEVER Logged
- Passwords (hashes or plaintext)
- Session tokens
- AUTH_SECRET
- API keys
- Payment secrets
- Private credentials
- `.env` contents

## Incident Classification

| Severity | Description | Example |
|----------|-------------|---------|
| P0 | Security/data-loss/system-wide failure | Cross-tenant data leak, auth bypass, DB corruption |
| P1 | Critical workflow failure | Cannot create lease, payment lost, NOVA crashes on all queries |
| P2 | Significant degradation | Slow dashboard (>2s), missing notifications, MOCK provider error |
| P3 | Minor defect | UI misalignment, non-critical error message, wrong color |
| P4 | Enhancement | Nice-to-have improvement, new feature request |

## Monitoring Commands

```bash
# Health check
curl http://localhost:3000/api/v1/health

# Performance smoke (20 parallel requests)
node scripts/perf-smoke.cjs

# Tenant isolation verification
node scripts/verify-neon-isolation.cjs

# Core verification
node --env-file=.env scripts/verify-neon-core.cjs

# Type safety
npx tsc --noEmit

# Test suite
npx vitest run
```

## Daily Health Check Template

| Date | Active Users | Requests | Errors | Auth Fails | RBAC Denials | P0 | P1 | P2 | P3 | P4 | Notes |
|------|-------------|----------|--------|------------|--------------|----|----|----|----|----|-------|
| | | | | | | | | | | | |
