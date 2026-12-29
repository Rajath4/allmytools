---
name: add-seo-preset
description: >-
  Runbook for adding a high-intent Tier-2 programmatic SEO preset landing page
  to allmytools.app without triggering doorway or thin-content penalties. Use
  whenever creating modifier routes like /compress-pdf-to-300kb, /jpg-to-webp,
  or /remove-background-shopify.
---

# Add a Programmatic SEO Preset Page (Tier 2)

Tier-2 preset routes sit directly at the root (`/<preset-slug>`) and mount their parent tool island pre-locked to task-specific defaults.

## 1. Anti-Doorway Quality Checklist (Mandatory)

Do NOT create thin clones. Every preset MUST deliver:
1. **Distinct Locked `defaultConfig`:** Actually read and applied by the parent `Studio.tsx` on initial mount (e.g., locked `targetKB`, `background`, `cropPreset`, `format`, `dpi`, `pageSize`, `mode`).
2. **Title `<= 60 characters`:** Follow `{Verb + Noun} Free — Local | allmytools.app` (verified automatically by `tests/unit/registry-seo.test.ts`).
3. **Bespoke `PresetReferenceCard`:** At least 4 concrete, domain-accurate specification rows (e.g., visa portal KB limits, print mm/px dimensions, e-commerce seller requirements).
4. **Unique Copy:** Distinct `h1`, `metaDescription`, `badge`, `lead`, `howToTitle`, 3 task-specific `howToSteps`, `>= 2` unique `edgeCases`, and `>= 2` unique `qa` items (rendered as visible HTML prose — **never** `FAQPage` JSON-LD).
5. **Zero-Orphan Cross-Links:** Provide 4 `relatedPresets` slugs so the page sits inside a tightly linked topical cluster (Hub ↑, 4 Related Tools ↔, 4 Related Presets ↓).

## 2. Implementation Steps

1. **Add Preset Definition:** Append the new `ToolPreset` object to `PRESET_DEFINITIONS` in `packages/core-shell/src/presets.ts`.
2. **Link on Parent Manifest:** Add `{ slug, defaultConfig, seoKey }` to the parent tool's `presets` array in `packages/core-shell/src/registry.ts`.
3. **Verify Parent Studio Honors `initialConfig`:** Check `tools/<parent>/src/Studio.tsx` to confirm every key in `defaultConfig` initializes state cleanly and displays an accurate badge without duplicating the `ToolLayout` header badge.
4. **Register in CI Budget Gate:** Add `'/<preset-slug>'` to `REQUIRED_EN_ROUTES` in `scripts/check-budgets.mjs` and update the preset count in `tests/unit/registry-seo.test.ts`.

## 3. Verification

Run under Node 24 (`source ~/.nvm/nvm.sh && nvm use 24`):
```bash
ASTRO_TELEMETRY_DISABLED=1 node apps/web/node_modules/astro/bin/astro.mjs build --root apps/web
node scripts/patch-csp-hashes.mjs
node scripts/check-budgets.mjs
node node_modules/vitest/vitest.mjs run
```

Confirm:
- `apps/web/dist/<preset-slug>/index.html` builds cleanly (`<= 18 KB gz`) and appears in `apps/web/dist/sitemap-presets.xml`.
- `<link rel="canonical">` is self-referencing (`https://allmytools.app/<preset-slug>`).
- JSON-LD contains `WebApplication` + `BreadcrumbList` and ZERO `FAQPage`.
- `CommandPalette` (`⌘K`) discovers the new preset immediately.
