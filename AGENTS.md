---
description: Authoritative engineering rules, architecture invariants, budgets, and gotchas for allmytools.app
---

# allmytools.app — Project Rules & Agent Constitution

> **North Star Motto:** "Build the #1 enterprise-grade, modern, premium, local-first utility platform in the world—intuitive at first click, engineered for peak SEO and performance, and relentlessly better than the top 3 incumbents on every feature we ship."

## 1. Five Non-Negotiable Principles

1. **Local-First Priority (Server-Side Only When It Truly Adds Value):** First priority for every tool we build is 100% browser-side execution via WebGPU, WebAssembly, and Web APIs — delivering the best performance, instant zero-latency UX, zero file uploads, and near-zero infrastructure cost ($0/mo through 10M users on Cloudflare Static Assets + R2 Edge Cache). **However, if a specific feature genuinely requires server-side logic to achieve best-in-class output quality, format fidelity, or capability that browser compute cannot match** (e.g., high-fidelity Office/DOCX/XLSX/PPTX conversion, multi-GB AI/video workloads exceeding browser RAM, or live external lookups), a server-side implementation is allowed — strictly as an opt-in or clearly disclosed, zero-retention, first-party API route (`executionMode: 'hybrid' | 'server'`) that never compromises the cryptographic zero-egress guarantee of local-first tools.
2. **Benchmark & Outperform Top 3 Incumbents (Never Copy Their Paywall Caps):** Before shipping any tool, benchmark against the top 3 category leaders (e.g., remove.bg, iLovePDF, Smallpdf) to beat their best output quality and UX — **never replicate their freemium limits, downgraded free-tier quality, locked "Pro" buttons, daily quotas, fake processing delays, or shadow blockers.**
3. **State-of-the-Art Enterprise UX:** Swiss utilitarian clarity combined with futuristic local-compute cues — instant above-the-fold dropzones, live compute telemetry pills, 60fps canvases, zero-flash Light/Dark themes, `⌘K` Command Palette, and mobile-first 390px touch layouts.
4. **SEO-First & Performance-Obsessed:** Sub-second Core Web Vitals, verb-first root URLs (`/remove-background`, `/compress-pdf-to-200kb`), zero orphan pages, and 2026-compliant structured data.
5. **Zero Friction, Best Output Always & Zero Shadow Blockers:** Strictly NO watermarks, NO forced login walls, NO ads, NO pop-ups, NO artificial resolution/file/page/batch caps, NO degraded preview-only outputs, NO artificial cooldowns, and NO shadow blockers to manufacture paid tiers. Always give every user the highest-quality output and full engine capability; the **only** permitted bounds are genuine hardware/browser memory safety guards (e.g., iOS Safari 16 MP canvas ceiling or mobile OOM prevention). Keep defaults 1-click intuitive while placing unlocked pro-grade controls (exact DPI, Target-KB, AI model tiers, brush feathering, AES-256 flags, XMP scrub, batch rules) in collapsible inspector accordions.

## 2. Enforced Production Budgets (CI Gates)

Every PR/build MUST pass `node scripts/check-budgets.mjs` and Playwright zero-egress verification:

- **Landing HTML:** `<= 18 KB` gzipped (Phase 1 baseline: `8.95 KB gz`)
- **Global CSS (Tailwind v4 Oxide):** `<= 14 KB` gzipped (Phase 1 baseline: `10.31 KB gz`)
- **Initial Render-Blocking External JS:** `0 KB` in `<head>` (only a `< 0.5 KB` inline anti-FOUC theme & early-intent bootstrapper)
- **Active Tool UI Island Chunk:** `<= 35 KB` gzipped (Phase 1 studios: `1.98–8.91 KB gz`); heavy WASM/ONNX/PDF libraries MUST stay lazy behind dynamic `import()` or ES module Web Workers
- **Core Web Vitals:** `LCP <= 1.2s`, `INP <= 80ms`, `CLS = 0.00`
- **Zero-Egress & Server-Assisted Security:** On all local-first routes (`executionMode: 'local'`, including 100% of Phase 1): `0` outbound POST/PUT/PATCH/DELETE calls, `0` third-party origins, `0` query params on `/models/*`, `/wasm/*`, `/ort/*`, `0` CSP violations, `0` console/page errors, `0` client analytics beacons (no GA, no Cloudflare Web Analytics JS). On approved server-assisted routes (`executionMode: 'hybrid' | 'server'`): allow strictly scoped first-party TLS API calls (same-origin `/api/*` or `api.allmytools.app`) with explicit pre-upload UI disclosure, zero persistent file retention, and still `0` third-party origins / `0` analytics beacons / `0` CSP violations.
- **SEO Schema:** `WebApplication` + `BreadcrumbList` on tools/presets, `WebSite` + `SearchAction` + `ItemList` on hubs. **NEVER emit deprecated `FAQPage` JSON-LD** (retired May 7, 2026).

## 3. Monorepo & Runtime Setup

- **Node.js:** `>= 22.23.4` (`.nvmrc` pinned to `24`; Astro 7.5 + Vite 8 + Rolldown require Node 22.23.4+)
- **Package Manager:** `pnpm@10` + Turborepo (`pnpm-workspace.yaml`: `apps/*`, `packages/*`, `tools/*`)
- **Layout:**
  - `apps/web/` — Astro 7.5 static shell, `client:intent` directive, 41 canonical EN routes + 66 localized i18n routes (`es, de, fr, pt, hi, ja`), partitioned XML sitemaps, PWA (`sw.js`, `manifest.webmanifest`), Cloudflare `wrangler.jsonc`
  - `packages/core-shell/` — `ToolManifest`, `ToolRegistry`, 26 presets, lean `@allmytools/core-shell/client` runtime export, SEO/JSON-LD builders, device/Safari guards, verified checksum manifests
  - `packages/storage-opfs/` — `crypto.subtle` SHA-256 verifier, permanent OPFS model cache, `FileSystemSyncAccessHandle` scratchpad, transient `/handoff/<uuid>` cross-route tool chaining
  - `packages/worker-bridge/` — Typed Worker RPC + Transferable `ArrayBuffer` + progress + cancellation + structured errors
  - `packages/ui-primitives/` — `BrandMark`, `StudioHeader`, `AlertBanner`, `ExportNotice`, `WindowDropOverlay`, `Dropzone`, `SplitSlider`, `CollapsibleSection`, `CommandPalette`, `PrivacyAuditDrawer`, `UnlockPdfModal`, `ChainBar`, `TelemetryPill`, `ProgressBanner`
  - `tools/*/` — Isolated plug-and-play tool packages (`bg-remover`, `pdf-shared-engine`, and 9 PDF studios)
  - `scripts/` — `copy-runtime-assets.mjs`, `fetch-models.mjs`, `generate-samples.mjs`, `patch-csp-hashes.mjs`, `serve-dist.mjs`, `check-budgets.mjs`, `sync-r2-models.mjs`
  - `tests/unit/` (Vitest) & `tests/e2e/` (Playwright Chromium against strict `_headers` server)

## 4. Licensing Hygiene (Non-Negotiable)

- **Phase 1 Core & Tools:** 100% permissive **MIT / Apache-2.0** (`Astro`, `Preact`, `Tailwind`, `onnxruntime-web`, `ORMBG`, `BiRefNet_lite`, `@cantoo/pdf-lib`, `pdfjs-dist`, `@wasm-zoo/qpdf`, `@pdf-lib/fontkit`, `fflate`). **NEVER** introduce AGPL-3.0 (MuPDF, Ghostscript WASM) or CC-BY-NC non-commercial models (BRIA RMBG).
- **Phase 2 Expansion:** Any LGPL runtime (`libheif-js` LGPL-3.0, `@ffmpeg/ffmpeg` LGPL-2.1) MUST stay dynamically isolated inside its own `tools/<id>/` WASM worker without compiling in GPL-restricted codecs (`x264`/`x265`).

## 5. Critical Engineering Gotchas (Learned in Phase 1)

1. **Tailwind v4 Workspace Scanning:** `apps/web/src/styles/global.css` MUST retain `@source "../../../../packages/ui-primitives/src";` and `@source "../../../../tools";` so Tailwind v4 Oxide compiles classes used in workspace packages and tools.
2. **ONNX Runtime Without Global COOP/COEP:** Phase 1 omits global COOP/COEP headers for Safari compatibility. Always keep `ort.env.wasm.numThreads = crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1` so WASM SIMD never stalls waiting for `SharedArrayBuffer`.
3. **ORMBG WebGPU `MaxPool ceil_mode`:** `onnxruntime-web@1.31.1`'s WebGPU EP does not yet execute `MaxPool` with `ceil_mode=1`. Keep `ormbg-q8` routed to WASM SIMD and retain the runtime `session.run()` try/catch WASM fallback for all WebGPU models (e.g., `birefnet-lite-fp16`).
4. **Hardened SHA-256 CSP:** `scripts/patch-csp-hashes.mjs` locks exact SHA-256 hashes of inline scripts into `apps/web/dist/_headers` (no `'unsafe-inline'` in `script-src`). Never introduce dynamic inline scripts or `eval`/`new Function`. Always verify E2E via `scripts/serve-dist.mjs`, which enforces `dist/_headers`.
5. **Preact 11 Modal State Reset:** Mount modal inner components conditionally (`if (!open) return null; return <Dialog />`) rather than clearing input state in `useEffect([open])`, avoiding mount-time typing race conditions.
6. **Build & Test Environment Flags:** Set `ASTRO_TELEMETRY_DISABLED=1` when building in sandboxed environments; if `/Users/<user>/Library/Caches/ms-playwright` is non-writable, set `PLAYWRIGHT_BROWSERS_PATH=$HOME/.cache/ms-playwright`.
7. **Zero Dead Code & Obsolete Implementation Hygiene:** Whenever an implementation changes, a feature is superseded, or dead/unwanted code is spotted anywhere in scope, proactively remove unused files, functions, exports, state fields, fallback branches, stale assets, commented-out code, and unused dependencies in the same change—never leave legacy or unreachable code lingering. Verify zero dangling imports or regressions via build and tests.
8. **Auto-Commit After Every Completed Implementation:** Immediately after each feature, tool, bug fix, refactor, or doc/rule update is complete and verified (relevant build/checks/tests green), automatically inspect `git status --short`, stage only the scoped files (never temp artifacts, secrets, or ignored binaries), and create a concise Conventional Commit (`feat(...)`, `fix(...)`, `docs(...)`, `chore(...)`). Never leave completed, verified work uncommitted at the end of a task.

## 6. Deep Reference Map

- **Modular Rules:** `.agents/rules/01-north-star-and-architecture.md`, `02-security-privacy-and-licensing.md`, `03-ux-design-system-and-a11y.md`, `04-seo-i18n-and-performance.md`, plus scoped `tools/AGENTS.md` and `apps/web/AGENTS.md`.
- **On-Demand Skills:** `.agents/skills/design-identity-and-ui-craft/SKILL.md`, `add-new-tool/SKILL.md`, `add-seo-preset/SKILL.md`, `verify-and-polish-release/SKILL.md`, `manage-models-and-r2/SKILL.md`.
- **Documentation:** `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, `docs/SEO_AND_I18N.md`, `docs/SECURITY_AND_PRIVACY.md`, `docs/PHASE2_ROADMAP.md`.
