# NESTORA

**Property Operations Platform** — Multi-tenant SaaS for real estate companies, landlords, tenants, agents, and service providers.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| UI | React 18, Tailwind CSS 3 |
| Database | PostgreSQL (Neon) |
| ORM | Prisma 6.7 |
| Auth | Prisma Sessions, argon2id, jose HS256 |
| Session | `httpOnly` `__Host-nestora_session` |
| AI | NOVA (OpenAI-backed, optional) |
| Email | Resend (optional, MOCK fallback) |
| Payments | Paystack (optional, MOCK fallback) |
| Storage | Supabase Storage / Cloudinary (optional) |
| Testing | Vitest 4 |

## Features

- **Multi-tenant** — Organization-level isolation, every query scoped by `organizationId`
- **12 Role RBAC** — OWNER, ADMIN, MANAGER, LANDLORD, AGENT, TENANT, ACCOUNTANT, MAINTENANCE, VIEWER, and more
- **Properties** — Buildings, units, occupancy tracking
- **People** — Tenants, landlords, agents, staff
- **Leases** — Lease lifecycle management
- **Maintenance** — REPORTED → TRIAGED → ASSIGNED → IN_PROGRESS → COMPLETED → CLOSED
- **Invoices & Payments** — Create, track, verify, receipt
- **Messages** — In-app conversations with participants
- **NOVA** — AI assistant grounded in your organization data
- **Audit logging** — Every mutation logged with actor, resource, correlation ID
- **Security headers** — CSP, HSTS, X-Frame-Options, X-Content-Type-Options

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database (Neon, Supabase, or local)

### Install

```bash
git clone https://github.com/Blqckhawk425/NESTORA.git
cd NESTORA
npm install
```

### Environment

Copy the example env and fill in your values:

```bash
cp .env.example .env
```

Required variables:

```
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
AUTH_SECRET="generate-a-32-byte-random-secret"
APP_URL="http://localhost:3000"
```

Optional (MOCK fallback if empty):

```
NEXT_PUBLIC_SUPABASE_URL=""
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=""
SUPABASE_SERVICE_ROLE_KEY=""
SUPABASE_DB_URL=""
PAYSTACK_SECRET_KEY=""
RESEND_API_KEY=""
OPENAI_API_KEY=""
CLOUDINARY_URL=""
```

### Database

```bash
npx prisma generate
npx prisma migrate deploy
```

### Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Prisma generate + Next.js build |
| `npm start` | Start production server |
| `npm test` | Run Vitest tests |
| `npm run typecheck` | TypeScript type check |
| `npx prisma validate` | Validate Prisma schema |
| `npx prisma migrate status` | Check migration status |
| `node scripts/verify-neon-isolation.cjs` | Live tenant isolation test |

## Project Structure

```
NESTORA/
├── prisma/
│   ├── schema.prisma          # All domain models
│   └── migrations/            # Forward-only migrations
├── src/
│   ├── app/                   # Next.js App Router pages
│   │   ├── (app)/             # Authenticated dashboard
│   │   ├── api/v1/            # API routes
│   │   └── page.tsx           # Landing page
│   ├── components/            # React components
│   ├── context/               # React context providers
│   ├── lib/                   # Utilities, Supabase clients, constants
│   ├── server/                # Server-side logic
│   │   ├── auth/              # Authentication (argon2id + jose)
│   │   ├── authorization/     # RBAC + organization access
│   │   ├── config/            # Environment validation
│   │   ├── http/              # Tenant context resolution
│   │   └── security/          # Session management
│   └── types/                 # TypeScript types
├── tests/                     # Vitest unit + security tests
├── scripts/                   # DB verification scripts
├── docs/                      # Architecture, security, pilot docs
└── middleware.ts               # Security headers + Supabase refresh
```

## Security

- Passwords hashed with **argon2id**
- Sessions stored in **Prisma DB** (authoritative), httpOnly secure cookies
- **12-role RBAC** enforced server-side, never trusted from the browser
- **Tenant isolation** — every query scoped to authenticated organization
- **IDOR protection** — cross-tenant access returns 403/404
- **CSRF protection** — SameSite=Lax cookies
- **Security headers** — CSP, HSTS, X-Frame-Options, referrer-policy
- **Audit logging** — every mutation recorded with correlation ID
- **Rate limiting** — per-route, in-memory (single instance)

## Testing

```bash
npm test                    # Run all 70 tests
npx vitest run --reporter=verbose   # Detailed output
```

Test suites:
- `tests/unit/` — Domain logic (RBAC, tenant, finance, maintenance, communication, NOVA)
- `tests/security/` — Regression tests (IDOR, RBAC bypass, file/session attacks)

## Pilot Status

| Phase | Status |
|-------|--------|
| Phase 0 — Architecture Audit | COMPLETE |
| Phase 1 — Foundation/Separation | COMPLETE |
| Phase 2 — Production Security | COMPLETE |
| Phase 3 — Staging Preparation | COMPLETE |
| Phase 4 — 20-User Pilot | IN PROGRESS |

## License

Private — Codenza Technologies.

---

**CODE WITH PURPOSE. BUILD WITH EXCELLENCE.**
