import type { APIRoute } from 'astro';
import { HUB_DEFINITIONS, TOOL_REGISTRY, TRUST_PAGES, buildCanonicalUrl, getHubForCategory } from '@allmytools/core-shell';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function imgTag(imgPath: string, title: string): string {
  return `<image:image><image:loc>${buildCanonicalUrl(imgPath)}</image:loc><image:title>${esc(title)}</image:title></image:image>`;
}

export const GET: APIRoute = () => {
  const lastmod = new Date().toISOString().split('T')[0];
  const entries = [
    ...HUB_DEFINITIONS.map((h) => {
      const img =
        h.id === 'image-tools'
          ? imgTag('/og-remove-bg.jpg', h.h1)
          : h.id === 'pdf-tools'
            ? imgTag('/og-pdf-tools.jpg', h.h1)
            : imgTag('/og-card.jpg', h.h1);
      return `  <url><loc>${buildCanonicalUrl(h.path)}</loc><lastmod>${lastmod}</lastmod>${img}</url>`;
    }),
    ...TOOL_REGISTRY.map((t) => {
      const ogImg = getHubForCategory(t.category).ogImage;
      const imgs =
        t.id === 'bg-remover'
          ? imgTag('/og-remove-bg.jpg', t.seo.h1) +
            imgTag('/samples/specimen-portrait-after.webp', 'AI Background Remover portrait cutout example') +
            imgTag('/samples/specimen-product-after.webp', 'AI Background Remover product cutout example')
          : imgTag(ogImg, t.seo.h1);
      return `  <url><loc>${buildCanonicalUrl(`/${t.slug}`)}</loc><lastmod>${lastmod}</lastmod>${imgs}</url>`;
    }),
    ...TRUST_PAGES.map(
      (tr) => `  <url><loc>${buildCanonicalUrl(tr.path)}</loc><lastmod>${lastmod}</lastmod>${imgTag('/og-card.jpg', tr.h1)}</url>`
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join('\n')}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
