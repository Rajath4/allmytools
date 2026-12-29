---
name: add-new-tool
description: >-
  End-to-end runbook for implementing and registering a new isolated local-first
  utility tool plugin in tools/<id>/ for allmytools.app. Use whenever adding a
  Phase 2 utility (e.g., AVIF/WebP/JXL converter, HEIC converter, OCR, FFmpeg
  media tool, CSV/DuckDB explorer, developer formatter) or any new core tool.
---

# Add a New Isolated Tool Plugin (`tools/<id>/`)

Follow this exact procedure so every new tool matches the Phase 1 enterprise release bar with zero core shell rework.

## 1. Pre-Implementation Gate (Benchmark & License Audit)

1. **Benchmark top 3 category leaders:** Identify every must-have feature, pro option, and common frustration (paywalls, file caps, watermarks, missing batch export) in the top 3 incumbents and design a demonstrably superior local-first workflow.
2. **Audit commercial licensing:**
   - Prefer **MIT / Apache-2.0 / BSD / ISC** client-side libraries.
   - **Never** add AGPL-3.0, GPL-2.0/3.0 (e.g., FFmpeg `x264`/`x265`), or CC-BY-NC models.
   - If a Phase 2 codec requires **LGPL-2.1/3.0** (`libheif-js`, LGPL-only `@ffmpeg/ffmpeg`), isolate its WASM binary dynamically inside the tool's own worker without bundling it into shared packages or compiling in GPL codecs.
3. **Check `SharedArrayBuffer` requirement:** Set `requiresCOI: false` whenever possible (single-threaded WASM SIMD or WebGPU). Only set `requiresCOI: true` when multi-threaded pthreads WASM is unavoidable, and restrict `COOP`/`COEP` headers strictly to that tool's URL pattern in `scripts/patch-csp-hashes.mjs`.

## 2. Scaffold the Isolated Package

Create `tools/<id>/`:

```text
tools/<id>/
├── package.json        # name: "@allmytools/<id>", exports "." -> ./src/Studio.tsx, "./manifest" -> ./manifest.ts
├── manifest.ts         # exports manifest from @allmytools/core-shell
└── src/
    ├── worker.ts       # off-thread WASM/WebGPU compute via exposeWorkerHandlers()
    └── Studio.tsx      # Preact UI island (<= 35 KB gz; zero static heavy imports!)
```

### Mandatory `Studio.tsx` Requirements
- Accept `{ initialConfig?: Record<string, unknown> }` so Tier-2 SEO presets lock defaults cleanly.
- Consume early dropped files (`getEarlyDroppedFiles()`) AND OPFS cross-route handoffs (`readAndPurgeHandoff`) inside `useEffect`.
- Use `<Dropzone>` with `getAdaptiveMaxFileSizeMB(manifest)` and a real local `sampleAssetUrl` in `apps/web/public/samples/`.
- Keep the default surface 1-click intuitive; place pro controls inside `<CollapsibleSection>` accordions.
- Display a live `<TelemetryPill>` and accessible `<ProgressBanner>` (`aria-live="polite"`).
- Render `<ChainBar sourceTool={manifest.id} targetSlugs={manifest.chainTargets} getFiles={...} />` post-completion.
- Never statically import heavy engines (`onnxruntime-web`, `pdf-lib`, `ffmpeg`, `duckdb`, `tesseract`, `fflate`) in `Studio.tsx` — keep them in `worker.ts` or behind dynamic `await import(...)`.

## 3. Wire Into the Shell (Single-Source Registry)

1. **Workspace Dependency:** Add `"@allmytools/<id>": "workspace:*"` to `apps/web/package.json` and run `pnpm install` under Node 24.
2. **Runtime Binaries (if WASM/ONNX):**
   - Copy WASM/worker assets into `apps/web/public/wasm/` (or `public/models/`) via `scripts/copy-runtime-assets.mjs` so SHA-256 digests land in `packages/core-shell/src/runtime-checksums.ts` (or `model-manifest.ts`).
   - Load binaries inside the worker strictly through `loadVerifiedBinary()` from `@allmytools/storage-opfs`.
3. **Register Manifest:** Add the tool entry to `TOOL_REGISTRY` in `packages/core-shell/src/registry.ts` (verb-first root `slug`, `seo.title <= 60 chars`, 3 `howToSteps`, `>= 2` `edgeCases`, `>= 2` `qa`, valid `chainTargets`) and add its `id` to the relevant Hub in `HUB_DEFINITIONS`.
4. **Register Lazy Studio Loader:** Add `'<id>': () => import('@allmytools/<id>')` to `LOADERS` in `apps/web/src/components/ToolStudioRouter.tsx`.
5. **Localize Across All 6 Languages:**
   - Add native slugs for `es`, `de`, `fr`, `pt`, `hi`, `ja` in `LOCALIZED_SLUGS` (`packages/core-shell/src/registry.ts`).
   - Add native `name`, `tagline`, and `h1` entries to `I18N_STRINGS` (`apps/web/src/i18n/dictionaries.ts`).
6. **Update CI Budgets & Tests:**
   - Add the new canonical EN slug and localized slugs to `scripts/check-budgets.mjs`.
   - Update route count assertions in `tests/unit/registry-seo.test.ts` and add engine unit tests in `tests/unit/`.
   - Add a real end-to-end test in `tests/e2e/full-suite.spec.ts` and zero-egress assertion in `tests/e2e/verify-zero-egress.spec.ts`.
7. **Per-Route COOP/COEP (only if `requiresCOI: true`):** Add the tool's route pattern block (`/<slug>*`) in `scripts/patch-csp-hashes.mjs`.

## 4. Validate Before Finishing

Run the `verify-and-polish-release` skill:
1. Build with Node 24 (`ASTRO_TELEMETRY_DISABLED=1`), patch CSP hashes, and pass `scripts/check-budgets.mjs` (confirm new UI island chunk `<= 35 KB gz`, CSS `<= 14 KB gz`, HTML `<= 18 KB gz`).
2. Pass `vitest run`.
3. Pass Playwright `verify-zero-egress.spec.ts` & `full-suite.spec.ts` with 0 uploads, 0 CSP violations, 0 console errors, and visually inspect desktop (Light/Dark) + mobile 390px screenshots.
