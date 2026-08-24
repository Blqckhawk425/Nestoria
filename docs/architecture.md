# Codenza Core architecture baseline

Codenza Core starts as a strict TypeScript modular monolith. The Next.js application is its transport layer; domain services are not coupled to route modules or external vendors. This keeps the foundation deployable as one unit while permitting deliberate service extraction later.

## Decisions

| Decision | Rationale |
| --- | --- |
| PostgreSQL + Prisma | Relational integrity, transactions, and typed access for platform records. |
| Argon2id + database-backed sessions | Passwords use modern memory-hard hashing; a signed cookie identifies a revocable server-side session. |
| HTTP-only cookies | No bearer token is retained in browser JavaScript. |
| Zod at the HTTP boundary | Untrusted body and parameter data is rejected before domain logic. |
| `OrganizationMember` tenant boundary | A user may join multiple organizations; every tenant-owned operation requires a server-side membership lookup. |
| Roles plus permissions | Roles provide a safe baseline; explicit permissions let products evolve without global role branching. |
| Core schema only | Product tables are introduced only alongside approved domain work, avoiding speculative coupling. |

## Layering

`route handler → authentication → validation → authorization → service → Prisma repository/database`

Routes must not make tenant decisions from `X-Organization-Id`, a client role, or browser state. A future resource route must call `requireOrganizationAccess(userId, organizationId, permission)` before it queries or mutates organization-owned records, and every query must include its `organizationId` filter.

## Operations

Copy `.env.example` to `.env` and configure environment-specific Neon PostgreSQL URLs before running `npm run db:migrate`. `DATABASE_URL` is the application connection (and may use Neon pooling); `DIRECT_URL` is the Neon direct connection used by Prisma CLI migrations and introspection. Use `npm run db:migrate` only for development migration creation and `npm run db:deploy` for reviewed production migration application. Never share a database or secrets across development, staging, and production. Provider credentials remain server-only. CI validates the Prisma schema, type-checks, and builds; database migrations should run in a controlled deployment step after review.

`npm run verify:neon` performs a real-database verification of the initial Core slice. It starts a local API server, checks registration, Argon2id persistence, sessions, organization ownership, tenant denial, transaction rollback, foreign/unique constraints, indexes, and session revocation. It uses uniquely prefixed records and removes them after the run; run it only against a designated development or staging database.

The local rate limiter is deliberately an adapter boundary for development/single-instance use. Replace it with Redis or another shared store before horizontally scaling public authentication, payments, invitations, AI, or webhook endpoints.
