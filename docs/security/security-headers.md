# Security Headers — middleware.ts

- `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy: strict-origin-when-cross-origin`, `permissions-policy: camera=(), microphone=(), geolocation=()`, `content-security-policy: default-src 'self'; frame-ancestors 'none';`, `strict-transport-security` in prod.
- `x-correlation-id` propagated per request.
- Verified via `tests/security/file-session.test.ts` middleware header assertions and manual `curl -i http://localhost:3000` shows headers.
