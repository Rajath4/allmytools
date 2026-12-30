import type { APIRoute } from 'astro';
import {
  HUB_DEFINITIONS,
  LOCALE_META,
  PRESET_DEFINITIONS,
  SITE_NAME,
  SITE_URL,
  SUPPORTED_LOCALES,
  TOOL_REGISTRY,
  TRUST_PAGES,
  buildCanonicalUrl,
} from '@allmytools/core-shell';

export const GET: APIRoute = () => {
  const payload = {
    schemaVersion: '1.0',
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    tagline: 'Local-first browser image and PDF utilities — 0 bytes uploaded.',
    privacy: {
      executionMode: 'local',
      uploadsBytes: 0,
      analyticsBeacons: 0,
      thirdPartyOrigins: 0,
      offlinePwaReady: true,
      verificationUrl: `${SITE_URL}/privacy-architecture`,
    },
    pricing: {
      model: 'free',
      priceUSD: 0,
      watermarks: false,
      loginRequired: false,
      dailyQuota: 'unlimited',
    },
    discovery: {
      sitemapIndex: `${SITE_URL}/sitemap-index.xml`,
      llmsTxt: `${SITE_URL}/llms.txt`,
      llmsFullTxt: `${SITE_URL}/llms-full.txt`,
      openSearch: `${SITE_URL}/opensearch.xml`,
      searchUrlTemplate: `${SITE_URL}/?q={search_term_string}`,
    },
    hubs: HUB_DEFINITIONS.map((h) => ({
      id: h.id,
      name: h.name,
      url: buildCanonicalUrl(h.path),
      description: h.metaDescription,
    })),
    tools: TOOL_REGISTRY.map((t) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      category: t.category,
      url: buildCanonicalUrl(`/${t.slug}`),
      tagline: t.tagline,
      description: t.description,
      acceptsMime: t.acceptsMime,
      acceptsExt: t.acceptsExt,
      maxFileSizeMB: t.maxFileSizeMB,
      mobileMaxFileSizeMB: t.mobileMaxFileSizeMB,
      maxBatchCount: t.maxBatchCount,
      highlights: t.seo.highlights,
      chainTargets: t.chainTargets.map((s) => buildCanonicalUrl(`/${s}`)),
    })),
    presets: PRESET_DEFINITIONS.map((p) => ({
      slug: p.slug,
      parentToolId: p.parentToolId,
      label: p.label,
      badge: p.seo.badge,
      url: buildCanonicalUrl(`/${p.slug}`),
      description: p.seo.metaDescription,
      defaultConfig: p.defaultConfig,
      specs: p.seo.referenceCard.rows,
    })),
    trust: TRUST_PAGES.map((tr) => ({
      slug: tr.slug,
      name: tr.name,
      url: buildCanonicalUrl(tr.path),
      description: tr.metaDescription,
    })),
    locales: SUPPORTED_LOCALES.map((code) => ({
      code,
      hreflang: LOCALE_META[code].hreflang,
      nativeName: LOCALE_META[code].nativeName,
      dir: LOCALE_META[code].dir,
      homeUrl: code === 'en' ? `${SITE_URL}/` : `${SITE_URL}/${code}`,
    })),
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
