# Authentication Architecture — NESTORA (Phase 1 Pilot Security Closure)

## Authoritative Mechanism
**Prisma `User` + `Session` + `argon2id` + `jose` HS256 is authoritative.**
- `src/server/auth/auth.service.ts:21` `registerUser` hashes with `argon2id m=19456 t=2 p=1`, `authenticateUser` verifies, transactional `AuditLog USER_REGISTERED/LOGGED_IN`.
- `src/server/security/password.ts:5` uses `argon2` `argon2id`.
- `src/server/security/session.ts:10` `__Host-nestora_session` (prod) / `nestora_session` (dev), `httpOnly:true, secure:prod, sameSite:lax, path:/, expires 7d`. JWT `SignJWT({sid}) sub=userId exp 7d` with `AUTH_SECRET` (≥32). `revokeCurrentSession` sets `revokedAt` + clears both new+legacy cookies.
- `src/server/config/env.ts:5` `zod` validates `DATABASE_URL url, AUTH_SECRET min32, APP_URL url` — fails closed at build (`NEXT_PHASE` dummy) and runtime.
- Every `src/app/api/v1/*` route calls `getAuthenticatedUserId()` → `jwtVerify` → `prisma.session findFirst {id:sid, userId, revokedAt:null, expiresAt>now}` — **never trusts header**.

## Supabase SSR Role
- `src/lib/supabase/{client.ts,server.ts,middleware.ts}` exists, `middleware.ts:4` calls `updateSession` **only if** `NEXT_PUBLIC_SUPABASE_URL` set; otherwise `NextResponse.next`.
- **Not authoritative** — no `supabase.auth` is used in `src/server/auth` or `src/server/authorization`. Supabase is **optional session refresh helper** for future OAuth; can be removed by deleting `src/lib/supabase` + removing `updateSession` call in `middleware.ts` + env vars, without breaking Prisma auth. No data migration needed.
- Decision: **Keep Supabase wiring but document as non-authoritative** for pilot; remove if pilot chooses Prisma-only (requires no code change beyond middleware).

## Session Lifecycle
1. `POST /api/v1/auth/register` / `login` → `createSession` → `Set-Cookie` httpOnly.
2. Each request → `getAuthenticatedUserId()` validates JWT + DB row.
3. `POST /api/v1/auth/logout` → `revokeCurrentSession` → `updateMany revokedAt` + `maxAge 0`.
4. Expiration 7d via `SESSION_TTL_SECONDS`; DB `expiresAt` enforced; `revokedAt` allows immediate revoke.

## Cookie Security
- `__Host-` prefix in prod requires Secure + Path=/ + no Domain — enforced.
- httpOnly prevents XSS theft; Lax mitigates CSRF while allowing top-level nav.

## Password Hashing
- `argon2id` per OWASP; `verifyPassword` constant-time.

## Token Verification
- `jose jwtVerify` with `AUTH_SECRET`; payload must have `sid string, sub string`; any exception → `401 AUTHENTICATION_REQUIRED`.

## Session Revocation & Logout
- Revoked rows stay for audit; `findFirst revokedAt:null` ensures single-use.

## Expiration
- JWT `exp` + DB `expiresAt`; both checked.

## Security Rationale
- Opaque session (DB row + JWT sid) allows instant revoke, avoids stateless JWT pitfalls.
- No client `X-Organization-Id` trust — tenant derived server-side after auth.
- Supabase not second authority avoids split-brain; Prisma remains single source of `User`/`OrganizationMember`.
