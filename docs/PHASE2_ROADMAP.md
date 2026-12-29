# Phase 2 Roadmap — Strictly Additive Utility Tool Plugins

Because the Phase 1 enterprise shell (`apps/web`), design system (`packages/ui-primitives`), Worker RPC bridge (`packages/worker-bridge`), OPFS model cache & cross-route `/handoff/<uuid>` (`packages/storage-opfs`), SEO/i18n engine (`packages/core-shell`), and hardened CSP pipeline are 100% complete, **Phase 2 requires zero core platform rework**.

Every Phase 2 tool plugs into `tools/<id>/` following `.agents/skills/add-new-tool/SKILL.md`.

**Execution Mode Priority:** First priority for every Phase 2 tool is **100% local browser execution** (`executionMode: 'local'`) to beat every competitor on speed, privacy, and UX. Where a specific feature genuinely needs server-side logic to produce superior output quality that browser compute cannot match (for example, pixel-accurate Office document conversion or multi-GB media/AI models), it may adopt an explicitly disclosed, ephemeral, zero-retention first-party server pipeline (`executionMode: 'hybrid' | 'server'`).

---

## Planned Phase 2 Verticals

### 1. Image Studio Plugins
- **Format Converter & Compressor** (`/convert-image`, `/compress-image`): Powered by [`jSquash`](https://github.com/jamsinclair/jSquash) (Apache-2.0) for lossless/lossy AVIF, WebP, JPEG XL (JXL), and MozJPEG inside isolated Web Workers.
- **HEIC / HEIF Converter** (`/heic-to-jpg`, `/heic-to-png`): Powered by dynamically isolated `libheif-js` (LGPL-3.0 WASM).
- **Batch Resize, Crop & EXIF Inspector/Stripper** (`/resize-image`, `/strip-exif`): Native `OffscreenCanvas` + pure-TS EXIF parser/stripper (MIT).

### 2. OCR & Document Plugins
- **Offline Multi-Language OCR** (`/ocr-pdf`, `/image-to-text`): Powered by `Tesseract.js` v7 (Apache-2.0) with SHA-256 verified `.traineddata` language packs cached in OPFS from `models.allmytools.app`.
- **PDF to Text / Markdown** (`/pdf-to-markdown`): Local text layout extraction via `pdfjs-dist` (Apache-2.0).
- **PDF e-Sign & Interactive Form Filler** (`/sign-pdf`, `/fill-pdf`): Local vector signature pad & AcroForm editing via `@cantoo/pdf-lib` (MIT).

### 3. Media & Audio Plugins
- **Video / Audio Trim, Compress, GIF Maker & Convert** (`/convert-video`, `/compress-video`, `/video-to-gif`): Powered by LGPL-only `@ffmpeg/ffmpeg` WASM (strictly **without** GPL `x264`/`x265` codecs — use VP9/AV1/WebM/OpenH264 or WebCodecs API).
- **Isolation Requirement:** Set `requiresCOI: true` on `ToolManifest` and apply `Cross-Origin-Opener-Policy: same-origin` + `Cross-Origin-Embedder-Policy: require-corp` **only** to `/convert-video*` (and matching media routes) in `scripts/patch-csp-hashes.mjs`.

### 4. Developer & Data Utilities
- **In-Browser CSV / Parquet SQL Explorer** (`/csv-explorer`, `/parquet-viewer`): Powered by `PapaParse` (MIT) + `DuckDB-WASM` (MIT).
- **Developer Workbench** (`/json-formatter`, `/regex-tester`, `/jwt-decoder`, `/hash-generator`): Zero-dependency pure-TypeScript tools for JSON/YAML/CSV/SQL formatting, Base64, regex testing, JWT inspection, and Web Crypto hashing.

### 5. High-Value Hybrid / Server-Assisted Candidates (Only Where Server Logic Truly Adds Value)
- **Pixel-Faithful Office ↔ PDF Suite** (`/word-to-pdf`, `/excel-to-pdf`, `/ppt-to-pdf`, `/pdf-to-word`): When native LibreOffice / headless layout engines deliver materially higher typography and table fidelity than browser-only parsers, execute in an isolated, ephemeral, zero-retention first-party server container (`executionMode: 'server'` or `'hybrid'`) with explicit pre-upload **Cloud-Assisted · Zero-Retention** disclosure.
- **Heavy Multi-GB AI & Media Pipelines** (e.g., 4K AI video/image upscaling or long-form transcription exceeding browser WebGPU VRAM): Keep fast local inference as the default (`executionMode: 'hybrid'`) and offer opt-in zero-retention cloud compute only when the user explicitly opts in for workloads beyond device limits.

### 6. Optional Desktop Pro Companion
- **Tauri Desktop Pro Wrapper:** Reuses the exact `apps/web/dist` UI bundle with native Rust file streaming for multi-GB media and PDF workloads beyond browser RAM ceilings.

---

## Phase 2 Licensing Hygiene Checklist

Before merging any Phase 2 tool:
1. Verify package & transitive WASM licenses in `package.json` and SBOM.
2. Isolate any LGPL-2.1/3.0 WASM module strictly inside its own `tools/<id>/` dynamic worker — never link it into `packages/*` or `tools/pdf-shared-engine`.
3. Never compile or bundle GPL (`x264`, `x265`) or AGPL (`MuPDF`, `Ghostscript`) binaries.
4. Pass all CI gates (`check-budgets.mjs`, `vitest run`, `verify-zero-egress.spec.ts`, `full-suite.spec.ts`, and Desktop + Mobile 390px visual QA).
