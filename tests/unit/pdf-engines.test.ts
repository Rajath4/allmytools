import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  PDFDocument,
  PDFName,
  applyPdfMetadata,
  computeTextDiff,
  convertMarkdownToSimpleHtml,
  convertPagesToMarkdown,
  convertPagesToPlainText,
  detectPiiMatches,
  extractBookmarks,
  extractEmbeddedImages,
  inspectPdfDocument,
  parsePageRanges,
  qpdfDecrypt,
  qpdfEncryptAes256,
  qpdfEncryptionInfo,
  qpdfIsEncrypted,
  qpdfOptimizeAndLinearize,
  qpdfUnlockOwnerOnly,
  remapBookmarks,
  scrubPdfMetadata,
  writeBookmarks,
} from '@allmytools/pdf-shared-engine';

const SAMPLES = path.resolve(__dirname, '../../apps/web/public/samples');

describe('PDF Shared Engine (Real PDFs & QPDF 12.4.4 WASM)', () => {
  const sampleBytes = new Uint8Array(fs.readFileSync(path.join(SAMPLES, 'sample-document.pdf')));
  const lockedBytes = new Uint8Array(fs.readFileSync(path.join(SAMPLES, 'sample-locked.pdf')));

  it('scrubs Info dictionary fields and Catalog /Metadata XMP stream cleanly', async () => {
    const doc = await PDFDocument.load(sampleBytes, { updateMetadata: false });
    const xmpStream = doc.context.stream('<x:xmpmeta>SecretAuthor</x:xmpmeta>', {
      Type: 'Metadata',
      Subtype: 'XML',
    });
    doc.catalog.set(PDFName.of('Metadata'), doc.context.register(xmpStream));
    expect(doc.catalog.has(PDFName.of('Metadata'))).toBe(true);
    expect(doc.getAuthor()).toBeTruthy();

    const res = scrubPdfMetadata(doc);
    expect(res.removedXmp).toBe(true);
    expect(res.removedFields).toBeGreaterThanOrEqual(3);
    expect(doc.catalog.has(PDFName.of('Metadata'))).toBe(false);

    const saved = await doc.save({ updateFieldAppearances: false });
    const reloaded = await PDFDocument.load(saved, { updateMetadata: false });
    expect(reloaded.getAuthor()).toBeUndefined();
    expect(reloaded.catalog.has(PDFName.of('Metadata'))).toBe(false);
  });

  it('extracts, remaps, and preserves all /Outlines bookmarks across copyPages() merge & reorder', async () => {
    const src = await PDFDocument.load(sampleBytes, { updateMetadata: false });
    const origBookmarks = extractBookmarks(src);
    expect(origBookmarks).toHaveLength(6);
    expect(origBookmarks[0].title).toContain('Executive Summary');

    const out = await PDFDocument.create();
    const order = [5, 0, 2];
    const map = new Map<number, number>();
    for (let i = 0; i < order.length; i++) {
      const [copied] = await out.copyPages(src, [order[i]]);
      out.addPage(copied);
      map.set(order[i], i);
    }

    const remapped = remapBookmarks(origBookmarks, (oldIdx) => map.get(oldIdx) ?? null);
    expect(remapped).toHaveLength(3);
    writeBookmarks(out, remapped);

    const reloaded = await PDFDocument.load(await out.save(), { updateMetadata: false });
    const finalBm = extractBookmarks(reloaded);
    expect(finalBm).toHaveLength(3);
    expect(finalBm.find((b) => b.title.includes('Executive Summary'))?.pageIndex).toBe(1);
    expect(finalBm.find((b) => b.title.includes('Verification Checklist'))?.pageIndex).toBe(0);
    expect(finalBm.find((b) => b.title.includes('WebGPU'))?.pageIndex).toBe(2);
  });

  it('encrypts with AES-256 R=6, detects encryption, unlocks owner-only locks, and rejects wrong passwords', async () => {
    expect(await qpdfIsEncrypted(sampleBytes)).toBe(false);
    expect(await qpdfIsEncrypted(lockedBytes)).toBe(true);

    const encrypted = await qpdfEncryptAes256(sampleBytes, {
      userPassword: 'EnterpriseSecret!2026',
      permissions: { allowPrint: true, allowCopy: false, allowModify: false, allowAnnotate: false },
    });
    const infoLocked = await qpdfEncryptionInfo(encrypted);
    expect(infoLocked.encrypted).toBe(true);
    expect(infoLocked.needsUserPassword).toBe(true);

    await expect(qpdfDecrypt(encrypted, 'wrong-password')).rejects.toThrow(/WRONG_PASSWORD/);

    const decrypted = await qpdfDecrypt(encrypted, 'EnterpriseSecret!2026');
    expect(await qpdfIsEncrypted(decrypted)).toBe(false);
    const reloaded = await PDFDocument.load(decrypted, { updateMetadata: false });
    expect(reloaded.getPageCount()).toBe(6);

    // Owner-only restriction (empty open password) -> 1-click unlock without password
    const ownerOnly = await qpdfEncryptAes256(sampleBytes, {
      userPassword: '',
      ownerPassword: 'OwnerOnlySecret!99',
      permissions: { allowPrint: false, allowCopy: false, allowModify: false, allowAnnotate: false },
    });
    const ownerInfo = await qpdfEncryptionInfo(ownerOnly);
    expect(ownerInfo.encrypted).toBe(true);
    expect(ownerInfo.needsUserPassword).toBe(false);
    const ownerUnlocked = await qpdfUnlockOwnerOnly(ownerOnly);
    expect(await qpdfIsEncrypted(ownerUnlocked)).toBe(false);

    // Also decrypt built-in sample-locked.pdf with password "demo"
    const unlockedSample = await qpdfDecrypt(lockedBytes, 'demo');
    const unlockedDoc = await PDFDocument.load(unlockedSample, { updateMetadata: false });
    expect(unlockedDoc.getPageCount()).toBe(6);
  });

  it('optimizes and linearizes PDF via QPDF 12.4.4 WASM', async () => {
    const opt = await qpdfOptimizeAndLinearize(sampleBytes, { linearize: true });
    expect(opt.byteLength).toBeGreaterThan(1000);
    const header = Buffer.from(opt.subarray(0, 1024)).toString('latin1');
    expect(header).toContain('/Linearized');
  });

  it('inspects PDF diagnostics, updates metadata, and extracts native embedded images', async () => {
    const diag = await inspectPdfDocument(sampleBytes);
    expect(diag.pageCount).toBe(6);
    expect(diag.bookmarksCount).toBe(6);
    expect(diag.images.count).toBeGreaterThanOrEqual(1);

    const extracted = await extractEmbeddedImages(sampleBytes);
    expect(extracted.length).toBeGreaterThanOrEqual(1);
    expect(extracted[0].bytes.byteLength).toBeGreaterThan(1000);

    const doc = await PDFDocument.load(sampleBytes, { updateMetadata: false });
    applyPdfMetadata(doc, { title: 'Audited Spec 2026', author: 'QA Suite', keywords: 'pdf, local, zero-upload' });
    const updated = new Uint8Array(await doc.save());
    const afterDiag = await inspectPdfDocument(updated);
    expect(afterDiag.metadata.title).toBe('Audited Spec 2026');
    expect(afterDiag.metadata.author).toBe('QA Suite');
  });

  it('reconstructs Markdown headings, pipe tables, HTML, PII boxes, and LCS line diffs cleanly', () => {
    const mockPages = [
      {
        pageNumber: 1,
        width: 600,
        height: 800,
        plainText: 'Quarterly Report\nContact alice@example.com or 415-555-0199\nItem Price\nWidget $20',
        lines: [
          {
            y: 740,
            x: 50,
            maxX: 250,
            fontSize: 22,
            text: 'Quarterly Report',
            items: [{ str: 'Quarterly Report', x: 50, y: 740, width: 200, height: 22, fontSize: 22, hasEOL: true }],
          },
          {
            y: 700,
            x: 50,
            maxX: 400,
            fontSize: 11,
            text: 'Contact alice@example.com or 415-555-0199 regarding SSN 123-45-6789.',
            items: [
              {
                str: 'Contact alice@example.com or 415-555-0199 regarding SSN 123-45-6789.',
                x: 50,
                y: 700,
                width: 350,
                height: 11,
                fontSize: 11,
                hasEOL: true,
              },
            ],
          },
          {
            y: 660,
            x: 50,
            maxX: 300,
            fontSize: 11,
            text: 'Item Price',
            items: [
              { str: 'Item', x: 50, y: 660, width: 30, height: 11, fontSize: 11, hasEOL: false },
              { str: 'Price', x: 240, y: 660, width: 35, height: 11, fontSize: 11, hasEOL: true },
            ],
          },
          {
            y: 642,
            x: 50,
            maxX: 300,
            fontSize: 11,
            text: 'Widget $20',
            items: [
              { str: 'Widget', x: 50, y: 642, width: 40, height: 11, fontSize: 11, hasEOL: false },
              { str: '$20', x: 240, y: 642, width: 25, height: 11, fontSize: 11, hasEOL: true },
            ],
          },
        ],
      },
    ];

    const md = convertPagesToMarkdown(mockPages);
    expect(md.markdown).toContain('# Quarterly Report');
    expect(md.markdown).toContain('| Item | Price |');
    expect(md.tablesCsv).toHaveLength(1);
    expect(md.tablesCsv[0]).toContain('"Widget","$20"');
    expect(md.wordCount).toBeGreaterThan(5);

    const txt = convertPagesToPlainText(mockPages);
    expect(txt).toContain('Quarterly Report');

    const html = convertMarkdownToSimpleHtml(md.markdown, 'Test');
    expect(html).toContain('<h1>Quarterly Report</h1>');
    expect(html).toContain('<table>');

    const pii = detectPiiMatches(mockPages, { categories: ['email', 'phone', 'ssn'] });
    expect(pii.map((m) => m.category).sort()).toEqual(['email', 'phone', 'ssn']);

    const diff = computeTextDiff(['Line A', 'Line B', 'Line C'], ['Line A', 'Line B2', 'Line C', 'Line D']);
    expect(diff.filter((d) => d.type === 'del').map((d) => d.text)).toEqual(['Line B']);
    expect(diff.filter((d) => d.type === 'add').map((d) => d.text)).toEqual(['Line B2', 'Line D']);
  });

  it('parses custom page ranges and throws on out-of-bounds syntax', () => {
    expect(parsePageRanges('1-3, 5, 8-end', 10)).toEqual([[0, 1, 2], [4], [7, 8, 9]]);
    expect(() => parsePageRanges('1-15', 10)).toThrow(/Invalid range/);
    expect(() => parsePageRanges('abc', 10)).toThrow(/Unrecognized range/);
  });
});
