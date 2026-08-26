# Dependency Security — Phase 1

- `npm audit` (2026-08-25) — 2 high:
  - `next 9.3.4-canary.0 - 16.3.0-preview.10` (DoS, XSS, SSRF, cache poisoning etc. GHSA-9g9p... ) via `postcss` transitive.
  - `postcss <=8.5.22` (XSS, arbitrary read via sourceMappingURL GHSA-qx2v...).
  - Fix `npm audit fix --force` would install `next@16.3.3` — **breaking** (major 14→16).
- Severity high but exploitability low for pilot (requires Image Optimizer remotePatterns attacker control, Server Actions). Mitigation: CSP `default-src 'self'`, no untrusted `remotePatterns`, no `beforeInteractive` untrusted input, Vercel handles rewrites. Post-pilot upgrade to `next 15/16` after testing (see `hardening-report.md`).
- No non-breaking patch for `14.2.35` — `npm audit fix` without `--force` does nothing.
