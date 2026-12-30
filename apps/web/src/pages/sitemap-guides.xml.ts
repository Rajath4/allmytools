import type { APIRoute } from 'astro';
import { ALTERNATIVE_PAGES, TECHNICAL_GUIDES, buildCanonicalUrl } from '@allmytools/core-shell';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function entry(urlPath: string, lastmod: string, imgPath: string, imgTitle: string): string {
  return `  <url><loc>${buildCanonicalUrl(urlPath)}</loc><lastmod>${lastmod}</lastmod><image:image><image:loc>${buildCanonicalUrl(imgPath)}</image:loc><image:title>${esc(imgTitle)}</image:title></image:image></url>`;
}

export const GET: APIRoute = () => {
  const today = new Date().toISOString().split('T')[0];
  const entries = [
    entry('/languages', today, '/og-card.jpg', 'allmytools.app 56 Supported Languages Directory'),
    entry('/alternatives', today, '/og-card.jpg', 'Local-First Alternatives to Cloud File Tools'),
    ...ALTERNATIVE_PAGES.map((a) => entry(`/${a.slug}`, today, a.ogImage, a.h1)),
    entry('/guides', today, '/og-card.jpg', 'allmytools.app Technical and Format Guides'),
    ...TECHNICAL_GUIDES.map((g) => entry(`/guides/${g.slug}`, g.dateModified, g.ogImage, g.h1)),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join('\n')}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
