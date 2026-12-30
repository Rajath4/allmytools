# Production Architecture — allmytools.app

> **North Star Motto:** "Build the #1 enterprise-grade, modern, premium, local-first utility platform in the world—intuitive at first click, engineered for peak SEO and performance, and relentlessly better than the top 3 incumbents on every feature we ship."

---

## 1. End-to-End Tech Stack & Execution Priority

**Execution Priority:** Every tool we build prioritizes **100% local browser execution first** (WebGPU / WebAssembly / Web APIs) to deliver the fastest performance, zero network latency, best UX among all competitors, and `$0/month` cloud compute & egress fees through 10M users. If a future feature genuinely requires server-side logic to achieve superior output quality or format fidelity that browser compute cannot match (e.g., high-fidelity Office `DOCX`/`XLSX`/`PPTX` conversion or multi-GB AI/media workloads beyond browser RAM), it may use an explicitly disclosed, ephemeral, zero-retention first-party API (`executionMode: 'hybrid' | 'server'`) without relaxing the zero-egress boundary on local-first tools.

Every core layer is chosen for sub-second Core Web Vitals on global mobile connections, near-zero edge cost, and 100% permissive MIT / Apache-2.0 commercial licensing in Phase 1:

| Layer | Production Choice | Footprint / Cost | License | Rationale |
| --- | --- | --- | --- | --- |
| Shell & SSG | **Astro 7.5** (Vite 8 + Rolldown) | `0 KB` default JS | MIT | Static HTML shell (8.95 KB gz worst-case) with zero React RSC baseline and ~1.5s builds for 100 pages. |
| UI Islands & State | **Preact 11** + `@preact/signals` + **Tailwind CSS v4** (Oxide) | `4.5 KB gz` core / `10.31 KB gz` CSS | MIT | Ultra-compact islands (`1.98–8.91 KB gz` per tool studio) hydrating lazily via custom `client:intent` directive. |
| AI Inference | **`onnxruntime-web@1.31.1`** (WebGPU + WASM SIMD) | Local GPU / SIMD | MIT / Apache-2.0 | Direct provider avoids ~150 KB tokenizer overhead, guarantees deterministic `tensor.dispose()`, and never calls external Hugging Face Hub endpoints at runtime. |
| BG Removal Models | **`ormbg-q8.onnx`** (42.26 MB default) + **`birefnet-lite-fp16.onnx`** (91 MB HD 2K) | Permanent OPFS cache | Apache-2.0 / MIT | Permissive commercial alternatives to CC-BY-NC BRIA RMBG. Verified via SHA-256 before session creation. |
| PDF Engine | **`@cantoo/pdf-lib@2.11.1`** + **`pdfjs-dist@6.5.438`** + **`@wasm-zoo/qpdf@1.0.0`** (QPDF 12.4.4 WASM) + **`@pdf-lib/fontkit`** | Lazy on file drop | MIT / Apache-2.0 | Avoids AGPL-3.0 traps in MuPDF / Ghostscript. Provides true PDF 2.0 AES-256 (R=6), malformed XRef repair, `--linearize` Fast Web View, and Unicode watermarking without `SharedArrayBuffer`. |
| ZIP & Canvas | **`fflate`** + native `OffscreenCanvas` + `createImageBitmap` | `~8 KB gz` | MIT / Native | Streams batch ZIP exports locally with automatic EXIF upright orientation (`imageOrientation: 'from-image'`). |
| Edge & Model CDN | **Cloudflare Static Assets** + **Cloudflare R2 Custom Domain** (`models.allmytools.app`) + Edge Cache | `$0/mo` (`<= 10M` users) | Managed Edge | Immutable `<512 MB` binaries cached at Cloudflare Edge POPs absorb >99% of Class B reads with zero Worker invocations. |

---

## 2. Four Isolated Architectural Layers

```mermaid
flowchart LR
  subgraph L1["Layer 1: Static Shell (Astro 7.5 SSG)"]
    HTML["Zero-JS HTML + SEO/JSON-LD\n<0.5KB inline theme/intent bootstrap"]
  end
  subgraph L2["Layer 2: Tool Island (Preact + Signals)"]
    UI["client:intent lazy chunk (<=35KB gz)\nStudio Canvas / Visual Grid / Inspector"]
  end
  subgraph L3["Layer 3: Local Worker & OPFS (Device Only)"]
    W["WebGPU / WASM SIMD / QPDF / pdfjs\nOPFS Model Cache (SHA-256) + Scratchpad\nTransient /handoff/<uuid> (15m TTL)"]
  end
  subgraph L4["Layer 4: Immutable Asset CDN (Read-Only GET)"]
    CDN["models.allmytools.app / same-origin\n*.onnx & *.wasm (1-yr immutable TTL)"]
  end

  HTML -->|"first user intent / idle"| UI
  UI <-->|"Transferable ArrayBuffer RPC"| W
  CDN -.->|"Read-Only GET + SHA-256 verify"| W
```

For all `executionMode: 'local'` tools (100% of Phase 1), user files enter Layer 2/3 and **never leave the device**, cryptographically enforced by strict CSP (`connect-src 'self' https://models.allmytools.app blob: data:`). When an approved `executionMode: 'hybrid' | 'server'` tool genuinely requires server-side logic for best-in-class output quality, Layer 4 expands strictly per-route to an ephemeral, zero-retention first-party API (`/api/*` or `https://api.allmytools.app`) with explicit pre-upload disclosure in the UI.

---

## 3. Monorepo Layout

```text
allmytools/
├── AGENTS.md                         # Always-on engineering constitution
├── .agents/
│   ├── rules/                        # 4 modular governance rule files
│   └── skills/                       # 4 on-demand executable runbooks
├── apps/web/                         # Astro 7.5 static site (100 routes)
│   ├── public/
│   │   ├── icons/, samples/, ort/, wasm/, models/
│   │   ├── manifest.webmanifest, sw.js, robots.txt
│   ├── src/
│   │   ├── integrations/             # Custom client:intent Astro directive
│   │   ├── layouts/                  # ShellLayout.astro, ToolLayout.astro
│   │   ├── components/               # ShellChromeIsland, UniversalDropzoneIsland, ToolStudioRouter, OfflineTrustIsland
│   │   ├── i18n/                     # Dictionaries for 56 locales (market-ordered)
│   │   └── pages/                    # Hubs, Trust, [slug].astro, [lang]/*, 4 XML sitemaps
│   └── wrangler.jsonc                # Cloudflare Workers Static Assets config
├── packages/
│   ├── core-shell/                   # ToolManifest, ToolRegistry, 18 presets, SEO/JSON-LD, device guards, checksums
│   ├── worker-bridge/                # Typed RPC + Transferable ArrayBuffer + cancellation + structured errors
│   ├── storage-opfs/                 # SHA-256 verifier, OPFS model cache, SyncAccessHandle scratchpad, /handoff/<uuid>
│   └── ui-primitives/                # Dropzone, SplitSlider, PrivacyAuditDrawer, CommandPalette, UnlockPdfModal, ChainBar
├── tools/
│   ├── bg-remover/                   # ORMBG q8 + BiRefNet 2K worker, decontamination, preset crop, BrushCanvas, Studio
│   ├── pdf-shared-engine/            # QPDF 12.4.4, metadata scrubber, /Outlines bookmark remapper, Target-KB optimizer, LRU thumbnails, Unicode text
│   └── pdf-{merge,split,compress,organize,to-jpg,protect,unlock,watermark}/ + jpg-to-pdf/
├── scripts/                          # copy-runtime-assets, fetch-models, generate-samples, patch-csp-hashes, serve-dist, check-budgets, sync-r2-models
└── tests/
    ├── unit/                         # Vitest (17 tests: SEO, QPDF AES-256, bookmarks, XMP scrub, decontamination, SHA-256)
    └── e2e/                          # Playwright Chromium (verify-zero-egress + full-suite)
```

---

## 4. Deep-Dive Engine Behaviors

### AI Background Remover (`tools/bg-remover/`)
- **Aspect-Ratio-Safe Letterboxing & Upsampling:** Scales input proportionally into `1024×1024`, infers alpha matte, crops exact letterbox window, and bilinearly upsamples back to native image resolution.
- **WebGPU & WASM SIMD Resilience:** Routes `ormbg-q8` cleanly to WASM SIMD (`onnxruntime-web@1.31.1`'s WebGPU EP lacks `MaxPool ceil_mode=1` kernel execution), preserves WebGPU primary + automatic `device.lost` / runtime `session.run()` fallback to WASM SIMD for `birefnet-lite-fp16`, and sets `ort.env.wasm.numThreads = 1` when `!crossOriginIsolated`.
- **Foreground Color Decontamination (`decontamination.ts`):** Unmixes observed RGB against estimated border background color and blends gently toward nearest confident opaque foreground pixels (`alpha >= 220`) to eliminate colored hair halos.
- **Non-Destructive Brush Refine (`BrushCanvas.tsx`):** Maintains a 20-step Undo/Redo alpha history stack without mutating the base AI matte; supports `[E]` Erase, `[R]` Restore, `[M]` Mask Overlay, adjustable size (`4–120px`), feathering, zoom, and Reset.
- **Smart Auto-Crop (`preset-crop.ts`):** Detects tight foreground bounding box and frames subject to exact specs: Amazon (`2000×2000`, ~85% fill, `#FFFFFF`), US Passport (`600×600`), EU Passport (`413×531`, 35×45mm), LinkedIn (`800×800`).
- **Sequential VRAM-Safe Batching:** Processes up to 20 images strictly 1 at a time with immediate `tensor.dispose()`, exporting via `fflate` `.zip`.

### Core PDF Shared Engine (`tools/pdf-shared-engine/`)
- **Resilient Loader & XRef Repair (`pdf-loader.ts`):** Detects password protection cleanly (`PDF_ENCRYPTED` -> triggers inline `UnlockPdfModal`) and pre-normalizes malformed cross-reference tables via QPDF 12.4.4 WASM before `@cantoo/pdf-lib` parsing.
- **Custom `/Outlines` Bookmark Remapper (`bookmark-remapper.ts`):** Extracts hierarchical bookmark trees and resolves `/Dest` & `/A` GoTo page indices before `copyPages()`, remaps indices across merged/reordered/deleted pages, and writes valid linked `/Outlines` dictionaries into the output catalog.
- **Metadata & XMP Scrubbing (`metadata-scrubber.ts`):** Strips both Info dictionary entries (`Title`, `Author`, `Creator`, `Producer`, dates) AND raw Catalog `/Metadata` XMP XML streams + embedded page `/Thumb` streams.
- **3-Tier & Target-KB Compressor (`target-kb-optimizer.ts`):**
  1. Scrubs Info/XMP/thumbnails + runs QPDF `--compress-streams=y --recompress-flate --compression-level=9 --object-streams=generate --remove-unreferenced-resources=yes --linearize`.
  2. Re-encodes eligible embedded `/Subtype /Image` XObjects in-place via `OffscreenCanvas` (preserving vector text and `/SMask` alpha pairs, avoiding CMYK inversion) across a 5-iteration binary search targeting `92–100%` of the user's KB ceiling.
  3. Detects pure vector/font floors honestly (`vectorFloorExceeded`) and offers an explicit user-approved **Flatten to Raster Pages** fallback when needed.
- **Virtualized Thumbnail Pool (`thumbnail-renderer.ts`):** Self-hosted `pdfjs-dist` worker (`/wasm/pdf.worker.mjs`) with bounded 60-entry LRU ObjectURL cache and immediate `URL.revokeObjectURL()` eviction (~30 MB RAM even on 500-page PDFs).
- **Universal Unicode Stamping (`unicode-text.ts`):** Uses StandardFonts/WinAnsi for basic Latin and registers `@pdf-lib/fontkit` with an automatic 3× high-DPI transparent PNG canvas stamp fallback for Devanagari/Hindi, Japanese/CJK, Arabic, and Emoji.

### Cross-Route Zero-Copy Tool Chaining (`packages/storage-opfs/src/handoff.ts`)
- Writes output `File[]` + JSON envelope into OPFS `/handoff/<uuid>` (with automatic IndexedDB fallback in restricted contexts), navigates cleanly across Astro MPA pages (`/<target>?handoff=<uuid>`), reads and immediately deletes on arrival, and purges any expired slots (`>15 min`) on boot.

---

## 5. Infrastructure Economics (100K / 1M / 10M Monthly Users)

Modeled on 300 KB shell/visit + 30% of users downloading a ~45 MB AI model once (`1.38 TB` @ 100K | `13.8 TB` @ 1M | `138 TB` @ 10M):

| Provider | 100K Users/mo | 1M Users/mo | 10M Users/mo |
| --- | --- | --- | --- |
| **Cloudflare Static Assets + R2 Custom Domain (Edge Cached)** | **$0.00** | **$0.00** | **$0.00** |
| AWS S3 Direct Egress | $115.20 | $1,233.00 | $12,411.00 |
| Netlify Pro | $190.00 | $1,850.00 | $18,480.00 |
| Vercel Pro Fast Data Transfer | $208.06 | $2,080.60 | $20,806.00 |
