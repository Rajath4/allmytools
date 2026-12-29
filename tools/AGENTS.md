---
description: Scoped rules for isolated utility tool modules under tools/
---

# `tools/` — Isolated Utility Plugin Rules

Every tool package under `tools/<id>/` is an independent workspace module (`@allmytools/<id>`) that plugs into the Astro shell without core rework.

## Mandatory Package Contract

1. **Execution Mode Priority:** Default every tool to `executionMode: 'local'` (100% browser Web Worker / WebGPU / WASM) to beat competitors on speed, latency, and UX. Only declare `executionMode: 'hybrid' | 'server'` when server-side logic genuinely produces materially better output quality than browser execution can achieve; if so, display an explicit pre-upload **Cloud-Assisted · Zero-Retention** disclosure, default to local when a local engine exists, and call only a first-party zero-retention API endpoint.
2. **Unrestricted Best Output (Zero Shadow Blockers):** Never replicate competitor freemium limits, artificial output downscaling, reduced capacity, locked "Pro" options, daily quotas, fake delays, watermarks, or shadow blockers. Always deliver the best possible result to every user; only genuine hardware/RAM safety limits via `device-guards.ts` are allowed.
3. **Exports (`package.json`):** Export `"."` pointing to `./src/Studio.tsx` and `"./manifest"` pointing to `./manifest.ts`. Declare `preact` and `@preact/signals` as `peerDependencies`.
4. **Zero Static Heavy Imports in UI (`Studio.tsx`):**
   - Keep `Studio.tsx` purely Preact UI + lightweight helpers from `@allmytools/core-shell`, `@allmytools/ui-primitives`, `@allmytools/storage-opfs`, and `@allmytools/worker-bridge`.
   - Load heavy compute engines (`@allmytools/pdf-shared-engine`, `fflate`, `onnxruntime-web`, etc.) **strictly lazily** via dynamic `await import(...)` on file drop or inside a dedicated ES module Web Worker (`new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })`).
   - Re-export shared heavy libraries from shared engine packages (like `tools/pdf-shared-engine/src/index.ts`) rather than duplicating direct npm dependencies across every tool.
5. **Resilience & Device Guardrails:**
   - Read adaptive size caps via `getAdaptiveMaxFileSizeMB(manifest)`.
   - Consume early dropped files (`getEarlyDroppedFiles()`) AND `?handoff=<uuid>` (`readAndPurgeHandoff`) inside `useEffect` on mount so homepage auto-routing and cross-route tool chaining work seamlessly.
   - Support 1-click local `"Try Sample"` via `<Dropzone sampleUrl={...} />`.
   - For PDF tools, always load via `loadPdfResilient()` and catch `PDF_ENCRYPTED` / `WRONG_PASSWORD` to open `<UnlockPdfModal />` inline.
   - For GPU/ML workers, always verify model SHA-256 via `loadVerifiedBinary()`, listen for WebGPU `device.lost`, keep `numThreads = 1` when `!crossOriginIsolated`, dispose tensors deterministically (`tensor.dispose()`), and process batches sequentially to protect VRAM.
   - For thumbnail grids, use bounded LRU ObjectURL pools (`PdfThumbnailPool`) with immediate `URL.revokeObjectURL()` eviction so 500-page PDFs stay under ~30 MB RAM.
6. **Post-Completion Chaining:** Always render `<ChainBar sourceTool={manifest.id} targetSlugs={manifest.chainTargets} getFiles={...} />` once output bytes exist.
7. **Initial Preset Config:** Accept `{ initialConfig?: Record<string, unknown> }` props on every `Studio.tsx` so Tier-2 SEO preset routes lock defaults cleanly.
