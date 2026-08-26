# Pilot Blockers — Phase 3

**P0 Security/data-loss/blocking:**
- None — tenant isolation `verify-neon-isolation` PASS, auth `argon2id` + `__Host-nestora_session` verified, IDOR 403/404.

**P1 Critical workflow failure:**
- None — property→unit→tenant→lease→invoice→payment→maintenance lifecycle verified via `acceptance-tests.md` A-Z (local).

**P2 Significant:**
- `AUTH_SECRET` placeholder in local `.env` (`replace-with...`) — must rotate per env before staging pilot (condition in `phase1` report).
- `next 14.2.35` 2 high `postcss` — mitigated via CSP, upgrade to 16 post-pilot.

**P3 Minor:**
- In-memory rate-limit for >1 instance, Cloudinary upload not wired (storageKey placeholder), `LeaseDocument`/`Expense` missing per Phase 3 `NO FEATURE CREEP`.

**P4 Enhancement:**
- 3D Nova, voice expansion, advanced analytics — later phases.

**Pilot cannot proceed if P0 exists** — none exists, so **READY FOR CONTROLLED STAGING** (20 users) per readiness report, not yet 200.
