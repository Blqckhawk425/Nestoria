# Security & privacy

## What is enforced today (and tested)

| Guarantee | Mechanism | Test |
|---|---|---|
| One family can never read or write another family's rows | RLS on every table; explicit grants; immutable `family_id` | `tests/db/tenant-isolation.test.ts` (17 tables + forged writes + RPCs) |
| Anonymous callers get nothing | all grants revoked from `anon` | same |
| Clients cannot write membership, audit, subscription or billing tables | no INSERT/UPDATE grants; audited RPCs only | same |
| Invitation links can't be reused or forwarded | SHA-256 hash stored; single-use; 7-day expiry; email must match | `permissions.test.ts` |
| Removing a member revokes all access instantly | active-membership checks in every policy | `permissions.test.ts` |
| Direct chats are private to their members (not visible to other parents/admins) | `is_conversation_member` | `permissions.test.ts` |
| Non-guardian adults cannot privately contact children (configurable) | `may_contact()` in chat RPCs | `permissions.test.ts` |
| Help messages are immutable, reach every trusted adult and break through mute | `send_help_message`, update trigger | `permissions.test.ts` |
| Private prayers are visible only to their author, not even the owner | prayer RLS | `permissions.test.ts` |
| Files are private; chat attachments limited to the conversation | storage RLS by path | `permissions.test.ts` |
| AI only for consenting adults, only allowed context, metered | `policy.ts` + route checks | `tests/unit/ai-policy.test.ts` |
| Strict CSP with per-request nonce, no framing, HSTS, `no-store` on private pages | `src/middleware.ts` | verified against a production build |
| Open-redirect protection, Zod validation on every action | `safeNext`, `src/lib/validation.ts` | `tests/unit/misc.test.ts` |

Notifications never contain message or prayer text. Audit events never contain content. Logs record error digests only.

## Honest limitations (do not market beyond these)

1. **Not end-to-end encrypted yet.** Messages, prayers and notes are encrypted *at rest and in transit* by the hosting
   platform and protected by RLS, but someone with database superuser or service-role access (i.e. the operator)
   can technically read them. Our Eden must **not** be described as "zero-access" or "end-to-end encrypted" until the
   E2EE design below ships. `messages.enc_version` is reserved for that migration.
2. The service-role key bypasses RLS. It is used in four narrow server paths (account deletion, storage purge,
   AI metering, future billing webhooks). Keep it in a secrets manager, rotate it, and restrict who can deploy.
3. Rate limiting is in-memory per instance. Supabase Auth rate-limits auth endpoints; move app limits to Redis for multi-instance deploys.
4. Per-plan upload size is enforced in the UI; the storage bucket enforces a hard 200 MB cap. Add a server-side upload
   gateway or storage hook for per-plan enforcement and malware scanning before enabling large media (Phase 4).
5. No push notifications yet (in-app only). Quiet hours are stored but not yet applied to delivery.
6. Help messages notify family members only. **They do not contact emergency services**, and the UI says so.
7. Safeguarding flows (prompts, escalation, retention of disclosures) need review by qualified child-safeguarding
   experts and legal review for COPPA / UK Age-Appropriate Design Code / GDPR-K before launch with children.

## Before production

- [ ] Rotate every credential that was in the committed `.env` (DB passwords, Resend key); consider purging git history.
- [ ] Enable Supabase email confirmation, leaked-password protection and TOTP MFA (require MFA for owners).
- [ ] Separate staging and production projects; PITR backups enabled; restore drill.
- [ ] Run Supabase security advisors; penetration test; DPIA.
- [ ] Privacy policy & terms that match the limitations above.

## End-to-end encryption design (planned)

Target: messages, private prayers, journals and personal notes encrypted on device.
- Each device holds an X25519 identity key in non-extractable storage (WebCrypto / platform keystore).
- Per-conversation symmetric keys (XChaCha20-Poly1305), wrapped for each member device; rotation on membership change.
  Evaluate MLS (RFC 9420) for group efficiency.
- Recovery: user-held recovery code or passkey-wrapped backup key. **No server-held escrow** (it would defeat the guarantee).
- Trade-offs to accept explicitly: server-side search, AI over encrypted content and support access become impossible;
  safeguarding retention of help messages must be designed with the family's guardian devices, not the server.

## Support access policy

Support uses metadata and error digests only. There is no admin content-viewing surface. Any future content access
requires explicit, time-boxed, audited consent from an authorised family member.
