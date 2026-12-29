# allmytools.app

> **Enterprise-grade, local-first AI & PDF utility platform — 100% browser-executed via WebGPU & WebAssembly, 0 bytes uploaded, \$0/mo edge infrastructure.**

`allmytools.app` runs full-resolution AI background removal and a complete 9-tool PDF studio directly inside the user's browser. Every file stays on-device in memory or the Origin Private File System (OPFS), audited live by a hardened SHA-256 Content Security Policy and a built-in **Client-Side Privacy Audit Drawer**.

---

## Core Architecture

```mermaid
flowchart LR
  User["User Browser (Zero Upload)"] --> Shell["Astro 7.5 Static Shell (0 KB Head JS)"]
  Shell --> Intent["client:intent Hydrator (Drag / Focus / Click / Idle)"]
  Intent --> Island["Preact 11 + Signals Tool Island (<= 35 KB gz)"]
  Island --> Bridge["worker-bridge (Transferable ArrayBuffers)"]
  Bridge --> Worker["Isolated ES Module Web Worker"]
  Worker --> ORT["ONNX Runtime Web (WebGPU / WASM SIMD)"]
  Worker --> PDF["PDF Engine (@cantoo/pdf-lib + pdf.js + QPDF WASM)"]
  Worker --> OPFS["storage-opfs (SHA-256 Verified Models + /handoff)"]
  CF["Cloudflare Static Assets + R2 Edge Cache"] -. "Immutable Same-Origin Assets Only" .-> Shell
  CF -. "Zero-Query Binary Fetch + SHA-256 Verify" .-> OPFS
```

### Five Non-Negotiable Principles

1. **Local-First Priority (Server-Side Only When It Truly Adds Value):** First priority for every tool is 100% browser-side execution (WebGPU / WebAssembly / Web APIs) for peak speed, zero latency, zero file uploads, and near-zero compute cost. Where a specific feature genuinely requires server-side logic to achieve best-in-class output quality that browser compute cannot match (e.g., pixel-faithful Office document conversion or multi-GB models), an explicitly disclosed, ephemeral, zero-retention first-party server pipeline is permitted without compromising local-only tools.
2. **Outperform Top 3 Incumbents:** Full-resolution outputs, real local AI segmentation (`ORMBG` + `BiRefNet_lite`), exact Target-KB PDF compression, AES-256 QPDF encryption, and 20-image batch ZIP export with zero paywalls.
3. **Enterprise Swiss UX:** Instant above-the-fold dropzones, live compute telemetry pills, 60fps interactive canvases, zero-flash Light/Dark themes, `⌘K` Command Palette, and mobile-first 390px touch layouts.
4. **SEO-First & Performance-Obsessed:** Verb-first root URLs (`/remove-background`, `/compress-pdf-to-200kb`), 100 static pages across 7 languages (`en`, `es`, `de`, `fr`, `pt`, `hi`, `ja`), partitioned XML sitemaps, and 2026-compliant structured data (no deprecated `FAQPage` schema).
5. **Zero Friction, Best Output Always & Zero Shadow Blockers:** No watermarks, no login walls, no ads, no artificial quality/resolution/capacity reductions, no locked "Pro" toggles, no fake queues, and no shadow blockers — always deliver the highest-quality result to every user, with 1-click defaults and unlocked pro controls inside collapsible inspector accordions.

---

## Phase 1 Studio Suite (10 Core Tools + 18 SEO Presets + 7 Languages)

| Tool | Canonical Route | Local Compute Engine | Key Capabilities |
| :--- | :--- | :--- | :--- |
| **AI Background Remover** | `/remove-background` | `onnxruntime-web` (`ormbg-q8.onnx` 42 MB + `birefnet-lite-fp16.onnx`) | Edge color decontamination, `BrushCanvas` Restore/Erase refine brush, `SplitSlider`, Amazon/Passport/LinkedIn auto-crop, 20-image ZIP batch |
| **Merge PDF** | `/merge-pdf` | `@cantoo/pdf-lib` | Multi-PDF combine, drag-and-drop reorder, optional bookmark outline preservation |
| **Split PDF** | `/split-pdf` | `@cantoo/pdf-lib` + `fflate` | Range syntax (`1-3, 5, 8-end`), fixed N-page intervals, burst-to-ZIP |
| **Compress PDF** | `/compress-pdf` | `@cantoo/pdf-lib` + `pdfjs-dist` + `QPDF WASM` | Presets (Screen/Ebook/Prepress) + **exact Target-KB binary search** (e.g., 100KB / 200KB / 500KB / 1MB) + XMP metadata scrub |
| **Organize PDF** | `/organize-pdf` | `@cantoo/pdf-lib` + `pdfjs-dist` | Visual thumbnail grid, rotate ±90°/180°, reorder, duplicate, delete pages |
| **PDF to JPG / PNG / WebP** | `/pdf-to-jpg` | `pdfjs-dist` + `OffscreenCanvas` + `fflate` | Configurable 72–300 DPI rasterization, JPG/PNG/WebP output, ZIP archive |
| **JPG / Image to PDF** | `/jpg-to-pdf` | `@cantoo/pdf-lib` | Multi-image combine, A4 / US Letter / Fit-to-Image sizing, margins, portrait/landscape |
| **Protect PDF** | `/protect-pdf` | `@wasm-zoo/qpdf` (QPDF 12.4.4 WASM) | True AES-256 encryption, user/owner passwords, print/copy/modify permission flags |
| **Unlock PDF** | `/unlock-pdf` | `@wasm-zoo/qpdf` (QPDF 12.4.4 WASM) | Local password decryption and owner-restriction removal |
| **Watermark PDF** | `/watermark-pdf` | `@cantoo/pdf-lib` + `@pdf-lib/fontkit` | Diagonal/grid/corner text or PNG/JPG image stamps, opacity, rotation, page ranges |

- **18 High-Intent Programmatic SEO Presets:** e.g. `/compress-pdf-to-50kb`, `/compress-pdf-to-100kb`, `/compress-pdf-to-200kb`, `/compress-pdf-to-500kb`, `/compress-pdf-to-1mb`, `/remove-background-hd-free`, `/remove-background-white`, `/remove-background-passport`, `/remove-background-amazon`, `/remove-background-linkedin`, `/pdf-to-png`, `/pdf-to-webp`, `/png-to-pdf`, `/jpg-to-pdf-a4`, `/rotate-pdf`, `/delete-pdf-pages`, `/add-page-numbers`, and `/merge-pdf-offline` — pre-configuring the shared tool engines with custom intent copy and zero duplicate JS bundles.
- **6 Localized Languages:** Full localized routes for `/es/`, `/de/`, `/fr/`, `/pt/`, `/hi/`, and `/ja/` with bidirectional `hreflang` + `x-default` tags.
- **Trust & Verification Pages:** `/privacy-architecture` and `/offline-mode` plus the persistent header **Client-Side Privacy Audit Drawer**.

---

## Verified Production Benchmarks

All metrics below are enforced automatically by `scripts/check-budgets.mjs` and `tests/e2e/verify-zero-egress.spec.ts`:

| Metric | CI Budget | Verified Phase 1 Baseline |
| :--- | :--- | :--- |
| Landing HTML (gzipped) | `<= 18 KB` | **`8.95 KB`** |
| Global CSS — Tailwind v4 Oxide (gzipped) | `<= 14 KB` | **`10.31 KB`** |
| Render-Blocking Head External JS | `0 KB` | **`0 KB`** (`< 0.5 KB` inline anti-FOUC bootstrapper) |
| Active Tool UI Island Chunk (gzipped) | `<= 35 KB` | **`1.98 – 8.91 KB`** |
| Static Pages Generated | 100 routes + 4 XML sitemaps | **100 pages** built in `~1.5s` |
| Target-200KB PDF Compression | `<= 200 KB` | **`1.08 MB → 190.7 KB`** (`82%` reduction, local) |
| Real AI Background Removal | `ormbg-q8.onnx` (`42.26 MB`, SHA-256 verified) | **Verified local inference** (0 uploads) |
| Zero-Egress & Security Audit | 0 uploads, 0 3rd-party, 0 CSP errors | **`0 / 0 / 0`** (SHA-256 locked CSP, no `'unsafe-inline'` in `script-src`) |
| Automated Test Suite | Vitest + Playwright Chromium | **17/17 unit tests + 5/5 E2E zero-egress tests** |

---

## Quick Start

### Prerequisites

- **Node.js `>= 22.23.4`** (`.nvmrc` is pinned to `24`; Astro 7.5 + Vite 8 + Rolldown require Node 22.23.4+)
- **pnpm `10.x`** (`packageManager: pnpm@10.12.1`)

### Local Development & Verification

```bash
# 1. Switch to Node 24 and install dependencies
nvm use
pnpm install

# 2. Copy pinned WASM/worker runtimes (ONNX Runtime, pdf.js, QPDF) into apps/web/public/
pnpm run copy:assets

# 3. Fetch verified ONNX segmentation model (ormbg-q8.onnx, 42.26 MB) & generate test fixtures
pnpm run fetch:models
pnpm run generate:samples

# 4. Start Astro dev server (http://localhost:4321)
pnpm run dev
```

### Production Build, Budget Gate & Tests

```bash
# Full production build (copies runtime assets -> Astro static build -> patches SHA-256 CSP hashes into dist/_headers)
ASTRO_TELEMETRY_DISABLED=1 pnpm run build

# Enforce HTML/CSS/Island gzip budgets, sitemap integrity, and zero FAQPage schema
pnpm run check:budgets

# Serve production build with strict Cloudflare _headers locally (http://127.0.0.1:4322)
pnpm run preview

# Run Vitest unit suite (17 tests)
pnpm test

# Run Playwright Chromium zero-egress & end-to-end suite (5 tests)
pnpm run test:e2e
```

---

## Monorepo Layout

```text
allmytools_app/
├── AGENTS.md                        # Root engineering constitution & gotchas for humans and AI agents
├── .agents/
│   ├── rules/                       # Always-on Antigravity workspace rules (01–04)
│   └── skills/                      # On-demand step-by-step skills (add-new-tool, add-seo-preset, verify, R2)
├── docs/                            # Deep reference documentation (Architecture, Design System, SEO/i18n, Security, Phase 2)
├── apps/web/                        # Astro 7.5 static shell, client:intent directive, routes, i18n, PWA, wrangler.jsonc
├── packages/
│   ├── core-shell/                  # ToolManifest, ToolRegistry, 18 presets, SEO/JSON-LD builders, checksums
│   ├── storage-opfs/                # SHA-256 verifier, OPFS model cache, SyncAccessHandle scratchpad, /handoff
│   ├── worker-bridge/               # Typed Worker RPC, Transferable ArrayBuffers, progress & cancellation
│   └── ui-primitives/               # Dropzone, SplitSlider, CommandPalette, PrivacyAuditDrawer, ChainBar, etc.
├── tools/                           # Isolated tool packages (bg-remover, pdf-shared-engine, 9 PDF studios)
├── scripts/                         # Asset copy, model fetch, CSP hash patcher, budget gate, strict _headers server, R2 sync
└── tests/                           # Vitest unit tests & Playwright zero-egress E2E suite
```

---

## Engineering Governance, Rules & Skills

Every new tool, SEO preset, or architecture change follows the codified rules and runbooks in this repository:

- **Agent & Developer Constitution:** [`AGENTS.md`](./AGENTS.md), [`tools/AGENTS.md`](./tools/AGENTS.md), [`apps/web/AGENTS.md`](./apps/web/AGENTS.md)
- **Modular Workspace Rules:** [`.agents/rules/`](./.agents/rules/)
  - [`01-north-star-and-architecture.md`](./.agents/rules/01-north-star-and-architecture.md)
  - [`02-security-privacy-and-licensing.md`](./.agents/rules/02-security-privacy-and-licensing.md)
  - [`03-ux-design-system-and-a11y.md`](./.agents/rules/03-ux-design-system-and-a11y.md)
  - [`04-seo-i18n-and-performance.md`](./.agents/rules/04-seo-i18n-and-performance.md)
- **On-Demand Skills (Playbooks):** [`.agents/skills/`](./.agents/skills/)
  - [`add-new-tool`](./.agents/skills/add-new-tool/SKILL.md) — End-to-end guide for shipping a new plug-and-play tool studio
  - [`add-seo-preset`](./.agents/skills/add-seo-preset/SKILL.md) — Adding high-intent programmatic SEO presets
  - [`verify-and-polish-release`](./.agents/skills/verify-and-polish-release/SKILL.md) — Full build, CSP, budget, zero-egress E2E, and visual QA loop
  - [`manage-models-and-r2`](./.agents/skills/manage-models-and-r2/SKILL.md) — Pinning verified ONNX/WASM artifacts & syncing Cloudflare R2
- **Deep Technical Docs:**
  - [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)
  - [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md)
  - [`docs/SEO_AND_I18N.md`](./docs/SEO_AND_I18N.md)
  - [`docs/SECURITY_AND_PRIVACY.md`](./docs/SECURITY_AND_PRIVACY.md)
  - [`docs/PHASE2_ROADMAP.md`](./docs/PHASE2_ROADMAP.md)

---

## Deployment (Cloudflare Static Assets + R2)

`apps/web/wrangler.jsonc` deploys the static bundle directly to Cloudflare Static Assets with immutable caching on `/models/*`, `/wasm/*`, `/ort/*`, and `/_astro/*`.

```bash
# Sync verified ONNX models to your Cloudflare R2 bucket (optional for hosting large weights on R2 edge cache)
R2_BUCKET=allmytools-models pnpm run sync:r2

# Deploy static site with Wrangler
npx wrangler deploy --config apps/web/wrangler.jsonc
```

---

## Licensing & Contributing

- **Permissive Core:** Phase 1 ships 100% **MIT / Apache-2.0** libraries and models (`Astro`, `Preact`, `Tailwind CSS`, `onnxruntime-web`, `ORMBG`, `BiRefNet_lite`, `@cantoo/pdf-lib`, `pdfjs-dist`, `@wasm-zoo/qpdf`, `@pdf-lib/fontkit`, `fflate`). No AGPL-3.0 or CC-BY-NC dependencies are permitted.
- See [`CONTRIBUTING.md`](./CONTRIBUTING.md) before opening a pull request and [`SECURITY.md`](./SECURITY.md) for our cryptographic privacy verification model and vulnerability disclosure process.
