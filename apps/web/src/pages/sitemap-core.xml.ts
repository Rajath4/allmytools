import type { APIRoute } from 'astro';
import { HUB_DEFINITIONS, TOOL_REGISTRY, TRUST_PAGES, buildCanonicalUrl } from '@allmytools/core-shell';

export const GET: APIRoute = () => {
  const lastmod = new Date().toISOString().split('T')[0];
  const urls = [
    ...HUB_DEFINITIONS.map((h) => buildCanonicalUrl(h.path)),
    ...TOOL_REGISTRY.map((t) => buildCanonicalUrl(`/${t.slug}`)),
    ...TRUST_PAGES.map((tr) => buildCanonicalUrl(tr.path)),
  ];
  const body = urls.map((u) => `  <url><loc>${u}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
