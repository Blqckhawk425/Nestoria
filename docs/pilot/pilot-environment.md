# Pilot Environment — Controlled 20-User Staging

## Stack

| Component | Value |
|-----------|-------|
| App URL | `http://localhost:3000` (dev) |
| Database | Neon `quiet-shadow` (`ep-quiet-shadow-axnzs2i9`) |
| Branch | `master` (local), `origin/master` (GitHub) |
| Node | 18+ |
| Migrations | 7/7 applied, forward-only |

## Environment Variables

| Variable | Source | Status |
|----------|--------|--------|
| `DATABASE_URL` | Neon `quiet-shadow` | SET |
| `DIRECT_URL` | Neon direct | SET |
| `AUTH_SECRET` | Placeholder | **ROTATE BEFORE REAL PILOT** |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase `hxopljtumtmwrzumptsz` | SET |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase anon | SET |
| `SUPABASE_SERVICE_ROLE_KEY` | — | EMPTY |
| `SUPABASE_DB_URL` | Supabase Postgres | Placeholder `[YOUR-PASSWORD]` |
| `PAYSTACK_SECRET_KEY` | — | MOCK |
| `RESEND_API_KEY` | Resend placeholder | SET (MOCK fallback if invalid) |
| `OPENAI_API_KEY` | — | MOCK (NOVA deterministic) |
| `CLOUDINARY_URL` | — | EMPTY (no upload) |
| `PILOT_MAX_USERS` | — | 20 |

## Provider Behavior

| Provider | Real/MOCK | Behavior |
|----------|-----------|----------|
| Auth (Prisma) | REAL | argon2id + jose HS256 |
| Paystack | MOCK | `mock_<key>` deterministic |
| Resend | MOCK (unless valid key) | `mock_email_<id>` |
| WhatsApp | MOCK | Dispatch logged, not sent |
| NOVA | MOCK | Deterministic answers |
| Cloudinary | NOT CONFIGURED | Evidence `storageKey` only |

## Pilot Organizations

| Org | Slug | Purpose |
|-----|------|---------|
| pilot-alpha | `pilot-alpha` | Primary 20-user org |
| pilot-beta | `pilot-beta` | Isolation verification org |

## Pilot Data

| Entity | ORGA | ORGB |
|--------|------|------|
| Properties | 3 | 1 |
| Buildings | 4 | 1 |
| Units | 8 | 2 |
| Persons (tenants/landlords/agents) | 10 | 2 |
| Leases | 6 | 1 |
| Maintenance requests | 4 | 0 |
| Invoices | 5 | 0 |
| Payments | 3 | 0 |
| Conversations | 3 | 0 |
| Users | 20 | 2 |
