export const SITE_URL = 'https://allmytools.app';
export const SITE_NAME = 'allmytools.app';

export function buildCanonicalUrl(path: string): string {
  if (!path || path === '/') return `${SITE_URL}/`;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${clean.replace(/\/+$/, '')}`;
}

export function buildPageTitle(verbAndNoun: string, suffix = 'Free Online — Local'): string {
  const full = `${verbAndNoun} ${suffix} | ${SITE_NAME}`;
  if (full.length <= 60) return full;
  const shorter = `${verbAndNoun} Free — No Upload | ${SITE_NAME}`;
  if (shorter.length <= 60) return shorter;
  const minimal = `${verbAndNoun} | ${SITE_NAME}`;
  return minimal.length <= 60 ? minimal : minimal.slice(0, 59) + '…';
}

const LOCALIZED_TITLE_SUFFIX: Record<string, string> = {
  es: 'Gratis — Sin Subidas',
  de: 'Kostenlos — Ohne Upload',
  fr: 'Gratuit — Sans envoi',
  pt: 'Grátis — Sem Upload',
  hi: 'मुफ़्त — बिना अपलोड',
  ja: '無料 — アップロード不要',
};

const LOCALIZED_DESC_TAIL: Record<string, string> = {
  es: 'Procesamiento local en el navegador. Cero subidas.',
  de: 'Lokale Verarbeitung im Browser. Keine Uploads.',
  fr: 'Traitement local dans le navigateur. Zéro envoi.',
  pt: 'Processamento local no navegador. Zero uploads.',
  hi: 'ब्राउज़र में लोकल प्रोसेसिंग। शून्य अपलोड।',
  ja: 'ブラウザ内でローカル処理。アップロードなし。',
};

export function buildLocalizedToolTitle(name: string, locale: string): string {
  const suffix = LOCALIZED_TITLE_SUFFIX[locale];
  if (!suffix) return buildPageTitle(name);
  const full = `${name} ${suffix} | ${SITE_NAME}`;
  if (full.length <= 60) return full;
  const minimal = `${name} | ${SITE_NAME}`;
  return minimal.length <= 60 ? minimal : `${minimal.slice(0, 59)}…`;
}

export function buildLocalizedToolDescription(h1: string, tagline: string, locale: string): string {
  const tail = LOCALIZED_DESC_TAIL[locale] || 'Local browser processing. Zero uploads.';
  const combined = `${h1}. ${tagline}. ${tail}`.replace(/\s+/g, ' ').trim();
  if (combined.length <= 160) return combined;
  const shorter = `${tagline}. ${tail}`.replace(/\s+/g, ' ').trim();
  if (shorter.length <= 160) return shorter;
  return shorter.slice(0, 157).trimEnd() + '…';
}

export function buildWebSiteJsonLd(itemList: Array<{ name: string; url: string }>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        description:
          'Enterprise-grade, local-first browser utility platform. Remove image backgrounds with WebGPU AI and edit, merge, compress, and encrypt PDFs with zero uploads.',
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'ItemList',
        name: 'allmytools.app Local Image & PDF Tools',
        numberOfItems: itemList.length,
        itemListElement: itemList.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          url: buildCanonicalUrl(item.url),
        })),
      },
    ],
  };
}

export function buildWebApplicationJsonLd(opts: {
  name: string;
  description: string;
  url: string;
  breadcrumbs: Array<{ name: string; url: string }>;
  locale?: string;
  featureList?: string[];
  screenshot?: string;
}): Record<string, unknown> {
  const canonical = buildCanonicalUrl(opts.url);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: opts.name,
        description: opts.description,
        url: canonical,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any (WebGPU / WebAssembly Browser)',
        browserRequirements: 'Requires JavaScript and WebAssembly. WebGPU optional for hardware acceleration.',
        inLanguage: opts.locale || 'en',
        isAccessibleForFree: true,
        ...(opts.featureList?.length ? { featureList: opts.featureList } : {}),
        ...(opts.screenshot ? { screenshot: buildCanonicalUrl(opts.screenshot) } : {}),
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: `${SITE_URL}/`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: opts.breadcrumbs.map((crumb, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: crumb.name,
          item: buildCanonicalUrl(crumb.url),
        })),
      },
    ],
  };
}

export function buildHubItemListJsonLd(opts: {
  name: string;
  url: string;
  breadcrumbs: Array<{ name: string; url: string }>;
  items: Array<{ name: string; url: string; description: string }>;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: opts.name,
        url: buildCanonicalUrl(opts.url),
      },
      {
        '@type': 'ItemList',
        name: opts.name,
        numberOfItems: opts.items.length,
        itemListElement: opts.items.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          description: item.description,
          url: buildCanonicalUrl(item.url),
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: opts.breadcrumbs.map((crumb, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: crumb.name,
          item: buildCanonicalUrl(crumb.url),
        })),
      },
    ],
  };
}
