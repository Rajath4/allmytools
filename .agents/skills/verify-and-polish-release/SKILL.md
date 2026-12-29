---
name: verify-and-polish-release
description: >-
  Multi-loop enterprise verification, zero-egress security audit, CWV budget
  check, and visual screenshot QA runbook for allmytools.app. Use before
  finishing any feature, PR, refactor, or release to guarantee 100% pass rates
  and flagship UI polish.
---

# Verify & Polish Release (Multi-Loop Enterprise Gate)

Never stop at "the build succeeded." Run every gate below and inspect live desktop + mobile screenshots directly before declaring work complete.

## 1. Environment Precheck

Astro 7.5 + Vite 8 + Rolldown require **Node.js >= 22.23.4** (`.nvmrc` = `24`):
```bash
source "$HOME/.nvm/nvm.sh" && nvm use 24
node -v
```
Keep `ASTRO_TELEMETRY_DISABLED=1` set for sandboxed builds.

## 2. Production Build, Hardened CSP & CI Budget Gate

```bash
node scripts/copy-runtime-assets.mjs
ASTRO_TELEMETRY_DISABLED=1 node apps/web/node_modules/astro/bin/astro.mjs build --root apps/web
node scripts/patch-csp-hashes.mjs
node scripts/check-budgets.mjs
node scripts/sync-r2-models.mjs
```

Verify ALL budgets pass:
- Worst HTML `<= 18 KB gz`
- Worst CSS `<= 14 KB gz` (and Tailwind v4 scanned `packages/ui-primitives/src` + `tools`)
- `0` render-blocking external `<script src=...>` tags in `<head>`
- UI studio islands `<= 35 KB gz` (heavy PDF/ORT engines remain lazy)
- `apps/web/dist/_headers` contains exact `'sha256-...'` hashes with ZERO `'unsafe-inline'` in `script-src`
- All canonical EN routes, all localized i18n routes, and all 4 partitioned XML sitemaps exist with ZERO `FAQPage` JSON-LD

## 3. Unit Test Suite (Vitest)

```bash
node node_modules/vitest/vitest.mjs run
```

All suites in `tests/unit/` must pass 100% (`registry-seo.test.ts`, `pdf-engines.test.ts`, `image-and-crypto.test.ts`, plus any newly added tests).

## 4. Zero-Egress & Full E2E Verification (Playwright Chromium)

`playwright.config.ts` serves `apps/web/dist/` via `scripts/serve-dist.mjs`, enforcing the **exact production `_headers` CSP** and `application/wasm` MIME types:

```bash
PLAYWRIGHT_BROWSERS_PATH="$HOME/.cache/ms-playwright" \
  node node_modules/@playwright/test/cli.js test --project=chromium
```

Confirm 100% pass across:
- `tests/e2e/verify-zero-egress.spec.ts` (all `executionMode: 'local'` routes, including 100% of Phase 1):
  - `0` outbound POST/PUT/PATCH/DELETE requests
  - `0` third-party origins
  - `0` query params on `/models/*`, `/wasm/*`, `/ort/*`
  - `0` `securitypolicyviolation` events
  - `0` uncaught page or console errors
- For any approved `executionMode: 'hybrid' | 'server'` route:
  - Verify network egress is strictly scoped to first-party zero-retention API origins (`/api/*` or `https://api.allmytools.app`) with `0` third-party hosts, `0` analytics beacons, and `0` CSP violations
  - Verify an explicit pre-upload **Cloud-Assisted · Zero-Retention** disclosure is visible (never labeled `0 Bytes Uploaded`) and that `hybrid` tools default to local execution
- `tests/e2e/full-suite.spec.ts`:
  - All core tools produce valid non-empty downloads
  - Light/Dark zero-flash persistence across reload
  - `⌘K` Command Palette instant search & Enter navigation
  - Privacy Audit Drawer live telemetry, SHA-256 checksums, OPFS usage, Service Worker status
  - Cross-route OPFS zero-copy tool chaining (`?handoff=<uuid>`)
  - Mobile 390×844 layout has `scrollWidth <= innerWidth` (zero horizontal overflow)

## 5. Multi-Loop Visual Screenshot Audit

Inspect all captured screenshots directly with `read_file`:
- Desktop Light & Dark homepage (verify Monolith & Signal identity: optical-neutral surfaces, zero decorative hero pills above H1, zero internal metrics strip, instant above-the-fold dropzone)
- Privacy Audit Drawer open over dark backdrop (verify zero table clipping or wrapped status badges)
- Active tool studio post-processing (e.g., BG Remover Split-Slider + Brush Toolbar, Merge PDF 2-column thumbnail grid, Compress PDF delta card + spec table, unified `<StudioHeader>` with Reset action)
- Mobile 390px viewport (verify `>= 40px` touch targets, visible card actions, crisp spacing, no double badges, zero overflow)
- Verify ZERO raw `slate-*`/`teal-*`/`indigo-*`/`purple-*` AI-slop leakage, zero sparkle icons, and enterprise production labels across touched screens.

If ANY visual, alignment, contrast, or UX flaw appears, fix it, re-run Steps 2–5, and re-inspect the refreshed screenshots until spotless.

## 6. Dead Code & Obsolete Implementation Sweep

Before committing, inspect your diff and touched modules for any dead or superseded code left behind by implementation changes:
- Delete unused imports, unreferenced functions/types/exports, dead state fields, unreachable branches, commented-out blocks, superseded implementations, and stale public assets.
- Verify no obsolete dependencies remain in `package.json` and that build + Vitest + Playwright checks remain 100% green after cleanup.

## 7. Auto-Commit Completed Implementation

Once Steps 2–5 pass with zero failures:
1. Run `git status --short` and verify no untracked temp files, test artifacts, or secrets are present.
2. Stage only the scoped files and create a clear Conventional Commit (`feat(...)`, `fix(...)`, `docs(...)`, `refactor(...)`, `chore(...)`) automatically so every completed implementation is cleanly recorded in Git history.
