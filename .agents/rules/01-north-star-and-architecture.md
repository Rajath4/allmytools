---
description: Core architectural invariants, 4-layer plugin isolation, ToolManifest contract, and Phase 2 additive expansion boundary
---

# Rule 01 — North Star & Modular Plugin Architecture

## Execution Mode Priority (Local-First + Value-Add Server Escape Hatch)

1. **Priority #1 — Local-First (`executionMode: 'local'`, default):** Every tool MUST first be engineered to execute 100% inside the user's browser via WebGPU, WebAssembly, or native Web APIs to deliver the fastest performance, zero network latency, and best UX among all competitors. User file bytes never leave the device.
2. **Scoped Exception — Value-Add Server-Side (`executionMode: 'hybrid' | 'server'`):** Server-side processing is permitted **only** when browser execution genuinely cannot deliver best-in-class output quality, format fidelity, or memory reliability compared to top-3 competitors (e.g., pixel-accurate Office `DOCX`/`XLSX`/`PPTX` ↔ `PDF` conversion, multi-GB AI/media models beyond browser RAM, or live external lookups). Any server-assisted tool MUST use ephemeral zero-retention first-party APIs, clearly disclose cloud execution in the UI before upload, default to local when a hybrid mode exists, and keep all local-only routes strictly zero-egress.
3. **Always Best Output — Zero Artificial Crippling or Shadow Blockers:** When modeling tools after incumbent examples, **NEVER** copy their freemium capacity reductions, resolution downscaling, daily task limits, fake waiting queues, locked "Pro" controls, watermarks, or shadow blockers. Always deliver full-quality, unrestricted output to every user; the only allowable ceilings are genuine browser/device hardware crash guards (such as Safari's 16 MP canvas cap or mobile RAM safety limits).

## Four Strictly Isolated Layers

Every feature MUST respect this strict 4-layer separation:

1. **Layer 1 — Static Shell (`apps/web`, Astro 7.5 SSG):**
   - Renders complete SEO HTML, headings, breadcrumbs, reference cards, how-to prose, and reserved-height dropzone shells at build time with **0 KB render-blocking external JS**.
   - Only a `< 0.5 KB` inline `<head>` bootstrapper handles zero-flash theme restoration and early intent capture (`window.__AMT_EARLY__`).
2. **Layer 2 — Tool UI Island (`tools/<id>/src/Studio.tsx`, Preact + Signals):**
   - Hydrates lazily via `client:intent` (first drag, drop, paste, click, `⌘K`, `?handoff=`, or `requestIdleCallback`).
   - Must remain `<= 35 KB` gzipped. **Never** statically import `onnxruntime-web`, `@cantoo/pdf-lib`, `pdfjs-dist`, `@wasm-zoo/qpdf`, `@pdf-lib/fontkit`, or `fflate` at module top-level in any `.tsx` UI file.
   - Communicates with workers via `@allmytools/worker-bridge` (`Transferable` `ArrayBuffer`s) and chains outputs across Astro MPA routes exclusively through `@allmytools/storage-opfs` (`writeHandoff` / `readAndPurgeHandoff` under `/handoff/<uuid>`, 15-min TTL, auto-purged on read).
3. **Layer 3 — Local Compute Worker (`tools/<id>/src/worker.ts` or `@allmytools/pdf-shared-engine`):**
   - Executes all local AI inference, PDF rewriting, image transcoding, encryption, and ZIP streaming off the main UI thread.
   - For all `executionMode: 'local'` tools (100% of Phase 1), user file bytes NEVER leave Layer 3.
   - Dispose GPU/WASM tensors deterministically (`tensor.dispose()`) after every item in sequential batches; use `createScratchpad()` (OPFS `FileSystemSyncAccessHandle`) for large merges/ZIPs.
4. **Layer 4 — Static Asset / Model CDN & Optional Ephemeral First-Party Compute API:**
   - **Read-Only Asset/Model CDN (`https://models.allmytools.app` & same-origin `/models/*`, `/wasm/*`, `/ort/*`):** Strictly read-only `GET` requests for immutable 1-year TTL binaries with SHA-256 verification before execution and zero query parameters.
   - **Optional Value-Add Server Compute (same-origin `/api/*` or `https://api.allmytools.app`):** Permitted ONLY for tools explicitly declared `executionMode: 'hybrid' | 'server'` where server-side logic truly adds output quality value. Must run over TLS in ephemeral zero-retention compute with immediate cleanup and zero third-party data sharing.

## Declarative `ToolManifest` Single Source of Truth

Every tool MUST export a declarative `ToolManifest` registered in `packages/core-shell/src/registry.ts` specifying:
- `id`, verb-first `slug`, `category`, `phase` (`1 | 2`), and `executionMode` (`'local'` default | `'hybrid'` | `'server'`)
- `acceptsMime`, `acceptsExt`
- Adaptive guardrails: `maxFileSizeMB` (desktop) & `mobileMaxFileSizeMB` (mobile / `<= 4 GB` RAM)
- `maxBatchCount`, `requiresCOI` (`true` ONLY when engine requires `SharedArrayBuffer` / COOP+COEP)
- `sampleAssetUrl` + `sampleAssetName` for instant 1-click "Try Sample" onboarding
- `engines[]` with `url`, `localUrl`, `sha256`, `sizeBytes`
- `chainTargets[]` for zero-copy "Continue with..." handoffs
- `seo` + optional `presets[]`

## Phase 2 Additive Expansion Rule

The enterprise shell, design system, Worker RPC bridge, OPFS cache/handoff, SEO generator, i18n router, and CSP boundary are complete. New utilities MUST be added strictly as self-contained packages under `tools/<id>/` and registered via `ToolRegistry` + `ToolStudioRouter` without re-architecting the core shell.

## Dead Code & Obsolete Implementation Hygiene

Keep the codebase lean, single-path, and free of rot as implementations evolve:
- **Delete on Change & Discovery:** Whenever an algorithm, model, UI flow, route, or helper is replaced—or whenever unreachable, unused, or unwanted code is discovered—immediately delete the obsolete files, functions, exports, types, state fields, branches, stale assets, and unused npm dependencies in the same task.
- **No Commented-Out Legacy Blocks:** Never keep commented-out code, "just in case" parallel implementations, or unused feature flags; Git history is the archive.
- **Clean Up All References:** Update manifests, `package.json` exports, CI scripts, tests, and docs when removing dead code, then verify zero broken imports or regressions via build + unit/E2E tests.

## Git Auto-Commit Rule

Automatically commit changes as soon as each implementation, fix, or doc/rule update is completed and verified (build/tests passing for the changed scope). Always check `git status --short`, stage only scoped files (never stray temp files, secrets, or ignored binaries), and write a clear Conventional Commit message (`feat(...)`, `fix(...)`, `docs(...)`, `refactor(...)`, `chore(...)`) so completed work is never left uncommitted.
