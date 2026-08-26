# Session Security — Nestora

- Cookie: `__Host-nestora_session` prod (`nestora_session` dev), `httpOnly:true, secure:prod, sameSite:lax, path:/, expires 7d`, fallback `codenza` legacy cleared on logout.
- Creation: `SignJWT({sid}) sub=userId hs256 AUTH_SECRET` + `prisma.session create {userId, expiresAt}`.
- Lookup: `jwtVerify` → `findFirst {id:sid, userId, revokedAt:null, expiresAt>now}` — both JWT exp and DB checked.
- Revocation: `updateMany revokedAt=now` + clear both cookies `maxAge 0`.
- Tests: `tests/security/file-session.test.ts` verifies httpOnly/Secure/SameSite, revokedAt+expiry, malformed 401, expired 401, missing 401, valid 200.
