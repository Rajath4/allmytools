# SEO, Programmatic Presets & i18n Playbook — allmytools.app

## 1. Four-Tier URL Architecture (99 Indexed Pages + 404)

Core tools live directly at the root with verb-first URLs — never nested under `/tools/pdf/...`. All routes use `trailingSlash: 'never'` with clean directory builds (`/<slug>/index.html`).

| Tier | Count | Canonical Slugs | Structured Data (2026 Compliant) |
| --- | --- | --- | --- |
| **Tier 0 · Hubs** | 3 | `/`, `/pdf-tools`, `/image-tools` | `WebSite` + `SearchAction` + `ItemList` / `CollectionPage` + `BreadcrumbList` |
| **Tier 1 · Core Tools** | 10 | `/remove-background`, `/merge-pdf`, `/split-pdf`, `/compress-pdf`, `/organize-pdf`, `/pdf-to-jpg`, `/jpg-to-pdf`, `/protect-pdf`, `/unlock-pdf`, `/watermark-pdf` | `WebApplication` (`UtilitiesApplication`, `price: "0"`) + `BreadcrumbList` |
| **Tier 2 · High-Intent Presets** | 18 | **Compress (5):** `/compress-pdf-to-{50kb,100kb,200kb,500kb,1mb}`<br>**BG Remover (5):** `/remove-background-{hd-free,white,passport,amazon,linkedin}`<br>**Convert (4):** `/pdf-to-png`, `/pdf-to-webp`, `/png-to-pdf`, `/jpg-to-pdf-a4`<br>**Utility (4):** `/rotate-pdf`, `/delete-pdf-pages`, `/add-page-numbers`, `/merge-pdf-offline` | `WebApplication` + `BreadcrumbList` + unique `PresetReferenceCard` + unique copy |
| **Tier 3 · Trust Pages** | 2 | `/privacy-architecture`, `/offline-mode` | Clean canonical trust & live verification pages |
| **Tier 3 · Localized (6 Languages)** | 66 | `/{es,de,fr,pt,hi,ja}` + 10 localized Tier-1 core tools each (e.g. `/es/quitar-fondo`, `/de/hintergrund-entfernen`, `/fr/supprimer-fond`, `/pt/remover-fundo`, `/hi/background-remove`, `/ja/background-remove`) | Bidirectional `hreflang` across all 7 locales + `x-default` |

**Total Phase 1 Routes:** `33 canonical English + 66 localized = 99 indexed routes` (+ `404.html` = `100` built pages).

---

## 2. 2026 On-Page SEO & Anti-Doorway Standards

- **Title Formula (`<= 60 chars`, unit-test enforced):** `{Verb + Noun} Free Online — Local | allmytools.app` (verified in `tests/unit/registry-seo.test.ts`).
- **Zero Deprecated `FAQPage` Schema:** Per Google's May 7, 2026 Search update, `FAQPage` rich results are retired. Both `scripts/check-budgets.mjs` and `tests/unit/registry-seo.test.ts` fail the build if `FAQPage` JSON-LD ever appears. Keep Q&A as clean visible HTML prose for humans and AI search summaries.
- **Anti-Doorway Preset Gate:** Every Tier-2 preset in `packages/core-shell/src/presets.ts` MUST have:
  1. Distinct locked `defaultConfig` wired into its parent `Studio.tsx`.
  2. Unique H1, meta description, badge, and lead copy.
  3. Bespoke `PresetReferenceCard` (`>= 4` concrete spec rows).
  4. Unique 3-step how-to, `>= 2` edge-case notes, and `>= 2` Q&A items.
- **Zero-Orphan Internal Linking Mesh:** `ToolLayout.astro` renders upward breadcrumb links to the category Hub, 4 lateral related tools (`chainTargets`), and up to 4 related high-intent preset links.

---

## 3. Partitioned XML Sitemaps & AI Search (GEO)

- **`/sitemap-index.xml`** links cleanly to:
  - `/sitemap-core.xml` (Hubs + 10 Core Tools + 2 Trust Pages)
  - `/sitemap-presets.xml` (18 Tier-2 Presets)
  - `/sitemap-i18n.xml` (66 Localized Routes)
- **`/robots.txt`** explicitly permits `Googlebot`, `Bingbot`, `OAI-SearchBot`, `PerplexityBot`, and `Claude-SearchBot` so privacy-first utility queries cite `allmytools.app` directly.

---

## 4. Adding a New Language

1. Add the locale code to `LocaleCode`, `SUPPORTED_LOCALES`, and `LOCALE_META` in `packages/core-shell/src/manifest.ts`.
2. Add localized slugs for every tool in `LOCALIZED_SLUGS` (`packages/core-shell/src/registry.ts`).
3. Add native strings to `I18N_STRINGS` (`apps/web/src/i18n/dictionaries.ts`).
4. Add the locale to `i18n.locales` in `apps/web/astro.config.mjs`.
5. Update `scripts/check-budgets.mjs` and `tests/unit/registry-seo.test.ts`, then run the full build + test suite.
