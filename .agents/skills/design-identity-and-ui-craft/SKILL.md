---
name: design-identity-and-ui-craft
description: >-
  Authoritative visual identity, color ergonomics, zero-nonsense UI auditing,
  enterprise production labeling, reusable primitive usage, and brand icon swap
  runbook for allmytools.app. Load whenever creating, redesigning, or auditing
  any page, component, or tool studio.
---

# Design Identity & UI Craft — "Monolith & Signal"

Use this skill whenever designing, building, refactoring, or visually auditing UI in `allmytools.app`. It guarantees every route shares one unmistakable, futuristic, Swiss-industrial enterprise identity — with zero generic AI-slop aesthetics and zero clutter.

---

## 1. Why This Identity Works (Research-Backed Rationale)

1. **Simultaneous Contrast Protection (Color-Critical Proofing):**
   - Users remove backgrounds on skin tones, apparel, and white e-commerce shots and inspect print PDFs. Blue-cast dark/light UIs (Tailwind `slate`, `#0B0F19`) perceptually shift image white balance.
   - Our matte optical-neutral surfaces (`#FAFAF9` / `#FFFFFF` Daylight Studio; `#0C0C0B` / `#141413` Precision Obsidian) keep `>94%` of the viewport optically neutral so user files remain the sole chromatic focal point.
2. **Anti-Halation Dark Mode & WCAG AAA Readability:**
   - Pure `#FFFFFF` text on `#000000` causes retinal bloom (halation) during prolonged work. Our dark canvas (`#0C0C0B`) + softened alabaster ink (`#F2F2EE`, `17.44:1`) eliminates glare while maximizing crispness.
3. **High-Intent, High-Anxiety User Behavior:**
   - File utility users arrive with transient urgency and privacy anxiety (bank PDFs, passports, contracts). A loud multi-color ad grid signals untrustworthy freeware; a calm, razor-sharp architectural monochrome instrument with a verified green hardware LED (`● 0 B Uploaded`) and one functional Signal Vermilion accent (`#C83E14` / `#F26336`) immediately signals enterprise engineering competence.

---

## 2. Semantic Token Usage Guide (No Raw Color Classes)

Always style via the `@theme inline` tokens in `apps/web/src/styles/global.css`. Never hardcode `slate-*`, `teal-*`, `indigo-*`, `purple-*`, or `violet-*`.

```tsx
// Surfaces & Structure
"bg-canvas text-ink"                       // Page backdrop + primary ink
"bg-surface border border-line"            // Elevated studio card / inspector / modal
"bg-surface-subtle border border-line"     // Segmented track / table header / hover well
"text-ink-2"                               // Secondary readable body copy (8.7:1+)
"text-ink-muted"                           // Captions, metadata, unit labels (5.4:1+)

// Primary Executable CTA (Carbon Monochrome)
"bg-action text-action-ink hover:bg-action-hover"

// Secondary Outline Trigger
"border border-line-strong bg-surface text-ink hover:border-ink/40 hover:bg-surface-subtle"

// Active Instrument Accent (Signal Vermilion — <= 5% visual area)
"border-accent bg-accent-soft text-accent-text" // Selected mode/option tile
"accent-accent"                                  // Native range / checkbox / radio accent
"text-accent"                                    // Active precision highlight

// Strictly Semantic Signals
"bg-verified-soft text-verified-text border-verified/25" // Local 0 B LED / verified pass / KB saved
"bg-warn-soft text-warn-text border-warn/30"             // Safari 16MP / vector floor / warnings
"bg-danger-soft text-danger-text border-danger/30"       // Destructive action / errors
```

---

## 3. The Zero-Nonsense Value Gate (Audit Before Shipping)

Run every single element on your page/studio through this 4-question gate. If an element answers **NO** to all four, **delete it**:
1. Does it directly help the user load, inspect, configure, refine, or export a file?
2. Does it verify privacy/execution mode or protect against hardware/data errors?
3. Does it provide concrete SEO/discoverability value (H1, breadcrumbs, spec reference table, task prose, internal links, `⌘K`)?
4. Does it reserve layout height to prevent CLS (`CLS = 0.00`)?

### Automatic Rejection List (Delete on Sight)
- Decorative marketing pills stacked above an H1 that repeat the top bar's `0 B Uploaded` status
- Spammy dash-stuffed H1 suffixes (`"— Free Full-Res HD, Zero Uploads"`) — keep SEO terms in `<title>` (`<= 60 chars`) and keep visible H1s clean and authoritative
- Redundant pre-drop `<StudioHeader>` text bars repeating the subtitle directly above the dropzone (show `<StudioHeader>` once files load)
- Duplicate sample triggers (e.g., two buttons for the same portrait sample in the same viewport)
- Gray pillarboxes or aspect-ratio distortion inside `<SplitSlider>` (always use `fit="cover"` with true 4:3 specimens pre-drop, and `fit="stage"` + `imageAspectRatio` in active studios)
- Asymmetric below-the-fold columns (e.g., 1 card beside 7 rows, or 2 cards beside 4 cards)
- Duplicate preset badges repeated inside both `ToolLayout` and `<Dropzone>`
- Internal architecture vanity blocks on user-facing hubs (e.g., framework names, license politics, "Phase 1" labels, JS bundle brag cards)
- Freemium sales copy inside active studios (`"Free HD"`, `"Zero credits"`, `"No 500px paywalls"`, `"100% Free!"`)
- Sparkle star icons (`✨`), emojis in production UI labels, or glowing blur orbs behind cards
- Hover-only icon buttons that vanish on mobile touchscreens

---

## 4. Enterprise Production Labeling Dictionary

| Never Write (Slop / Informal / Internal) | Always Write (Enterprise Production) |
| --- | --- |
| `Choose Files Locally` / `Choose PDF Locally` | `Select Files` / `Select PDF` / `Select Images` / `Select Protected PDF` |
| `Remove BG` | `Remove Background` |
| `Grad` | `Gradient` |
| `BG Depth Blur` | `Background Blur` |
| `Download PNG (Free HD)` | `Download PNG (1920×1080)` |
| `Local Worker (@cantoo/pdf-lib + QPDF)` | `Local · PDF Engine Ready` |
| `pdfjs-dist 6.5 · 150 DPI` | `Local · 150 DPI` |
| `fontkit Unicode + Live Preview` | `Local · Unicode Engine` |
| `Free full-resolution HD · Zero credits` | `Native resolution · Local WebGPU / WASM` |
| `Continue with (zero-copy local handoff):` | `Continue in:` |
| `Handing off…` | `Opening…` |
| `Choose a different PDF` / `Change` | `Reset` (in `<StudioHeader>`) or `Replace PDF` |
| `All 10 Phase 1 Local Utilities` | `All Tools` |
| `Flagship Studios` | `Primary Workspaces` |
| `Inspect Live Privacy Audit` | `Privacy Audit` |
| `Magic Edge` | `Edge-Aware` |
| `Die-Cut Sticker Outline` | `Outline` |

---

## 5. Canonical Reusable Primitives (`@allmytools/ui-primitives`)

Always compose new studios from these shared primitives instead of re-implementing ad-hoc chrome:

| Primitive | Purpose |
| --- | --- |
| `<BrandMark>` | Swappable brand icon + wordmark (single source of truth until final logo is locked) |
| `<StudioHeader>` | Standardized studio top bar: left file specs / pre-drop summary + right `<TelemetryPill>` + optional `Reset` button |
| `<Dropzone>` | Fixed-height (`CLS = 0.00`) optical-grid drop target with paste (`⌘V`), Carbon CTA, and 1-click sample buttons |
| `<TelemetryPill>` | Live engine status (`ready` emerald LED, `compute` pulsing vermilion LED, `warn` amber LED) |
| `<ProgressBanner>` | Accessible `aria-live="polite"` progress bar with optional telemetry and cancel trigger |
| `<AlertBanner>` | Unified `error` / `warn` / `info` / `success` inline alert (`role="alert"` on errors) |
| `<ExportNotice>` | Verified post-download confirmation strip displaying exact saved filename, byte size, and `0 B uploaded` |
| `<WindowDropOverlay>` | Full-viewport OS file drag overlay (ignores internal DOM drag-reorder) preventing accidental browser file navigation |
| `<CollapsibleSection>` | Progressive disclosure accordion for unlocked pro-grade controls |
| `<SplitSlider>` | 60fps pointer-captured Before/After comparator with Signal Vermilion precision beam |
| `<ChainBar>` | Post-completion `Continue in:` zero-copy OPFS handoff strip |
| `<UnlockPdfModal>` | Inline in-RAM QPDF password prompt for encrypted PDFs |
| `<CommandPalette>` | Global `⌘K` search across all tools, presets, hubs, and actions |
| `<PrivacyAuditDrawer>` | Live `PerformanceResourceTiming`, OPFS cache, and SHA-256 engine verifier |

---

## 6. Swapping the Final App Icon Later (30-Second Procedure)

The app icon is intentionally isolated to **3 synchronized locations** so finalizing the brand mark requires zero hunting:
1. `apps/web/public/icons/icon.svg` — canonical SVG favicon & PWA manifest icon.
2. `packages/ui-primitives/src/BrandMark.tsx` — Preact `<BrandMark />` component used across islands.
3. `apps/web/src/layouts/ShellLayout.astro` — inline static header `<svg>` (kept inline so the static shell hydrates with `0 KB` render-blocking JS).

When the final logo SVG is approved, update those 3 files identically, keep `<meta name="theme-color">` and `apps/web/public/manifest.webmanifest` aligned with `--amt-canvas` / `--amt-action`, rebuild, and verify Light + Dark headers and mobile 390px screenshots.
