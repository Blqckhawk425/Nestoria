# Remaining Risks — Evidence Before Readiness

## Not Production-Ready Until
- Neon production branch `migrate deploy` run + PITR verified (currently only `validate` locally)
- Real pilot traffic 20 users observed for 2 weeks — currently 0 real users, so reliability not measured
- Health external polling not yet configured (only local `GET /health`)

## Risks
- **High:** Next 14.2.35 postcss high-sev (DoS, XSS) — upgrade to 16.x required before >50 users (breaking). Mitigated by CSP + image remotePatterns restricted.
- **Medium:** In-memory rate limit — horizontal scale needs Upstash env (documented, not yet set).
- **Medium:** Payment/WhatsApp/Resend real providers not yet wired with secrets — MOCK deterministic is labeled but not prod payment.
- **Medium:** No automatic expired invoice → OVERDUE job (arrears is query-time, not scheduled).
- **Low:** Web Speech voice/3D character is CSS mock, not 3D.

## What We Do NOT Claim
- No “200 users live” — pilot is 0 users, ready to ramp 20→50 with checklist per stage.
- No “production-ready” — gates PASS locally but prod deploy + external health + cross-tenant live verify pending.
