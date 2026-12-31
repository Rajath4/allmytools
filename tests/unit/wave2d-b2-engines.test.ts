import { describe, expect, it } from 'vitest';
import {
  exportDataset,
  parseStructuredData,
  profileDataset,
  runLocalSqlQuery,
} from '@allmytools/data-explorer/engine';
import { buildZipArchive, inspectArchiveBytes } from '@allmytools/archive-studio/engine';
import {
  buildVcardQrPayload,
  buildWifiQrPayload,
  encodeQrMatrix,
  renderQrSvg,
} from '@allmytools/qr-barcode-studio/encoder';
import {
  MARKDOWN_TEMPLATES,
  parseMarkdownBlocks,
  renderMarkdownToHtmlFragment,
  renderMarkdownToVectorPdf,
} from '@allmytools/markdown-to-pdf/engine';
import {
  buildSampleEpubBytes,
  exportEpubToMarkdown,
  parseEpubBytes,
  renderEpubToVectorPdf,
} from '@allmytools/epub-ebook-converter/engine';
import { PDFDocument } from '@allmytools/pdf-shared-engine';

describe('Wave 2D Batch 2 Engines (Data, Archives, QR, Markdown PDF, EPUB PDF)', () => {
  it('parses RFC-4180 CSV, profiles numeric columns, runs local SQL, and exports JSON/MD/SQL', () => {
    const csv = `name,dept,salary\n"Ada, L.",Engineering,180000\nGrace,Security,210000\nLinus,Engineering,195000`;
    const ds = parseStructuredData(csv);
    expect(ds.sourceFormat).toBe('csv');
    expect(ds.columns).toEqual(['name', 'dept', 'salary']);
    expect(ds.rows[0].name).toBe('Ada, L.');

    const profiles = profileDataset(ds);
    const sal = profiles.find((p) => p.name === 'salary')!;
    expect(sal.inferredType).toBe('number');
    expect(sal.minNum).toBe(180000);
    expect(sal.maxNum).toBe(210000);

    const queried = runLocalSqlQuery(ds, 'SELECT name, salary FROM data WHERE salary >= 195000 ORDER BY salary DESC');
    expect(queried.columns).toEqual(['name', 'salary']);
    expect(queried.rows.map((r) => r.name)).toEqual(['Grace', 'Linus']);

    const jsonOut = JSON.parse(exportDataset(queried, 'json'));
    expect(jsonOut).toHaveLength(2);
    expect(exportDataset(queried, 'markdown')).toContain('| Grace | 210000 |');
    expect(exportDataset(queried, 'sql')).toContain('INSERT INTO data');
  });

  it('builds and inspects ZIP archives cleanly via fflate while ignoring __MACOSX entries', () => {
    const enc = (s: string) => new TextEncoder().encode(s);
    const zipBytes = buildZipArchive([
      { path: 'notes.txt', bytes: enc('hello local zip') },
      { path: 'nested/data.json', bytes: enc('{"ok":true}') },
      { path: '__MACOSX/._notes.txt', bytes: enc('junk') },
    ]);
    expect(zipBytes[0]).toBe(0x50); // 'P'
    expect(zipBytes[1]).toBe(0x4b); // 'K'

    const entries = inspectArchiveBytes('bundle.zip', zipBytes);
    expect(entries.map((e) => e.path)).toEqual(['nested/data.json', 'notes.txt']);
    expect(entries[1].isText).toBe(true);
    expect(new TextDecoder().decode(entries[1].bytes)).toBe('hello local zip');
  });

  it('encodes ISO/IEC 18004 QR matrices with finder patterns, Reed-Solomon EC, Wi-Fi & vCard payloads, and clean SVG', () => {
    const wifi = buildWifiQrPayload('Cafe;Guest', 'pass:123', 'WPA');
    expect(wifi).toBe('WIFI:T:WPA;S:Cafe\\;Guest;P:pass\\:123;H:false;;');

    const vcard = buildVcardQrPayload({ name: 'Alex Rivera', org: 'allmytools.app', phone: '+14155550148', email: 'a@b.co' });
    expect(vcard).toContain('BEGIN:VCARD');
    expect(vcard).toContain('END:VCARD');

    const qr = encodeQrMatrix('https://allmytools.app', 'M');
    expect(qr.version).toBeGreaterThanOrEqual(1);
    expect(qr.size).toBe(17 + qr.version * 4);
    expect(qr.modules.length).toBe(qr.size * qr.size);
    // Top-left 7x7 finder outer ring corner checks
    expect(qr.modules[0]).toBe(1);
    expect(qr.modules[6]).toBe(1);
    expect(qr.modules[1 * qr.size + 1]).toBe(0);
    expect(qr.modules[3 * qr.size + 3]).toBe(1);

    const svg = renderQrSvg(qr, { fgColor: '#111110', bgColor: '#ffffff', quietZone: 4, rounded: true });
    expect(svg).toContain('<svg ');
    expect(svg).toContain('viewBox="0 0 ');
  });

  it('parses Markdown templates (Spec, ATS Resume, Invoice) and publishes multi-page selectable vector PDFs', async () => {
    const blocks = parseMarkdownBlocks(MARKDOWN_TEMPLATES.spec.content);
    expect(blocks.some((b) => b.type === 'h1')).toBe(true);
    expect(blocks.some((b) => b.type === 'table')).toBe(true);
    expect(blocks.some((b) => b.type === 'code')).toBe(true);

    const html = renderMarkdownToHtmlFragment(MARKDOWN_TEMPLATES.invoice.content);
    expect(html).toContain('<table>');
    expect(html).toContain('INVOICE #INV-2026-042');

    const { pdfBytes, pageCount } = await renderMarkdownToVectorPdf(MARKDOWN_TEMPLATES.resume.content, {
      pageSize: 'letter',
      marginPt: 48,
      baseFontSize: 10.5,
      includePageNumbers: false,
      docTitle: 'ATS Resume',
    });
    expect(pageCount).toBeGreaterThanOrEqual(1);
    const loaded = await PDFDocument.load(pdfBytes);
    expect(loaded.getPageCount()).toBe(pageCount);
  });

  it('parses OPF EPUB e-book spine, exports Markdown, and typesets cover + chapter vector PDF', async () => {
    const epubBytes = buildSampleEpubBytes();
    const book = parseEpubBytes(epubBytes, 'sample.epub');
    expect(book.title).toBe('Local-First Engineering Handbook');
    expect(book.author).toBe('allmytools.app Press');
    expect(book.chapters).toHaveLength(3);
    expect(book.totalWords).toBeGreaterThan(80);

    const md = exportEpubToMarkdown(book);
    expect(md).toContain('# Local-First Engineering Handbook');
    expect(md).toContain('## Chapter 2: Clean Print Pagination');

    const { pdfBytes, pageCount } = await renderEpubToVectorPdf(book, {
      pageSize: 'ebook',
      fontSize: 11,
      marginPt: 42,
    });
    expect(pageCount).toBeGreaterThanOrEqual(4); // cover + 3 chapters
    const loaded = await PDFDocument.load(pdfBytes);
    expect(loaded.getPageCount()).toBe(pageCount);
  });
});
