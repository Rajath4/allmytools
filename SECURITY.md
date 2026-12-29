# Security & Privacy Policy

`allmytools.app` is architected so **user files never leave the browser** — not by policy alone, but by verifiable browser-level enforcement.

---

## 1. Cryptographic Zero-Upload Guarantees

1. **Zero File Egress:** Every AI model and PDF/media processor runs exclusively inside browser Web Workers using WebGPU and WebAssembly. The platform has no upload endpoints, no user database, no server-side processing queues, and no client-side analytics beacons.
2. **Hardened SHA-256 Content Security Policy:** `scripts/patch-csp-hashes.mjs` computes exact SHA-256 digests of the minimal inline bootstrap scripts during the build and locks them into `apps/web/dist/_headers`:
   - `default-src 'self'`
   - `connect-src 'self'` (structurally blocks outbound `fetch`, `XHR`, `WebSocket`, and `sendBeacon` calls to third-party domains)
   - `script-src 'self' 'wasm-unsafe-eval' 'sha256-...'` (zero `'unsafe-inline'`, zero `'unsafe-eval'`)
   - `worker-src 'self' blob:`
   - `img-src 'self' blob: data:`
   - `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'none'`, `form-action 'none'`
   - `Referrer-Policy: no-referrer`
3. **SHA-256 Verified Local Models & OPFS Isolation:** Every AI model fetched from same-origin static assets (with zero query parameters) is verified via `crypto.subtle.digest('SHA-256', ...)` against pinned digests in `packages/core-shell/src/model-manifest.ts` before caching permanently in the Origin Private File System (OPFS).
4. **Zero-Knowledge Encryption & Decryption:** PDF password encryption (`Protect PDF`) and decryption (`Unlock PDF`) execute locally via QPDF 12.4.4 WebAssembly (`@wasm-zoo/qpdf`); passwords and decrypted bytes never touch the network and are wiped on tab close.

For the full threat model and implementation details, read [`docs/SECURITY_AND_PRIVACY.md`](./docs/SECURITY_AND_PRIVACY.md).

---

## 2. Independently Auditing Our Claims

Anyone can audit the live application in two ways:

1. **Built-in Client-Side Privacy Audit Drawer:** Click the **Local-Only / Privacy Shield** indicator in the top navigation bar on any route to inspect live `PerformanceResourceTiming` entries, active CSP enforcement, and verified OPFS model SHA-256 digests in real time.
2. **Automated Zero-Egress E2E Harness:** Run the Playwright audit suite against the production static server enforcing `dist/_headers`:

```bash
ASTRO_TELEMETRY_DISABLED=1 pnpm run build
pnpm run test:e2e
```

`tests/e2e/verify-zero-egress.spec.ts` fails immediately if any tool performs an outbound `POST`/`PUT`/`PATCH`/`DELETE`, contacts any third-party host, attaches query strings to `/models/*`, `/wasm/*`, or `/ort/*`, triggers a CSP violation, or throws a console/page error.

---

## 3. Reporting a Vulnerability

If you discover a security or privacy issue — including a CSP weakness, XSS vector, unexpected network egress, checksum bypass, or dependency/WASM vulnerability — please report it responsibly rather than opening a public issue:

- **Preferred Channel:** Submit a private report via **GitHub Security Advisories** on [`Rajath4/allmytools`](https://github.com/Rajath4/allmytools/security/advisories/new).
- **What to Include:** Affected route or package, minimal reproduction steps, browser/OS version, and observed impact (e.g., network trace, CSP console error, or PoC).
- **Response Target:** We aim to acknowledge reports within **48 hours**, provide a triage assessment within **5 business days**, and coordinate disclosure once a fix and regression test are merged.
