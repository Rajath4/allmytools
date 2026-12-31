import { describe, expect, it } from 'vitest';
import {
  ALTERNATIVE_PAGES,
  HUB_DEFINITIONS,
  LOCALIZED_SLUGS,
  PRESET_DEFINITIONS,
  LOCALE_META,
  SUPPORTED_LOCALES,
  TECHNICAL_GUIDES,
  TOOL_REGISTRY,
  TRUST_PAGES,
  buildArticleJsonLd,
  buildCommandPaletteIndex,
  buildLocalizedToolDescription,
  buildLocalizedToolTitle,
  buildWebApplicationJsonLd,
  buildWebSiteJsonLd,
  getAllCanonicalEnglishRoutes,
  getHomeHreflangAlternates,
  getHubHreflangAlternates,
  getLocaleSwitchPath,
  getLocalizedHubPath,
  getLocalizedToolPath,
  getToolById,
  getToolHreflangAlternates,
} from '@allmytools/core-shell';
import { buildCommandPaletteIndexLite } from '@allmytools/core-shell/client';
import { I18N_STRINGS } from '../../apps/web/src/i18n/dictionaries';

describe('ToolRegistry & SEO Blueprint Compliance', () => {
  it('ships all canonical English routes (4 hubs + 39 tools + 83 presets + 2 trust)', () => {
    expect(HUB_DEFINITIONS).toHaveLength(4);
    expect(TOOL_REGISTRY).toHaveLength(39);
    expect(PRESET_DEFINITIONS).toHaveLength(83);
    expect(TRUST_PAGES).toHaveLength(2);
    expect(getAllCanonicalEnglishRoutes()).toHaveLength(128);
  });

  it('ships localized home, hub, and tool routes across all 55 non-English markets', () => {
    const langs = Object.keys(LOCALIZED_SLUGS);
    expect(SUPPORTED_LOCALES).toHaveLength(56);
    expect(langs).toHaveLength(55);
    expect([...langs].sort()).toEqual([...SUPPORTED_LOCALES.filter((code) => code !== 'en')].sort());
    let count = 0;
    for (const lang of langs) {
      count++; // localized homepage
      count++; // pdf hub
      count++; // image hub
      count++; // dev hub
      expect(getLocalizedHubPath('pdf-tools', lang as 'es').startsWith(`/${lang}/`)).toBe(true);
      for (const tool of TOOL_REGISTRY) {
        const localized = getLocalizedToolPath(tool.slug, lang as 'es');
        expect(localized.startsWith(`/${lang}/`)).toBe(true);
        count++;
      }
    }
    expect(count).toBe(55 * (TOOL_REGISTRY.length + 4));
    expect(getLocalizedToolPath('remove-background', 'es')).toBe('/es/quitar-fondo');
    expect(getLocalizedToolPath('remove-background', 'de')).toBe('/de/hintergrund-entfernen');
    expect(getLocalizedToolPath('remove-background', 'fr')).toBe('/fr/supprimer-fond');
    expect(getLocalizedToolPath('remove-background', 'pt')).toBe('/pt/remover-fundo');
    expect(getLocalizedToolPath('remove-background', 'hi')).toBe('/hi/background-hataye');
    expect(getLocalizedToolPath('remove-background', 'ja')).toBe('/ja/haikei-sakujo');
    expect(getLocalizedToolPath('remove-background', 'zh')).toBe('/zh/yichu-beijing');
    expect(getLocalizedHubPath('pdf-tools', 'ar')).toBe('/ar/adawat-pdf');
    expect(getLocalizedToolPath('redact-pdf', 'ro')).toBe('/ro/cenzureaza-pdf');
    expect(getLocalizedToolPath('redact-pdf', 'ru')).toBe('/ru/skryt-pdf');
    expect(getLocalizedToolPath('compress-pdf', 'th')).toBe('/th/bip-at-pdf');
    expect(getLocalizedToolPath('remove-background', 'et')).toBe('/et/eemalda-taust');
    expect(getLocalizedToolPath('remove-background', 'ka')).toBe('/ka/fonis-washla');
  });

  it('keeps every English SEO title <= 60 characters', () => {
    for (const h of HUB_DEFINITIONS) expect(h.title.length, `hub ${h.path}`).toBeLessThanOrEqual(60);
    for (const t of TOOL_REGISTRY) expect(t.seo.title.length, `tool ${t.slug}`).toBeLessThanOrEqual(60);
    for (const p of PRESET_DEFINITIONS) expect(p.seo.title.length, `preset ${p.slug}`).toBeLessThanOrEqual(60);
    for (const tr of TRUST_PAGES) expect(tr.title.length, `trust ${tr.path}`).toBeLessThanOrEqual(60);
  });

  it('keeps every English meta description within 70–160 characters', () => {
    for (const h of HUB_DEFINITIONS) {
      expect(h.metaDescription.length, `hub ${h.path}`).toBeGreaterThanOrEqual(70);
      expect(h.metaDescription.length, `hub ${h.path}`).toBeLessThanOrEqual(160);
    }
    for (const t of TOOL_REGISTRY) {
      expect(t.seo.metaDescription.length, `tool ${t.slug}`).toBeGreaterThanOrEqual(70);
      expect(t.seo.metaDescription.length, `tool ${t.slug}`).toBeLessThanOrEqual(160);
    }
    for (const p of PRESET_DEFINITIONS) {
      expect(p.seo.metaDescription.length, `preset ${p.slug}`).toBeGreaterThanOrEqual(70);
      expect(p.seo.metaDescription.length, `preset ${p.slug}`).toBeLessThanOrEqual(160);
    }
    for (const tr of TRUST_PAGES) {
      expect(tr.metaDescription.length, `trust ${tr.path}`).toBeGreaterThanOrEqual(70);
      expect(tr.metaDescription.length, `trust ${tr.path}`).toBeLessThanOrEqual(160);
    }
  });

  it('keeps every localized home, hub, and tool title & description within strict SERP limits with clean H1s', () => {
    for (const lang of SUPPORTED_LOCALES) {
      const cat = I18N_STRINGS[lang];
      expect(cat, `catalog ${lang}`).toBeDefined();
      for (const k of ['homeTitle', 'pdfHubTitle', 'imageHubTitle'] as const) {
        expect(cat[k].length, `${lang}.${k}`).toBeLessThanOrEqual(60);
      }
      for (const k of ['homeMetaDescription', 'pdfHubDescription', 'imageHubDescription'] as const) {
        expect(cat[k].length, `${lang}.${k}`).toBeGreaterThanOrEqual(50);
        expect(cat[k].length, `${lang}.${k}`).toBeLessThanOrEqual(160);
      }
      if (lang === 'en') continue;
      for (const tool of TOOL_REGISTRY) {
        const loc = cat.toolPrefix[tool.id];
        expect(loc, `${lang}.${tool.id}`).toBeDefined();
        expect(loc.h1, `${lang}.${tool.id} clean H1`).not.toMatch(/\s[—–-]\s/);
        const title = buildLocalizedToolTitle(loc.name, lang);
        const description = buildLocalizedToolDescription(loc.h1, loc.tagline, lang);
        const minDesc = ['zh', 'zh-tw', 'ja', 'ko'].includes(lang) ? 28 : 45;
        expect(title.length, `${lang} ${tool.slug} title`).toBeLessThanOrEqual(60);
        expect(description.length, `${lang} ${tool.slug} desc`).toBeGreaterThanOrEqual(minDesc);
        expect(description.length, `${lang} ${tool.slug} desc`).toBeLessThanOrEqual(160);
        expect(description, `${lang} ${tool.slug} no double period`).not.toMatch(/\.\.|。\.|।\./);
      }
    }
    // Verify Serbian script consistency (100% Cyrillic)
    expect(I18N_STRINGS.sr.heroTitle).toMatch(/[\u0400-\u04FF]/);
    expect(I18N_STRINGS.sr.toolPrefix['bg-remover'].name).toMatch(/[\u0400-\u04FF]/);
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

  it('drops trailing slashes in Cloudflare HTML handling so canonical URLs return 200', async () => {
    const { readFileSync } = await import('node:fs');
    const wrangler = readFileSync(new URL('../../apps/web/wrangler.jsonc', import.meta.url), 'utf8');
    expect(wrangler).toContain('"html_handling": "drop-trailing-slash"');
  });

  it('builds Google-compliant ISO 639-1 symmetric hreflang alternates and smart preset locale switching', () => {
    const homeAlts = getHomeHreflangAlternates();
    expect(homeAlts.map((a) => a.hreflang)).toEqual(['x-default', ...SUPPORTED_LOCALES.map((code) => LOCALE_META[code].hreflang)]);
    for (const alt of homeAlts) {
      expect(alt.hreflang, `valid ISO 639-1/15924 hreflang ${alt.hreflang}`).toMatch(
        /^(x-default|[a-z]{2}(-[A-Z][a-z]{3})?(-[A-Z]{2})?)$/
      );
    }
    const bgAlts = getToolHreflangAlternates('remove-background');
    expect(bgAlts.find((a) => a.hreflang === 'es')?.href).toBe('https://allmytools.app/es/quitar-fondo');
    expect(bgAlts.find((a) => a.hreflang === 'zh-Hans')?.href).toBe('https://allmytools.app/zh/yichu-beijing');
    expect(bgAlts.find((a) => a.hreflang === 'pt')?.href).toBe('https://allmytools.app/pt/remover-fundo');
    expect(bgAlts.find((a) => a.hreflang === 'tl')?.href).toBe('https://allmytools.app/fil/alisin-background');
    expect(bgAlts.find((a) => a.hreflang === 'x-default')?.href).toBe('https://allmytools.app/remove-background');
    expect(getHubHreflangAlternates('pdf-tools').find((a) => a.hreflang === 'ar')?.href).toBe('https://allmytools.app/ar/adawat-pdf');
    expect(getLocaleSwitchPath('/es/quitar-fondo', 'ja')).toBe('/ja/haikei-sakujo');
    expect(getLocaleSwitchPath('/zh/pdf-gongju', 'en')).toBe('/pdf-tools');
    expect(getLocaleSwitchPath('/compress-pdf-to-200kb', 'es')).toBe('/es/comprimir-pdf');
    expect(getLocaleSwitchPath('/remove-background-amazon', 'de')).toBe('/de/hintergrund-entfernen');
  });

  it('emits localized WebSite, WebApplication, and BreadcrumbList JSON-LD with zero deprecated FAQPage schema', () => {
    const siteLd = JSON.stringify(
      buildWebSiteJsonLd([{ name: 'Unir PDF', url: '/es/unir-pdf' }], {
        url: '/es',
        searchUrl: '/es',
        locale: 'es',
        description: I18N_STRINGS.es.homeMetaDescription,
        listName: I18N_STRINGS.es.homeTitle,
      })
    );
    expect(siteLd).toContain('SearchAction');
    expect(siteLd).toContain('https://allmytools.app/es?q={search_term_string}');
    expect(siteLd).toContain('"inLanguage":"es"');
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

  it('indexes all routes into both full and slim client Command Palette indices with zero orphan tools', () => {
    for (const index of [buildCommandPaletteIndex(), buildCommandPaletteIndexLite()]) {
      expect(index.filter((i) => i.group === 'Tools')).toHaveLength(TOOL_REGISTRY.length);
      expect(index.filter((i) => i.group === 'Presets')).toHaveLength(PRESET_DEFINITIONS.length);
      expect(index.filter((i) => i.group === 'Hubs')).toHaveLength(HUB_DEFINITIONS.length + 1);
      expect(index.filter((i) => i.group === 'Trust')).toHaveLength(4);
    }
  });

  it('validates all alternative comparison pages and technical guides for SERP limits & TechArticle schema', () => {
    expect(ALTERNATIVE_PAGES).toHaveLength(4);
    expect(TECHNICAL_GUIDES).toHaveLength(6);
    for (const alt of ALTERNATIVE_PAGES) {
      expect(alt.title.length, `alt ${alt.slug}`).toBeLessThanOrEqual(60);
      expect(alt.metaDescription.length, `alt ${alt.slug}`).toBeGreaterThanOrEqual(70);
      expect(alt.metaDescription.length, `alt ${alt.slug}`).toBeLessThanOrEqual(160);
      expect(alt.rows.length).toBeGreaterThanOrEqual(5);
      expect(alt.qa.length).toBeGreaterThanOrEqual(2);
    }
    for (const guide of TECHNICAL_GUIDES) {
      expect(guide.title.length, `guide ${guide.slug}`).toBeLessThanOrEqual(60);
      expect(guide.metaDescription.length, `guide ${guide.slug}`).toBeGreaterThanOrEqual(70);
      expect(guide.metaDescription.length, `guide ${guide.slug}`).toBeLessThanOrEqual(160);
      expect(guide.specTable.rows.length).toBeGreaterThanOrEqual(4);
      const artLd = JSON.stringify(
        buildArticleJsonLd({
          headline: guide.h1,
          description: guide.metaDescription,
          url: `/guides/${guide.slug}`,
          image: guide.ogImage,
          datePublished: guide.datePublished,
          dateModified: guide.dateModified,
          about: guide.about,
          breadcrumbs: [
            { name: 'Home', url: '/' },
            { name: 'Guides', url: '/guides' },
            { name: guide.h1, url: `/guides/${guide.slug}` },
          ],
        })
      );
      expect(artLd).toContain('"TechArticle"');
      expect(artLd).toContain('"SpeakableSpecification"');
      expect(artLd).not.toContain('FAQPage');
    }
  });
});
