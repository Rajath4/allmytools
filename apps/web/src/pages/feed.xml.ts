import type { APIRoute } from 'astro';
import {
  ALTERNATIVE_PAGES,
  SITE_NAME,
  SITE_URL,
  TECHNICAL_GUIDES,
  buildCanonicalUrl,
} from '@allmytools/core-shell';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export const GET: APIRoute = () => {
  const now = new Date().toUTCString();
  const guideItems = TECHNICAL_GUIDES.map((g) => {
    const url = buildCanonicalUrl(`/guides/${g.slug}`);
    const pubDate = new Date(`${g.dateModified}T00:00:00Z`).toUTCString();
    return `    <item>
      <title>${esc(g.h1)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${esc(g.category)}</category>
      <description>${esc(g.metaDescription)}</description>
    </item>`;
  });

  const altItems = ALTERNATIVE_PAGES.map((a) => {
    const url = buildCanonicalUrl(`/${a.slug}`);
    return `    <item>
      <title>${esc(a.h1)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${now}</pubDate>
      <category>comparison</category>
      <description>${esc(a.metaDescription)}</description>
    </item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE_NAME} — Technical Guides &amp; Benchmarks</title>
    <link>${SITE_URL}/</link>
    <description>Local-first browser engineering guides, specification references, and zero-upload benchmarks for AI image and PDF workflows.</description>
    <language>en-us</language>
    <lastBuildDate>${now}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
${[...guideItems, ...altItems].join('\n')}
  </channel>
</rss>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
