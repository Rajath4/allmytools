import { describe, expect, it } from 'vitest';
import {
  HUB_DEFINITIONS,
  LOCALIZED_SLUGS,
  PRESET_DEFINITIONS,
  TOOL_REGISTRY,
  TRUST_PAGES,
  buildCommandPaletteIndex,
  buildWebApplicationJsonLd,
  buildWebSiteJsonLd,
  getAllCanonicalEnglishRoutes,
  getHomeHreflangAlternates,
  getLocalizedToolPath,
  getToolById,
  getToolHreflangAlternates,
} from '@allmytools/core-shell';

describe('ToolRegistry & SEO Blueprint Compliance', () => {
  it('ships exactly 52 canonical English routes (3 hubs + 17 tools + 30 presets + 2 trust)', () => {
    expect(HUB_DEFINITIONS).toHaveLength(3);
    expect(TOOL_REGISTRY).toHaveLength(17);
    expect(PRESET_DEFINITIONS).toHaveLength(30);
    expect(TRUST_PAGES).toHaveLength(2);
    expect(getAllCanonicalEnglishRoutes()).toHaveLength(52);
  });

  it('ships 108 localized routes across 6 global markets', () => {
    const langs = Object.keys(LOCALIZED_SLUGS);
    expect(langs).toEqual(['es', 'de', 'fr', 'pt', 'hi', 'ja']);
    let count = 0;
    for (const lang of langs) {
      count++; // localized homepage
      for (const tool of TOOL_REGISTRY) {
        const localized = getLocalizedToolPath(tool.slug, lang as 'es');
        expect(localized.startsWith(`/${lang}/`)).toBe(true);
        count++;
      }
    }
    expect(count).toBe(108);
    expect(getLocalizedToolPath('remove-background', 'es')).toBe('/es/quitar-fondo');
    expect(getLocalizedToolPath('remove-background', 'de')).toBe('/de/hintergrund-entfernen');
    expect(getLocalizedToolPath('remove-background', 'fr')).toBe('/fr/supprimer-fond');
    expect(getLocalizedToolPath('remove-background', 'pt')).toBe('/pt/remover-fundo');
    expect(getLocalizedToolPath('remove-background', 'hi')).toBe('/hi/background-remove');
    expect(getLocalizedToolPath('remove-background', 'ja')).toBe('/ja/background-remove');
  });

  it('keeps every English SEO title <= 60 characters', () => {
    for (const h of HUB_DEFINITIONS) expect(h.title.length, `hub ${h.path}`).toBeLessThanOrEqual(60);
    for (const t of TOOL_REGISTRY) expect(t.seo.title.length, `tool ${t.slug}`).toBeLessThanOrEqual(60);
    for (const p of PRESET_DEFINITIONS) expect(p.seo.title.length, `preset ${p.slug}`).toBeLessThanOrEqual(60);
    for (const tr of TRUST_PAGES) expect(tr.title.length, `trust ${tr.path}`).toBeLessThanOrEqual(60);
  });

  it('ensures every preset has unique defaults, reference card, edge cases, Q&A, and valid parent tool', () => {
    const slugs = new Set<string>();
    for (const p of PRESET_DEFINITIONS) {
      expect(slugs.has(p.slug)).toBe(false);
      slugs.add(p.slug);
      expect(getToolById(p.parentToolId)).toBeDefined();
      expect(Object.keys(p.defaultConfig).length).toBeGreaterThan(0);
      expect(p.seo.referenceCard.rows.length).toBeGreaterThanOrEqual(4);
      expect(p.seo.edgeCases.length).toBeGreaterThanOrEqual(2);
      expect(p.seo.qa.length).toBeGreaterThanOrEqual(2);
      expect(p.seo.howToSteps.length).toBe(3);
    }
  });

  it('builds symmetric hreflang alternates including x-default', () => {
    const homeAlts = getHomeHreflangAlternates();
    expect(homeAlts.map((a) => a.hreflang)).toEqual(['x-default', 'en', 'es', 'de', 'fr', 'pt', 'hi', 'ja']);
    const bgAlts = getToolHreflangAlternates('remove-background');
    expect(bgAlts.find((a) => a.hreflang === 'es')?.href).toBe('https://allmytools.app/es/quitar-fondo');
    expect(bgAlts.find((a) => a.hreflang === 'x-default')?.href).toBe('https://allmytools.app/remove-background');
  });

  it('emits WebApplication + BreadcrumbList JSON-LD with zero deprecated FAQPage schema', () => {
    const siteLd = JSON.stringify(buildWebSiteJsonLd([{ name: 'Merge PDF', url: '/merge-pdf' }]));
    expect(siteLd).toContain('SearchAction');
    expect(siteLd).not.toContain('FAQPage');

    const appLd = JSON.stringify(
      buildWebApplicationJsonLd({
        name: 'Compress PDF',
        description: 'Local compressor',
        url: '/compress-pdf',
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: 'Compress PDF', url: '/compress-pdf' },
        ],
      })
    );
    expect(appLd).toContain('"UtilitiesApplication"');
    expect(appLd).toContain('"BreadcrumbList"');
    expect(appLd).not.toContain('FAQPage');
  });

  it('indexes all routes into Command Palette with zero orphan tools', () => {
    const index = buildCommandPaletteIndex();
    expect(index.filter((i) => i.group === 'Tools')).toHaveLength(17);
    expect(index.filter((i) => i.group === 'Presets')).toHaveLength(30);
    expect(index.filter((i) => i.group === 'Hubs')).toHaveLength(3);
    expect(index.filter((i) => i.group === 'Trust')).toHaveLength(2);
  });
});
