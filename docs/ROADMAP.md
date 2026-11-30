# Roadmap

| Phase | Scope | Status |
|---|---|---|
| 0 Foundation | Tenancy, RLS, auth, roles, invitations, audit, entitlements, design system, security headers, AI abstraction, test harness, CI | **Built**, DB + unit tests passing; live-Supabase walkthrough pending |
| 1 Family core | Dashboard, onboarding, membership, chat + child safety, calendar + weekend planning, tasks, goals & vision, prayer, notifications, settings, export/deletion | **Built**; same caveat |
| 2 Spiritual foundation | Bible reader (KJV/WEB from public-domain source files), BibleProvider adapters (API.Bible / publisher APIs once licensed), bookmarks, highlights, notes, reading plans, devotionals, family study, memorisation | Registry, provider interface, verse of the day done |
| 3 Relationships | Couple check-ins, date nights, family meetings (agenda → decisions → tasks), wedding planning, lifecycle-adaptive suggestions | Not started |
| 4 Memories & legacy | Albums, timeline, milestones, time capsules; upload gateway with per-plan quotas + malware scanning; media transcoding | Storage policies ready |
| 5 Household | Recipes, meal plans, grocery lists, chores rotation, celebrations, traditions | Not started |
| 6 Eden AI | Chat UI, planning flows, search provider for verified current info, summaries | API route + policy + metering done; disabled by default |
| 7 Commercial | Payment provider adapter (Stripe/Paystack), webhooks → `billing_events` idempotency → `family_subscriptions`, upgrade/downgrade, admin metrics (aggregate only) | Schema ready |
| 8 Advanced | Audio Bible, external calendar sync (ICS/Google), additional translations, E2EE | Designed (see security doc) |

## Immediate next steps

1. Rotate leaked credentials; create staging Supabase project; `supabase db push`; manual end-to-end walkthrough.
2. Add Playwright E2E tests against a Supabase local stack in CI (requires Docker on the runner).
3. Message reactions, pinning and typing indicators UI (DB already supports reactions/pins).
4. Web push notifications respecting quiet hours.
5. Phase 2 Bible reader.
