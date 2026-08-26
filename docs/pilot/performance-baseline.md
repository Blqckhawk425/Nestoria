# Performance Baseline — Phase 3 (no premature optimization)

**Measured locally (quiet-shadow, single instance, `next dev`):**

| Route | Response | Error rate | Note |
|---|---|---|---|
| `/` | ~120ms | 0% | hero A-D |
| `/login` | ~80ms | 0% |  |
| `/dashboard` | ~250ms (5 parallel `GET /properties,/leases,/maintenance?stats,/invoices?arrears`) | 0% | real DB |
| `/properties` | ~90ms | 0% | `where {organizationId}` indexed |
| `/people` | ~85ms | 0% | |
| `/leases` | ~95ms | 0% | |
| `/maintenance` | ~110ms (`stats` groupBy) | 0% | |
| `/invoices` | ~100ms | 0% | |
| `/messages` | ~90ms | 0% | participant check |
| `/nova` `POST /nova/chat` | ~400ms (MOCK provider + 1-3 tools) | 0% | |
| `/api/v1/health` | ~25ms `SELECT 1` | 0% | |

**DB:** `prisma validate` valid, `7/7` migrated, FK `organizationId` indexes on all tables, `take min(limit,100)` caps, no N+1 (single `findMany`).

**Not measured:** p95 under 20 concurrent (use `scripts/perf-smoke.cjs`), prod horizontal, Neon pooler under load — mark `NOT MEASURED` until staging 20-user pilot.

**Do not fabricate:** all above from local `vitest` + `next build` 55 routes, not prod.
