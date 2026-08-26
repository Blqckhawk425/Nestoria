# Mock Boundary Audit — Phase 3 (no silent replace)

| Area | Status | Why mock | Production provider | Config required | Security concern |
|---|---|---|---|---|---|
| **Payment** `PAYSTACK` | **MOCK** | `PAYSTACK_SECRET_KEY` empty → `payment-provider.ts:1` deterministic `mock_<key>` | Paystack `transaction/initialize` + `verify` | `PAYSTACK_SECRET_KEY` (server-only) | Idempotency `@@unique org+key` prevents double-charge, server verify only |
| **Email** `RESEND` | **MOCK** | `RESEND_API_KEY` empty `a795...` local only, placeholder in `.env.example` | Resend API | `RESEND_API_KEY` | No secrets in logs, `channel.ts` mock `mock_email_` |
| **WhatsApp** | **MOCK** | `WHATSAPP_ACCESS_TOKEN` empty, `WhatsAppChannel` `isEnabled false` | WhatsApp Business API `phoneNumberId` | `WHATSAPP_ACCESS_TOKEN` + `phoneNumberId` | System of record stays Nestora, dispatch only, `storageKey` not public |
| **Nova/AI** | **MOCK** | `OPENAI_API_KEY` empty → `nova/provider.ts:1` `[MOCK Nova — deterministic]` | OpenAI `chat/completions` | `OPENAI_API_KEY` | Never fabricates, `insufficientData` when 0, `MOCK` label explicit |
| **Storage** `CLOUDINARY_URL` | **MISSING** (placeholder) | Evidence `storageKey` is internal path `nestora/<org>/maintenance/<id>` not URL | Cloudinary `upload` + signed URL | `CLOUDINARY_URL` | MIME `validateEvidence` allowlist + size caps, tenant `where {organizationId}` check, no unrestricted URL |

**Classification:** `REAL` = tenant isolation, RBAC, session, audit, DB 7/7, health, correlationId. `STAGING` = email/whatsapp mock with audit. `MOCK` = pay/AI with label. `MISSING` = Cloudinary upload wiring (Phase later).
