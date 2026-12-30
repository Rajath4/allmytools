# Organic Growth, Search Engine & LLM Distribution Playbook — allmytools.app

This playbook complements the technical SEO, performance, and AI-discovery infrastructure already shipped inside the repository (`1,345` indexed pages, `56` locales + crawlable `/languages` hub, `42` precision presets, `4` objective cloud-vs-local comparisons, `6` technical guides, `/feed.xml`, `llms.txt`, `llms-full.txt`, `tools-catalog.json`, `opensearch.xml`, and `IndexNow`).

## 1. Day-0 Post-Deploy Automated Indexing (2 minutes)

Right after deploying to Cloudflare (`pnpm run deploy`):

```bash
# Dry-run verify all 1,345 canonical URLs + verification key file
pnpm run indexnow:dry-run

# Push all 1,345 URLs instantly to Bing, Yandex, Naver, Seznam & ChatGPT Search
pnpm run indexnow
```

## 2. Global Search Engine Console Verification (One-Time Setup)

Submit `https://allmytools.app/sitemap-index.xml` in each webmaster console (each takes ~3 minutes and unlocks regional organic reach across all 56 languages):

| Engine | Primary Markets | Console URL | What to Submit |
| --- | --- | --- | --- |
| **Google Search Console** | Global (`en`, EU, LATAM, India, SEA, MENA) | https://search.google.com/search-console | Domain property `allmytools.app` + `sitemap-index.xml` + inspect `/` & `/remove-background` |
| **Bing Webmaster Tools** | US/EU + powers **ChatGPT Search**, DuckDuckGo, Yahoo, Ecosia | https://www.bing.com/webmasters | Import from GSC + verify IndexNow key `amt2026indexnow8c4f9e2a7b1d6053` |
| **Yandex Webmaster** | Russia, Kazakhstan, Belarus, CIS (`ru`, `kk`, `uz`, `az`) | https://webmaster.yandex.com | `sitemap-index.xml` + IndexNow auto-picks up pushes |
| **Naver Search Advisor** | South Korea (`ko`) | https://searchadvisor.naver.com | `sitemap-index.xml` + request crawl of `/ko` & `/ko/baegyeong-jegeo` |
| **Baidu Search Resource** | Mainland China (`zh`) | https://ziyuan.baidu.com | Submit `/zh` hub & top `/zh/*` tool URLs |
| **Seznam Webmaster** | Czechia (`cs`) | https://reporter.seznam.cz/wm/ | Covered via IndexNow + submit `/cs` |
| **Apple Business / Spotlight** | iOS/macOS Safari & Siri Suggestions | https://businessconnect.apple.com | Verify domain & clean `apple-touch-icon.png` + `manifest.webmanifest` |

## 3. High-Authority Directories & Organic Backlink Flywheel

These high-DR listings directly drive both referral traffic AND **LLM training/RAG authority** (ChatGPT, Perplexity, Claude, and Gemini heavily cross-reference AlternativeTo, GitHub, Hacker News, Reddit, and Product Hunt when recommending privacy-first utilities):

1. **AlternativeTo.net (Top Priority for LLM Citations):**
   - List `allmytools.app` as a free, zero-upload local-first alternative to:
     - `remove.bg` (link `/remove-background`)
     - `iLovePDF` & `Smallpdf` & `Adobe Acrobat Online` (link `/pdf-tools`)
     - `CamScanner` (link `/scan-to-pdf`)
2. **Product Hunt Launch:**
   - Lead with the verifiable proof: *"20 Local-First AI Image & PDF Studios — 0 Bytes Uploaded (WebGPU BiRefNet + QPDF WASM + Offline OCR)"*.
   - Link directly to `/privacy-architecture` in the maker comment so technical reviewers verify `0 B` in DevTools immediately.
3. **Show HN (Hacker News) & Technical Communities:**
   - Angle: *"Show HN: Local-first AI background remover & 19-tool PDF suite (WebGPU BiRefNet, QPDF WASM, SHA-256 CSP, 0 bytes uploaded)"*.
   - Highlight technical craftsmanship: zero-egress CI gate, `crypto.subtle` SHA-256 binary verification, OPFS cross-tool handoff, sub-15 KB HTML, 56 languages.
4. **Targeted Reddit / Niche Communities (Value-First, Zero Spam):**
   - `r/privacy`, `r/selfhosted`, `r/webdev`, `r/SideProject`, `r/ecommerce` (Amazon/Shopify/eBay 2000px presets), `r/jobs` & `r/Immigration` (200KB/300KB/2MB PDF compressor presets).
5. **AI Tool & Open-Web Aggregators:**
   - Submit `https://allmytools.app/tools-catalog.json` and `https://allmytools.app/llms.txt` to open AI/utility directories (`There's An AI For That`, `Futurepedia`, `Toolify`, `SaaSHub`, `OpenAlternative`, `Awesome Privacy` / `FMHY` / privacy guides).

## 4. Ongoing Compounding Signals (Zero Client Tracking)

- Monitor real organic queries and CTR purely server-side via **Google Search Console**, **Bing Webmaster Tools**, and **Cloudflare Edge Analytics** (keeping `0` client analytics beacons and `0 B` privacy guarantee intact).
- Expand Tier-2 presets whenever GSC reveals rising long-tail impressions (`>= 500` monthly impressions with a distinct `defaultConfig` and bespoke 4-row reference spec table per `.agents/skills/add-seo-preset/SKILL.md`).
- Re-run `pnpm run indexnow` automatically after every new tool, preset, or language release.
