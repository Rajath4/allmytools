import type { APIRoute } from 'astro';
import { PRESET_DEFINITIONS, buildCanonicalUrl } from '@allmytools/core-shell';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export const GET: APIRoute = () => {
  const lastmod = new Date().toISOString().split('T')[0];
  const body = PRESET_DEFINITIONS.map((p) => {
    const imgPath = p.parentToolId === 'bg-remover' ? '/og-remove-bg.jpg' : '/og-pdf-tools.jpg';
    return `  <url><loc>${buildCanonicalUrl(`/${p.slug}`)}</loc><lastmod>${lastmod}</lastmod><image:image><image:loc>${buildCanonicalUrl(imgPath)}</image:loc><image:title>${esc(p.seo.h1)}</image:title></image:image></url>`;
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${body}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
