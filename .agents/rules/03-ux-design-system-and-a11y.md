---
description: Swiss utilitarian enterprise design tokens, studio layouts, progressive disclosure, keyboard map, and WCAG 2.2 AA/AAA standards
---

# Rule 03 — UX Design System, Progressive Disclosure & Accessibility

## Visual Language & Color Tokens

Combine **Swiss utilitarian clarity** (razor-sharp typography, 1px hairline borders, zero ad clutter, instant above-the-fold workspaces) with **futuristic local-compute cues** (live telemetry pills, 60fps split-slider canvases, cryptographic zero-upload proof):

- **Light Default:** `#FFFFFF` canvas, `#F8FAFC` subtle panels, `#E2E8F0` hairlines, `#0F172A` primary ink (>17:1 AAA), `#334155` secondary ink (>10:1 AAA).
- **Zero-Flash Dark Mode (`.dark` class + `data-theme="dark"`):** `#0B0F19` obsidian canvas, `#111827` elevated studio panels, `#1E293B` hairlines, `#F8FAFC` primary ink (>17:1 AAA), `#CBD5E1` secondary ink (>11:1 AAA).
- **Semantic Accents:**
  - Functional Teal `#0D9488` (`teal-600` / dark `teal-500`) — local readiness, Privacy Shield, Split-Slider handle, primary local download CTAs.
  - Functional Indigo `#4F46E5` (`indigo-600` / dark `indigo-500`) — active WebGPU/WASM compute progress, re-run compute actions.
- **Typography:** Self-hosted / precision system sans (`font-src 'self'`), `tabular-nums` on ALL file sizes, KB deltas, percentages, DPI values, timings, and SHA-256 digests.

## Studio Layout & Progressive Disclosure Rules

- **Sticky Top Bar (`46px`):** Brand mark | Center `⌘K` Command Search | Live execution trust pill (`● 0 Bytes Uploaded` on local-first routes; explicit `Cloud-Assisted · Zero-Retention` disclosure badge on approved `hybrid`/`server` routes — never misrepresent server uploads as local-only) | Language switcher | Light/Dark theme toggle.
- **Fixed-Height Dropzone Reservation (`CLS = 0.00`):** Pre-drop workspaces reserve explicit vertical space (`min-h-[256px]` / `sm:min-h-[276px]`) and ALWAYS offer a 1-click **"Try Sample"** CTA backed by local `/samples/*` assets.
- **Simple by Default, Full Unrestricted Pro Controls Underneath (Zero Shadow Blockers):**
  - Show only primary 1-click controls and the main full-quality Download CTA directly above the fold on the right inspector panel (`lg:col-span-4`, paired with `lg:col-span-8` ~65% canvas/grid).
  - Tuck advanced controls (AI model quality tiers, edge choke/feather, smart auto-crop presets, compression tiers, metadata/XMP scrub, AES-256 permissions, export format options) into `<CollapsibleSection>` accordions — every control MUST be 100% unlocked and deliver maximum quality.
  - **Strictly forbidden:** Locked/grayed-out "Pro" toggles, artificially downscaled exports, watermarks, fake processing delays/queues, daily usage counters, nag modals, or any shadow blockers copied from freemium competitors.
- **Mobile 390px Touch Layout:** Must maintain `scrollWidth <= innerWidth` (zero horizontal overflow) on every route, stack cleanly into single-column studios, and keep primary CTAs reachable in the thumb zone.

## Mandatory Power-User Keyboard Shortcuts

Preserve consistent keyboard shortcuts across studios:
- `⌘K` / `Ctrl+K` — Open global Command Palette (and `Esc` to close any drawer/modal)
- `Ctrl+V` / `⌘V` — Paste clipboard images/PDFs directly into any dropzone
- Canvas tools: `E` (Erase), `R` (Restore), `M` (Mask overlay), `[` / `]` (Brush size), `⌘Z` / `⌘Shift+Z` (Undo / Redo)
- Grid tools: `Shift+Click` multi-select, `⌘Z` / `⌘Shift+Z` Undo / Redo

## WCAG 2.2 AA/AAA & CSS Budget

- Maintain >= 7:1 contrast on primary text in both themes, visible `2px solid #0D9488` `:focus-visible` outlines, `aria-live="polite"` on `<ProgressBanner>`, proper `role="dialog"` + `aria-modal="true"` on modals/drawers, and `prefers-reduced-motion` support.
- Keep `apps/web/src/styles/global.css` compiled output `<= 14 KB` gzipped. Always keep `@source "../../../../packages/ui-primitives/src";` and `@source "../../../../tools";` intact so Tailwind v4 compiles classes from workspace packages.
