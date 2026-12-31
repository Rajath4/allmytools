import { unzipSync, zipSync } from 'fflate';

export interface EpubChapter {
  id: string;
  href: string;
  title: string;
  paragraphs: string[];
  wordCount: number;
}

export interface ParsedEpubBook {
  title: string;
  author: string;
  language: string;
  chapters: EpubChapter[];
  totalWords: number;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;|&#8212;/gi, '—')
    .replace(/&ndash;|&#8211;/gi, '–')
    .replace(/&rsquo;|&#8217;/gi, "'")
    .replace(/&lsquo;|&#8216;/gi, "'")
    .replace(/&rdquo;|&#8221;/gi, '"')
    .replace(/&ldquo;|&#8220;/gi, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function extractTagValue(xml: string, tagName: string): string | null {
  const re = new RegExp(`<(?:[a-z0-9]+:)?${tagName}[^>]*>([\\s\\S]*?)<\\/(?:[a-z0-9]+:)?${tagName}>`, 'i');
  const m = xml.match(re);
  return m ? decodeXmlEntities(m[1].replace(/<[^>]+>/g, '').trim()) : null;
}

function resolveRelativePath(baseDir: string, href: string): string {
  const cleanHref = decodeURIComponent(href.split('#')[0]).replace(/^\/+/, '');
  if (!baseDir) return cleanHref;
  const parts = `${baseDir}/${cleanHref}`.split('/');
  const out: string[] = [];
  for (const p of parts) {
    if (!p || p === '.') continue;
    if (p === '..') out.pop();
    else out.push(p);
  }
  return out.join('/');
}

function parseXhtmlChapter(xhtml: string, fallbackTitle: string): { title: string; paragraphs: string[] } {
  const bodyMatch = xhtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const body = bodyMatch ? bodyMatch[1] : xhtml;
  const cleaned = body
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');

  const headingMatch = cleaned.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
  const title = headingMatch
    ? decodeXmlEntities(headingMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    : extractTagValue(xhtml, 'title') || fallbackTitle;

  const blocks = cleaned
    .replace(/<\/(p|div|h[1-6]|li|blockquote|br)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .split('\n')
    .map((line) => decodeXmlEntities(line).replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0);

  return { title: title || fallbackTitle, paragraphs: blocks };
}

export function parseEpubBytes(rawBytes: Uint8Array, fallbackName = 'Untitled E-Book'): ParsedEpubBook {
  const files = unzipSync(rawBytes);
  const decoder = new TextDecoder('utf-8');
  const readText = (path: string): string | null => {
    const entry =
      files[path] ||
      Object.entries(files).find(([k]) => k.toLowerCase() === path.toLowerCase())?.[1];
    return entry ? decoder.decode(entry) : null;
  };

  let opfPath = '';
  const containerXml = readText('META-INF/container.xml');
  if (containerXml) {
    const rootMatch = containerXml.match(/full-path=["']([^"']+)["']/i);
    if (rootMatch) opfPath = rootMatch[1];
  }
  if (!opfPath) {
    opfPath = Object.keys(files).find((k) => k.toLowerCase().endsWith('.opf')) || '';
  }

  let title = fallbackName.replace(/\.epub$/i, '');
  let author = 'Unknown Author';
  let language = 'en';
  const chapterPaths: Array<{ id: string; path: string }> = [];

  if (opfPath) {
    const opfXml = readText(opfPath) || '';
    const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';
    title = extractTagValue(opfXml, 'title') || title;
    author = extractTagValue(opfXml, 'creator') || author;
    language = extractTagValue(opfXml, 'language') || language;

    const manifestMap = new Map<string, { href: string; mediaType: string }>();
    const itemRe = /<item\s+([^>]+?)\/?>/gi;
    let m: RegExpExecArray | null;
    while ((m = itemRe.exec(opfXml))) {
      const attrs = m[1];
      const id = attrs.match(/\bid=["']([^"']+)["']/i)?.[1];
      const href = attrs.match(/\bhref=["']([^"']+)["']/i)?.[1];
      const mediaType = attrs.match(/\bmedia-type=["']([^"']+)["']/i)?.[1] || '';
      if (id && href) manifestMap.set(id, { href, mediaType });
    }

    const spineRe = /<itemref\s+[^>]*idref=["']([^"']+)["'][^>]*\/?>/gi;
    while ((m = spineRe.exec(opfXml))) {
      const item = manifestMap.get(m[1]);
      if (item && (/html|xml/i.test(item.mediaType) || /\.(x?html?|xml)$/i.test(item.href))) {
        chapterPaths.push({ id: m[1], path: resolveRelativePath(opfDir, item.href) });
      }
    }
  }

  // Fallback: scan all xhtml/html files in archive order
  if (!chapterPaths.length) {
    const htmlKeys = Object.keys(files)
      .filter((k) => /\.(x?html?)$/i.test(k) && !k.startsWith('__MACOSX/'))
      .sort();
    htmlKeys.forEach((p, idx) => chapterPaths.push({ id: `ch-${idx + 1}`, path: p }));
  }

  const chapters: EpubChapter[] = [];
  chapterPaths.forEach((cp, idx) => {
    const xhtml = readText(cp.path);
    if (!xhtml) return;
    const parsed = parseXhtmlChapter(xhtml, `Chapter ${idx + 1}`);
    if (!parsed.paragraphs.length) return;
    const wordCount = parsed.paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
    chapters.push({
      id: cp.id,
      href: cp.path,
      title: parsed.title,
      paragraphs: parsed.paragraphs,
      wordCount,
    });
  });

  if (!chapters.length) {
    throw new Error('No readable chapters found inside this EPUB archive (ensure it is DRM-free).');
  }

  return {
    title,
    author,
    language,
    chapters,
    totalWords: chapters.reduce((sum, c) => sum + c.wordCount, 0),
  };
}

export function buildSampleEpubBytes(): Uint8Array {
  const enc = (s: string) => new TextEncoder().encode(s);
  const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;

  const contentOpf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>Local-First Engineering Handbook</dc:title>
    <dc:creator>allmytools.app Press</dc:creator>
    <dc:language>en</dc:language>
  </metadata>
  <manifest>
    <item id="ch1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
    <item id="ch2" href="chapter2.xhtml" media-type="application/xhtml+xml"/>
    <item id="ch3" href="chapter3.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="ch1"/>
    <itemref idref="ch2"/>
    <itemref idref="ch3"/>
  </spine>
</package>`;

  const ch1 = `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Chapter 1: Why Local Compute Wins</title></head><body>
<h1>Chapter 1: Why Local Compute Wins</h1>
<p>Modern laptops and smartphones carry gigabytes of unified memory, SIMD vector instructions, and programmable GPUs capable of running production typography, imaging, and document engines instantly.</p>
<p>By executing e-book conversions strictly inside browser memory, readers protect private manuscripts, research drafts, and personal libraries with zero cloud uploads.</p>
</body></html>`;

  const ch2 = `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Chapter 2: Clean Print Pagination</title></head><body>
<h1>Chapter 2: Clean Print Pagination</h1>
<p>EPUB files store reflowable XHTML chapters inside a standard ZIP container guided by META-INF/container.xml and an OPF reading spine.</p>
<p>Converting that spine into a clean vector PDF enables consistent reading on e-ink tablets, reliable annotation, and print-ready study handouts without font corruption.</p>
</body></html>`;

  const ch3 = `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Chapter 3: Portable Formats</title></head><body>
<h1>Chapter 3: Portable Formats</h1>
<p>Exporting DRM-free e-books to Markdown or Plain Text also makes personal notes searchable in Obsidian, Notion, or offline full-text archives.</p>
</body></html>`;

  return zipSync(
    {
      mimetype: enc('application/epub+zip'),
      'META-INF/container.xml': enc(containerXml),
      'OEBPS/content.opf': enc(contentOpf),
      'OEBPS/chapter1.xhtml': enc(ch1),
      'OEBPS/chapter2.xhtml': enc(ch2),
      'OEBPS/chapter3.xhtml': enc(ch3),
    },
    { level: 6 }
  );
}

export function exportEpubToMarkdown(book: ParsedEpubBook): string {
  const parts: string[] = [`# ${book.title}`, `*By ${book.author}*`, ''];
  for (const ch of book.chapters) {
    parts.push(`## ${ch.title}`, '');
    for (const p of ch.paragraphs) {
      if (p === ch.title) continue;
      parts.push(p, '');
    }
  }
  return parts.join('\n').trim() + '\n';
}

function sanitizeWinAnsi(raw: string): string {
  return raw
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, ' ');
}

function wrapLines(
  text: string,
  maxW: number,
  size: number,
  measure: (s: string, sz: number) => number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const out: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${line} ${words[i]}`;
    if (measure(next, size) <= maxW) line = next;
    else {
      out.push(line);
      line = words[i];
    }
  }
  out.push(line);
  return out;
}

export async function renderEpubToVectorPdf(
  book: ParsedEpubBook,
  options: { pageSize: 'a4' | 'letter' | 'ebook'; fontSize: number; marginPt: number }
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const { PDFDocument, StandardFonts, rgb } = await import('@allmytools/pdf-shared-engine');
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(sanitizeWinAnsi(book.title));
  pdfDoc.setAuthor(sanitizeWinAnsi(book.author));

  const fontSerif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontSans = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const dims: [number, number] =
    options.pageSize === 'letter'
      ? [612, 792]
      : options.pageSize === 'ebook'
        ? [432, 648] // 6×9" classic trade paperback / e-ink reader
        : [595.28, 841.89];
  const [pageW, pageH] = dims;
  const margin = Math.max(32, Math.min(72, options.marginPt));
  const contentW = pageW - margin * 2;
  const ink = rgb(0.08, 0.08, 0.08);
  const muted = rgb(0.38, 0.38, 0.36);

  // Title / Cover Page
  const cover = pdfDoc.addPage([pageW, pageH]);
  const titleLines = wrapLines(sanitizeWinAnsi(book.title), contentW, 24, (s, sz) =>
    fontBold.widthOfTextAtSize(s, sz)
  );
  let cy = pageH * 0.64;
  for (const tl of titleLines) {
    const w = fontBold.widthOfTextAtSize(tl, 24);
    cover.drawText(tl, { x: (pageW - w) / 2, y: cy, size: 24, font: fontBold, color: ink });
    cy -= 30;
  }
  const authorClean = sanitizeWinAnsi(book.author);
  const aw = fontSerif.widthOfTextAtSize(authorClean, 13);
  cover.drawText(authorClean, { x: (pageW - aw) / 2, y: cy - 16, size: 13, font: fontSerif, color: muted });

  const metaLine = `${book.chapters.length} chapters · ${book.totalWords.toLocaleString()} words`;
  const mw = fontSans.widthOfTextAtSize(metaLine, 9);
  cover.drawText(metaLine, { x: (pageW - mw) / 2, y: margin + 12, size: 9, font: fontSans, color: muted });

  // Chapters
  const baseSize = Math.max(9.5, Math.min(14, options.fontSize));
  const lh = baseSize * 1.52;

  for (const ch of book.chapters) {
    let page = pdfDoc.addPage([pageW, pageH]);
    let y = pageH - margin;

    const headLines = wrapLines(sanitizeWinAnsi(ch.title), contentW, baseSize + 6, (s, sz) =>
      fontBold.widthOfTextAtSize(s, sz)
    );
    for (const hl of headLines) {
      page.drawText(hl, { x: margin, y: y - (baseSize + 6), size: baseSize + 6, font: fontBold, color: ink });
      y -= baseSize + 11;
    }
    y -= 10;

    for (const para of ch.paragraphs) {
      if (para === ch.title) continue;
      const lines = wrapLines(sanitizeWinAnsi(para), contentW, baseSize, (s, sz) =>
        fontSerif.widthOfTextAtSize(s, sz)
      );
      for (const l of lines) {
        if (y - lh < margin + 18) {
          page = pdfDoc.addPage([pageW, pageH]);
          y = pageH - margin;
        }
        page.drawText(l, { x: margin, y: y - baseSize, size: baseSize, font: fontSerif, color: ink });
        y -= lh;
      }
      y -= baseSize * 0.65;
    }
  }

  // Page numbers (skip cover)
  const pages = pdfDoc.getPages();
  pages.forEach((p, idx) => {
    if (idx === 0) return;
    const label = String(idx);
    const lw = fontSans.widthOfTextAtSize(label, 8.5);
    p.drawText(label, { x: (pageW - lw) / 2, y: Math.max(16, margin * 0.45), size: 8.5, font: fontSans, color: muted });
  });

  const pdfBytes = await pdfDoc.save();
  return { pdfBytes, pageCount: pages.length };
}
