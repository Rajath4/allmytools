---
description: Zero-upload security model, strict SHA-256 CSP, supply-chain verification, Safari guardrails, and MIT/Apache-2.0 licensing hygiene
---

# Rule 02 — Security, Cryptographic Privacy, Safari Guardrails & Licensing

## Zero-Exfiltration Boundary

- **Strict CSP (`apps/web/dist/_headers`):**
  - `default-src 'self'`
  - `script-src 'self' 'sha256-...' 'wasm-unsafe-eval'` — **NEVER** leave `'unsafe-inline'` or `'unsafe-eval'` in production `script-src`. Always run `node scripts/patch-csp-hashes.mjs` post-build.
  - `connect-src 'self' https://models.allmytools.app blob: data:` — blocks any accidental third-party upload or API call at the browser network layer.
  - `worker-src 'self' blob:`, `img-src 'self' blob: data:`, `font-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`.
  - Always include `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and restrictive `Permissions-Policy`.
- **Zero Client Analytics or Beacons:** NEVER add Google Analytics, Meta/ad pixels, Sentry/session replay, Google Fonts CDN, unpkg/jsDelivr CDN scripts, or Cloudflare Web Analytics JS (`static.cloudflareinsights.com`). Monitoring is strictly server-side Cloudflare Edge HTTP Analytics + Search Console/CrUX.
- **No Global COOP/COEP:** Phase 1 tools run single-threaded WASM or WebGPU so Safari remains 100% compatible without `Cross-Origin-Embedder-Policy`. Apply `COOP: same-origin` + `COEP: require-corp` **strictly per-route** in `_headers` ONLY for Phase 2 multi-threaded WASM routes (e.g., `/convert-video*`) where `manifest.requiresCOI === true`.

## Supply-Chain Integrity & Privacy Transparency

- Every fetched `.onnx` or `.wasm` binary MUST pass `loadVerifiedBinary()` (`crypto.subtle.digest('SHA-256')`) against `packages/core-shell/src/model-manifest.ts` or `runtime-checksums.ts` before passing bytes to `ort.InferenceSession.create()` or `WebAssembly.compile()`/`instantiate()`.
- Every verified engine load records its checksum into the `storage-opfs` ledger so the interactive **Client-Side Privacy Audit Drawer** reflects live `PerformanceResourceTiming`, SHA-256 digests, OPFS usage, and offline Service Worker status in real time.
- Never log, persist, or transmit PDF passwords (Protect/Unlock/UnlockPdfModal); passwords remain strictly in transient RAM.

## Safari & Mobile Resilience Guardrails

- **iOS Safari 16 MP Canvas Cap:** Detect Safari/WebKit via `detectDeviceProfile()` and clamp canvases above `16,777,216` pixels (`4096×4096`) via `computeSafeDimensions()`, displaying a transparent user notice.
- **Safari 7-Day OPFS Eviction:** Always treat OPFS cache reads as recoverable — if evicted or corrupted, re-fetch cleanly with progress UI and re-verify SHA-256.
- **Adaptive Memory Caps:** Enforce `getAdaptiveMaxFileSizeMB(manifest)` (`25 MB` images / `80 MB` PDFs on mobile or `<= 4 GB` RAM vs `50 MB` / `250 MB` desktop).
- **EXIF Orientation:** Always decode user images with `createImageBitmap(blob, { imageOrientation: 'from-image' })`.

## Commercial Licensing Gate

- **Allowed freely in core & Phase 1:** MIT, Apache-2.0, BSD-2/3-Clause, ISC, Zlib.
- **Forbidden in core:** AGPL-3.0 (e.g., MuPDF, Ghostscript WASM), GPL-2.0/3.0 (e.g., FFmpeg compiled with `libx264`/`libx265`), CC-BY-NC (e.g., BRIA RMBG).
- **Phase 2 LGPL Exception:** LGPL-2.1/3.0 libraries (`libheif-js`, LGPL-only `@ffmpeg/ffmpeg`) may ONLY be dynamically loaded inside isolated Phase 2 tool workers with proper license attribution and zero GPL codecs enabled.
