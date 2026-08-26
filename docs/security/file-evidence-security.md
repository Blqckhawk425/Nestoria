# File/Evidence Security — Maintenance

- Validation: `maintenance.service.ts:validateEvidence` per `EvidenceType` allowlist `PHOTO jpeg/png/webp 10MB, VIDEO mp4/webm 50MB, VOICE mpeg/ogg/wav/webm 20MB, DOCUMENT pdf` — throws 400 if MIME/size bad, path traversal `..` rejected.
- Ownership: `MaintenanceEvidence` has `organizationId, maintenanceId, uploadedById`; `storageKey` is internal path `nestora/<org>/maintenance/<id>` not public URL; retrieval via `GET /maintenance/:id` checks `organizationId` + membership, so guessing ID returns 404.
- Tenant isolation: `getMaintenance(organizationId, id)` where both, `addEvidence` verifies `maintenanceId` belongs to `organizationId`.
- Test: `file-session.test.ts` rejects exe MIME, oversize voice, path traversal.
