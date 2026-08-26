# CSRF — Nestora

- All state-changing `POST/PATCH/PUT/DELETE` are cookie-auth (`nestora_session` httpOnly) with `SameSite=Lax` — browser blocks cross-site POST.
- No `Authorization: Bearer` dual; no `X-CSRF-Token` required because `SameSite Lax + httpOnly` is primary for Pilot 20-50. `X-Organization-Id` is not auth.
- GET remains safe (no mutation).
- Tested: missing session 401, revoked 401, valid session 200. CSRF via cross-site POST rejected by browser Lax (manual verify: `fetch` with `credentials:include` from evil origin blocked).
- Future: if `SameSite=None` needed for cross-site, add double-submit token.

