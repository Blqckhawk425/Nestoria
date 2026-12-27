# Architecture and plan

## What was in the repository

The Nestoria repository held configuration and documents for a separate product (Next.js 14, Prisma, Supabase) with no application source. Nothing there could be reused, so Skit Studio lives in its own folder and changes nothing outside it.

## Shape

One Node process serves the interface, the API and the job worker.

```
Script + photos -> parser -> director -> plan (user edits and approves)
                                            |
                                    durable jobs in SQLite
                                            |
              voices / recordings -> shots (provider adapters) -> final edit -> MP4 + SRT
```

| Area | Where | Notes |
|---|---|---|
| API and security | `server/app.ts`, `auth.ts`, `uploads.ts` | Hono. scrypt passwords, httpOnly cookies, ownership check on every production route, expiring signed media links, uploads re-encoded |
| Script and direction | `server/script/` | Deterministic. Never rewrites or drops a line |
| Providers | `server/providers/` | One interface (`types.ts`). Add an adapter and list it in `index.ts` |
| Prompts | `server/prompts/templates.ts` | Versioned. Full character profile goes in every shot request |
| Jobs | `server/pipeline.ts` | See below |
| Voices, sound, sets, editing | `server/voice/`, `server/media/` | ONNX voices, synthesised music, canvas drawing, FFmpeg |
| Interface | `web/src/` | React |

## Jobs and money

- `produce()` is the only way to start generation. It takes the price the user saw and refuses if the current price is higher.
- Each job is keyed by a fingerprint of its inputs, with a unique database index. Editing one shot remakes that shot only.
- A paid submission is never repeated automatically. If the connection drops while sending, or the server restarts before a job id arrives, the shot fails with an explanation.
- Paid jobs with a known id are picked up again after a restart.
- Any plan edit withdraws approval.

## Data

`users, sessions, projects, characters, character_images, locations, scenes, shots, dialogue_lines, assets, jobs, project_versions, usage_records`. Voice profiles are a field on characters, scripts a field on projects, and all generated media share `assets`. Estimates and the timeline are computed from the plan, so they cannot go stale. Media bytes are on disk, never in the database.

## Provider choice (researched December 2026)

| Option | Price | Decision |
|---|---|---|
| KAVi Storyboard | Free | Default |
| Gemini Omni 1.2 Flash | $0.07 per second at 720p per [Google's announcement](https://blog.google/innovation-and-ai/technology/developers-tools/introducing-gemini-omni-1-2-flash/); 360p price from third parties | First paid adapter. A 75 second skit is about $5.25 at 720p before retakes |
| Veo 3.1 | - | Reported withdrawn from the Gemini API in October 2026 |
| Seedance 2, Kling 3 | Reported higher per second | Later, if quality justifies it |
| Google Flow | - | No public API, so not integrated |

Prices are settings, not constants. Confirm them before paying.

## Moving to Cloudflare

The SQL stays within what D1 supports, storage sits behind `ObjectStore` (`server/storage.ts`) ready for an R2 version, and the API uses Hono, which runs on Workers. FFmpeg, voices and drawing need a normal server, so the split would be: Workers + D1 + R2 + Queues in front, one small render machine behind. None of that is built.

## Next

1. Run Gemini Omni with a real key on one shot, then a full scene.
2. A Nigerian-accented voice model. YarnGPT2 (Apache-2.0) is the leading candidate; speed without a GPU is untested.
3. Hosting, email verification and password reset before opening it to the public.

## Known risks

- One process and one machine. Fine for a small team, not for many customers.
- AI providers may refuse photos of real people or change characters between shots. The review step exists for this.
- Subtitles for shots where the AI model speaks are timed by estimate.
- Background removal can miss parts of busy photos. Transparent PNGs skip it.
