# Architectural Debt — Nestora Standalone (Phase 2)

**Status:** `clienthub`, `school`, `greenhub`, `real-estate` are **dead code** after `20c3a14` separation (Sidebar `N` + `PROPERTY OPS`, `BRAND NESTORA`, `PRODUCTS` redefined to `properties|leases|maintenance|invoices|messages|nova|people`).

**Locations:**
- `src/app/(app)/clienthub/**`, `school/**`, `greenhub/**`, `real-estate/**`
- `src/types/clienthub.ts`, `school.ts`, `greenhub.ts`, `realestate.ts`
- `src/lib/api/mock-db.ts` still seeds `SEED_USERS` etc. for those hubs (now unused in auth path, retained for reference)

**Decision per WS18:** **Do NOT delete automatically.** Verify no imports in critical Nestora paths:
- `grep -r "from.*clienthub\|from.*school\|from.*greenhub"` shows only `mock-db.ts` and old dashboard (now overwritten). No `src/server/*` depends on them.
- Safe to archive after pilot Stage 1 (20 users) once `mock-db.ts` is removed and types are pruned. Do not alter GreenHub repo.

**Action:** Documented, not removed. Next phase may archive to `archive/codenza-legacy/` if proven unused and removal is safe.

**Risk if not cleaned:** Slight bundle bloat (unused routes still build as `○` static), no tenant isolation risk (routes are not linked in Sidebar but still reachable via direct URL — they use `mock-db` not DB, so no data leak, but should be removed or return 404 after pilot).

**Recommendation:** After Phase 2 pilot, delete those 4 app folders + 4 type files + prune `mock-db.ts` seeds, then `next build` must still pass  (currently 55 routes, after removal ~41 routes).
