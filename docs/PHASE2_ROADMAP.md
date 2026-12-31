# Phase 2 Master Plan — Building the World's #1 Local-First Utility Platform

> **North Star Motto:** *"Build the #1 enterprise-grade, modern, premium, local-first utility platform in the world—intuitive at first click, engineered for peak SEO and performance, and relentlessly better than the top 3 incumbents on every feature we ship."*

**Status:** Approved Strategic Blueprint (Research-Backed · 2026)  
**Baseline:** Phase 1 Complete (`20` tools, `42` SEO presets, `56` locales, `1,345` indexed routes, `8.95 KB gz` worst HTML, `10.31 KB gz` CSS, `CLS 0.00`, `0 B` uploaded)  
**Phase 2 Target:** **`59` Flagship Studios** (`39` net-new + `6` major Phase 1 v2 upgrades), **`145+` Anti-Doorway SEO Presets**, **`7` Category Hubs**, **Local Visual Workflow Pipelines**, **OS-Level PWA Integration**, and **Optional Zero-Retention Hybrid Office Conversion** — engineered to capture **10M–50M+ monthly users** while preserving `$0/mo` core local compute economics.

---

## Table of Contents

1. [Executive Summary & Phase 1 Baseline Gap Audit](#1-executive-summary--phase-1-baseline-gap-audit)
2. [Market & Competitor Research (2025–2026 Landscape)](#2-market--competitor-research-20252026-landscape)
3. [User Research, Personas & Non-Negotiable Requirements](#3-user-research-personas--non-negotiable-requirements)
4. [Strategic Positioning: Our 7 Unfair Moats](#4-strategic-positioning-our-7-unfair-moats)
5. [Master Tool Integration Catalog (39 New SOTA Tools + 6 Phase 1 v2 Upgrades)](#5-master-tool-integration-catalog-39-new-sota-tools--6-phase-1-v2-upgrades)
   - [5.1 Hub 1: Image & AI Vision Studio (`/image-tools`)](#51-hub-1-image--ai-vision-studio-image-tools--12-new--1-major-upgrade)
   - [5.2 Hub 2: Hardware-Accelerated Video Studio (`/video-tools`)](#52-hub-2-hardware-accelerated-video-studio-video-tools--6-new-tools)
   - [5.3 Hub 3: Audio & AI Speech Studio (`/audio-tools`)](#53-hub-3-audio--ai-speech-studio-audio-tools--5-new-tools)
   - [5.4 Hub 4: Document, PDF & Office Suite (`/pdf-tools`)](#54-hub-4-document-pdf--office-suite-pdf-tools--6-new--5-major-upgrades)
   - [5.5 Hub 5: Data, Archives & Everyday Privacy (`/data-tools`)](#55-hub-5-data-archives--everyday-privacy-data-tools--5-new-tools)
   - [5.6 Hub 6: Developer Workbench (`/dev-tools`)](#56-hub-6-developer-workbench-dev-tools--4-new-tools)
   - [5.7 Hub 7: Local Visual Workflow & Batch Automation (`/workflows`)](#57-hub-7-local-visual-workflow--batch-automation-workflows--1-platform-superpower)
6. [Required Platform, Codebase & Architecture Changes](#6-required-platform-codebase--architecture-changes)
   - [6.1 Change Group A: Multi-Vertical Information Architecture & Navigation](#61-change-group-a-multi-vertical-information-architecture--navigation)
   - [6.2 Change Group B: Shared SOTA Compute Engines & Storage Scaling](#62-change-group-b-shared-sota-compute-engines--storage-scaling)
   - [6.3 Change Group C: Security, Per-Route COI/CSP, Hybrid Governance & Licensing](#63-change-group-c-security-per-route-coicsp-hybrid-governance--licensing)
   - [6.4 Change Group D: SEO, 56-Locale i18n, Build Scaling & Cloudflare Limits](#64-change-group-d-seo-56-locale-i18n-build-scaling--cloudflare-limits)
   - [6.5 Change Group E: New Monolith & Signal UI Primitives & UX Polish](#65-change-group-e-new-monolith--signal-ui-primitives--ux-polish)
7. [Commercial Licensing & Supply-Chain Governance Matrix](#7-commercial-licensing--supply-chain-governance-matrix)
8. [Phased Implementation Roadmap (Waves 2.0 → 2E)](#8-phased-implementation-roadmap-waves-20--2e)
9. [Unit Economics, Hybrid Cost Model & Ethical Sustainability](#9-unit-economics-hybrid-cost-model--ethical-sustainability)
10. [Quality Gates, Competitor Beat Rubric & Release Checklist](#10-quality-gates-competitor-beat-rubric--release-checklist)

---

## 1. Executive Summary & Phase 1 Baseline Gap Audit

### What Phase 1 Already Built (Verified Codebase Ground Truth)
Phase 1 established an industry-leading static, zero-upload foundation:
- **20 Production Studios:** `bg-remover` plus 19 PDF/OCR/Scan utilities (`pdf-merge`, `pdf-split`, `pdf-compress`, `pdf-organize`, `pdf-to-jpg`, `jpg-to-pdf`, `pdf-protect`, `pdf-unlock`, `pdf-watermark`, `pdf-sign`, `pdf-edit`, `pdf-crop`, `pdf-redact`, `pdf-to-markdown`, `pdf-compare`, `pdf-repair`, `scan-to-pdf`, `pdf-forms`, `ocr-pdf`).
- **42 High-Intent Anti-Doorway SEO Presets** across PDF compression, background removal, conversion, forms, OCR, and scanning.
- **56 Localized Markets (`1,345` indexed routes)** with bidirectional `hreflang`, RTL support (`ar`, `fa`, `ur`, `he`), partitioned sitemaps, `/feed.xml`, `/llms.txt`, `/llms-full.txt`, `/tools-catalog.json`, `/opensearch.xml`, and automated IndexNow submission.
- **Enterprise Security & Performance:** SHA-256 locked CSP (zero `'unsafe-inline'`), `crypto.subtle` SHA-256 verification on every ONNX/WASM binary, `0 B` network exfiltration verified in Playwright CI, `8.95 KB gz` worst HTML, `10.31 KB gz` CSS, `CLS 0.00`, and `$0/mo` Cloudflare Static Assets + R2 Edge Cache.

### Critical Gaps Blocking "#1 Utility Platform in the World" Status
An honest audit of the current repository reveals five structural gaps Phase 2 must solve:

| Gap Area | Current Phase 1 State | Why It Blocks Global #1 Dominance |
| --- | --- | --- |
| **1. Vertical Imbalance** | **19 PDF tools** vs. **1 Image tool** (`bg-remover`), **0 Video**, **0 Audio**, **0 Office**, **0 Data/Archive**, **0 Dev** tools. | Leaves **>250M+ monthly visits** of adjacent utility demand (iLoveIMG, TinyPNG, CloudConvert, FreeConvert, VocalRemover, TurboScribe, Ezgif, QR, JSON/Diff) uncaptured and limits cross-tool habit formation. |
| **2. Office ↔ PDF Blind Spot** | Zero Office conversion tools (`Word/Excel/PPT ↔ PDF`, `HTML → PDF`, `PDF/A`). | Office ↔ PDF accounts for an estimated **30–35% of iLovePDF's ~280M/mo** and Smallpdf's ~45M/mo search demand. |
| **3. Hardcoded 2-Hub Shell Architecture** | `ShellLayout.astro` hardcodes 2 nav links & 5 PDF/Image footer columns; `ToolLayout.astro` maps categories binary (`image` vs `pdf`); `packages/core-shell/src/client.ts` manually duplicates registry arrays; `UniversalDropzoneIsland.tsx` only routes PDF & standard images; `patch-csp-hashes.mjs` hardcodes `/convert-video*` COI without localized slugs. | Cannot cleanly scale to 59 multi-vertical tools across 56 locales without refactoring navigation, smart dropzone routing, header generation, and build-time metadata derivation. |
| **4. Phase 1 Engine Ceilings** | `ocr-pdf` supports only 7 Tesseract languages (CPU-only, no neural OCR for skewed phone shots/CJK); `pdf-compress` has `maxBatchCount: 1`; `bg-remover` lacks click-to-segment (multi-subject) & BEN2/BiRefNet-HR; `pdf-sign` lacks X.509 digital certificates. | Emerging local-first challengers (e.g., BentoPDF) and cloud giants (Photoroom, Adobe) compete aggressively on batching, neural OCR, and multi-subject cutouts. |
| **5. No Multi-Step Automation or OS Integration** | Tools chain 1 hop at a time via OPFS `/handoff/<uuid>`; no reusable pipelines, no local folder batching, no PWA `file_handlers` ("Open With"). | Missing the killer moat that turns one-time Google searchers into daily power-user evangelists. |

---

## 2. Market & Competitor Research (2025–2026 Landscape)

### 2.1 Global Traffic & Monetization Map (Verified Benchmarks)

The global browser utility market exceeds **600M+ monthly visits** across fragmented, ad-heavy, paywall-crippled single-vertical incumbents:

| Vertical | Incumbent / Challenger | Est. Monthly Traffic | Free-Tier Crippling / Paywall Traps | Privacy / Architecture Flaw | Exact Attack Vector for `allmytools.app` |
| --- | --- | --- | --- | --- | --- |
| **PDF** | **iLovePDF** | **~270M – 284M** (Global #120) | Limits batch counts, file size caps, locks OCR/Edit/Sign/PDF-A behind $7–$9/mo Premium; upsell modals. | Uploads tax returns, passports, bank statements to cloud servers (2-hr retention window). | Match full breadth (incl. Office + Bates + N-up + X.509) with **0 B local upload**, unlimited batching, exact Target-KB, and cleaner UI. |
| **PDF** | **Smallpdf** | **~42M – 45M** (Global #985) | Strict **2 tasks/day** free cap; aggressive 7-day trial → ~$108+/yr auto-renew trap (top Reddit complaint). | Cloud upload required; account walls on export/strong compress. | Zero daily limits, zero trial traps, zero login, true local AES-256 & permanent pixel-burn redaction. |
| **PDF** | **PDF24 Tools** | **~20.6M** | Dated UI, display ads, slower server queues; best features require Windows-only desktop installer. | Cloud uploads on web version. | Cross-platform macOS/Windows/Linux/iOS/Android instant PWA with flagship Monolith & Signal UI and local GPU/WASM speed. |
| **PDF (Local Challenger)** | **BentoPDF** | Rising fast (viral HN/Reddit) | **AGPL-3.0** license (uses PyMuPDF/Ghostscript WASM); heavier WASM payloads; PDF-only. | 100% client-side — proves massive market demand for zero-upload tools! | Beat on **100% MIT/Apache-2.0 clean licensing**, faster sub-9KB Astro shell, 56 locales, multi-vertical suite (Image+Video+Audio+Data+Dev), and better UX craft. |
| **PDF (Self-Host)** | **Stirling-PDF** | Huge GitHub / DevOps | Requires Docker/JVM server hosting or paid Stirling Cloud; heavy Bootstrap UI. | Server-side processing (requires trusting host/VPN). | Zero setup, zero Docker needed for 95% of users, plus future air-gapped Docker/Desktop companion for enterprise. |
| **Image** | **iLoveIMG** | **~37.3M** | Restricts batch counts & enforces **6 MP / 6 MB cap** on AI Upscale & BG Remove even on paid plans! | Cloud uploads + ads. | Native 4K/8K WebGPU processing, Lanczos3 resizing, Target-KB compression, 100-file batch ZIP, zero uploads. |
| **Image / AI** | **remove.bg** | Historic giant (wound down standalone into Canva) | Standalone site folded into Canva; historically **0.25 MP (~500px)** teaser preview paywall ($9+/mo credits). | Cloud upload + Canva account friction. | Capture the massive orphaned standalone search traffic with instant 0-login full-HD BiRefNet/BEN2 cutouts. |
| **Image / AI** | **Photoroom** | Tens of millions | **Watermarks free exports**, caps Pro at 1,000 exports/mo ($12.99–$34.99/mo), upsells AI credits. | Cloud upload; mobile-app funnel friction. | Zero watermarks, full native HD, studio shadows/outlines/Amazon/Shopify 2000px presets, 100-SKU folder batching. |
| **Image / Design** | **Photopea** | **~17M+** | Ad-funded sidebar; steep Photoshop learning curve overkill for 90% of quick utility tasks. | Local-first (respected!), but complex heavyweight IDE-style UI. | Instant 1-click utility UX (done in 5 seconds instead of 50 menu clicks) with zero ads. |
| **Image** | **TinyPNG / Squoosh** | Tens of millions | TinyPNG caps free at **20 files / 5 MB** & lacks JXL/Target-KB; Squoosh is single-image only & minimally maintained. | TinyPNG uploads files; Squoosh lacks batch/Target-KB/HEIC. | Combine Squoosh's `jSquash` codecs + **100-image batch** + **exact Target-KB** + **SSIM score** + **HEIC** locally. |
| **Image AI** | **Cleanup.pictures** | ~850K | Caps free exports at **720px**; charges $5–$7/mo for HD. | Cloud uploads personal photos. | **MI-GAN + Big-LaMa WebGPU** at full native resolution with zero uploads. |
| **Image AI** | **Upscale.media / Vectorizer.ai** | Millions | Upscale.media limits **1 free image/day** ($25/mo); Vectorizer.ai charges **$9.99/mo** just to download SVGs. | Cloud uploads + credit expiration. | **Tiled Real-ESRGAN/SPAN WebGPU** (unlimited 4×) & **VTracer WASM + SVGO** (unlimited color SVG) at $0. |
| **Universal Converter** | **CloudConvert / Convertio / FreeConvert** | **~22.5M / ~19.9M / High** | CloudConvert caps 25/day; Convertio caps 100 MB & 10/day; FreeConvert caps **20 mins/day** ($12.99–$29.99/mo). | Slow upload-queue-download cycles on large video/audio/archives. | **WebCodecs + `mediabunny`** converts 2 GB `.MOV`/`.MKV` → `.MP4` in ~2 seconds locally with zero upload wait! |
| **Video / GIF** | **Clideo / Kapwing / Ezgif** | Millions + **~6.2M (Ezgif)** | Clideo & Kapwing force **720p + watermarks** & 4-min/500MB caps ($12–$24/mo); Ezgif has 1990s ad-cluttered UI & 50–100MB server limit. | Cloud uploads + server queue bottlenecks. | 4K hardware-accelerated WebCodecs, zero watermarks, exact Discord 10MB / WhatsApp 16MB presets, modern Animated WebP/AVIF/GIF studio. |
| **Audio AI** | **VocalRemover.org** | **~10.6M** | Daily minute caps, ads, $12.95–$14.99/mo tiers, server queue waits. | Cloud uploads unreleased tracks/demos. | **Demucs WebGPU** 4-stem local mixer with instant solo/mute & lossless WAV/FLAC export. |
| **Speech AI** | **TurboScribe / Adobe Podcast** | **~6M+ (TurboScribe)** | TurboScribe caps **3 files/day & 30 min** ($10–$20/mo); Adobe Podcast requires login & caps 30 min/day. | Uploads private meetings, interviews, legal/medical audio to third-party servers. | **Whisper + Moonshine WebGPU** (unlimited local transcription + `.SRT`/`.VTT` + MP4 subtitle burn-in) & **DeepFilterNet3 48kHz** local voice enhance. |
| **Everyday / Dev** | **QR-Code-Generator / Diffchecker / IT-Tools / CyberChef** | Tens of millions combined | QR-Code-Generator traps users in **expiring "dynamic" QR codes** ($19.99/mo); Diffchecker charges $15/mo for offline privacy; jwt.io/JSONLint run ads/trackers. | Cloud trackers on sensitive tokens, code diffs, and Wi-Fi credentials. | **100% permanent static SVG QR**, local DuckDB SQL, zero-leak JWT/Regex/JSON/Diff/AES-256 file encryption under strict CSP proof. |

### 2.2 Market Structural Shifts in 2025–2026 Creating a Once-in-a-Decade Window

1. **The "Enshittification Backlash" on Legacy Utilities:** Reddit (`r/pdf`, `r/software`, `r/privacy`, `r/ecommerce`, `r/videoediting`) shows acute anger at bait-and-switch paywalls (Smallpdf 2/day, Adobe Express flip-flopping free BG removal, remove.bg folding into Canva, Bitly expiring QR codes). Users actively hunt for clean, zero-dark-pattern alternatives.
2. **Enterprise & Regulatory Zero-Upload Mandates (GDPR, HIPAA, EU AI Act, Corporate DLP):** Employees increasingly cannot legally upload contracts, patient scans, payroll PDFs, unreleased product photos, or production JSON/JWTs to cloud converters. A cryptographically verifiable `0 B Uploaded` browser app solves compliance instantly with zero IT procurement.
3. **Browser Silicon Inflection Point (WebGPU + WebCodecs + OPFS):** For the first time in web history (2025–2026), Chrome, Edge, Safari, and Firefox expose GPU compute (`WebGPU`), dedicated hardware video encoders (`WebCodecs` — Apple VideoToolbox, NVENC, QuickSync), and fast local disk streaming (`OPFS FileSystemSyncAccessHandle`). Tasks that required $50K/mo GPU/CPU server farms in 2022 now execute **faster on the user's own laptop/phone for $0**.
4. **AI Search & Agentic Discovery (GEO):** ChatGPT Search, Perplexity, Claude, and Google AI Overviews increasingly recommend tools based on verifiable technical superiority, open catalogs (`/llms.txt`, `/tools-catalog.json`), zero-paywall reputation on Reddit/HN/AlternativeTo, and clean structured specifications.

---

## 3. User Research, Personas & Non-Negotiable Requirements

### 3.1 Seven Core Personas & Jobs-To-Be-Done (JTBD)

| Persona | Primary Jobs-To-Be-Done | Acute Pain Points Today | Must-Have Phase 2 Capabilities |
| --- | --- | --- | --- |
| **1. Citizens, Students & Job Seekers** | Submit passport photos, compress PDFs/JPGs to exact 50KB/200KB portal caps, scan/OCR notes, unlock bank statements, convert resumes (`DOCX`/`MD` → `PDF`). | Government/ATS portals reject files by 1 KB; scared to upload SSNs/passports; Smallpdf blocks after 2 tries. | Target-KB Image & PDF compression, Passport/ID studio, 50+ lang OCR, Typst Resume/MD-to-PDF, Word ↔ PDF. |
| **2. E-Commerce Sellers & Marketers** | Process 20–500 product SKUs: remove backgrounds, erase dust/tags, upscale low-res supplier photos, resize to Amazon/Shopify 2000px WebP, create SVG logos & print QR codes. | Photoroom watermarks free exports; iLoveIMG caps 6MP; Vectorizer.ai charges $9.99/mo; manual 1-by-1 work takes hours. | Batch BG Remover v2 (100+ folder mode), Magic Eraser, 4× AI Upscaler, Batch Compress/Resize/Convert, VTracer SVG, Permanent QR Studio, **Saved E-Com Workflow Pipeline**. |
| **3. Creators, Podcasters & Social Teams** | Shrink 4K clips for Discord (10MB)/WhatsApp (16MB), convert MOV/MKV→MP4, make crisp GIFs/WebPs, auto-generate `.SRT` captions, clean mic noise, strip vocals for remixes, generate voiceovers. | Clideo/Kapwing watermark at 720p; uploading 2GB videos takes 20 mins; TurboScribe caps 3/day; Adobe Podcast requires login. | WebCodecs Target-MB Video Compress, Instant Remux, Trim/Merge, Video-to-GIF/WebP, Whisper WebGPU Subtitles + Burn-in, DeepFilterNet3, Demucs Stems, Kokoro TTS, Screen Recorder. |
| **4. Legal, Healthcare & Finance Teams** | Permanently redact PII, compare redlines, Bates-number exhibit binders, apply X.509 digital signatures, encrypt files AES-256, verify offline compliance. | Cloud tools violate HIPAA/GDPR/NDA; fake black boxes leak selectable text; Adobe Acrobat Pro costs $240+/seat/yr. | Redact PDF, Compare PDF, **Bates Numbering**, **X.509 Digital Signatures**, **AES-256-GCM Any-File Encryptor**, Live Privacy Audit Drawer, Offline PWA + Air-Gapped Export. |
| **5. Developers, Analysts & Security Pros** | Query 500MB Parquet/CSV/JSON locally, inspect JWTs & hashes without leaking secrets, test regex without ReDoS freezes, diff configs, optimize SVGs, generate favicon/PWA packs. | Pasting prod JWTs/CSVs into ad-filled sites leaks customer PII/secrets; Diffchecker paywalls offline mode; CyberChef UI is cluttered. | DuckDB-WASM SQL Explorer, Zero-Leak JWT/Regex/JSON/YAML/Diff Workbenches, SVGO, Favicon Pack Generator, File SHA-256 Checksum Verifier. |
| **6. Mobile-First Everyday Users** | Convert iPhone HEIC photos to JPG on the go, scrub GPS EXIF before posting photos online, blur kids' faces/license plates, scan receipts, trim a video for WhatsApp. | Mobile browsers choke on heavy sites; forced App Store installs; shady apps harvest photo libraries. | 390px touch-first studios, `libheif-js` HEIC converter, lossless EXIF/GPS stripper, 1-click AI Face Blur, Mobile Share Target PWA. |
| **7. Power Users & Agencies** | Run repeatable multi-step batch transformations across folders (e.g., *HEIC → BG Remove → 2000px → WebP ≤ 200KB → Strip EXIF*) with zero manual handoffs. | No browser tool offers zero-upload multi-vertical batch pipelines; desktop scripts require CLI expertise. | **Visual Local Workflow Builder (`/workflows`)**, File System Access API local folder batching, shareable JSON/URL recipes, OS "Open With" PWA handlers. |

### 3.2 Non-Negotiable Product Requirements (Every Phase 2 Tool)

1. **First-Click Intuitive + Pro-Grade Depth:** Default workflow finishes in `<= 3` clicks with sensible auto-settings; advanced parameters (exact DPI, codec CRF, Lanczos3, Target-KB, LUFS, Bates prefix, X.509 cert) live cleanly in collapsible Monolith & Signal accordions.
2. **Zero Artificial Limits or Shadow Blockers:** Never cap resolution (no 500px/720px downgrades), never add watermarks, never force sign-up, never impose daily quotas, never add fake progress delays. Only enforce genuine hardware RAM/VRAM safety guards transparently.
3. **Instant Perceived Speed:** Sub-second route load (`<= 18 KB gz` HTML, `0 KB` render-blocking JS, `CLS = 0.00`), 1-click `"Try Sample"` asset on every studio, and hardware acceleration (WebGPU / WebCodecs) wherever available with resilient automatic WASM fallback.
4. **Honest Trust Model:** `100% Local` tools (`36` of `39` new tools) remain cryptographically zero-egress under strict CSP (`● 0 B Uploaded`). Approved `hybrid`/`server` tools (`3` Office/HTML tools in Wave 2E) **never** display `0 B Uploaded`, default to local where hybrid, disclose cloud processing upfront (`Cloud-Assisted · Zero-Retention`), and use isolated ephemeral zero-retention first-party APIs.
5. **Seamless Multi-Tool Continuity:** Every studio integrates with `ChainBar` (`Continue in:`) via zero-copy OPFS `/handoff/<uuid>`, Universal Smart Dropzone routing, `⌘K` Command Palette, and the Phase 2 Local Workflow Builder.

---

## 4. Strategic Positioning: Our 7 Unfair Moats

1. **Cryptographic Privacy Proof (Not a Privacy Policy Promise):** Hardened SHA-256 CSP, live `PerformanceResourceTiming` Audit Drawer, and `crypto.subtle` binary checksum verification — provable in DevTools in 5 seconds.
2. **Hardware-Native Browser Silicon Speed:** Pairing **WebGPU ONNX** (AI vision/audio/OCR) + **WebCodecs / `mediabunny`** (GPU video/audio encoding) + **OPFS `FileSystemSyncAccessHandle`** (disk streaming) makes local processing **faster than uploading a file to a cloud competitor**.
3. **Best Output Always at `$0` Marginal Compute Cost:** Because users bring their own GPU/CPU, we profitably give away 4K cutouts, 4× upscaling, 1-hour Whisper transcriptions, and 4K video compression that cost cloud competitors $0.05–$2.00 per job.
4. **Monolith & Signal Design Craft:** Optical-neutral calibrated surfaces (`#F6F6F3` / `#0A0A09`), 120fps direct-manipulation canvases, zero ads, zero clutter — feeling like Apple Pro Apps / Linear / Figma rather than an ad-farm utility site.
5. **Cross-Vertical Zero-Copy Pipelines:** The ONLY platform where a user drops raw iPhone HEICs, 4K MOVs, PDFs, or 500MB Parquet files into one unified OS-integrated workbench and chains Image + PDF + Video + Audio + Data transformations locally.
6. **Clean Commercial Licensing:** Zero AGPL-3.0 (unlike BentoPDF/PyMuPDF/Ghostscript), zero GPL codecs (no `x264`/`x265`), zero CC-BY-NC models (no BRIA RMBG-2.0). Safe for enterprise adoption, white-label/desktop packaging, and clean SaaS governance.
7. **56-Language Global Organic & AI-Search Engine:** Native localized URLs across 56 languages, anti-doorway programmatic presets, objective cloud-vs-local benchmarks, and machine-readable `/llms.txt` + `/tools-catalog.json` + IndexNow automation.

---

## 5. Master Tool Integration Catalog (39 New SOTA Tools + 6 Phase 1 v2 Upgrades)

Every tool plugs cleanly into `tools/<id>/` following `.agents/skills/add-new-tool/SKILL.md`.

### 5.1 Hub 1: Image & AI Vision Studio (`/image-tools`) — 12 New + 1 Major Upgrade

*Expands `/image-tools` from 1 tool (`bg-remover`) into the world's most complete browser photo & AI vision suite.*

| # | Tool ID & Root Slug | Mode | State-of-the-Art Engine & License | Incumbents Beaten & "Kill Shot" SOTA Specs | High-Intent Tier-2 Presets | Wave |
| --- | --- | --- | --- | --- | --- | --- |
| **1** | `image-compress`<br>`/compress-image` | `local` | `@jsquash/mozjpeg`, `@jsquash/webp`, `@jsquash/avif`, `@jsquash/oxipng`, `@jsquash/jxl` (**Apache-2.0**) | **Beats TinyPNG (5MB/20-file cap), iLoveIMG, Squoosh (single image).** Live 120fps Split-Slider + **perceptual SSIM/PSNR score**, **exact Target-KB binary search** (20KB/50KB/100KB/200KB), Auto-Best-Codec advisor, optional EXIF/ICC preservation, **100-image batch ZIP**. | `/compress-image-to-20kb`, `/compress-image-to-50kb`, `/compress-image-to-100kb`, `/compress-image-to-200kb`, `/compress-jpg`, `/compress-png`, `/compress-webp` | **2A** |
| **2** | `image-convert`<br>`/convert-image` | `local` | `@jsquash/*` (**Apache-2.0**) + isolated `libheif-js` worker (**LGPL-3.0**) + SVG/ICO/TIFF codecs | **Beats CloudConvert, Convertio, HEICtoJPG.** Instant batch conversion across **HEIC, HEIF, AVIF, WebP, JXL, PNG, JPG, BMP, GIF, TIFF, SVG→raster, ICO**. Auto-EXIF upright fix, ICC color profile retention, 100-image batch ZIP, zero upload of 12MP iPhone photos. | `/heic-to-jpg`, `/heic-to-png`, `/webp-to-jpg`, `/webp-to-png`, `/png-to-jpg`, `/jpg-to-png`, `/png-to-webp`, `/jpg-to-webp`, `/avif-to-jpg`, `/svg-to-png` | **2A** |
| **3** | `image-resize`<br>`/resize-image` | `local` | `@jsquash/resize` **Lanczos3 / Mitchell-Netravali WASM** (**Apache-2.0**) | **Beats iLoveIMG, SimpleImageResizer.** Razor-sharp **Lanczos3** resampling (eliminates blurry canvas downscaling), resize by `px`, `%`, `cm`, `mm`, `inches` + exact Print DPI metadata injection (`pHYs`/`JFIF`), smart Pad/Contain/Cover, social/e-com presets, 100-image batch + bulk rename. | `/resize-image-for-instagram`, `/resize-image-for-youtube`, `/resize-image-in-cm`, `/bulk-resize-images` | **2A** |
| **4** | `image-crop`<br>`/crop-image` | `local` | Native WebGL2 / `OffscreenCanvas` + EXIF auto-orient | **Beats iLoveIMG, Kapwing Crop.** 8-handle precision overlay (Rule-of-Thirds / Golden Ratio), locked ratios (`1:1`, `4:5`, `16:9`, `9:16`, Passport `2×2"`/`35×45mm`), smooth micro-straighten (`-45°` to `+45°`), flip, **Circle/Squircle transparent PNG avatar crop**, uniform batch crop. | `/crop-image-circle`, `/rotate-image`, `/flip-image` | **2A** |
| **5** | `image-exif`<br>`/exif-viewer` | `local` | `exifr` (**MIT**) + pure-TS **lossless binary segment stripper** | **Beats VerExif, Jimpl, ExifRemove.** Full EXIF/GPS/IPTC/XMP + **AI C2PA Content Credentials inspector**; offline lat/lon/altitude warning (zero map-tile IP leaks); **1-click lossless metadata wipe** stripping JPEG APP1/APP13, PNG `eXIf`/`tEXt`, WebP `EXIF`/`XMP` **without re-encoding a single pixel**! | `/remove-exif-data`, `/remove-gps-from-photo`, `/check-ai-image-metadata` | **2A** |
| **6** | `image-to-svg`<br>`/image-to-svg` | `local` | **VTracer v1 WASM** (**MIT**) + **SVGO** (**MIT**) | **Beats Vectorizer.ai ($9.99/mo paywall) & SVGOMG.** Full-color multi-layer spline raster-to-SVG tracing locally in seconds; live vector wireframe & node-count view; color quantization & smoothing sliders; standalone **SVG Optimizer & Minifier** mode + clean JSX/React component export. | `/png-to-svg`, `/jpg-to-svg`, `/optimize-svg`, `/svg-to-jsx` | **2A** |
| **7** | `image-upscale`<br>`/upscale-image` | `local` | **Real-ESRGAN Compact + SPAN** ONNX FP16 (**BSD-3-Clause / MIT**) on WebGPU (`onnxruntime-web`) | **Beats Upscale.media (1/day free, $25/mo) & iLoveIMG (6MP paid cap).** **Tiled `256×256` overlap-blend WebGPU inference** prevents VRAM OOM up to 8K/16K output; Photo, Illustration/Anime, and Text/Logo models (2× & 4×); 120fps Split-Slider + pixel loupe magnifier; batch queue. | `/upscale-image-4x`, `/enhance-photo-quality`, `/anime-upscaler` | **2A** |
| **8** | `magic-eraser`<br>`/remove-object-from-photo` | `local` | **MI-GAN (30MB, MIT)** fast + **Big-LaMa FP16 (107MB, Apache-2.0)** HD ONNX on WebGPU/WASM | **Beats Cleanup.pictures (720px free cap) & Photoroom ($12.99/mo).** Full native resolution ROI-cropped inpainting (restores only masked region seamlessly into native canvas); brush, lasso & box masks; 20-step Undo/Redo; multi-pass object, blemish, wire & date-stamp cleanup with zero photo uploads. | `/magic-eraser`, `/remove-text-from-image` | **2A** |
| **9** | `image-to-text`<br>`/image-to-text` | `local` | Dual-engine **RapidOCR / PaddleOCR PP-OCRv4/v5 ONNX** (WebGPU, **Apache-2.0**) + **Tesseract.js v7** (100+ langs, **Apache-2.0**) | **Beats OnlineOCR, ImageToText.info (ads/caps).** Instant `⌘V` screenshot paste → neural text detection on skewed photos, receipts, whiteboards, code & CJK; interactive selectable overlay directly on image; exports Plain Text, Markdown, & structured CSV tables; batch multi-image OCR. | `/extract-text-from-image`, `/screenshot-to-text`, `/receipt-scanner` | **2A** |
| **10** | `image-privacy-blur`<br>`/blur-faces` | `local` | Lightweight **UltraFace / MediaPipe Face Detector ONNX** (**MIT / Apache-2.0**) + Canvas Gaussian/Mosaic | **Beats FacePixelizer, Redacted apps.** 1-click local AI auto-detection of all faces in photos; click individual faces to toggle keep/blur; manual brush/box for license plates & screens; Gaussian blur, Pixelate/Mosaic, or Solid Censor; auto-strips GPS/EXIF on export. | `/pixelate-image`, `/censor-photo`, `/blur-license-plate` | **2A** |
| **11** | `image-watermark-collage`<br>`/watermark-image` | `local` | Native `OffscreenCanvas` + WebGL2 + `fflate` | **Beats iLoveIMG Watermark, Shots.so, Canva Collage.** Unified batch brand watermarking (tiled/logo/EXIF stamp up to 100 photos), **Screenshot Beautifier** (studio frames, window chrome, balanced shadow for product launches), and **Grid / Side-by-Side Photo Collage & Stitcher**. | `/merge-images`, `/photo-collage`, `/screenshot-beautifier` | **2A** |
| **12** | `favicon-icon-generator`<br>`/favicon-generator` | `local` | `@jsquash/resize` Lanczos3 + pure-TS multi-size `.ico` encoder | **Beats RealFaviconGenerator (slow/server-side).** Generates production `favicon.ico` (16/32/48px), `icon.svg`, `apple-touch-icon.png`, maskable `192/512` PWA icons, `manifest.webmanifest`, and `<head>` HTML tags with live light/dark browser-tab & iOS home-screen preview. | `/png-to-ico`, `/app-icon-generator` | **2A** |
| **★** | **Upgrade: `bg-remover` v2** (`/remove-background`) | `local` | Add **BEN2 (MIT)** & **BiRefNet-HR (MIT)** + **SlimSAM / MobileSAM ONNX** (**Apache-2.0 / MIT**) | Adds **Click-to-Segment** (positive/negative points to isolate *specific* subjects in crowded photos), higher-detail 2K glass/jewelry/hair matting, and **100+ local folder batching** via OPFS streaming + File System Access API. | *(Enhances all 14 existing BG Remover presets)* | **2A** |

---

### 5.2 Hub 2: Hardware-Accelerated Video Studio (`/video-tools`) — 6 New Tools

*Powered by `tools/media-shared-engine/`: **WebCodecs + `mediabunny` (MPL-2.0)** for 5×–30× GPU hardware speed at $O(1)$ OPFS streaming memory (zero COOP/COEP needed), with dynamically isolated **LGPL-only `@ffmpeg/ffmpeg`** (`--disable-gpl`, zero `x264`/`x265`) strictly as fallback for legacy containers/GIF palettegen.*

| # | Tool ID & Root Slug | Mode | State-of-the-Art Engine & License | Incumbents Beaten & "Kill Shot" SOTA Specs | High-Intent Tier-2 Presets | Wave |
| --- | --- | --- | --- | --- | --- | --- |
| **13** | `video-compress`<br>`/compress-video` | `local` | `mediabunny` (**MPL-2.0**) + WebCodecs GPU (`H.264`/`HEVC`/`VP9`/`AV1`) + exact 2-pass/bitrate Target-MB solver | **Beats FreeConvert (20 min/day), Clideo (720p watermark), 8mb.video (upload limits).** **1-click Target-MB caps** (**Discord 10 MB**, **WhatsApp 16 MB**, **Email 25 MB**, **Slack 50 MB**, Custom MB); 4K/1080p zero watermarks; live bitrate/resolution preview; encodes 5×–20× faster than cloud upload+transcode! | `/compress-video-for-discord`, `/compress-video-for-whatsapp`, `/compress-video-for-email`, `/compress-mp4` | **2B** |
| **14** | `video-convert`<br>`/convert-video` | `local` | `mediabunny` (**MPL-2.0**) lossless remuxer + WebCodecs + isolated LGPL `@ffmpeg/ffmpeg` fallback | **Beats CloudConvert, Convertio, FreeConvert.** **Smart Stream-Copy Remuxing** converts a 2 GB iPhone `.MOV` or OBS `.MKV` into `.MP4` with `faststart` in **1–2 seconds with 0% quality loss**; full transcoding between MP4, WebM, MOV, MKV, AVI, MPEG; full codec/FPS/audio control. | `/mov-to-mp4`, `/mkv-to-mp4`, `/webm-to-mp4`, `/mp4-to-webm` | **2B** |
| **15** | `video-trim-merge`<br>`/trim-video` | `local` | `mediabunny` + WebCodecs + `<TimelineScrubber>` (keyframe-fast lossless cut + frame-accurate re-encode) | **Beats Clideo, Kapwing (4-min/720p watermark), 123apps.** Frame-accurate trim, split & delete middle segments, multi-clip merge, aspect crop (`9:16` TikTok/Reels, `16:9`, `1:1`), rotate/flip, speed ramp (`0.25×–4×`), mute or swap audio track — **zero length cap, zero watermarks**. | `/cut-video`, `/merge-videos`, `/crop-video`, `/mute-video`, `/change-video-speed` | **2B** |
| **16** | `video-to-gif`<br>`/video-to-gif` | `local` | WebCodecs frame sampler + WASM **NeuQuant / Median-Cut 256-color palette + Floyd-Steinberg dithering** + Animated WebP/AVIF encoder | **Beats Ezgif (6.2M/mo, 1990s ad UI, 50–100MB cap).** Timeline range trim, FPS/width/loop/dither controls, exact Target-MB slider, **Animated WebP & AVIF** export (up to 80% smaller than GIF!), plus integrated **GIF Optimizer, Resizer, Cropper & Reverser**. | `/mp4-to-gif`, `/compress-gif`, `/resize-gif`, `/video-to-webp` | **2B** |
| **17** | `video-to-audio`<br>`/video-to-mp3` | `local` | `mediabunny` demuxer + `@mediabunny/mp3-encoder` / WebCodecs AAC/Opus/FLAC/WAV | **Beats CloudConvert, FreeConvert, 123apps.** Zero-reencode stream extraction pulls audio from a 2-hour 4 GB MP4/MOV/MKV in **< 3 seconds** with 0 B uploaded; exports MP3, WAV, M4A, FLAC, Opus; optional trim, fade, and LUFS loudness normalization. | `/mp4-to-mp3`, `/extract-audio-from-video`, `/mov-to-mp3` | **2B** |
| **18** | `screen-recorder`<br>`/screen-recorder` | `local` | `getDisplayMedia()` + `getUserMedia()` + WebCodecs GPU MP4/WebM streaming directly to OPFS | **Beats Loom free tier (5-min/720p cap, cloud required) & ScreenPal.** Record 4K screen/window/tab + system audio + mic + circular webcam PiP; crash-proof OPFS streaming (handles 1+ hour sessions); instant 1-click handoff to `/trim-video`, `/compress-video`, or `/transcribe-audio`. | `/record-screen-with-audio`, `/webcam-recorder` | **2B** |

---

### 5.3 Hub 3: Audio & AI Speech Studio (`/audio-tools`) — 5 New Tools

*Runs 100% locally via WebGPU ONNX + Web Audio API + `mediabunny` — attacking TurboScribe (6M/mo), VocalRemover.org (10.6M/mo), Adobe Podcast Enhance, and ElevenLabs' casual tier.*

| # | Tool ID & Root Slug | Mode | State-of-the-Art Engine & License | Incumbents Beaten & "Kill Shot" SOTA Specs | High-Intent Tier-2 Presets | Wave |
| --- | --- | --- | --- | --- | --- | --- |
| **19** | `ai-transcribe`<br>`/transcribe-audio` | `local` | **Whisper (Tiny/Base/Small/Turbo ONNX, MIT)** + **Moonshine (MIT)** on WebGPU (`onnxruntime-web`) + `mediabunny` audio decode | **Beats TurboScribe (3/day & 30-min cap, $10–$20/mo), Riverside, Kapwing.** **99+ languages**, word-level timestamps, speaker-pause segmentation, live interactive transcript & cue editor; exports **`.SRT`, `.VTT`, `.TXT`, `.MD`, `.JSON`**; **1-click styled subtitle burn-in straight into MP4 via WebCodecs**! | `/video-to-text`, `/audio-to-text`, `/generate-subtitles-srt`, `/add-subtitles-to-video` | **2C** |
| **20** | `audio-enhance`<br>`/remove-background-noise` | `local` | **DeepFilterNet3 WASM (MIT / Apache-2.0, full-band 48 kHz)** + Web Audio dynamics, de-esser & **EBU R128 `-16 LUFS`** normalizer | **Beats Adobe Podcast Enhance (30-min/day cap, Adobe login, cloud upload).** Studio-grade 48 kHz speech enhancement removing traffic, fans, hum, and room echo on both **audio and video files** (remuxes cleaned audio back into original MP4 without re-encoding video!); live A/B toggle. | `/clean-podcast-audio`, `/denoise-video-audio`, `/normalize-audio-lufs` | **2C** |
| **21** | `vocal-remover`<br>`/vocal-remover` | `local` | **Demucs (`htdemucs` ONNX FP16, MIT)** via WebGPU/WASM + Web Audio 4-track synchronized mixer | **Beats VocalRemover.org (~10.6M/mo, daily caps, server queues) & Lalal.ai ($18+ packs).** Separates **Vocals, Drums, Bass, and Other** locally; live solo/mute/volume faders for Karaoke or Acapella mixing; lossless WAV/FLAC or MP3 stem ZIP export; zero uploads of unreleased music. | `/karaoke-maker`, `/isolate-vocals`, `/audio-stem-splitter` | **2C** |
| **22** | `audio-convert-trim`<br>`/convert-audio` | `local` | `mediabunny` (**MPL-2.0**) + `@mediabunny/mp3-encoder` + Web Audio waveform editor | **Beats 123apps Audio, CloudConvert, AudioTrimmer.** Bidirectional conversion (**MP3, WAV, FLAC, M4A/AAC, OGG, Opus, AIFF, M4R ringtone**); visual waveform trim, fade-in/out, multi-track merge, speed/pitch shift, volume boost, ID3 tag & album cover editor; batch ZIP. | `/wav-to-mp3`, `/flac-to-mp3`, `/m4a-to-mp3`, `/trim-audio`, `/merge-audio` | **2B** |
| **23** | `ai-tts`<br>`/text-to-speech` | `local` | **Kokoro-82M ONNX (Apache-2.0)** via WebGPU/WASM (`onnxruntime-web`) | **Beats ElevenLabs/Speechify free caps & robotic browser WebSpeech.** Expressive multi-voice neural synthesis running locally in the browser with streaming playback, speed/pause control, long-article chunked audiobook export (WAV/MP3), and direct chaining from `/pdf-to-markdown` (`PDF → Audiobook`). | `/offline-text-to-speech`, `/pdf-to-audio` | **2C** |

---

### 5.4 Hub 4: Document, PDF & Office Suite (`/pdf-tools`) — 6 New + 5 Major Upgrades

*Closes every remaining gap vs. iLovePDF (~280M/mo), Smallpdf (~45M/mo), Adobe Acrobat, BentoPDF, and Stirling-PDF while honoring strict local-first priority and non-AGPL licensing.*

| # | Tool ID & Root Slug | Mode | State-of-the-Art Engine & License | Incumbents Beaten & "Kill Shot" SOTA Specs | High-Intent Tier-2 Presets | Wave |
| --- | --- | --- | --- | --- | --- | --- |
| **24** | `markdown-to-pdf`<br>`/markdown-to-pdf` | `local` | **Typst Compiler WASM (`typst.ts`, Apache-2.0)** + Markdown-to-Typst AST bridge | **Beats md-to-pdf, browser Print-to-PDF, paid resume builders.** True publication-grade typography (LaTeX-class kerning, math equations, syntax-highlighted code, auto TOC, headers/footers) compiling live at 60fps in the browser; curated ATS-clean **Resume, Invoice, Tech Spec, and Academic Paper** templates. | `/md-to-pdf`, `/resume-builder-pdf`, `/text-to-pdf` | **2D** |
| **25** | `pdf-impose-nup`<br>`/nup-pdf` | `local` | `@cantoo/pdf-lib` (**MIT**) + `pdfjs-dist` + QPDF WASM (**Apache-2.0**) | **Beats iLovePDF, Adobe Acrobat Pro, BentoPDF.** **4 power-workflows in one studio:** (1) 2/4/6/9-up handout layouts, (2) **Saddle-Stitch Booklet Imposition** for duplex printing, (3) **True Print Grayscale / Ink-Saver**, and (4) **Legal Bates Numbering** (`EXH-00001` prefix/suffix across multi-PDF batches!) + Header/Footer stamps. | `/pdf-to-grayscale`, `/bates-numbering-pdf`, `/pdf-booklet-maker`, `/add-header-footer-pdf` | **2D** |
| **26** | `epub-ebook-converter`<br>`/epub-to-pdf` | `local` | `fflate` (**MIT**) + Typst WASM (**Apache-2.0**) + `mammoth.js` (**BSD-2**) + `docx` (**MIT**) + `exceljs` (**MIT**) | **Beats CloudConvert, Calibre web wrappers.** Clean local `EPUB → PDF / Markdown / TXT`, `Markdown ↔ DOCX`, `DOCX → Clean HTML/Markdown`, and `CSV/JSON ↔ XLSX` with zero uploads. | `/csv-to-excel`, `/excel-to-csv`, `/markdown-to-docx`, `/docx-to-markdown` | **2D** |
| **27** | `office-to-pdf`<br>`/word-to-pdf` | `server` *(disclosed zero-retention)* | **Gotenberg (MIT)** + **LibreOffice (MPL-2.0)** + metric-compatible Liberation/Noto/Carlito fonts on **Cloudflare Containers** (scale-to-zero) | **Captures iLovePDF's #1 search cluster (`Word/Excel/PPT → PDF` & `PDF/A`).** Pixel-accurate native Office OpenXML pagination & ISO PDF/A archival export — **strictly disclosed `Cloud-Assisted · Zero-Retention` badge**, RAM-only tmpfs, TLS, immediate purge, zero logs. | `/excel-to-pdf`, `/powerpoint-to-pdf`, `/pdf-to-pdfa` | **2E** |
| **28** | `html-to-pdf`<br>`/html-to-pdf` | `hybrid` *(local default + opt-in cloud)* | Local Typst/DOM renderer default + opt-in **Gotenberg Chromium (Apache-2.0/BSD)** on **Cloudflare Containers** | Pixel-perfect CSS Grid/Flexbox/Webfont rendering for uploaded `.html` bundles or public URLs with custom `@page` margins, print media emulation, and header/footer controls. | `/webpage-to-pdf` | **2E** |
| **29** | `pdf-to-office`<br>`/pdf-to-word` | `hybrid` *(local default + opt-in cloud)* | **Local Default:** Enhanced `pdfjs-dist` layout/table/font/image AST → `docx` (**MIT**) / `exceljs` (**MIT**) / `pptxgenjs` (**MIT**). **Opt-in Cloud:** Headless LibreOffice (**MPL-2.0**) + non-AGPL layout pipeline (`pdfplumber` MIT + `python-docx` MIT — **strictly NO AGPL `pdf2docx`/PyMuPDF!**) | **Captures #2 highest-volume PDF query globally.** Gives privacy-first users clean 0-upload DOCX/XLSX/PPTX extraction locally, with an explicit opt-in zero-retention Cloud Fidelity mode for complex multi-column enterprise layouts. | `/pdf-to-excel`, `/pdf-to-powerpoint`, `/pdf-table-to-csv` | **2E** |
| **★** | **5 Major Phase 1 PDF Upgrades** | `local` | Upgrade existing `ocr-pdf`, `pdf-compress`, `pdf-edit`, `pdf-sign`, `pdf-to-markdown` | • **`ocr-pdf` v2:** Expand 7 → **50+ on-demand OPFS language packs** on R2 + **RapidOCR/PaddleOCR WebGPU** mode + multi-PDF batch OCR.<br>• **`pdf-compress` v2:** Upgrade `maxBatchCount: 1` → **25-PDF batch ZIP** + 1-bit **CCITT G4/JBIG2-class monochrome scan mode** + live visual page diff slider.<br>• **`pdf-edit` v2:** Direct click-to-edit existing text replacement (auto-matched font metrics + clean cover), callout arrows, saved OPFS stamp library.<br>• **`pdf-sign` v2:** **Cryptographic X.509 PKCS#12 (`.p12`/`.pfx`) Digital Signatures** (Web Crypto + ASN.1 CMS embedding, MIT) for legal/eIDAS compliance.<br>• **`pdf-to-markdown` v2:** Auto-detect scanned PDFs with 1-click inline OCR + **RAG Token Chunker** (export JSONL chunks sized for OpenAI/Claude/Gemini). | *(Supercharges all 28 existing PDF presets)* | **2A / 2D** |

---

### 5.5 Hub 5: Data, Archives & Everyday Privacy (`/data-tools`) — 5 New Tools

*High-retention, zero-upload data & privacy utilities that convert analysts, IT teams, and everyday users into loyal daily visitors.*

| # | Tool ID & Root Slug | Mode | State-of-the-Art Engine & License | Incumbents Beaten & "Kill Shot" SOTA Specs | High-Intent Tier-2 Presets | Wave |
| --- | --- | --- | --- | --- | --- | --- |
| **30** | `data-explorer`<br>`/csv-explorer` | `local` | **`@duckdb/duckdb-wasm` (MIT)** + `PapaParse` (**MIT**) + virtualized 100k-row grid + SVG chart engine | **Beats ConvertCSV, Retool/Table viewers, Excel crashes on >1M rows.** Opens **500 MB+ CSV, Parquet, JSON, NDJSON & XLSX** files locally in seconds; full SQL (`JOIN` multiple dropped files!); automatic column profiler (nulls, distinct counts, min/max, mini histograms); instant conversion across **CSV ↔ Parquet ↔ JSON ↔ XLSX ↔ SQL INSERT**. | `/parquet-viewer`, `/csv-to-json`, `/json-to-csv`, `/csv-to-parquet`, `/excel-viewer` | **2D** |
| **31** | `archive-studio`<br>`/unzip-online` | `local` | **`libarchive.js` (MIT / BSD libarchive)** + `zip.js` (**BSD-3-Clause**, AES-256 ZIP create) + `fflate` (**MIT**) | **Beats ezyZip, Unzip-Online, CloudConvert.** Extracts **ZIP, 7z, TAR, GZ, BZ2, XZ, ISO, CAB, RAR** locally; inspect tree & preview images/PDFs/text *before* extracting; selective file extraction; create **AES-256 password-protected `.zip`** archives with zero uploads. | `/extract-7z`, `/extract-rar`, `/extract-tar-gz`, `/create-zip` | **2D** |
| **32** | `qr-barcode-studio`<br>`/qr-code-generator` | `local` | **`zxing-wasm` (MIT / Apache-2.0)** + pure-TS crisp SVG/PNG/PDF QR & 1D/2D barcode generator | **Destroys QR-Code-Generator.com's $19.99/mo expiring-QR trap!** 100% **permanent static** QR codes (URL, Wi-Fi auto-join, vCard, Email, SMS, Calendar `.ics`, Geo, UPI/SEPA); custom dot/eye geometry, embedded logo with auto ECC-H verification, live **scannability contrast check**, **CSV batch → QR ZIP**, plus local **Camera/Image QR & Barcode Scanner**. | `/wifi-qr-code-generator`, `/vcard-qr-code`, `/qr-code-scanner`, `/barcode-generator` | **2D** |
| **33** | `text-diff`<br>`/diff-checker` | `local` | Pure-TS Myers/Patience diff + semantic JSON/YAML structural diff | **Beats Diffchecker ($15/mo for offline privacy).** Side-by-side & unified diffs, character-level highlights, **Semantic JSON/YAML Diff** (ignores key order & formatting!), ignore whitespace/case, interactive hunk merge, export `.patch` or `.md` report — 0 B uploaded. | `/json-diff`, `/compare-text`, `/compare-code` | **2D** |
| **34** | `password-crypto-vault`<br>`/password-generator` | `local` | Native **Web Crypto API (`crypto.subtle`)** + Argon2id/PBKDF2 WASM (**MIT**) + EFF Diceware | **Beats random online hash/password sites (tracker risks).** Cryptographic password & Diceware passphrase generator with live entropy math; **streaming multi-GB File Integrity Verifier** (`SHA-256`, `SHA-512`, `SHA-1`, `MD5`, `BLAKE3`); **Zero-Knowledge Local File Encryptor (AES-256-GCM)** to safely share *any* file over email/Slack/Drive! | `/sha256-file-checksum`, `/encrypt-file-aes256`, `/hash-generator` | **2D** |

---

### 5.6 Hub 6: Developer Workbench (`/dev-tools`) — 4 New Tools

*Ultra-lean (`< 12 KB gz` islands), instant-load daily developer bookmarks driving massive organic backlinks on GitHub, Hacker News, and Reddit.*

| # | Tool ID & Root Slug | Mode | State-of-the-Art Engine & License | Incumbents Beaten & "Kill Shot" SOTA Specs | High-Intent Tier-2 Presets | Wave |
| --- | --- | --- | --- | --- | --- | --- |
| **35** | `json-yaml-workbench`<br>`/json-formatter` | `local` | Pure-TS virtualized tree parser + `jsonrepair` (**ISC**) + JSONPath/JMESPath + Schema/Type generator | **Beats JSONLint, JSONFormatter (ad-heavy, freezes >5MB).** Handles **50 MB+ JSON** smoothly with collapsible virtualized tree, 1-click malformed JSON auto-repair, bidirectional **JSON ↔ YAML ↔ TOML ↔ XML ↔ QueryString**, SQL formatter, and 1-click **TypeScript / Zod / Go / Pydantic** type generation. | `/json-validator`, `/json-to-yaml`, `/yaml-to-json`, `/xml-formatter`, `/sql-formatter`, `/json-to-typescript` | **2D** |
| **36** | `jwt-auth-inspector`<br>`/jwt-decoder` | `local` | Native **Web Crypto (`HS256`/`RS256`/`ES256`/`PS256`/`EdDSA`)** | **Beats jwt.io (analytics/trackers on sensitive auth tokens).** Cryptographically zero-egress CSP proof, live `exp`/`nbf`/`iat` human countdowns, real **JWK / PEM signature verification**, and local test-token signing. | `/jwt-verifier`, `/base64-encode-decode` | **2D** |
| **37** | `regex-workbench`<br>`/regex-tester` | `local` | Isolated Web Worker regex runner (ReDoS timeout guard) + SVG Railroad Diagrammer + Cron parser | **Beats regex101 (ad clutter) & RegExr.** Worker-isolated execution prevents catastrophic backtracking tab freezes; live **ReDoS vulnerability warning**, visual railroad diagram, step-by-step explanation, multi-line test assertions, JS/TS/Python/Go/Rust snippet export, plus **Cron Expression Explainer**. | `/regex-explainer`, `/cron-expression-parser` | **2D** |
| **38** | `encode-transform-lab`<br>`/cyber-transform` | `local` | Pure-TS + Web Crypto + `fflate` (**MIT**) | **Beats CyberChef (dated UI) & fragmented single-purpose sites.** Chainable instant encoder/decoder lab (Base64/Base32/Hex/URL/HTML/Unicode/Gzip/Deflate/UUIDv4/v7/ULID/Unix Epoch/CIDR Subnet/OKLCH-HEX-RGB-HSL Color Studio with WCAG & APCA contrast checker). | `/base64-to-image`, `/uuid-generator`, `/unix-timestamp-converter`, `/color-converter-oklch` | **2D** |

---

### 5.7 Hub 7: Local Visual Workflow & Batch Automation (`/workflows`) — 1 Platform Superpower

| # | Tool ID & Root Slug | Mode | State-of-the-Art Engine & License | Category-Defining Moat | Wave |
| --- | --- | --- | --- | --- | --- |
| **39** | `workflow-builder`<br>`/workflows` | `local` | Declarative **Local Pipeline DAG Runner** over `@allmytools/worker-bridge` + OPFS streaming + **File System Access API (`showDirectoryPicker`)** | **Unmatched anywhere on the web.** Lets users visually snap together *any* local tools into reusable 1-click batch pipelines & run them directly on a local folder of 500+ files:<br>• **E-Com SKU Pipeline:** *Folder of HEICs → Convert → Remove BG → White Studio + Contact Shadow → Resize 2000×2000 → WebP ≤ 200KB → Strip EXIF → Save to Output Folder*<br>• **Legal Binder Pipeline:** *Scanned PDFs → Deskew → OCR (EN+DE) → Redact PII → Bates Number → Compress ≤ 500KB → AES-256 Lock*<br>• **Creator Clip Pipeline:** *4K MOV → DeepFilterNet Voice Clean → Whisper `.SRT` → Burn Subtitles + Compress ≤ 10 MB Discord*<br>Recipes save locally in IndexedDB and export as shareable zero-backend JSON / URL hashes (`#recipe=...`). | **2E** |

---

## 6. Required Platform, Codebase & Architecture Changes

Scaling `allmytools.app` from 20 PDF-centric tools to **59 multi-vertical flagship studios** without violating our sub-18 KB HTML, sub-14 KB CSS, sub-35 KB island, `CLS 0.00`, and cryptographic privacy invariants requires five targeted platform engineering upgrades (Change Groups A–E).

### 6.1 Change Group A: Multi-Vertical Information Architecture & Navigation

| Target File / Package | Current Limitation | Required Phase 2 Change |
| --- | --- | --- |
| `packages/core-shell/src/manifest.ts` | `ToolCategory` is `'image' \| 'pdf' \| 'media' \| 'dev' \| 'data'`; icon union has only 21 PDF/Image icons; lacks `permissions?: ('camera' \| 'microphone' \| 'display-capture')[]`. | Expand `ToolCategory` to `'pdf' \| 'image' \| 'video' \| 'audio' \| 'data' \| 'dev' \| 'workflow'`; add declarative `permissions[]` & `modelTier` fields; add crisp geometric icons for video, audio, waveform, subtitles, sql, archive, qr, diff, shield, code, workflow. |
| `packages/core-shell/src/registry.ts` | `HUB_DEFINITIONS` only defines `/`, `/pdf-tools`, `/image-tools`. | Add **5 new Category Hubs**: `/video-tools`, `/audio-tools`, `/data-tools`, `/dev-tools`, `/workflows` (all localized across 56 locales with full `CollectionPage` + `ItemList` + `BreadcrumbList` JSON-LD). |
| `packages/core-shell/src/client.ts` | Manually duplicates `TOOL_LITE_LIST` & `PRESET_LITE_LIST` and hardcodes `category: 'image' \| 'pdf'`. | Replace manual array with a **build-time generator (`scripts/generate-client-meta.mjs`)** derived directly from `TOOL_REGISTRY` & `PRESET_DEFINITIONS` — zero manual drift at 59 tools / 145+ presets while keeping client chunk `< 6 KB gz`. |
| `apps/web/src/layouts/ShellLayout.astro` | Hardcodes only `Image Tools` and `PDF Tools` in sticky top nav, hardcodes 5 PDF/Image columns in footer, and hardcodes `● 0 B Uploaded` badge on all routes. | • Upgrade top nav to clean 5-item bar: `PDF`, `Image`, `Video`, `Audio`, `More ▾` (`Data & Archives`, `Dev Workbench`, `Workflows`).<br>• Render footer columns dynamically from `HUB_DEFINITIONS` & `TOOL_REGISTRY`.<br>• Accept `executionMode: 'local' \| 'hybrid' \| 'server'` prop to render `● 0 B Uploaded` on local routes vs. `Cloud-Assisted · Zero-Retention` on hybrid/server routes. |
| `apps/web/src/layouts/ToolLayout.astro` | Hardcodes `tool.category === 'image' ? 'image-tools' : 'pdf-tools'` for breadcrumbs, OG image, and benchmark cards. | Resolve hub path, hub name, category OG card (`/og-video-tools.jpg`, `/og-audio-tools.jpg`, `/og-data-tools.jpg`, `/og-dev-tools.jpg`), and category-specific Cloud-vs-Local benchmark spec tables dynamically by `tool.category`. |
| `apps/web/src/pages/index.astro` | Flat-renders all 20 tools and all 42 presets on the homepage (will break HTML `18 KB gz` budget & scannability at 59 tools / 145 presets!). | Redesign Homepage IA for 59 tools:<br>1. Keep crisp H1 + **Universal Smart Dropzone** immediately above the fold.<br>2. Add local-only **Recent / Pinned Tools** strip (`localStorage`, hydrated lazily, zero layout shift).<br>3. Show **6 Primary Vertical Cards** (PDF, Image, Video, Audio, Data & Archives, Dev + Workflows) + curated top flagship studios per vertical + **Popular Presets** (top 24 highest-intent presets on `/` while full category preset grids live on each hub!). |
| `apps/web/src/components/UniversalDropzoneIsland.tsx` | Only detects `image/*` and `application/pdf`; auto-routes images straight to `bg-remover`. | Upgrade to **Multi-Format Smart File Router** (magic-byte + extension detection):<br>• **Image / HEIC dropped:** Instant action chips → *Remove Background*, *Compress Image*, *Convert (JPG/PNG/WebP/AVIF)*, *Resize*, *Upscale 4×*, *Magic Eraser*, *Strip EXIF*, *Extract Text (OCR)*, *Image to PDF*.<br>• **Video dropped:** *Compress (Discord/WhatsApp/MB)*, *Convert MP4/WebM*, *Trim / Cut*, *Video to GIF*, *Extract MP3*, *Transcribe / Subtitles*.<br>• **Audio dropped:** *Transcribe (Whisper)*, *Remove Noise*, *Remove Vocals*, *Convert / Trim*.<br>• **CSV / Parquet / JSON / XLSX dropped:** *SQL Data Explorer*, *Format / Validate JSON*, *Compare Diff*, *Convert CSV/Excel*.<br>• **ZIP / 7z / TAR / RAR dropped:** *Extract Archive*.<br>• **DOCX / PPTX dropped:** *Convert to PDF* (Wave 2E) or *Extract Markdown*. |

### 6.2 Change Group B: Shared SOTA Compute Engines & Storage Scaling

```mermaid
flowchart TB
  subgraph UI["Layer 2: Tool Studios (<=35 KB gz Preact Islands)"]
    S1["Image & Vision (13)"]
    S2["Video & Audio (11)"]
    S3["PDF & Docs (25)"]
    S4["Data, Dev & Workflows (10)"]
  end

  subgraph Shared["Layer 3: Shared Off-Thread Compute Engines (Web Workers)"]
    AI["packages/ai-runtime\nWebGPU Probe · VRAM Guard\nTiled Inference · Tensor GC"]
    IMG["tools/image-shared-engine\njSquash · Lanczos3 · SSIM\nLossless EXIF · Isolated libheif"]
    MED["tools/media-shared-engine\nWebCodecs + mediabunny (GPU)\nIsolated LGPL FFmpeg Fallback"]
    PDF["tools/pdf-shared-engine\nQPDF 12.4 · pdf-lib · pdfjs\nTypst WASM · X.509 CMS"]
    OPFS["packages/storage-opfs\nResumable SHA-256 Model Cache\nSyncAccessHandle Streaming\nFolder FS Access · Handoff DAG"]
  end

  subgraph Edge["Layer 4: Read-Only R2 CDN + Optional Zero-Retention API"]
    R2["models.allmytools.app (R2 + Edge Cache)\nONNX Models · WASM · 50+ Tessdata\nCORP: cross-origin · Range Support"]
    API["api.allmytools.app (Wave 2E Only)\nCloudflare Containers (Gotenberg)\nZero-Retention Ephemeral Office/HTML"]
  end

  UI <-->|"Transferable / OPFS Handle RPC"| Shared
  AI & IMG & MED & PDF <--> OPFS
  Shared -.->|"Read-Only GET + SHA-256"| R2
  S3 -.->|"Opt-in Disclosed TLS (3 routes only)"| API
```

1. **Extract `packages/ai-runtime/`:** Generalize `bg-remover`'s proven ORT WebGPU/WASM orchestration into a shared AI runtime supporting:
   - Real hardware WebGPU adapter probe (explicitly rejects SwiftShader / software adapters and measures `maxBufferSize` / `maxStorageBufferBindingSize`).
   - Reusable **overlapping-tile inference engine** (for `Real-ESRGAN`, `SPAN`, `Big-LaMa`, `BiRefNet-HR`) with deterministic `tensor.dispose()` after every tile.
   - Unified **resumable chunked model downloader** (`Range` GET against R2) with `navigator.storage.estimate()` preflight quota check, pause/cancel, and SHA-256 verification before caching in OPFS.
2. **Create `tools/image-shared-engine/`:** Shared worker pool for `@jsquash/*` (MozJPEG, WebP, AVIF, OxiPNG, JXL, Lanczos3 resize), isolated `libheif-js` worker, pure-TS lossless EXIF/IPTC/XMP/C2PA binary parser & stripper, SSIM perceptual quality scorer, and Target-KB binary search optimizer.
3. **Create `tools/media-shared-engine/`:**
   - **Primary Path (`WebCodecs` + `mediabunny` MPL-2.0):** Streams frames directly from `File.slice()` / OPFS `FileSystemSyncAccessHandle` through hardware GPU encoders into MP4/WebM/MOV/MKV/MP3/WAV/Opus — **zero 200 MB RAM OOM crashes, zero COOP/COEP needed for standard paths**.
   - **Fallback Path (Isolated LGPL-only `@ffmpeg/ffmpeg`):** Dynamically fetched ONLY on routes/codecs requiring legacy containers (`AVI`/`WMV`/`3GP`) or complex filtergraphs, gated cleanly behind per-route COI headers.
4. **Upgrade `packages/storage-opfs/` & `packages/worker-bridge/`:**
   - Add **File System Access API (`showDirectoryPicker`)** adapter for 100–500 file local folder batch input/output on Chromium desktop (progressive enhancement; seamless ZIP fallback on Safari/Firefox/mobile).
   - Add **OPFS Model Storage Manager** API (`listCachedModels()`, `evictModel(id)`, `totalBytes`) exposed inside the Privacy Audit Drawer and `/offline-mode` so users cleanly manage 30–300 MB cached AI models (Whisper, Demucs, LaMa, BiRefNet, Kokoro).
   - Extend `worker-bridge` to pass lightweight **OPFS file paths** between pipeline stages in `/workflows` without duplicating large buffers across `postMessage`.

### 6.3 Change Group C: Security, Per-Route COI/CSP, Hybrid Governance & Licensing

1. **Dynamic Header Generator (`scripts/patch-csp-hashes.mjs`):**
   - Replace hardcoded `/convert-video*` and `scan-to-pdf`-only logic with **registry-driven header generation across all 56 locales**:
     - `manifest.requiresCOI === true` → emit `Cross-Origin-Opener-Policy: same-origin` + `Cross-Origin-Embedder-Policy: require-corp` on EN + all 55 localized paths.
     - `manifest.permissions` → emit exact scoped `Permissions-Policy` (`camera=(self)` for `scan-to-pdf`, `qr-code-generator`, `screen-recorder`; `microphone=(self)` for `screen-recorder`, `ai-transcribe`; `display-capture=(self)` for `screen-recorder`).
     - `manifest.executionMode === 'hybrid' | 'server'` → grant `connect-src 'self' https://models.allmytools.app https://api.allmytools.app blob: data:` **strictly on those 3 routes only** — keeping all 56 local routes cryptographically locked to `connect-src 'self' https://models.allmytools.app blob: data:`.
2. **R2 Edge Response Headers (`scripts/sync-r2-models.mjs` + Cloudflare Transform Rule):**
   - Verify `https://models.allmytools.app/*` always returns `Cross-Origin-Resource-Policy: cross-origin`, `Access-Control-Allow-Origin: *`, `Accept-Ranges: bytes`, and `Cache-Control: public, max-age=31536000, immutable` so COEP-isolated media/AI routes load ONNX/WASM binaries with zero CORS/CORP failures.
3. **Automated License & SBOM CI Gate (`scripts/check-licenses.mjs`):**
   - Inspect `pnpm-lock.yaml`, `model-manifest.ts`, and `runtime-checksums.ts` on every PR/build.
   - **Hard Fail** on any `GPL-2.0`, `GPL-3.0`, `AGPL-3.0`, or `CC-BY-NC` dependency/model.
   - **Isolation Check:** Verify `LGPL-2.1/3.0` (`libheif-js`, LGPL `@ffmpeg/ffmpeg`) and `MPL-2.0` (`mediabunny`) are imported ONLY inside their dedicated isolated `tools/` packages and listed in the public `/privacy-architecture#licenses` attribution table.
4. **Zero-Egress + Hybrid Disclosure E2E Suite (`tests/e2e/`):**
   - Expand `verify-zero-egress.spec.ts` to cover all new local verticals (Image, Video, Audio, Data, Dev).
   - Add `verify-hybrid-disclosure.spec.ts` verifying that Wave 2E `hybrid`/`server` routes NEVER render `0 B Uploaded`, require explicit opt-in before any API call, and make `0` third-party/analytics requests.
5. **PWA OS Integration (`apps/web/public/manifest.webmanifest` & `sw.js`):**
   - Register **`file_handlers`** (PDF, JPG, PNG, WebP, HEIC, MP4, MOV, MKV, MP3, WAV, FLAC, CSV, Parquet, JSON, ZIP) and **`share_target`** so installed desktop/mobile PWAs appear directly in OS **"Open With → allmytools.app"** and mobile Share Sheets.
   - Enforce bounded LRU eviction in `sw.js` `RUNTIME_CACHE` and continue excluding `/models/*` from CacheStorage (stored solely in SHA-256 verified OPFS).

### 6.4 Change Group D: SEO, 56-Locale i18n, Build Scaling & Cloudflare Limits

1. **Cloudflare Static Assets File-Count Governance (Verified 2026 Limits):**
   - Cloudflare Workers Static Assets enforces **20,000 files max on Free Plan** and **100,000 files max on Paid Plan ($5/mo)**, with a **25 MiB single-file ceiling** (models/large WASM > 25 MiB already deploy to R2 `models.allmytools.app`).
   - **Phase 2 Projected File Count:**
     - `59` Tier-1 tools × `56` locales = `3,304` HTML files
     - `7` Hubs × `56` locales = `392` HTML files
     - `145` EN Tier-2 presets + `35` Guides/Alternatives/Trust = `180` HTML files
     - Static JS/CSS/WASM/icon/sample/sitemap assets ≈ `500` files
     - **Total ≈ `4,376` files** — safely **< 22% of the 20,000 Free Plan limit**!
   - *Rule:* Keep Tier-2 presets English-canonical initially (localized selectively to top 8–10 highest-volume markets only when Search Console confirms ROI, still staying well under 10,000 files). Add an automated asset-count ceiling check (`<= 18,000` Free / `<= 90,000` Paid) inside `scripts/check-budgets.mjs`.
2. **Modular i18n Scaling (`apps/web/src/i18n/`):**
   - Refactor monolithic `dropzone-captions.ts` (97 KB) and `palette-copy.ts` (47 KB) into **per-locale lazy build-time modules** so Astro SSG only bundles the active locale's strings (maintaining `< 12 KB gz` HTML across all 4,000+ routes) and CI builds stay `< 45 seconds`.
3. **Dynamic Budget Script (`scripts/check-budgets.mjs`):**
   - Derive `REQUIRED_EN_ROUTES` automatically from `TOOL_REGISTRY`, `HUB_DEFINITIONS`, `PRESET_DEFINITIONS`, and `GROWTH_ROUTES` instead of a manual hardcoded list.
4. **Organic & GEO Growth Expansion:**
   - Add **+100 Anti-Doorway Tier-2 Presets** (every preset passes the 4-row `PresetReferenceCard` + locked `defaultConfig` + unique copy CI gate).
   - Add **12 New Cloud-vs-Local Benchmark Pages** under `/alternatives`: `/iloveimg-alternative`, `/tinypng-alternative`, `/photoroom-alternative`, `/cloudconvert-alternative`, `/freeconvert-alternative`, `/turboscribe-alternative`, `/vocalremover-alternative`, `/ezgif-alternative`, `/clideo-alternative`, `/cleanup-pictures-alternative`, `/vectorizer-ai-alternative`, `/qr-code-generator-alternative`.
   - Add **12+ Deep Technical Guides** under `/guides` (e.g., *Discord/WhatsApp Video Bitrate Guide*, *EXIF & C2PA Privacy Guide*, *Offline Whisper Subtitle Guide*, *Permanent Static vs Expiring Dynamic QR Codes*, *Local DuckDB SQL for Large CSVs*, *PDF Bates Numbering & X.509 Signatures*).
   - Auto-regenerate `/sitemap-core.xml`, `/sitemap-presets.xml`, `/sitemap-guides.xml`, `/sitemap-i18n.xml`, `/feed.xml`, `/llms.txt`, `/llms-full.txt`, `/tools-catalog.json`, and push via `pnpm run indexnow` after every wave release.

### 6.5 Change Group E: New Monolith & Signal UI Primitives & UX Polish

Add 6 reusable, token-compliant, keyboard-accessible primitives inside `packages/ui-primitives/src/`:
1. **`<ModelDownloadCard>`:** Transparent 1-time local AI weight loader showing exact MB size, R2 verified SHA-256 status, hardware mode (`WebGPU FP16` vs `WASM SIMD`), progress bar with MB/s & ETA, Pause/Cancel, and `Cached Offline ✓` pill on repeat visits.
2. **`<BatchQueueTable>`:** Unified 100+ file studio queue with drag-to-reorder, per-file status/delta (`4.2 MB → 184 KB · -95.6%`), retry, single download, `Download All (.ZIP)`, and progressive `Save to Local Folder` trigger.
3. **`<CompareLoupe>`:** Hardware-smooth 120fps Split-Slider + synchronized zoom/pan (`100%–800%`) + split-screen/loupe toggle + live SSIM/byte-delta HUD for Image Compress, Upscale, Magic Eraser, and Vectorizer.
4. **`<TimelineScrubber>`:** Frame-accurate video/audio timeline with rendered filmstrip/waveform canvas, draggable In/Out trim handles, cut-segment markers, playhead scrubbing, and NLE keyboard shortcuts (`Space`, `J/K/L`, `I/O`, `←/→` frame step).
5. **`<CodeWorkbench>`:** Ultra-lean (`< 8 KB gz`) accessible monospace split-pane editor/viewer with line numbers, syntax coloring via semantic Monolith & Signal tokens, search, format, copy, download, and drag-drop file input for Dev/Data/Markdown studios.
6. **`<FolderBatchTrigger>`:** Progressive File System Access API picker on Chromium desktop ("Process Folder → Export Folder") with graceful hidden/fallback state on unsupported browsers.

---

## 7. Commercial Licensing & Supply-Chain Governance Matrix

Every single Phase 2 engine, codec, and AI model has been pre-audited for commercial safety:

| Layer / Tool | Package / Model | Verified License | Isolation & Compliance Rules |
| --- | --- | --- | --- |
| **Core Web / UI / AI Runtime** | Astro, Preact, Tailwind, `onnxruntime-web`, `Transformers.js` | **MIT / Apache-2.0** | Freely usable across core and all studios. |
| **Image Codecs & Vectors** | `@jsquash/*` (MozJPEG, WebP, AVIF, OxiPNG, JXL, Resize), **VTracer v1**, **SVGO**, `exifr` | **Apache-2.0 / MIT / BSD** | Standard attribution notice in `/privacy-architecture#licenses`. |
| **HEIC Decoder** | `libheif-js` (`libheif` + `libde265`) | **LGPL-3.0** | Strictly isolated as dynamic WASM worker inside `tools/image-shared-engine/`; unmodified binary; attribution published. |
| **AI Vision Models** | **BiRefNet / BiRefNet-HR** (MIT), **BEN2** (MIT), **ORMBG** (Apache-2.0), **SlimSAM / MobileSAM** (Apache-2.0/MIT), **Real-ESRGAN** (BSD-3), **SPAN** (MIT), **MI-GAN** (MIT), **Big-LaMa** (Apache-2.0), **RapidOCR / PaddleOCR** (Apache-2.0), **Tesseract.js v7** (Apache-2.0), **UltraFace** (MIT) | **MIT / Apache-2.0 / BSD-3** | 100% commercially permissive; self-hosted on R2 with mandatory SHA-256 verification. **NEVER** use BRIA RMBG-2.0 (`CC-BY-NC 4.0`). |
| **Video & Audio Core** | **`mediabunny`** (+ `@mediabunny/mp3-encoder`) | **MPL-2.0** | Weak file-level copyleft; fully commercial-safe; isolated in `tools/media-shared-engine/`; unmodified npm dependency with attribution. |
| **Video Fallback** | **`@ffmpeg/ffmpeg`** (LGPL-only build, `--disable-gpl`) | **LGPL-2.1** | Strictly isolated inside optional fallback worker; **NEVER** compile or bundle `libx264` or `libx265` (GPL). |
| **AI Audio & Speech Models** | **Whisper** (MIT), **Moonshine** (MIT), **DeepFilterNet3** (MIT/Apache-2.0), **Demucs** (MIT), **Kokoro-82M** (Apache-2.0) | **MIT / Apache-2.0** | 100% commercially permissive; self-hosted on R2 with mandatory SHA-256 verification. |
| **Documents, Data & Archives** | **Typst WASM** (Apache-2.0), **DuckDB-WASM** (MIT), **`libarchive.js`** (MIT/BSD), **`zip.js`** (BSD-3), **`zxing-wasm`** (MIT/Apache-2.0), `mammoth.js` (BSD-2), `docx` / `exceljs` / `pptxgenjs` (MIT) | **MIT / Apache-2.0 / BSD** | Zero copyleft. **NEVER** introduce AGPL (`PyMuPDF`, `MuPDF`, `Ghostscript`, `pdf2docx`). |
| **Wave 2E Optional Hybrid Server** | **Gotenberg** (MIT) + **LibreOffice** (MPL-2.0) + **Chromium** (BSD) + `pdfplumber`/`python-docx` (MIT) | **MIT / MPL-2.0 / BSD** | Isolated ephemeral Cloudflare Container; strictly zero AGPL/GPL libraries. |

---

## 8. Phased Implementation Roadmap (Waves 2.0 → 2E)

| Wave | Scope & Deliverables | Target Timeline | Core Value & Traffic Unlock |
| --- | --- | --- | --- |
| **Wave 2.0**<br>*Platform Foundation* | Change Groups A, C, D, E: 7-hub IA & dynamic `ShellLayout`/`ToolLayout`, auto-generated `client.ts` & `check-budgets.mjs`, multi-format `UniversalDropzoneIsland`, dynamic per-route COI/Permissions/CSP in `patch-csp-hashes.mjs`, `check-licenses.mjs`, `packages/ai-runtime`, OPFS Model Manager, and 6 new UI primitives. | **Weeks 1–2** | Removes every scaling bottleneck so all 39 new tools plug in cleanly with zero core rework. |
| **Wave 2A**<br>*Flagship Image & AI Vision Suite* | `tools/image-shared-engine` + **12 new Image studios** (`image-compress`, `image-convert`/HEIC, `image-resize`, `image-crop`, `image-exif`, `image-to-svg`, `image-upscale`, `magic-eraser`, `image-to-text`, `image-privacy-blur`, `image-watermark-collage`, `favicon-icon-generator`) + **`bg-remover` v2** (BEN2 + SlimSAM) + **`ocr-pdf` v2** (50+ langs + RapidOCR) + 35 presets + 5 alternative pages. | **Weeks 3–6** | Unlocks **~100M+ monthly search vertical** (iLoveIMG, TinyPNG, Photoroom, Cleanup, Upscale, Vectorizer, HEIC) at `$0/mo` infra cost. |
| **Wave 2B**<br>*GPU Video & Core Audio Suite* | `tools/media-shared-engine` (`mediabunny` + WebCodecs + OPFS streaming + isolated LGPL FFmpeg fallback) + **7 new Media studios** (`video-compress`, `video-convert`, `video-trim-merge`, `video-to-gif`, `video-to-audio`, `screen-recorder`, `audio-convert-trim`) + 26 presets + 4 alternative pages. | **Weeks 7–10** | Unlocks **~70M+ monthly video/GIF/audio conversion market** with 5×–20× faster GPU local encoding & zero 720p watermarks. |
| **Wave 2C**<br>*AI Audio & Speech Suite* | **4 new AI Audio studios** (`ai-transcribe` Whisper/Moonshine + MP4 burn-in, `audio-enhance` DeepFilterNet3, `vocal-remover` Demucs 4-stem, `ai-tts` Kokoro-82M) + 12 presets + 2 alternative pages. | **Weeks 11–13** | Disrupts **TurboScribe (6M/mo), VocalRemover.org (10.6M/mo), Adobe Podcast & ElevenLabs** with unlimited local WebGPU AI audio. |
| **Wave 2D**<br>*Data, Archives, Dev & PDF Power* | **12 new studios** (`data-explorer` DuckDB, `archive-studio`, `qr-barcode-studio`, `text-diff`, `password-crypto-vault`, `json-yaml-workbench`, `jwt-auth-inspector`, `regex-workbench`, `encode-transform-lab`, `markdown-to-pdf` Typst, `pdf-impose-nup`, `epub-ebook-converter`) + **4 PDF v2 upgrades** (`pdf-compress` batch, `pdf-edit` v2, `pdf-sign` X.509, `pdf-to-markdown` OCR/RAG) + 30 presets. | **Weeks 14–16** | Captures high-retention developers, analysts, legal/compliance teams & viral HN/Reddit/GitHub organic backlinks. |
| **Wave 2E**<br>*Workflows, OS PWA, Hybrid Office & Desktop Pro* | **Local Visual Workflow Builder (`/workflows`)** + File System Access folder batching + PWA `file_handlers` & Share Target + **Optional Zero-Retention Hybrid Office API (`api.allmytools.app` on Cloudflare Containers: `office-to-pdf`, `html-to-pdf`, `pdf-to-office`)** + Optional **Tauri v2 Desktop Pro Companion** (same `apps/web/dist` UI + native Rust streaming for 20 GB+ pro media/PDFs & air-gapped enterprise). | **Weeks 17–20** | Completes **100% feature parity + superiority over iLovePDF (~280M/mo)** and creates an uncopiable local automation ecosystem. |

---

## 9. Unit Economics, Hybrid Cost Model & Ethical Sustainability

### 9.1 Infrastructure Cost Projections (100K → 50M Monthly Users)

| Tier / Scope | 100K Users/mo | 1M Users/mo | 10M Users/mo | 50M Users/mo | Notes |
| --- | --- | --- | --- | --- | --- |
| **Core Local Platform (`56` of `59` studios — Waves 2.0–2D + Workflows)**<br>Cloudflare Static Assets + R2 Custom Domain (`models.allmytools.app`) + Edge Cache | **$0.00** | **$0.00** | **$0.00 – $5** *(Paid tier unlocks 100K static files)* | **$5 – $25** *(R2 Class A writes/storage minimal; >99.5% edge cache hit ratio)* | `0` egress fees on R2; `0` per-request charges on Static Assets; `0` GPU server bills (users bring their own GPU/CPU). |
| **Optional Wave 2E Zero-Retention Office API (`3` routes only)**<br>Cloudflare Containers (Gotenberg LibreOffice/Chromium, scale-to-zero) | ~$5 – $15 | ~$40 – $120 | ~$350 – $900 | ~$1,500 – $3,800 | Strictly gated to the 3 Office/HTML routes with Cloudflare Turnstile anti-abuse + tight concurrency pooling; `pdf-to-office` defaults to `$0` local AST extractor so only complex-layout opt-ins hit compute. |

### 9.2 Ethical Sustainability (Zero Enshittification Pledge)

To stay the #1 beloved utility platform in the world permanently, **web tools MUST NEVER add ads, watermarks, login walls, daily quotas, or degraded free tiers.** If/when revenue is desired to fund Wave 2E Office compute and full-time engineering, strictly monetize **B2B / Enterprise Distribution & Automation** without ever touching consumer web UX:
1. **Enterprise Air-Gapped Self-Hosted License (Docker / Intranet Bundle):** Hospitals, law firms, banks, and defense contractors pay per-org for offline signed deployment packages, SAML/audit compliance reports, and SLA support.
2. **Tauri Desktop Pro Companion (One-Time License / Team Seat):** Optional native desktop app wrapping `apps/web/dist` with native Rust streaming for 20 GB+ ProRes video, 10,000-page PDF batches, Watch Folders, and CLI automation.
3. **Developer Zero-Retention Conversion API (Metered B2B API):** Paid programmatic REST access to Wave 2E's Gotenberg/Office/PDF-A pipeline for SaaS builders — subsidizing 100% of free web usage.

---

## 10. Quality Gates, Competitor Beat Rubric & Release Checklist

Before ANY Phase 2 wave or individual tool merges to `main`, it MUST pass all 6 mandatory enterprise gates (per `.agents/skills/verify-and-polish-release/SKILL.md`):

1. **Competitor Beat Verification (Mandatory Pre-Merge Benchmark):**
   - Test against the top 3 category incumbents on **3 real-world stress fixtures** (e.g., complex backlit hair photo, 4K 200 MB iPhone MOV, noisy café podcast clip, skewed multilingual receipt, 200-page mixed PDF).
   - Confirm superior or equal output quality, faster end-to-end wall-clock time (including upload time), zero artificial caps, and strictly cleaner UI.
2. **CI Performance & Asset Budgets (`pnpm run check:budgets`):**
   - Worst HTML `<= 18 KB gz`, CSS `<= 14 KB gz`, active tool UI island `<= 35 KB gz`, `0 KB` render-blocking `<script src>` in `<head>`, `CLS = 0.00`, `LCP <= 1.2s`, `INP <= 80ms`, total static files `< 18,000` (Free) / `< 90,000` (Paid).
   - Zero deprecated `FAQPage` JSON-LD; 100% valid `WebApplication` / `CollectionPage` / `BreadcrumbList` schema; unique `<= 60`-char titles across all routes.
3. **Cryptographic Security & Privacy Gate (`tests/e2e/verify-zero-egress.spec.ts` + `verify-hybrid-disclosure.spec.ts`):**
   - Local routes: `0` mutating HTTP calls, `0` third-party origins, `0` query params on `/models/*`, `/wasm/*`, `/ort/*`, `0` CSP violations, `0` console/page errors, `0` client analytics beacons.
   - Hybrid/Server routes (Wave 2E): Verified upfront `Cloud-Assisted · Zero-Retention` disclosure, zero `0 B Uploaded` false badge, `0` third-party origins, `0` persistent storage.
4. **Supply-Chain & Licensing Gate (`node scripts/check-licenses.mjs`):**
   - 100% SHA-256 verified ONNX/WASM binaries in `model-manifest.ts` & `runtime-checksums.ts`; `0` GPL/AGPL/CC-BY-NC contamination; isolated LGPL/MPL-2.0 attribution verified.
5. **Visual & Cross-Device Craft QA (Playwright Desktop `1440×900` + Mobile `390×844`, Light & Dark):**
   - Monolith & Signal token compliance (zero raw Tailwind hue classes, zero AI sparkles/emojis, zero duplicate badges), `scrollWidth <= innerWidth` at 390px, `>= 40px` touch targets, full keyboard accessibility (`⌘K`, `⌘V`, `Esc`, studio shortcuts).
6. **Post-Deploy Organic Distribution:**
   - Sync new ONNX/WASM/tessdata binaries via `pnpm run sync:r2` (verifying `CORP: cross-origin` + `Accept-Ranges: bytes`).
   - Run `pnpm run indexnow` immediately after deploy to push all new canonical URLs across Bing, Yandex, Naver, Seznam, DuckDuckGo, and ChatGPT Search.
