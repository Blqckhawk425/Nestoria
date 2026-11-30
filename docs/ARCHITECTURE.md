# Architecture

## Overview

```
Browser ──HTTPS──▶ Next.js (middleware → Server Components / Server Actions / Route Handlers)
   │                    │  acts AS the user (JWT in httpOnly cookies via @supabase/ssr)
   │                    ▼
   └──Realtime/Storage──▶ Supabase ──▶ PostgreSQL (RLS on every table) + private Storage
                                         ▲
                     service role ───────┘  (only: account deletion, storage purge, AI metering, billing)
Next.js server ──▶ Gemini API (opt-in, minimal context, server-side key)
```

**The database is the authority.** UI role checks (`src/lib/roles.ts`) only decide what to show; RLS policies and
SECURITY DEFINER RPCs in `supabase/migrations` decide what is allowed. Server code queries with the *user's* session,
so a bug in a page cannot leak another family's data.

## Tenancy

- `families` is the tenant. Every tenant-owned row has `family_id`, protected by RLS through
  `is_family_member(fid)` / `is_family_admin(fid)` / `is_conversation_member(cid)` helpers (SECURITY DEFINER,
  `search_path=''`, so they are not recursive and cannot be hijacked).
- `family_id` is immutable (trigger) and, for child rows, derived server-side from the parent (messages ← conversation,
  attendees ← event, milestones ← goal), never trusted from the client.
- Membership changes happen only through audited RPCs: `create_family`, `create_invitation`, `accept_invitation`,
  `revoke_invitation`, `update_member_role`, `transfer_ownership`, `remove_member`, `delete_family`.
- Removing a member flips `status` to `removed`; every policy checks active membership, so access ends immediately.

## Roles

| Role | Admin | Trusted adult for minors | Notes |
|---|---|---|---|
| owner | ✓ | ✓ | exactly one per family; must transfer before leaving |
| parent | ✓ | ✓ | |
| guardian | | ✓ | children can always reach them |
| adult | | | spouse, grandparent, relative |
| teen, child | | | protected contact rules; no AI |

## Data model (Phase 0–1)

`profiles`, `privacy_settings`, `families`, `family_members`, `family_settings`, `family_vision`, `family_invitations`,
`audit_events`, `plans`, `plan_entitlements`, `family_subscriptions`, `billing_events`, `ai_preferences`, `ai_usage`,
`notification_preferences`, `conversations`, `conversation_members`, `messages`, `message_reactions`, `events`,
`event_attendees`, `plan_ideas`, `plan_votes`, `tasks`, `goals`, `goal_milestones`, `prayers`, `notifications`.
Storage: bucket `family-media`, paths `{family_id}/{chat|memories|avatars|documents}/…`.

## Entitlements

`family_entitlement(fid, key)` resolves the effective plan (lapsed subscriptions fall back to `free`). Keys in use:
`max_members` (enforced in `create_invitation`), `max_upload_mb` (chat UI; bucket hard cap 200 MB),
`ai_monthly_requests` (Eden), `storage_mb`, `bible.compare`, `memories.timeline` (reserved for later phases).
Prices live with the payment provider; plans and entitlements are rows, not code.

## Eden AI

`src/server/ai/`: `types.ts` (provider contract), `gemini.ts` (adapter), `policy.ts` (pure, unit-tested).
`POST /api/eden` checks: provider configured → adult role → family switch → personal consent → monthly quota →
rate limit. Context is assembled only from categories the user ticked (calendar/tasks/goals), family-visible rows
only, capped in size. Usage rows store counts and cost estimates, never prompts or responses. The core app never depends on AI.

## Frontend

Server Components fetch data under RLS; mutations are Server Actions validated with Zod. Chat is a client component
subscribed to Supabase Realtime (`postgres_changes`, RLS-filtered). Attachments upload directly to Storage (policy-
checked) and are viewed via 10-minute signed URLs.
