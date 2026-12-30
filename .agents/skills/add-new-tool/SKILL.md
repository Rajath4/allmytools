---
name: add-new-tool
description: >-
  End-to-end runbook for implementing and registering a new isolated utility
  tool plugin in tools/<id>/ for allmytools.app (local-first by default for peak
  speed and UX, with an opt-in zero-retention server-side path when server logic
  genuinely delivers better output quality). Use whenever adding a Phase 2
  utility or any new core tool.
---

# Add a New Isolated Tool Plugin (`tools/<id>/`)

Follow this exact procedure so every new tool matches the Phase 1 enterprise release bar with zero core shell rework.

## 1. Pre-Implementation Gate (Benchmark, Execution Mode & License Audit)

1. **Benchmark top 3 category leaders (Strip Out All Freemium Limits & Shadow Blockers):** Identify every must-have feature, pro option, and common frustration (paywalls, downscaled outputs, file/page caps, daily quotas, fake wait queues, locked controls, watermarks) in the top 3 incumbents. **Never copy any artificial limit, quality reduction, capacity throttle, or shadow blocker** from competitor examples — always ship the full, highest-quality output to every user, keeping limits strictly to real browser/device hardware crash protection.
2. **Execution Mode Decision Gate (Local-First Priority):**
   - **Priority #1 — `executionMode: 'local'` (default):** Always design for 100% browser-side execution (WebGPU / WASM / Web APIs) first so users get instant zero-latency performance, best-in-class UX, and zero uploads.
   - **Value-Add Exception — `executionMode: 'hybrid' | 'server'`:** Use server-side logic **only** if browser execution genuinely cannot deliver best-in-class output quality, format fidelity, or memory reliability compared to top-3 competitors (e.g., pixel-perfect Office `DOCX`/`XLSX`/`PPTX` ↔ `PDF` conversion or multi-GB AI/media models). Document the value-add rationale in the PR and follow these mandatory guardrails:
     - Never show `● 0 Bytes Uploaded` or `100% Local` for server-executed work; render an explicit **Cloud-Assisted · Zero-Retention** disclosure before upload.
     - For `hybrid` tools, default to local execution and make Cloud mode an explicit opt-in toggle.
     - Route requests exclusively to a first-party, TLS-encrypted, ephemeral zero-retention API (same-origin `/api/*` or `https://api.allmytools.app`) with immediate post-response cleanup and per-route `connect-src` scoping in `scripts/patch-csp-hashes.mjs`.
3. **Audit commercial licensing:**
   - Prefer **MIT / Apache-2.0 / BSD / ISC** libraries.
   - **Never** add AGPL-3.0, GPL-2.0/3.0 (e.g., FFmpeg `x264`/`x265`), or CC-BY-NC models into client bundles.
   - If a Phase 2 client codec requires **LGPL-2.1/3.0** (`libheif-js`, LGPL-only `@ffmpeg/ffmpeg`), isolate its WASM binary dynamically inside the tool's own worker without bundling it into shared packages or compiling in GPL codecs.
4. **Check `SharedArrayBuffer` requirement:** Set `requiresCOI: false` whenever possible (single-threaded WASM SIMD or WebGPU). Only set `requiresCOI: true` when multi-threaded pthreads WASM is unavoidable, and restrict `COOP`/`COEP` headers strictly to that tool's URL pattern in `scripts/patch-csp-hashes.mjs`.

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
- Follow `.agents/skills/design-identity-and-ui-craft/SKILL.md`: use ONLY semantic design tokens (`bg-surface`, `border-line`, `text-ink`, `bg-action`, `border-accent`, `bg-verified-soft`, etc.), zero `slate-*`/`teal-*`/`indigo-*` classes, zero AI-slop sparkle icons, and enterprise production labels.
- Accept `{ initialConfig?: Record<string, unknown> }` so Tier-2 SEO presets lock defaults cleanly.
- Consume early dropped files (`getEarlyDroppedFiles()`) AND OPFS cross-route handoffs (`readAndPurgeHandoff`) inside `useEffect`.
- Render `<StudioHeader>` at the top of every studio with file metadata (or concise pre-drop specs), live `<TelemetryPill>`, and a consistent 1-click `Reset` trigger once files are loaded.
- Use `<Dropzone>` with `getAdaptiveMaxFileSizeMB(manifest)` and a real local `sampleAssetUrl` in `apps/web/public/samples/` — never duplicate a preset page's header badge inside the dropzone.
- Keep the default surface 1-click intuitive; place pro controls inside `<CollapsibleSection>` accordions; render `<AlertBanner>` for errors/advisories and accessible `<ProgressBanner>` (`aria-live="polite"`).
- Render `<ChainBar sourceTool={manifest.id} targetSlugs={manifest.chainTargets} getFiles={...} />` post-completion.
- Never statically import heavy engines (`onnxruntime-web`, `pdf-lib`, `ffmpeg`, `duckdb`, `tesseract`, `fflate`) in `Studio.tsx` — keep them in `worker.ts` or behind dynamic `await import(...)`.

## 3. Wire Into the Shell (Single-Source Registry)

1. **Workspace Dependency:** Add `"@allmytools/<id>": "workspace:*"` to `apps/web/package.json` and run `pnpm install` under Node 24.
2. **Runtime Binaries (if WASM/ONNX):**
   - Copy WASM/worker assets into `apps/web/public/wasm/` (or `public/models/`) via `scripts/copy-runtime-assets.mjs` so SHA-256 digests land in `packages/core-shell/src/runtime-checksums.ts` (or `model-manifest.ts`).
   - Load binaries inside the worker strictly through `loadVerifiedBinary()` from `@allmytools/storage-opfs`.
3. **Register Manifest:** Add the tool entry to `TOOL_REGISTRY` in `packages/core-shell/src/registry.ts` (verb-first root `slug`, `executionMode: 'local' | 'hybrid' | 'server'`, `seo.title <= 60 chars`, 3 `howToSteps`, `>= 2` `edgeCases`, `>= 2` `qa`, valid `chainTargets`) and add its `id` to the relevant Hub in `HUB_DEFINITIONS`.
4. **Register Lazy Studio Loader:** Add `'<id>': () => import('@allmytools/<id>')` to `LOADERS` in `apps/web/src/components/ToolStudioRouter.tsx`.
5. **Localize Across All 48 Locales:**
   - Add ASCII localized slugs for every locale in `scripts/i18n-slugs.mjs` / `scripts/i18n-slugs-rest.mjs`, then run `node scripts/generate-localized-slugs.mjs`.
   - Add native `name`, `tagline`, and `h1` entries for every locale, then run `node scripts/generate-i18n-dictionaries.mjs` and `node scripts/generate-i18n-redirects.mjs`.
6. **Update CI Budgets & Tests:**
   - Add the new canonical EN slug and localized slugs to `scripts/check-budgets.mjs`.
   - Update route count assertions in `tests/unit/registry-seo.test.ts` and add engine unit tests in `tests/unit/`.
   - Add a real end-to-end test in `tests/e2e/full-suite.spec.ts`. For `executionMode: 'local'` tools, add a zero-egress assertion in `tests/e2e/verify-zero-egress.spec.ts`; for `hybrid`/`server` tools, assert scoped first-party API egress only (`0` third-party hosts, `0` analytics beacons) and visible pre-upload Cloud-Assisted disclosure.
7. **Per-Route Headers (if `requiresCOI: true` or `executionMode !== 'local'`):** Add the tool's route pattern block (`/<slug>*`) in `scripts/patch-csp-hashes.mjs` for per-route `COOP`/`COEP` and/or first-party API `connect-src` allowances without loosening global defaults.

## 4. Validate Before Finishing

Run the `verify-and-polish-release` skill:
1. Build with Node 24 (`ASTRO_TELEMETRY_DISABLED=1`), patch CSP hashes, and pass `scripts/check-budgets.mjs` (confirm new UI island chunk `<= 35 KB gz`, CSS `<= 14 KB gz`, HTML `<= 18 KB gz`).
2. Pass `vitest run`.
3. Pass Playwright `verify-zero-egress.spec.ts` & `full-suite.spec.ts` (0 uploads on local tools; scoped first-party zero-retention API + explicit UI disclosure on approved `hybrid`/`server` tools; 0 third-party calls, 0 CSP violations, 0 console errors), and visually inspect desktop (Light/Dark) + mobile 390px screenshots.
4. **Auto-Commit:** Once all checks pass, inspect `git status --short`, stage the scoped files, and create a Conventional Commit (`feat(<id>): ...`) automatically before finishing.
