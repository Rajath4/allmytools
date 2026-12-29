import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  PDFDocument,
  PDFName,
  extractBookmarks,
  parsePageRanges,
  qpdfDecrypt,
  qpdfEncryptAes256,
  qpdfIsEncrypted,
  qpdfOptimizeAndLinearize,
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
    // Attach synthetic XMP stream to prove removal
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

    // Reorder: put pages [5, 0, 2] into a new merged doc (dropping 1, 3, 4)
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

  it('encrypts with AES-256 R=6, detects encryption, decrypts roundtrip, and rejects wrong passwords', async () => {
    expect(await qpdfIsEncrypted(sampleBytes)).toBe(false);
    expect(await qpdfIsEncrypted(lockedBytes)).toBe(true);

    const encrypted = await qpdfEncryptAes256(sampleBytes, {
      userPassword: 'EnterpriseSecret!2026',
      permissions: { allowPrint: true, allowCopy: false, allowModify: false, allowAnnotate: false },
    });
    expect(await qpdfIsEncrypted(encrypted)).toBe(true);

    await expect(qpdfDecrypt(encrypted, 'wrong-password')).rejects.toThrow(/WRONG_PASSWORD/);

    const decrypted = await qpdfDecrypt(encrypted, 'EnterpriseSecret!2026');
    expect(await qpdfIsEncrypted(decrypted)).toBe(false);
    const reloaded = await PDFDocument.load(decrypted, { updateMetadata: false });
    expect(reloaded.getPageCount()).toBe(6);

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

  it('parses custom page ranges and throws on out-of-bounds syntax', () => {
    expect(parsePageRanges('1-3, 5, 8-end', 10)).toEqual([[0, 1, 2], [4], [7, 8, 9]]);
    expect(() => parsePageRanges('1-15', 10)).toThrow(/Invalid range/);
    expect(() => parsePageRanges('abc', 10)).toThrow(/Unrecognized range/);
  });
});
