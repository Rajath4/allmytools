# Design System & Product Architecture — allmytools.app

> **Identity:** **Monolith & Signal** — Swiss-industrial optical precision. Matte calibrated neutrals so user photos and documents stay color-accurate, deep Carbon primary triggers, one disciplined Signal Vermilion instrumentation accent, and zero decorative clutter.

---

## 1. Color Ergonomics & Research Basis

1. **Optical Neutral Canvas (Simultaneous Contrast Protection):**
   Blue-tinted UI grays (like default Tailwind `slate` or `#0B0F19`) bias human white-balance perception during photo cutouts and print proofing. `allmytools.app` uses near-achromatic architectural paper (`#FAFAF9` / `#FFFFFF`) in Light Mode and matte carbon graphite (`#0C0C0B` / `#141413`) in Dark Mode so >94% of the viewport stays chromatically silent.
2. **Anti-Halation Dark Mode:**
   Pure `#FFFFFF` text on `#000000` creates retinal bloom during sustained work. Primary dark-mode ink is capped at softened alabaster `#F2F2EE` on `#0C0C0B` (`17.44:1` WCAG AAA).
3. **Functional Accent Scarcity (`<= 5%` visual field):**
   - **Carbon Monochrome (`--amt-action`)** owns primary executable CTAs (`Select Files`, `Download PNG`, `Merge & Download PDF`) at `17:1+` contrast.
   - **Signal Vermilion (`--amt-accent`: `#C83E14` light / `#F26336` dark)** is reserved exclusively for active precision controls: `:focus-visible` outlines, drag-active dropzone beams, split-slider hairlines, active option borders, range thumbs, and progress fills.
   - **Verified Local Emerald (`--amt-verified`: `#157A3C` light / `#34D399` dark)** is reserved strictly for hardware-LED local verification (`0 B Uploaded`), SHA-256 passes, and compression savings.
   - **Advisory Amber (`--amt-warn`)** and **Destructive Crimson (`--amt-danger`)** remain strictly semantic.

| Token | Light Mode (Daylight Studio) | Dark Mode (Precision Obsidian) | Verified Contrast | Purpose |
| --- | --- | --- | --- | --- |
| `--amt-canvas` | `#FAFAF9` | `#0C0C0B` | Base | Primary page ground |
| `--amt-surface` | `#FFFFFF` | `#141413` | L1 lift | Dropzone, studio workspaces, inspector cards, dialogs |
| `--amt-surface-subtle` | `#F3F3F0` | `#1C1C1A` | L2 inset | Segmented tracks, table headers, hover wells |
| `--amt-surface-muted` | `#E8E8E3` | `#262623` | L3 inset | Pressed neutral states, neutral tags |
| `--amt-border` | `#E4E4DF` | `#282825` | 1px | Hairline structural dividers |
| `--amt-border-strong` | `#CECEC7` | `#3B3B36` | 1px | Input fields & hover boundaries |
| `--amt-ink` | `#111110` | `#F2F2EE` | 18.1:1 / 17.4:1 AAA | Headlines, primary labels |
| `--amt-ink-2` | `#4A4A46` | `#B3B3AC` | 8.9:1 / 8.7:1 AAA | Body prose, control labels |
| `--amt-ink-muted` | `#666660` | `#8B8B84` | 5.8:1 / 5.4:1 AA+ | Metadata, captions, inactive tabs |
| `--amt-action` | `#141413` (ink `#FAFAF9`) | `#F2F2EE` (ink `#111110`) | 18.1:1 / 17.4:1 AAA | Primary executable actions |
| `--amt-accent` | `#C83E14` (ink `#FFFFFF`) | `#F26336` (ink `#111110`) | 5.05:1 / 5.95:1 AA+ | Focus ring, slider line, active states, progress |
| `--amt-verified` | `#157A3C` | `#34D399` | 5.41:1 / 9.59:1 | Zero-upload LED, verified checksums, KB saved |

---

## 2. Typography, Geometry & Motion

- **Zero-Latency System Sans + Optical Alternates:** Precision system stack with `font-feature-settings: "cv02", "cv03", "cv04", "cv11"`, tight negative display tracking (`-0.03em` on H1), and `font-mono tabular-nums` strictly on measurements (bytes, px, DPI, KB deltas, percentages, shortcuts, SHA-256).
- **Architectural Radius Scale:** `rounded-xl` (`12px`) for main studio containers/dropzone, `rounded-lg` (`8px`) for buttons, inputs, and cards, `rounded-md` (`6px`) for tabs, chips, and compact controls.
- **Hardware-Snappy Motion:** `120ms cubic-bezier(0.2, 0, 0, 1)` transitions with full `@media (prefers-reduced-motion: reduce)` handling.
- **Zero-Flash Theme Restoration:** Inline `< 0.5 KB` `<head>` script resolves `localStorage.getItem('amt-theme')` + `prefers-color-scheme` synchronously before first paint.

---

## 3. Canonical Screen Architecture

### Screen 1 — Global Homepage & Universal Router (`/`)
- **Sticky Top Bar (`48px`):** Swappable Brand Mark (`allmytools.app`) | Center `⌘K` Command Search | Live Status Pill (`● 0 B Uploaded` → Privacy Audit Drawer) | Language Selector (`EN/ES/DE/FR/PT/HI/JA`) | Light/Dark Toggle.
- **Zero-Clutter Hero:** Crisp H1 + 1-line functional subtitle (zero decorative badges stacked above H1) placing the **Universal Smart Dropzone** (`min-h-[276px]`, optical drafting-dot backdrop) immediately above the fold.
- **Primary Workspaces (3-Column) + All Tools Directory (10 Utilities) + Popular Presets** — zero internal engineering vanity strips, zero "Phase 1" labels.
- **Compact Architectural Footer:** Brand statement + `Privacy Audit`, `Privacy Architecture`, `Offline Mode` + crawlable tool links.

### Screen 2 — Unified Studio Anatomy (All 10 Utilities)
- **Unified `<StudioHeader>`:** Left shows active file telemetry (`filename · dims/pages · size`) or concise pre-drop specs; right shows `<TelemetryPill>` + consistent 1-click **`Reset`** trigger whenever files are loaded.
- **Pre-Drop Workbench:** Fixed-height `<Dropzone>` (`CLS = 0.00`) with full-viewport `<WindowDropOverlay>` (ignoring internal page-reorder drags), primary Carbon CTA (`Select Images` / `Select PDF`), and 1-click local `"Try Sample ..."` loader. On visual image tools like `/remove-background`, a compact desktop `lg:col-span-5` **Engine Output Preview** card renders an interactive Before/After specimen from our actual local model (`Portrait` / `Product` switchable).
- **Active Workspace:** `lg:col-span-8` interactive canvas / virtualized page grid paired with `lg:col-span-4` inspector (or centered `max-w-xl` card for Protect/Unlock), unlocked pro controls inside `<CollapsibleSection>`, accessible `<ProgressBanner>`, `<AlertBanner>`, verified `<ExportNotice>` post-download, `<WindowDropOverlay>` for drag-appending/replacing files, and post-completion `<ChainBar>` (`Continue in:`).

### Screen 3 — Programmatic SEO Presets & Mobile 390px
- **Desktop Preset (`/compress-pdf-to-200kb`, `/remove-background-amazon`, etc.):** Breadcrumbs → single Preset Spec tag → H1 → pre-locked studio → Bespoke Specification Table → 3-Step Guide → Edge Cases & Q&A → Related Presets & Tools mesh.
- **Mobile 390px:** Compact 48px bar (`● 0 B` + search icon + lang + theme), single-column stacked workspace, `>= 40px` touch targets, always-tappable card controls (never hidden behind hover-only CSS), `scrollWidth <= innerWidth`.

---

## 4. Brand Icon Swap Architecture

Until the final custom app icon is locked, the placeholder architectural monogram lives strictly in 3 synced files:
1. `apps/web/public/icons/icon.svg`
2. `packages/ui-primitives/src/BrandMark.tsx`
3. `apps/web/src/layouts/ShellLayout.astro` (inline header `<svg>`)

---

## 5. Keyboard Shortcut Map & WCAG 2.2 AA/AAA

| Shortcut | Action |
| --- | --- |
| `⌘K` / `Ctrl+K` | Open global Command Palette |
| `Esc` | Close Command Palette, Privacy Audit Drawer, or Unlock Modal |
| `⌘V` / `Ctrl+V` | Paste clipboard images or PDFs into active dropzone |
| `E` / `R` / `M` / `G` | Erase / Restore / Mask Overlay / Original Ghost in Background Remover |
| `[` / `]` | Decrease / increase brush size (`4–120px`) |
| `Space + Drag` | Pan zoomed canvas |
| `←` / `→` | Adjust Before/After Split-Slider when focused |
| `Shift+Click` | Range multi-select pages in Organize PDF |
| `⌘Z` / `⌘Shift+Z` | Undo / Redo alpha matte or PDF page edits |
| `⌘C` | Copy full-resolution PNG cutout to clipboard |
