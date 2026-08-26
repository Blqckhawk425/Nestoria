# NESTORA SECURITY CLOSURE — STEP 2: SUPABASE AUTHORITY CLEANUP

## Summary

Removed all Supabase executable code from NESTORA. The application now has
a single, authoritative authentication and database stack with zero Supabase
dependency.

**Date:** 2026-08-27
**Branch:** phase1-pilot-security

---

## Files Removed

| File | Reason |
|------|--------|
| `src/lib/supabase/client.ts` | Dead code — never imported by any component or route |
| `src/lib/supabase/server.ts` | Dead code — never imported by any API route or server action |
| `src/lib/supabase/middleware.ts` | Active — called `supabase.auth.getUser()` for optional session refresh |
| `src/lib/supabase/` (directory) | Empty after file removal |

## Dependencies Removed

| Package | Version | Reason |
|---------|---------|--------|
| `@supabase/ssr` | ^0.12.5 | No remaining imports |
| `@supabase/supabase-js` | ^2.112.4 | No remaining imports |
| 10 transitive packages | — | Removed with parent packages |

## Files Changed

| File | Change |
|------|--------|
| `middleware.ts` | Removed `updateSession` import, removed conditional Supabase call, simplified to direct `NextResponse.next()` |
| `package.json` | Removed `@supabase/ssr` and `@supabase/supabase-js` from dependencies |
| `package-lock.json` | Updated by npm uninstall |

## Remaining Supabase References

All remaining references are in **documentation and configuration only** — zero executable code.

| Location | Type | Action Needed |
|----------|------|---------------|
| `.env` | Environment vars | Keep — unused, no code reads them |
| `.env.example` | Template | Keep — documents optional setup |
| `README.md` | Documentation | Keep — documents env vars |
| `docs/security/*.md` | Architecture docs | Keep — historical record |
| `docs/pilot/*.md` | Pilot docs | Keep — historical record |
| `docs/phase2-completion-report.md` | Completion report | Keep — historical record |

## Authentication Authority After Cleanup

```
argon2id → Prisma User → jose JWT → Prisma Session → __Host-nestora_session
```

| Component | Implementation | File |
|-----------|---------------|------|
| Password hashing | argon2id (19MB, 2 iterations) | `src/server/security/password.ts` |
| User storage | Prisma `User` table (email, passwordHash) | `prisma/schema.prisma` |
| JWT signing | jose HS256 + AUTH_SECRET | `src/server/security/session.ts` |
| Session storage | Prisma `Session` table (7-day TTL, revocation) | `prisma/schema.prisma` |
| Cookie | httpOnly, secure, sameSite: lax | `src/server/security/session.ts` |
| Route protection | `getAuthenticatedUserId()` per-route | `src/server/http/tenant.ts` |

**No alternative auth paths exist.**

## Database Authority

```
Neon PostgreSQL → Prisma → Application
```

| Component | Status |
|-----------|--------|
| Database engine | Neon PostgreSQL (`ep-quiet-shadow-axnzs2i9`) |
| ORM | Prisma 6.7.0 (single singleton) |
| Schema source | `prisma/schema.prisma` (774 lines, 22 models, 14 enums) |
| Migrations | 7 applied, forward-only |
| Direct queries | 2 (`SELECT 1` health checks via `prisma.$queryRaw`) |
| Alternative DBs | None |

## Test Results

| Suite | Count | Status |
|-------|-------|--------|
| phase5-finance.test.ts | 6 | PASS |
| nova-foundation.test.ts | 36 | PASS |
| security.test.ts | 4 | PASS |
| phase7-nova.test.ts | 7 | PASS |
| phase3-tenant.test.ts | 6 | PASS |
| file-session.test.ts | 8 | PASS |
| phase6-communication.test.ts | 6 | PASS |
| phase4-maintenance.test.ts | 10 | PASS |
| tenant-isolation.test.ts | 4 | PASS |
| idor-regression.test.ts | 5 | PASS |
| rbac.test.ts | 8 | PASS |
| rbac-regression.test.ts | 6 | PASS |
| **Total** | **106** | **ALL PASS** |

## Build Results

| Gate | Result |
|------|--------|
| `npx prisma validate` | PASS — schema valid |
| `npx prisma generate` | PASS — client generated |
| `npx prisma migrate status` | PASS — 7 migrations, up to date |
| `npx tsc --noEmit` | PASS — zero errors |
| `npx vitest run` | PASS — 106/106 tests |
| `npm run build` | PASS — 55 routes |

## Migration Status

```
7 migrations found in prisma/migrations
Database schema is up to date!
```

No migrations were modified, created, or rolled back.

## Security Impact

| Aspect | Before | After |
|--------|--------|-------|
| Auth paths | 1 (Prisma) + 1 (Supabase optional) | **1 (Prisma only)** |
| DB paths | 1 (Prisma/Neon) | **1 (Prisma/Neon)** |
| npm attack surface | 10 extra Supabase packages | **Removed** |
| Dead code | 2 files (client.ts, server.ts) | **Removed** |
| Middleware | Conditional Supabase call | **Direct `NextResponse.next()`** |
| Session authority | Prisma (Supabase non-authoritative) | **Prisma (sole authority)** |

## Unresolved Pilot Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| `AUTH_SECRET` placeholder in local `.env` | **Fixed** | Rotated in step 1 |
| `SUPABASE_DB_URL` placeholder in `.env` | Low | Unused, no code reads it |
| `SUPABASE_SERVICE_ROLE_KEY` empty in `.env` | Low | Unused, no code reads it |
| No rate limiting on NOVA endpoints | Medium | Not blocking for 20-user pilot |
| No e2e Playwright tests | Low | API script covers critical paths |
| In-memory rate limiting | Low | Sufficient for pilot, Upstash adapter documented |
| `PAYSTACK_SECRET_KEY` empty | Low | Payments not wired yet |

## Recommended Next Steps

1. Deploy to Vercel with clean Supabase-free build
2. Run `npx prisma migrate deploy` on first deploy
3. Seed pilot data (`node scripts/phase4-pilot-seed.cjs`)
4. Test register → login → session → logout flow
5. Add NOVA rate limiting before scaling beyond pilot

---

**CODE WITH PURPOSE. BUILD WITH EXCELLENCE.**
