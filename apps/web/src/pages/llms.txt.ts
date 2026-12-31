import type { APIRoute } from 'astro';
import {
  ALTERNATIVE_PAGES,
  HUB_DEFINITIONS,
  LOCALE_META,
  PRESET_DEFINITIONS,
  SITE_URL,
  SUPPORTED_LOCALES,
  TECHNICAL_GUIDES,
  TOOL_REGISTRY,
  TRUST_PAGES,
  getToolById,
  buildCanonicalUrl,
} from '@allmytools/core-shell';

export const GET: APIRoute = () => {
  const pdfPresets = PRESET_DEFINITIONS.filter((p) => getToolById(p.parentToolId)?.category === 'pdf');
  const imgPresets = PRESET_DEFINITIONS.filter((p) => getToolById(p.parentToolId)?.category === 'image');
  const localeSummary = SUPPORTED_LOCALES.filter((c) => c !== 'en')
    .map((c) => `/${c} (${LOCALE_META[c].nativeName})`)
    .join(', ');

  const lines = [
    '# allmytools.app',
    '',
    '> Local-first AI image and PDF utility platform running 100% inside the browser via WebGPU and WebAssembly. Files never leave the user device (0 bytes uploaded). Free full-resolution exports with zero watermarks, login walls, ads, or daily task caps.',
    '',
    'allmytools.app is a privacy-verified alternative to cloud utilities (such as remove.bg, iLovePDF, Smallpdf, Adobe Acrobat Online, and CamScanner). Every ONNX AI model and WASM binary is SHA-256 verified via `crypto.subtle` before execution and cached in local OPFS for offline PWA usage.',
    '',
    '## Full Documentation & Machine-Readable Catalog',
    '',
    `- [Full technical & tool specification (llms-full.txt)](${SITE_URL}/llms-full.txt): Detailed capabilities, formats, file budgets, preset specification tables, technical guides, and objective cloud-vs-local benchmarks`,
    `- [Structured JSON tool catalog (tools-catalog.json)](${SITE_URL}/tools-catalog.json): Machine-readable registry of all ${TOOL_REGISTRY.length} tools, ${PRESET_DEFINITIONS.length} presets, ${ALTERNATIVE_PAGES.length} comparisons, ${TECHNICAL_GUIDES.length} technical guides, and ${SUPPORTED_LOCALES.length} locales`,
    '',
    '## Hubs',
    '',
    ...HUB_DEFINITIONS.map((h) => `- [${h.name}](${buildCanonicalUrl(h.path)}): ${h.metaDescription}`),
    `- [56 Languages Directory](${SITE_URL}/languages): Native localized hubs across all 56 languages`,
    `- [Local-First Alternatives](${SITE_URL}/alternatives): Objective benchmarks vs remove.bg, iLovePDF, Smallpdf & Adobe Acrobat Online`,
    `- [Technical & Format Guides](${SITE_URL}/guides): 2026 specification references for PDF compression, redaction, passport photos, e-commerce, OCR & AES-256`,
    '',
    `## Objective Comparisons & Alternatives (${ALTERNATIVE_PAGES.length})`,
    '',
    ...ALTERNATIVE_PAGES.map((a) => `- [allmytools.app vs ${a.incumbentName}](${buildCanonicalUrl(`/${a.slug}`)}): ${a.metaDescription}`),
    '',
    `## Core Tools (${TOOL_REGISTRY.length} Local Studios)`,
    '',
    ...TOOL_REGISTRY.map((t) => `- [${t.name}](${buildCanonicalUrl(`/${t.slug}`)}): ${t.tagline}`),
    '',
    `## High-Intent PDF Presets (${pdfPresets.length})`,
    '',
    ...pdfPresets.map((p) => `- [${p.label}](${buildCanonicalUrl(`/${p.slug}`)}): ${p.seo.badge}`),
    '',
    `## High-Intent Image Presets (${imgPresets.length})`,
    '',
    ...imgPresets.map((p) => `- [${p.label}](${buildCanonicalUrl(`/${p.slug}`)}): ${p.seo.badge}`),
    '',
    `## Technical & Specification Guides (${TECHNICAL_GUIDES.length})`,
    '',
    ...TECHNICAL_GUIDES.map((g) => `- [${g.h1}](${buildCanonicalUrl(`/guides/${g.slug}`)}): ${g.metaDescription}`),
    '',
    '## Trust & Cryptographic Verification',
    '',
    ...TRUST_PAGES.map((tr) => `- [${tr.name}](${buildCanonicalUrl(tr.path)}): ${tr.metaDescription}`),
    '',
    `## Multilingual Availability (${SUPPORTED_LOCALES.length} Languages)`,
    '',
    `All hubs and ${TOOL_REGISTRY.length} core tools are natively localized across ${SUPPORTED_LOCALES.length} languages with bidirectional ISO 639-1 hreflang annotations and localized ASCII URL slugs. Browse all markets at ${SITE_URL}/languages. English lives at root; 55 localized markets live under prefixes: ${localeSummary}.`,
    '',
    '## Sitemaps, Feeds & Crawling',
    '',
    `- [Sitemap Index](${SITE_URL}/sitemap-index.xml)`,
    `- [Core Sitemap](${SITE_URL}/sitemap-core.xml)`,
    `- [Presets Sitemap](${SITE_URL}/sitemap-presets.xml)`,
    `- [Guides & Comparisons Sitemap](${SITE_URL}/sitemap-guides.xml)`,
    `- [Localized 55-Market Sitemap](${SITE_URL}/sitemap-i18n.xml)`,
    `- [RSS Feed](${SITE_URL}/feed.xml)`,
    `- [Robots Policy](${SITE_URL}/robots.txt)`,
    `- [OpenSearch Description](${SITE_URL}/opensearch.xml)`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
