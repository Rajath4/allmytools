---
description: Verb-first URL structure, 2026 JSON-LD rules, anti-doorway preset standards, 56-locale i18n, sitemaps, and CWV enforcement
---

# Rule 04 — SEO, Programmatic Presets, i18n & Core Web Vitals

## URL Architecture & Naming

- **Tier 0 Hubs:** `/`, `/pdf-tools`, `/image-tools` (plus future Phase 2 hubs like `/media-tools`, `/dev-tools`).
- **Tier 1 Core Tools:** Sit directly at the root with crisp verb-first slugs (`/remove-background`, `/merge-pdf`, `/compress-pdf`). **NEVER** bury core tools under `/tools/pdf/merge`.
- **Tier 2 Programmatic Presets:** High-intent modifier routes at the root (`/compress-pdf-to-200kb`, `/remove-background-amazon`, `/jpg-to-pdf-a4`) that mount their parent tool island with locked `defaultConfig`.
- **Tier 3 Trust & Localized Routes:** `/privacy-architecture`, `/offline-mode`, and `/{locale}/<localized-slug>` for every non-English market in `SUPPORTED_LOCALES`, with `trailingSlash: 'never'` and `build.format: 'directory'`.

## Metadata, 2026 Schema & Anti-Doorway Quality Gate

- **Title Formula (`<= 60 chars` strictly enforced by Vitest):** `{Verb + Noun} Free Online — Local | allmytools.app` or `{Verb + Noun} Free — No Upload | allmytools.app`.
- **Structured Data (2026 Compliant):**
  - Hubs: `WebSite` + `SearchAction` + `ItemList` (or `CollectionPage` + `ItemList` + `BreadcrumbList`).
  - Tools & Presets: `WebApplication` (`applicationCategory: "UtilitiesApplication"`, `isAccessibleForFree: true`, `offers.price: "0"`) + `BreadcrumbList`.
  - **NEVER emit `FAQPage` JSON-LD** (retired by Google's May 7, 2026 Search update). Render Q&A strictly as clean visible HTML prose.
- **Anti-Doorway Quality Gate (Every Tier-2 Preset MUST include):**
  1. Distinct locked `defaultConfig` actually applied to the studio UI on load.
  2. Unique H1, meta description, and lead copy.
  3. Bespoke `PresetReferenceCard` spec table (`>= 4` concrete rows — e.g., portal KB caps, passport mm/px dimensions, Amazon Seller Central rules, ISO A4 pt geometry).
  4. Unique 3-step local how-to, `>= 2` edge-case troubleshooting entries, and `>= 2` visible Q&A items.
- **Zero-Orphan Internal Linking:** Every tool/preset page links upward to its Hub, laterally to related tools (`chainTargets`), and downward to up to 4 related presets.

## i18n, Partitioned Sitemaps & AI Search (GEO)

- **56 locales, largest markets first:** default `en` is unprefixed; remaining locales use `/{locale}/` plus ASCII localized slugs. Every homepage, hub, and Tier-1 tool MUST emit symmetric bidirectional `<link rel="alternate" hreflang="...">` tags strictly compliant with ISO 639-1 (+ optional ISO 15924 script, e.g. `tl` for `/fil`, `pt` for `/pt`, `zh-Hans`/`zh-Hant`) for all 56 locales plus `x-default`. RTL locales (`ar`, `fa`, `ur`, `he`) set `dir="rtl"`. The language switcher maps to the equivalent page (or parent tool on presets) in the target locale.
- **Partitioned Sitemaps:** `sitemap-index.xml` splits `sitemap-core.xml`, `sitemap-presets.xml`, and `sitemap-i18n.xml` automatically from `ToolRegistry` with build-time `lastmod`.
- **AI Crawler Policy (`public/robots.txt`):** Explicitly allow `Googlebot`, `Bingbot`, `OAI-SearchBot`, `PerplexityBot`, and `Claude-SearchBot`.

## Core Web Vitals Enforcement

- Landing HTML `<= 18 KB gz`, CSS `<= 14 KB gz`, tool island `<= 35 KB gz`, `0 KB` render-blocking external `<script src=...>` in `<head>`, `CLS = 0.00`, `LCP <= 1.2s`, `INP <= 80ms`.
- Every route and preset change MUST update `scripts/check-budgets.mjs` and pass `vitest run` (`tests/unit/registry-seo.test.ts`).
