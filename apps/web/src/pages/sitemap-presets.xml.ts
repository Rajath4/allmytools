import type { APIRoute } from 'astro';
import { PRESET_DEFINITIONS, buildCanonicalUrl } from '@allmytools/core-shell';

export const GET: APIRoute = () => {
  const lastmod = new Date().toISOString().split('T')[0];
  const body = PRESET_DEFINITIONS.map(
    (p) => `  <url><loc>${buildCanonicalUrl(`/${p.slug}`)}</loc><lastmod>${lastmod}</lastmod></url>`
  ).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
