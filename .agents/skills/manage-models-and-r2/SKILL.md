---
name: manage-models-and-r2
description: >-
  Runbook for fetching, SHA-256 verifying, syncing, and deploying ONNX AI
  models, WASM runtimes, and static site assets to Cloudflare Static Assets and
  Cloudflare R2 (models.allmytools.app). Use when adding or upgrading AI models,
  updating WASM dependencies, or preparing production deployment.
---

# Manage ONNX Models, WASM Checksums & Cloudflare R2 Deployment

All AI models and WASM binaries are immutable, read-only `GET` artifacts verified cryptographically via `crypto.subtle.digest('SHA-256')` before execution.

## 1. Updating Self-Hosted WASM Runtimes (`ort/`, `wasm/`)

Whenever `onnxruntime-web`, `pdfjs-dist`, or `@wasm-zoo/qpdf` is upgraded:

```bash
node scripts/copy-runtime-assets.mjs
```

This script:
1. Copies `ort-wasm-simd-threaded*.{wasm,mjs}` into `apps/web/public/ort/`.
2. Copies `pdf.worker.mjs` (and `standard_fonts/`) into `apps/web/public/wasm/`.
3. Copies `qpdf-core.wasm`, `qpdf-core.js`, and `browser-qpdf.js` into `apps/web/public/wasm/`.
4. Recomputes exact SHA-256 hashes and byte sizes into `packages/core-shell/src/runtime-checksums.ts`.

## 2. Downloading & Verifying ONNX Models Locally

Large `.onnx` weights are gitignored (`apps/web/public/models/*.onnx`) while their verified checksums are committed in `packages/core-shell/src/model-manifest.ts`.

```bash
node scripts/fetch-models.mjs
```

- Downloads Apache-2.0 `ormbg-q8.onnx` (~42.26 MB) into `apps/web/public/models/ormbg-q8.onnx`.
- Computes SHA-256 + byte size and updates both `apps/web/public/models/manifest.json` and `packages/core-shell/src/model-manifest.ts`.
- To add another model (e.g., MIT `birefnet-lite-fp16.onnx` 2K HD), add its entry in `scripts/fetch-models.mjs` with exact `inputShape` and `normalization` (`mean`, `std`, `applySigmoid`), run `fetch-models.mjs`, and verify inference in `tools/bg-remover/src/worker.ts`.

## 3. Generating the Production Cloudflare R2 Manifest

```bash
node scripts/sync-r2-models.mjs
```

Inspect `r2-manifest.json` to verify all immutable keys (`models/*`, `wasm/*`, `ort/*`), byte sizes, and SHA-256 checksums.

> **Assets > 25 MiB:** Files exceeding the Cloudflare Workers 25 MiB asset limit are excluded by `.assetsignore` and must define `r2Url`/`cdnUrl` plus a matching upload line in `.github/workflows/sync-r2-models.yml`. `loadVerifiedBinary` prefers the CDN on deployed hosts and stays local-first on localhost/127.0.0.1. ORT's `ort-wasm-simd-threaded.jsep.wasm` is loaded via `loadVerifiedBinary` and passed through `ort.env.wasm.wasmBinary`. Enforced by `tests/unit/asset-delivery.test.ts`.

### Required R2 Custom Domain (`models.allmytools.app`) Headers
Mount the R2 bucket on custom domain `models.allmytools.app` behind Cloudflare Edge Cache (0 Worker invocations, >99% edge hit rate, $0/mo through 10M users) with Transform / Response Headers:
```text
Cache-Control: public, max-age=31536000, immutable
Access-Control-Allow-Origin: https://allmytools.app
Cross-Origin-Resource-Policy: cross-origin
X-Content-Type-Options: nosniff
```

## 4. Deploying the Static Shell (`apps/web/wrangler.jsonc`)

1. Build and verify budgets + CSP hashes:
   ```bash
   ASTRO_TELEMETRY_DISABLED=1 node apps/web/node_modules/astro/bin/astro.mjs build --root apps/web
   node scripts/patch-csp-hashes.mjs
   node scripts/check-budgets.mjs
   ```
2. Deploy `apps/web/dist/` using Wrangler (`apps/web/wrangler.jsonc` configures Cloudflare Workers Static Assets with `html_handling: "drop-trailing-slash"` and `not_found_handling: "404-page"` so canonical URLs without a trailing slash return 200).
3. Verify live HTTP response headers on `https://allmytools.app` match `apps/web/dist/_headers` (strict SHA-256 CSP, HSTS preload, `nosniff`, `frame-ancestors 'none'`).
