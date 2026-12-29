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
        name: 'allmytools.app Phase 1 Local-First Tools',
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
