import type { APIRoute } from 'astro';
import {
  LOCALIZED_SLUGS,
  TOOL_REGISTRY,
  buildCanonicalUrl,
  getActiveCategoryHubs,
  getLocalizedHubPath,
  getLocalizedToolPath,
  type LocaleCode,
} from '@allmytools/core-shell';

export const GET: APIRoute = () => {
  const lastmod = new Date().toISOString().split('T')[0];
  const urls: string[] = [];
  const activeHubs = getActiveCategoryHubs();
  for (const lang of Object.keys(LOCALIZED_SLUGS) as Array<Exclude<LocaleCode, 'en'>>) {
    urls.push(buildCanonicalUrl(`/${lang}`));
    for (const hub of activeHubs) {
      urls.push(buildCanonicalUrl(getLocalizedHubPath(hub.slug, lang)));
    }
    for (const tool of TOOL_REGISTRY) {
      urls.push(buildCanonicalUrl(getLocalizedToolPath(tool.slug, lang)));
    }
  }
  const body = urls.map((u) => `  <url><loc>${u}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
