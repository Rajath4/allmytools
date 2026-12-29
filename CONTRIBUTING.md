# Contributing to allmytools.app

Thank you for contributing to **allmytools.app**. Whether you are a human engineer or an AI coding agent, this repository uses strict architectural, security, UX, SEO, and performance guardrails so every tool we ship matches or outperforms the top 3 incumbents while keeping user files 100% local.

---

## 1. Read the Rules First

Before editing code, review the workspace governance files:

- **[`AGENTS.md`](./AGENTS.md)** — Root engineering constitution, budgets, licensing, and Phase 1 gotchas.
- **[`.agents/rules/`](./.agents/rules/)** — Detailed always-on rules split by domain:
  1. [`01-north-star-and-architecture.md`](./.agents/rules/01-north-star-and-architecture.md)
  2. [`02-security-privacy-and-licensing.md`](./.agents/rules/02-security-privacy-and-licensing.md)
  3. [`03-ux-design-system-and-a11y.md`](./.agents/rules/03-ux-design-system-and-a11y.md)
  4. [`04-seo-i18n-and-performance.md`](./.agents/rules/04-seo-i18n-and-performance.md)
- **Scoped Rules:** [`tools/AGENTS.md`](./tools/AGENTS.md) when building tool studios and [`apps/web/AGENTS.md`](./apps/web/AGENTS.md) when modifying routes, layouts, styles, i18n, or sitemaps.

---

## 2. Use the On-Demand Playbooks (Skills)

Follow the step-by-step runbooks in `.agents/skills/` for common workflows:

| Workflow | Runbook |
| :--- | :--- |
| Ship a brand-new Phase 2 tool (Image, Audio, Video, PDF, Dev) | [`.agents/skills/add-new-tool/SKILL.md`](./.agents/skills/add-new-tool/SKILL.md) |
| Launch a new high-intent programmatic SEO preset URL | [`.agents/skills/add-seo-preset/SKILL.md`](./.agents/skills/add-seo-preset/SKILL.md) |
| Run full build, CSP, budget, zero-egress E2E, and visual QA | [`.agents/skills/verify-and-polish-release/SKILL.md`](./.agents/skills/verify-and-polish-release/SKILL.md) |
| Add/pin an ONNX/WASM runtime or sync Cloudflare R2 | [`.agents/skills/manage-models-and-r2/SKILL.md`](./.agents/skills/manage-models-and-r2/SKILL.md) |

---

## 3. Environment Setup

- **Node.js:** `>= 22.23.4` (run `nvm use` to pick up `.nvmrc` = `24`).
- **Package Manager:** `pnpm@10.12.1` (do not use `npm` or `yarn` to avoid lockfile drift).

```bash
nvm use
pnpm install
pnpm run copy:assets
pnpm run fetch:models
pnpm run generate:samples
```

---

## 4. Non-Negotiable Engineering Rules

1. **Local-First Priority (Server-Side Only When Truly Value-Add):** First priority for every tool MUST be 100% local execution via WebGPU, WebAssembly, or Web APIs inside an isolated ES Module Web Worker to beat competitors on speed and UX. Only declare `executionMode: 'hybrid' | 'server'` when server-side logic genuinely delivers materially better output quality than browser compute can match — and if so, enforce explicit pre-upload **Cloud-Assisted · Zero-Retention** UI disclosure, first-party TLS APIs only, immediate post-response deletion, and scoped per-route CSP (never loosen global zero-egress defaults on local tools). Never add analytics beacons or third-party trackers.
2. **Strict Licensing Hygiene:**
   - **Core & Phase 1:** 100% **MIT / Apache-2.0**.
   - **Phase 2:** Any LGPL runtime (`libheif-js` LGPL-3.0, `@ffmpeg/ffmpeg` LGPL-2.1) MUST stay dynamically isolated inside its own `tools/<id>/` WASM worker and MUST NOT link GPL codecs (`x264`/`x265`).
   - **Strictly Forbidden:** AGPL-3.0 runtimes (MuPDF, Ghostscript WASM) and CC-BY-NC non-commercial AI weights (e.g., BRIA RMBG).
3. **Hardened SHA-256 CSP:** Never add `'unsafe-inline'` or `'unsafe-eval'` to `script-src`, never add third-party origins to `connect-src`, and never introduce dynamic inline `<script>` tags. Always run `node scripts/patch-csp-hashes.mjs` (included in `pnpm run build`).
4. **Hard Performance Budgets:**
   - Landing HTML `<= 18 KB` gzipped
   - Global CSS `<= 14 KB` gzipped
   - Render-blocking `<head>` external JS `= 0 KB`
   - Active tool UI island chunk `<= 35 KB` gzipped (keep heavy WASM/ONNX/PDF libs lazy behind workers or dynamic `import()`)
5. **Tailwind v4 Workspace Scanning:** Keep `@source "../../../../packages/ui-primitives/src";` and `@source "../../../../tools";` intact in `apps/web/src/styles/global.css`.
6. **2026 SEO Compliance:** Use `WebApplication` + `BreadcrumbList` on tools/presets and `WebSite` + `SearchAction` + `ItemList` on hubs. **Never emit `FAQPage` JSON-LD** (retired May 7, 2026).
7. **Always Best Output — Zero Artificial Crippling or Shadow Blockers:** When referencing competitor tools, never copy their freemium capacity limits, output downscaling, locked "Pro" controls, daily quotas, fake wait timers, watermarks, or shadow blockers. Always deliver full-quality unrestricted output; only genuine hardware/RAM safety guards (e.g., mobile OOM or Safari canvas ceilings) are permitted.

---

## 5. Pull Request Checklist

Before opening or merging a PR, verify every item below passes locally:

- [ ] `ASTRO_TELEMETRY_DISABLED=1 pnpm run build` succeeds cleanly and patches SHA-256 CSP hashes into `apps/web/dist/_headers`.
- [ ] `pnpm run check:budgets` passes all HTML, CSS, island gzip, sitemap, and schema gates.
- [ ] `pnpm test` passes all Vitest unit tests (add unit tests for new registry manifests, presets, workers, or utilities).
- [ ] `pnpm run test:e2e` passes Playwright Chromium zero-egress & studio verification against `scripts/serve-dist.mjs` (0 uploads, 0 third-party hosts, 0 query strings on `/models/*` `/wasm/*` `/ort/*`, 0 CSP violations, 0 console/page errors).
- [ ] Visually verified in **Desktop Light**, **Desktop Dark**, and **Mobile 390px** viewports (no horizontal overflow, 44×44px touch targets, clear contrast, no clipped badges/controls).
- [ ] Updated `docs/` or `AGENTS.md` if you introduced a new invariant, package, or tool family.
- [ ] **Auto-Committed:** Every completed, verified implementation is staged cleanly (no temp files or secrets) and committed with a Conventional Commit message (`feat(...)`, `fix(...)`, `docs(...)`, `chore(...)`).
