# Design System & UI Wireframes — allmytools.app

## 1. Visual Identity & Design Tokens

The interface blends **Swiss utilitarian clarity** (clean geometric grids, 1px hairline borders, high-contrast typography, zero ad clutter) with **futuristic local-compute cues** (live compute telemetry pills, 60fps split-slider canvases, and cryptographic zero-upload proof).

| Token | Light Mode (Default) | Dark Mode (`.dark`) | Purpose |
| --- | --- | --- | --- |
| Canvas Background | `#FFFFFF` | `#0B0F19` | Primary page background |
| Elevated Panel | `#F8FAFC` | `#111827` | Studio drawers, cards, table headers |
| Hairline Border | `#E2E8F0` | `#1E293B` | Crisp 1px structural dividers |
| Primary Ink | `#0F172A` (17.9:1 AAA) | `#F8FAFC` (17.7:1 AAA) | Headlines, primary labels |
| Secondary Ink | `#334155` (>10:1 AAA) | `#CBD5E1` (>11:1 AAA) | Body copy, subtitles |
| Functional Teal | `#0D9488` | `#14B8A6` | Local readiness, Privacy Shield, primary CTAs, split-slider handle |
| Functional Indigo | `#4F46E5` | `#6366F1` | Active GPU/WASM compute progress & re-run actions |

- **Zero-Flash Theme Restoration:** An inline `< 0.5 KB` `<head>` script reads `localStorage.getItem('amt-theme')` + `prefers-color-scheme` synchronously before first paint.
- **Tabular Numerals:** Apply `tabular-nums` on every file size, KB delta, DPI selector, pass counter, percentage, and SHA-256 checksum.

---

## 2. Canonical Studio Wireframes (Screens 1–4)

### Screen 1 — Global Homepage & Command Hub (`/`)
- **Sticky Top Bar (`46px`):** Brand mark (`allmytools.app`) | Center Command Search button (`Search tools or presets… [⌘K]`) | Live Execution Trust pill (`● 0 Bytes Uploaded` on local-first tools → opens Privacy Audit Drawer; explicit `Cloud-Assisted · Zero-Retention` disclosure pill on any approved `hybrid`/`server` route so users always know before a file leaves their device) | Language selector (`EN/ES/DE/FR/PT/HI/JA`) | Light/Dark theme toggle.
- **Above-the-Fold Hero:** High-contrast headline (`Every file tool you need. Runs 100% on your device.`) + subtitle (`Zero uploads · Zero watermarks · Instant WebGPU & WASM execution`).
- **Universal Smart Dropzone (`min-h-[276px]` for CLS = 0.00):** Auto-MIME routing (dropping images routes straight to `/remove-background`; dropping 2+ PDFs routes to `/merge-pdf`; dropping 1 PDF offers instant 1-click studio selection) + `Try Sample Image` & `Try Sample PDF`.
- **Flagship 3-Column Strip + All 10 Utilities Grid + 18 Popular Presets + 4-Metric Engineering KPI Bar + Footer Privacy Verification Bar.**

### Screen 2 — AI Background Remover Studio (`/remove-background`)
- **Sub-Header Telemetry Bar:** File dimensions + live compute pill (`WASM SIMD · ormbg-q8` / `WebGPU`).
- **Left/Center Workspace (`lg:col-span-8` ~66%):** Toggle between 60fps **Before / After Split-Slider** (checkerboard alpha backdrop + draggable Teal handle) and **Brush Refine** canvas with floating bottom toolbar (`[E] Erase | [R] Restore | [M] Mask | Size 4–120px | Zoom | Undo/Redo/Reset`).
- **Right Inspector (`lg:col-span-4` ~33%, Progressive Disclosure):**
  - Always visible: Background Fill swatches (`Alpha`, `White`, `Dark`, `Studio`, `Blur`, `+ Image`) + primary CTA (`Download PNG (Free HD)`).
  - Collapsible Pro Accordions: `AI Model Quality` (ORMBG q8 vs BiRefNet 2K), `Edge Refinement` (Foreground Color Decontamination, Choke, Feather, Brush Feather), `Smart Preset & Auto-Crop` (Original, Amazon 2000×2000, US/EU Passport, LinkedIn 800×800, Padding), `Export Format` (PNG / WebP / JPG).
- **Bottom Batch Queue & Chaining:** 20-image filmstrip + `Download All (.ZIP)` + zero-copy `Continue with: Image to PDF`.

### Screen 3 — Core PDF Studio (`/merge-pdf`, `/compress-pdf`, `/organize-pdf`, `/split-pdf`)
- **Top Action Toolbar:** `+ Add PDFs / Images | Sort A–Z | + Blank Page | Rotate All 90° | Select Odd | Select Even`.
- **Left Visual Page Grid (`lg:col-span-8`):** Virtualized `pdfjs-dist` thumbnails with drag-and-drop reorder, hover controls (Rotate 90°, Delete), and direct image-file dropping as PDF pages.
- **Right Output Pipeline Drawer (`lg:col-span-4`):** Live Estimated Size delta (`1.1 MB → ~976 KB`, bookmarks kept) + primary Teal CTA + collapsible `Compression` & `Security & Structure` (Keep `/Outlines`, Strip Info + XMP, Optional AES-256 Lock).

### Screen 4 — Programmatic SEO Preset (`/compress-pdf-to-200kb`) & Mobile 390px Layout
- **Desktop Preset:** Breadcrumbs → Preset Badge (`TARGET: <= 200 KB`) → H1 → Above-the-fold dropzone pre-locked to 200KB → Bespoke Reference Table (`200KB Visa & ATS Portal Standards`) → 3-Step Local Guide → Edge Cases & Q&A → Related Presets & Related Tools mesh.
- **Mobile 390px:** Compact 46px header (`0 B` pill + search icon + lang + theme), single-column stacked workspace, thumb-zone primary CTA, zero horizontal overflow (`scrollWidth <= innerWidth`).

---

## 3. Keyboard Shortcut Map & WCAG 2.2 AA/AAA

| Shortcut | Action |
| --- | --- |
| `⌘K` / `Ctrl+K` | Open global Command Palette |
| `Esc` | Close Command Palette, Privacy Audit Drawer, or Unlock Modal |
| `Ctrl+V` / `⌘V` | Paste clipboard images or PDFs into active dropzone |
| `E` / `R` / `M` | Switch to Erase brush / Restore brush / Mask Overlay in BG Remover |
| `[` / `]` | Decrease / increase brush size (`4–120px`) |
| `←` / `→` | Adjust Before/After Split-Slider when focused |
| `Shift+Click` | Range multi-select pages in Organize PDF |
| `⌘Z` / `⌘Shift+Z` | Undo / Redo alpha matte or PDF page edits |

- **Accessibility:** 7:1 AAA primary ink contrast in Light & Dark modes, `2px solid #0D9488` `:focus-visible` rings, `aria-live="polite"` worker status announcements, `role="dialog"` + `aria-modal="true"` on overlays, and `@media (prefers-reduced-motion: reduce)` handling.
