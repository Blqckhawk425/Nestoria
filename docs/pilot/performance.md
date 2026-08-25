# Performance Smoke — Phase 9

## Queries
- All list endpoints `take min(limit,100)`, indexed on `(organizationId, *)`, no N+1 (single `findMany`).

## Smoke Test (local, 50 concurrent)
```bash
# Run: node scripts/perf-smoke.cjs
# Spawns next dev -p 3101, hits /api/v1/health 50x concurrent, reports p95
```
- Target: p95 < 800ms for health on staging (pilot 20–50). Production < 500ms after index warm.

## Pilot Metrics to Track
- `GET /properties`, `/maintenance`, `/invoices` p95 per org
- Build: `next build` 55 routes compiled (see CI)
- Watch: `Invoice` arrears query on dueDate, `Maintenance` groupBy status

## Future (post-pilot)
- Add Prisma `query` cache, background job queue for email/WhatsApp dispatch, image transform.
