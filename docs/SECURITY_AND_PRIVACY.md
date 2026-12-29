# Security, Cryptographic Privacy & Licensing — allmytools.app

## 1. Zero-Upload Cryptographic Guarantee (Local-First Priority)

**Local-first execution is always Priority #1.** For every local tool (`executionMode: 'local'`, including **100% of Phase 1**), user files (portraits, passports, contracts, bank statements) are processed exclusively inside browser RAM / local OPFS and **never leave the device**. This guarantee is enforced at three independent layers:

1. **Browser Network Layer (Hardened HTTP CSP in `apps/web/dist/_headers`):**
   - `default-src 'self'`
   - `script-src 'self' 'sha256-...' 'wasm-unsafe-eval'` — `scripts/patch-csp-hashes.mjs` hashes all static inline `<script>` tags at build time, completely removing `'unsafe-inline'` and `'unsafe-eval'`.
   - `connect-src 'self' https://models.allmytools.app blob: data:` — prevents any outbound upload or third-party API/analytics request.
   - `worker-src 'self' blob:`, `img-src 'self' blob: data:`, `font-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`.
   - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`.
   - Per-route COOP/COEP (`Cross-Origin-Opener-Policy: same-origin` + `Cross-Origin-Embedder-Policy: require-corp`) is reserved strictly for Phase 2 multi-threaded WASM routes (e.g., `/convert-video*`) to maintain full Safari compatibility across Phase 1.

2. **Supply-Chain Integrity (SHA-256 Verification):**
   - Every `.onnx` model (`packages/core-shell/src/model-manifest.ts`) and `.wasm` binary (`packages/core-shell/src/runtime-checksums.ts`) is hashed via `crypto.subtle.digest('SHA-256')` inside `packages/storage-opfs/src/model-cache.ts` **before** `ort.InferenceSession.create()` or WebAssembly instantiation.
   - Tampered or corrupted OPFS entries throw `INTEGRITY_MISMATCH`, auto-evict, and re-verify cleanly.

3. **Automated Zero-Egress CI Enforcement (`tests/e2e/verify-zero-egress.spec.ts`):**
   - Serves `apps/web/dist/` through `scripts/serve-dist.mjs`, enforcing the exact production `dist/_headers` CSP.
   - Processes real images (42.26 MB `ormbg-q8.onnx`) and real PDFs (Target-200KB Compress, AES-256 Protect, AES-256 Unlock, Merge).
   - Fails CI immediately if **1** mutating HTTP request (`POST`/`PUT`/`PATCH`/`DELETE`), **1** third-party origin, **1** query param on model/WASM fetches, **1** `securitypolicyviolation`, or **1** console/page error occurs.

### 1.1 Scoped Server-Side Compute Governance (`hybrid` / `server` Tools)

If a future feature genuinely requires server-side processing to deliver best-in-class output quality that browser execution cannot match (for example, pixel-faithful Office `DOCX`/`XLSX`/`PPTX` ↔ `PDF` conversion or multi-GB AI/video workloads exceeding browser memory limits), server-side logic is permitted strictly under these four invariants:

1. **Earned Value-Add Only:** Local WebGPU/WASM must be evaluated first; server compute is approved only when it demonstrably improves output quality, format fidelity, or reliability over browser execution.
2. **Honest Pre-Upload Disclosure (Never Silent Uploads):** Server-assisted actions must never show the `● 0 Bytes Uploaded` shield. The UI must display a clear **Cloud-Assisted · Zero-Retention** badge before any upload, and `hybrid` tools must default to local execution with an explicit opt-in toggle for cloud quality.
3. **Per-Route First-Party CSP Scoping:** Global and local-route CSP remains locked to `connect-src 'self' https://models.allmytools.app blob: data:`. First-party API access (`https://api.allmytools.app` or same-origin `/api/*`) is granted strictly per-route in `_headers` for declared `hybrid`/`server` tools — still `0` third-party origins and `0` client analytics beacons.
4. **Zero-Retention Ephemeral Execution:** Files travel strictly over TLS into isolated stateless workers/containers, are never written to persistent storage or logs, and are purged immediately after returning the output.

---

## 2. Live Client-Side Privacy Audit Drawer

Users can audit privacy live at any moment by clicking `● 0 Bytes Uploaded` in the header or visiting `/privacy-architecture` or `/offline-mode`:
- **Live `PerformanceResourceTiming` Network Log:** Shows every read-only GET request, transfer size, and origin scope (`0 B` user bytes uploaded, `0` third-party calls).
- **Active Engine SHA-256 Registry:** Displays build-time and live-verified digests for every ONNX/WASM binary.
- **OPFS Cache Manager:** Displays `navigator.storage.estimate()` usage, cached model files, transient handoff count, Safari 7-day eviction notes, and a 1-click **Clear Cache** action.
- **Airplane Mode / Offline Verifier:** Displays live `navigator.onLine`, Service Worker registration state, and runs a local Web Crypto self-test.

---

## 3. PDF Encryption & Metadata Hygiene

- **Protect PDF (`/protect-pdf`):** Uses `@wasm-zoo/qpdf` (QPDF 12.4.4 WASM) to write genuine **PDF 2.0 AES-256 (R=6)** encryption with separate User & Owner passwords and granular print/copy/modify/annotate flags. Passwords stay strictly in transient RAM.
- **Metadata Scrubbing (`metadata-scrubber.ts`):** Strips both Info dictionary entries (`Title`, `Author`, `Subject`, `Keywords`, `Creator`, `Producer`, dates) and Catalog `/Metadata` XMP XML streams + embedded page `/Thumb` previews.

---

## 4. Phase 1 & Phase 2 Commercial Licensing Matrix

| Scope | Approved Licenses | Forbidden | Special Conditions |
| --- | --- | --- | --- |
| **Core Shell & Phase 1 Tools** | MIT, Apache-2.0, BSD, ISC, Zlib | AGPL-3.0 (MuPDF, Ghostscript), GPL-2.0/3.0, CC-BY-NC (BRIA RMBG) | Zero copyleft anywhere in core or Phase 1 |
| **Phase 2 Optional Plugins** | MIT, Apache-2.0, BSD, ISC, plus isolated LGPL-2.1/3.0 WASM | GPL codecs (`x264`, `x265`), AGPL | LGPL runtimes (`libheif-js`, LGPL-only `@ffmpeg/ffmpeg`) must be dynamically loaded inside isolated `tools/<id>/` workers with attribution |
