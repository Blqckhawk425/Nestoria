# Staging Environment — Required Vars (names only)

- `DATABASE_URL` (Neon pooled, `sslmode=require`)
- `DIRECT_URL` (Neon direct, migrations)
- `AUTH_SECRET` (32+ per env, distinct staging≠prod)
- `APP_URL` (e.g., `https://staging.nestora.app`)
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (if keeping Supabase middleware, publishable safe)
- `RESEND_API_KEY` (server-only)
- `PAYSTACK_SECRET_KEY` (server-only)
- `OPENAI_API_KEY` (server-only)
- `CLOUDINARY_URL` (server-only)
- `PILOT_MAX_USERS` (e.g., 50)

Vercel: set per `Production`/`Preview`, distinct `AUTH_SECRET` per env. No secrets in Git.
