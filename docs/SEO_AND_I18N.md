# SEO, Programmatic Presets, i18n & GEO Playbook — allmytools.app

## 1. Four-Tier URL Architecture (1,345 Indexed Pages + 404)

Core tools live directly at the root with verb-first URLs — never nested under `/tools/pdf/...`. All routes use `trailingSlash: 'never'` with clean directory builds (`/<slug>/index.html`) and Cloudflare `html_handling: "drop-trailing-slash"`.

| Tier | Count | Canonical Slugs | Structured Data (2026 Compliant) |
| --- | --- | --- | --- |
| **Tier 0 · Hubs** | 4 | `/`, `/pdf-tools`, `/image-tools`, `/languages` | `Organization` + `WebSite` + `SearchAction` + `ItemList` / `CollectionPage` + `BreadcrumbList` |
| **Tier 1 · Core Tools** | 20 | `/remove-background`, `/merge-pdf`, `/split-pdf`, `/compress-pdf`, `/organize-pdf`, `/pdf-to-jpg`, `/jpg-to-pdf`, `/protect-pdf`, `/unlock-pdf`, `/watermark-pdf`, `/sign-pdf`, `/edit-pdf`, `/crop-pdf`, `/redact-pdf`, `/pdf-to-markdown`, `/compare-pdf`, `/repair-pdf`, `/scan-to-pdf`, `/pdf-forms`, `/ocr-pdf` | `Organization` + `WebApplication` (`UtilitiesApplication`, `applicationSubCategory`, `price: "0"`, `InStock`) + `BreadcrumbList` |
| **Tier 2 · High-Intent Presets** | 42 | **Compress (7):** `50kb`, `100kb`, `200kb`, `300kb`, `500kb`, `1mb`, `2mb`<br>**BG Remover (14):** `hd-free`, `white`, `black`, `passport`, `amazon`, `ebay`, `shopify`, `linkedin`, `youtube-thumbnail`, `instagram`, `transparent-background-maker`, `blur-photo-background`, `change-photo-background`, `add-outline-to-image`<br>**Convert & Extract (9):** `pdf-to-png`, `pdf-to-webp`, `png-to-pdf`, `webp-to-pdf`, `jpg-to-pdf-a4`, `jpg-to-pdf-letter`, `pdf-to-text`, `pdf-to-html`, `pdf-to-json`<br>**Organize, Forms, OCR & Scan (12):** `rotate-pdf`, `delete-pdf-pages`, `add-page-numbers`, `merge-pdf-offline`, `extract-pdf-pages`, `split-pdf-by-size`, `flatten-pdf`, `edit-pdf-metadata`, `make-pdf-searchable`, `create-fillable-pdf`, `fill-pdf-form`, `scan-receipts-to-pdf` | `Organization` + `WebApplication` + `BreadcrumbList` + bespoke `PresetReferenceCard` + unique copy |
| **Tier 3 · Alternatives, Guides & Trust** | 14 | `/privacy-architecture`, `/offline-mode`, `/alternatives`, `/remove-bg-alternative`, `/ilovepdf-alternative`, `/smallpdf-alternative`, `/adobe-acrobat-alternative`, `/guides`, + 6 `/guides/*` technical references | `Organization` + `TechArticle` / `WebPage` + `SpeakableSpecification` + `BreadcrumbList` |
| **Tier 3 · Localized (55 languages)** | 1,265 | `/{locale}` home + localized PDF/image hubs + 20 Tier-1 tools across 55 non-English markets in `SUPPORTED_LOCALES` | Bidirectional ISO 639-1 `hreflang` across all 56 locales + `x-default` |

**Indexed routes:** `80 canonical English + 1,265 localized = 1,345` (+ `404.html`).

---

## 2. 2026 On-Page SEO & Anti-Doorway Standards

- **Unique Titles (`<= 60 chars`, CI + unit-test enforced):** Zero duplicates across all 1,332 routes.
- **100% Structured Data Coverage:** Every indexed page emits valid Schema.org JSON-LD linked to a unified `https://allmytools.app/#organization` entity.
- **Zero Deprecated `FAQPage` Schema:** Per Google's May 7, 2026 Search update, both `scripts/check-budgets.mjs` and `tests/unit/registry-seo.test.ts` fail the build if `FAQPage` JSON-LD ever appears.
- **Anti-Doorway Preset Gate:** Every Tier-2 preset in `packages/core-shell/src/presets.ts` MUST have distinct locked `defaultConfig` honored by its parent studio, unique H1/meta/badge/lead, bespoke `PresetReferenceCard` (`>= 4` concrete spec rows), 3 unique how-to steps, `>= 2` unique edge cases, `>= 2` unique visible Q&A items, and 4 `relatedPresets` cross-links.

---

## 3. Search Engine, Image Sitemap, IndexNow & AI Search (GEO) Infrastructure

- **Partitioned XML Sitemaps (`/sitemap-index.xml`):**
  - `/sitemap-core.xml` (Hubs + 20 Core Tools + 2 Trust Pages + Google Image Sitemap annotations)
  - `/sitemap-presets.xml` (42 Tier-2 Presets + Google Image Sitemap annotations)
  - `/sitemap-guides.xml` (`/languages`, `/alternatives`, 4 Benchmark Comparisons, `/guides` + 6 Technical Guides + Image Sitemap annotations)
  - `/sitemap-i18n.xml` (1,265 Localized Routes across 55 markets)
- **RSS Feed (`/feed.xml`):** Syndicates Technical Guides and Cloud-vs-Local Benchmarks for open-web feed readers and aggregators.
- **Instant Push Indexing (`IndexNow`):** Run `pnpm run indexnow` after deploy (`scripts/submit-indexnow.mjs`) to submit all 1,345 canonical URLs instantly to Bing, Yandex, Naver, Seznam, DuckDuckGo, and ChatGPT Search.
- **Universal Crawler Policy (`/robots.txt`):** Explicitly allows all major global search engines (`Googlebot`, `Googlebot-Image`, `Bingbot`, `DuckDuckBot`, `Applebot`, `YandexBot`, `Baiduspider`, `Yeti`, `SeznamBot`, `PetalBot`, `BraveBot`) and every major AI/LLM ecosystem crawler (`OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `Claude-SearchBot`, `Claude-User`, `ClaudeBot`, `PerplexityBot`, `Perplexity-User`, `Google-Extended`, `Applebot-Extended`, `Meta-ExternalAgent`, `Amazonbot`, `MistralAI-User`, `YouBot`, `cohere-ai`).
- **Auto-Generated AI & Agent Discovery Endpoints:**
  - `/llms.txt` — concise llmstxt.org index auto-generated from `ToolRegistry` & `PRESET_DEFINITIONS`
  - `/llms-full.txt` — comprehensive citation-grade specification of all 20 tools, 42 presets + spec tables, privacy proofs, and 56 languages
  - `/tools-catalog.json` — structured CORS-open JSON directory for AI agents, MCP servers, and browser extensions
  - `/opensearch.xml` — native browser address-bar (`Tab`) search routed straight to `/?q={searchTerms}`
  - `/.well-known/security.txt` — RFC 9116 security disclosure
- **Off-Site Organic Launch Checklist:** See [`docs/ORGANIC_GROWTH_PLAYBOOK.md`](./ORGANIC_GROWTH_PLAYBOOK.md).
