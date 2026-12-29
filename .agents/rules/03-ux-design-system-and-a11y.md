---
description: Monolith & Signal visual identity, OKLCH optical-neutral color tokens, zero-nonsense value gate, enterprise production labeling, cross-tool studio contract, and WCAG/APCA accessibility
---

# Rule 03 — Visual Identity, Product Behavior, Enterprise Copy & Accessibility

`allmytools.app` MUST look, behave, and read like a **precision Swiss-industrial native instrument** — never a generic AI-generated template, consumer ad site, or freemium SaaS funnel.

---

## 1. Signature Identity: "Monolith & Signal" (Anti-AI-Slop Mandate)

Every surface, component, and tool adheres to four strict visual pillars:

1. **Optical-Neutral Architectural Surfaces (Zero Hue Cast):**
   - Users inspect skin tones, product photography, alpha transparency, and print PDFs. Blue-tinted grays (default Tailwind `slate` / `#0B0F19`) distort simultaneous color contrast.
   - Use **pure calibrated paper/graphite neutrals** exposed via semantic CSS tokens (`bg-canvas`, `bg-surface`, `bg-surface-subtle`, `bg-surface-muted`, `border-line`, `border-line-strong`, `text-ink`, `text-ink-2`, `text-ink-muted`).
2. **High-Contrast Carbon Primary Triggers + Single Precision Signal Accent:**
   - **Primary Actions (`bg-action text-action-ink`):** Deep Carbon (`#141413` light) / Soft Alabaster (`#F2F2EE` dark) — `17:1+` contrast, calm authority, zero visual fatigue across long sessions.
   - **Single Signature Accent (`--amt-accent`, Signal Vermilion `#C83E14` light / `#F26336` dark):** Strictly `<= 5%` of visual area. Reserved exclusively for active instrumentation: `:focus-visible` outlines, drag-active dropzone beam, split-slider precision line & handle, range/checkbox/radio accents, active progress indicator, active mode borders, and brand signal dot.
3. **Strictly Semantic Hardware Status Colors (Never Decorative):**
   - **Verified Local Emerald (`--amt-verified`, `#157A3C` light / `#34D399` dark):** Only for live zero-upload LED status (`0 B Uploaded`), cryptographic verification passes, and positive size-reduction deltas.
   - **Advisory Amber (`--amt-warn`, `#A15C07` light / `#FBBF24` dark):** Only for real technical guardrails (Safari 16 MP safe mode, PDF vector floor, password strength).
   - **Destructive Crimson (`--amt-danger`, `#BE123C` light / `#FB7185` dark):** Only for delete/erase controls, cache clear confirmation, and error banners.
4. **Hard Bans (Anti-AI-Slop Checklist):**
   - **NEVER** use purple, violet, indigo, neon cyan, or multi-stop decorative gradients in UI chrome.
   - **NEVER** use raw Tailwind `slate-*`, `teal-*`, `indigo-*`, `purple-*`, or `violet-*` classes in layouts, primitives, or studios — always use semantic design tokens (`canvas`, `surface`, `line`, `ink`, `action`, `accent`, `verified`, `warn`, `danger`).
   - **NEVER** use decorative 4-point "AI sparkles" icons (`✨`) or emojis in buttons, headings, or labels. Use crisp geometric functional icons (`1.75px` stroke).
   - **NEVER** use pure `#000000` backgrounds or pure `#FFFFFF` text in dark mode (prevents optical halation).
   - **NEVER** ship decorative floating cards, fake glow blurs, bouncy spring animations, or marketing vanity badges.

---

## 2. Verified Color Token Matrix (WCAG AAA/AA+ & APCA Calibrated)

Defined once in `apps/web/src/styles/global.css` (`:root` + `.dark` + `@theme inline`):

| Semantic Token | Tailwind Class Prefix | Light Mode (Daylight Studio) | Dark Mode (Precision Obsidian) | Verified Contrast | Functional Role |
| --- | --- | --- | --- | --- | --- |
| `--amt-canvas` | `canvas` | `#F6F6F3` | `#0A0A09` | Base | Matte optical page ground |
| `--amt-surface` | `surface` | `#FFFFFF` | `#141413` | L1 lift | Workspaces, dropzones, inspector panels, dialogs |
| `--amt-surface-subtle` | `surface-subtle` | `#F3F3F0` | `#1C1C1A` | L2 inset | Segmented tracks, table headers, hover wells |
| `--amt-surface-muted` | `surface-muted` | `#E8E8E3` | `#262623` | L3 inset | Pressed surfaces, subtle tags |
| `--amt-border` | `line` | `#E4E4DF` | `#282825` | 1px | Hairline structural dividers |
| `--amt-border-strong` | `line-strong` | `#CECEC7` | `#3B3B36` | 1px | Inputs, interactive hover boundaries |
| `--amt-ink` | `ink` | `#111110` | `#F2F2EE` | 18.1:1 / 17.4:1 AAA | Headlines, primary labels, active values |
| `--amt-ink-2` | `ink-2` | `#4A4A46` | `#B3B3AC` | 8.9:1 / 8.7:1 AAA | Body prose, control labels |
| `--amt-ink-muted` | `ink-muted` | `#666660` | `#8B8B84` | 5.8:1 / 5.4:1 AA+ | Captions, metadata, inactive tabs |
| `--amt-action` / `action-ink` | `action` | `#141413` / `#FAFAF9` | `#F2F2EE` / `#111110` | 18.1:1 / 17.4:1 AAA | Primary execution CTAs (`Select`, `Download`, `Export`) |
| `--amt-accent` / `accent-ink` | `accent` | `#C83E14` / `#FFFFFF` | `#F26336` / `#111110` | 5.05:1 / 5.95:1 AA+ | Focus ring, slider beam, active borders, progress |
| `--amt-accent-soft` / `accent-text` | `accent-soft` / `accent-text` | `#FEF3EE` / `#A8320E` | `#2A1711` / `#FF855E` | 6.16:1 / 6.7:1 | Selected option fill & active preset tag |
| `--amt-verified` / `verified-soft` | `verified` | `#157A3C` / `#EEFBF3` | `#34D399` / `#0E2419` | 6.12:1 / 9.59:1 | Local `0 B` LED, SHA-256 pass, compression savings |
| `--amt-warn` / `warn-soft` | `warn` | `#A15C07` / `#FEF9EC` | `#FBBF24` / `#261D0B` | 5.19:1 / 11.0:1 | Hardware guardrails, vector floor, warnings |
| `--amt-danger` / `danger-soft` | `danger` | `#BE123C` / `#FFF1F2` | `#FB7185` / `#2B1218` | 6.29:1 / 6.85:1 | Destructive actions, errors, erase brush |

---

## 3. Zero-Nonsense Value Gate (Ruthless Clutter Removal)

Before keeping or adding ANY UI element (pill, badge, card, subtitle, banner, metric, divider, or button), it MUST pass at least one of four objective tests:
1. **Direct User Task Value:** Helps the user load, inspect, configure, refine, verify, or export a file faster.
2. **Trust / Safety Transparency:** Proves local zero-upload status, discloses cloud execution on `hybrid`/`server` routes, or prevents hardware OOM/data loss.
3. **Search / Navigation Value:** Genuine SEO structure (H1, breadcrumbs, reference spec table, how-to/edge-case/Q&A prose, zero-orphan links) or instant tool discovery (`⌘K`).
4. **Performance / Layout Stability:** Reserves fixed vertical height (`CLS = 0.00`).

**If an element passes NONE of these four tests, DELETE IT.**
- Never show duplicate pills/badges stating the same fact within the same viewport (e.g., no hero pill above H1 repeating the top bar's `0 B Uploaded`; no dropzone pill repeating a preset page's header badge).
- Never expose internal roadmap/engineering vanity metrics on user-facing pages (no `"Phase 1"`, no `"Astro 7.5 + Preact islands"`, no `"0 KB Render-Blocking JS"`, no `"No AGPL or CC-BY-NC traps"` on the homepage). Technical provenance belongs exclusively in `/privacy-architecture` and the Privacy Audit Drawer.

---

## 4. Enterprise Production Copy & Labeling Standard

All UI copy MUST read like a **calm, authoritative production tool** (think Linear, Figma, Apple Pro Apps, Vercel):
- **Verb + Object CTAs:** `Select Files`, `Select PDF`, `Select Images`, `Select Protected PDF`, `Download PNG`, `Export PDF`, `Merge & Download PDF`, `Encrypt & Download`, `Unlock & Download`. Never `"Choose Files Locally"` or `"Click here to upload"`.
- **Zero Freemium / Spam Language in Studios:** Never write `"Free HD"`, `"Zero credits"`, `"No paywalls"`, `"100% Free!"`, or exclamation marks inside active studio controls or telemetry bars.
- **No Raw Package Names in Primary Telemetry:** Never expose `@cantoo/pdf-lib`, `pdfjs-dist 6.5`, `fflate`, or `fontkit` in user-facing studio headers. Use clear operational states: `Local · Ready`, `WebGPU · BiRefNet Ready`, `Local · QPDF AES-256`, `Local · 150 DPI`, `Local · Target ≤ 200 KB`. (Exact binary names & SHA-256 checksums live in the Privacy Audit Drawer.)
- **Full, Unabbreviated Production Labels:** Use `Gradient` (not `Grad`), `Background Blur` (not `BG Depth Blur`), `Remove Background` (not `Remove BG`), `Continue in:` (not `Continue with (zero-copy local handoff):`), `Reset` / `Replace` (not `Choose a different PDF`).
- **Tabular Numerals Everywhere:** Apply `font-mono tabular-nums` or `tabular-nums` to all byte counts, pixel dimensions, page counts, DPI values, percentages, timings, and SHA-256 hashes.

---

## 5. Unified Cross-Tool Product Behavior & Studio Contract

Every tool in `tools/<id>/src/Studio.tsx` MUST implement the identical interaction model:

1. **Sticky Top Shell (`52px`):** Swappable `<BrandMark />` + `allmytools.app` + primary category links (`Image Tools`, `PDF Tools`) | Center `⌘K` Search trigger | Live Execution Status pill (`● 0 B Uploaded` on local routes; `Cloud-Assisted · Zero-Retention` on approved `hybrid`/`server` routes) | Language selector | Light/Dark theme toggle.
2. **Active-Only `<StudioHeader>`:** Do NOT render a redundant floating text header bar before files are loaded — jump straight from crisp H1 + 1-line subtitle into the elevated `.shadow-workbench` workbench. Once 1+ files load, render `<StudioHeader>` with active file telemetry, `<TelemetryPill>`, and consistent 1-click `Reset`.
3. **Unified Elevated Pre-Drop Workbench (`CLS = 0.000`, Instant LCP) & Window-Wide Drop:** Standalone `<Dropzone>` uses `.shadow-workbench` + drafting-dot backdrop + full-viewport `<WindowDropOverlay>` + clipboard paste (`⌘V`/`Ctrl+V`). For visual transformation tools (`/remove-background`), `ToolStudioRouter.tsx` MUST render a pixel-matched static 2-column SSR shell (`<link rel="preload" as="image" fetchpriority="high">` on the specimen WebP) so hydration causes `CLS = 0.000` and sub-500ms LCP; the hydrated card unifies `<Dropzone embedded fullHeight />` (`lg:col-span-7`) and an edge-to-edge 4:3 interactive **Real Local Output** `<SplitSlider fit="cover" borderless priority />` (`lg:col-span-5`) with live interactive backdrop swatches (`Alpha`, `White`, `Carbon`, `Studio`) and zero `"Detecting..."` flash (use synchronous hardware readiness detection). Each sample photo appears ONCE.
4. **Workspace Architecture, 120fps Direct-Manipulation & Quick Styles:**
   - Visual/multi-control tools: `lg:grid-cols-12` (`lg:col-span-8` primary canvas/grid + `lg:col-span-4` sticky `.shadow-workbench` right inspector with 1-click intent Quick Styles above collapsible pro controls). Active `<SplitSlider>` MUST pass `fit="stage"` + `imageAspectRatio={width / height}` and drive drag frames directly via DOM refs in `requestAnimationFrame` (zero Preact re-renders during drag -> `< 4ms` INP). Support active-studio `⌘V` clipboard paste (`⌘V` → cutout → `⌘C` copy).
   - Single-form security tools (Protect/Unlock): Centered `max-w-xl` / `max-w-2xl` surface card with full keyboard `Enter` submit.
   - Below-the-fold symmetry & E-E-A-T: Render factual technical benchmark/spec tables, Technical Details in a balanced full-width 2-column grid, Q&A as a zero-JS native `<details>`/`<summary>` accordion, Use-Case Presets across full width (`lg:grid-cols-3`) when `> 4` presets exist, and always fill a balanced 4-card Related Tools row.
5. **Unified Feedback, Export Proof & Chaining:** Use `<ProgressBanner>` (`aria-live="polite"`), `<AlertBanner>` (`role="alert"`), `<ExportNotice>` (exact saved filename + byte count + `0 B uploaded` post-download), `<UnlockPdfModal>` (for encrypted PDFs), `<WindowDropOverlay>` (for drag-appending/replacing files in active studios), and `<ChainBar>` (`Continue in:`) post-completion.
6. **Cross-Device Ergonomics (Desktop, Tablet & Mobile 390px):**
   - Zero horizontal overflow (`scrollWidth <= innerWidth`) on every route at 390px.
   - Touch targets `>= 40px` (`min-h-10`) on primary actions and toolbar triggers.
   - **Never hide card actions behind hover-only CSS on touch devices:** use `opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100`.
7. **Swappable Brand Icon Architecture:** Keep the app icon strictly isolated in `packages/ui-primitives/src/BrandMark.tsx`, `apps/web/src/layouts/ShellLayout.astro`, and `apps/web/public/icons/icon.svg` so the finalized logo swaps across all 107 routes cleanly in one step.

---

## 6. Mandatory Keyboard Map & Accessibility

- `⌘K` / `Ctrl+K` — Global Command Palette (`Esc` closes any modal/drawer/palette)
- `⌘V` / `Ctrl+V` — Paste clipboard images or PDFs into any active dropzone
- Canvas tools: `E` (Erase), `R` (Restore), `M` (Mask overlay), `G` (Original ghost), `[` / `]` (Brush size), `Space + Drag` (Pan), `⌘Z` / `⌘Shift+Z` (Undo / Redo), `⌘C` (Copy PNG)
- Grid tools: `Shift+Click` range multi-select, `⌘Z` / `⌘Shift+Z` Undo / Redo
- Visible `2px solid var(--amt-accent)` `:focus-visible` outlines, `120ms` crisp hardware transitions, and full `@media (prefers-reduced-motion: reduce)` support.
- Keep compiled CSS `<= 14 KB` gzipped and preserve `@source "../../../../packages/ui-primitives/src";` and `@source "../../../../tools";` in `apps/web/src/styles/global.css`.
