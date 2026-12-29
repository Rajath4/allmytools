---
description: Scoped rules for the Astro 7.5 zero-JS static web shell under apps/web/
---

# `apps/web/` — Astro Static Shell Rules

1. **Zero Render-Blocking External JS:** Never add `<script src="...">` to `<head>` in `ShellLayout.astro`. Hydrate Preact islands exclusively with `client:intent` (`src/integrations/client-intent.ts` + `client-intent-runtime.ts`) so landing pages ship 0 KB render-blocking JS and hydrate on first user intent or idle.
2. **Inline Bootstrapper (`< 0.5 KB`):** Keep the `<script is:inline>` block in `ShellLayout.astro` minimal (theme restoration + `window.__AMT_EARLY__` capture). Any inline `<script>` change is automatically hashed by `scripts/patch-csp-hashes.mjs` into `dist/_headers`. Never add dynamic inline scripts or event handler attributes (`onclick="..."`).
3. **Tailwind v4 Oxide (`src/styles/global.css`):** Keep `@source "../../../../packages/ui-primitives/src";` and `@source "../../../../tools";` and `@custom-variant dark (&:where(.dark, .dark *));`. Keep compiled CSS `<= 14 KB` gzipped.
4. **Route Collision Safety:** Root dynamic routes live together in `src/pages/[slug].astro` (generating both Tier-1 tools and Tier-2 presets from `ToolRegistry`); localized routes live in `src/pages/[lang]/index.astro` and `src/pages/[lang]/[slug].astro`. Never create duplicate root `[param].astro` files.
5. **No External Assets or Beacons:** Every font, icon, WASM runtime (`/wasm/*`, `/ort/*`), sample asset (`/samples/*`), and local dev model (`/models/*`) is self-hosted. Never add Google Fonts, external CDNs, or analytics scripts.
6. **PWA, Per-Route CSP & Cloudflare Deployment:** Keep `public/sw.js`, `public/manifest.webmanifest`, `public/robots.txt`, and `wrangler.jsonc` synchronized whenever new static directories, per-route COOP/COEP paths, or per-route first-party API `connect-src` allowances (for approved `hybrid`/`server` tools) are introduced.
