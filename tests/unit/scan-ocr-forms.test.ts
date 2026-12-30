import { describe, expect, it } from 'vitest';
import { PDFDocument, StandardFonts, inspectPdfDocument } from '@allmytools/pdf-shared-engine';
import { extractWordsFromBlocks, mapOcrWordToPdf } from '@allmytools/ocr-pdf/engine';
import {
  addPdfFormFields,
  ensureUniqueFieldName,
  fillPdfForm,
  pctBoxToPdfRect,
} from '@allmytools/pdf-forms/engine';
import { applyScanFilter, detectDocumentQuad } from '@allmytools/scan-to-pdf/engine';

describe('OCR, forms, and scan engine helpers', () => {
  it('extracts word boxes from Tesseract v6 nested blocks structure and filters low confidence', () => {
    const blocks = [
      {
        paragraphs: [
          {
            lines: [
              {
                baseline: { x0: 10, y0: 68, x1: 300, y1: 68, has_baseline: true },
                words: [
                  { text: 'Invoice', confidence: 94, bbox: { x0: 10, y0: 40, x1: 120, y1: 70 } },
                  { text: 'noise', confidence: 12, bbox: { x0: 125, y0: 40, x1: 150, y1: 70 } },
                  { text: '128.40', confidence: 88, bbox: { x0: 160, y0: 40, x1: 260, y1: 70 } },
                ],
              },
            ],
          },
        ],
      },
    ];
    const words = extractWordsFromBlocks(blocks, 30);
    expect(words).toHaveLength(2);
    expect(words[0].text).toBe('Invoice');
    expect(words[0].baselineY).toBe(68);
    expect(words[1].text).toBe('128.40');
    expect(words[1].lineIndex).toBe(0);
  });

  it('maps a Tesseract word box onto PDF user space including rotation & CropBox offsets', () => {
    const mapped = mapOcrWordToPdf(
      { text: 'Invoice', x0: 100, y0: 40, x1: 220, y1: 70, confidence: 90 },
      1000,
      1400,
      500,
      700
    );
    expect(mapped.text).toBe('Invoice');
    expect(mapped.x).toBeCloseTo(50, 5);
    expect(mapped.y).toBeCloseTo(665, 5);
    expect(mapped.widthPt).toBeCloseTo(60, 5);
    expect(mapped.size).toBeGreaterThan(10);

    const rot90 = mapOcrWordToPdf(
      { text: 'Sideways', x0: 100, y0: 200, x1: 300, y1: 240, confidence: 92 },
      1000,
      1000,
      600,
      800,
      { cropX: 10, cropY: 20, rotationDeg: 90 }
    );
    expect(rot90.rotationDeg).toBe(90);
    expect(rot90.x).toBeCloseTo(10 + 0.24 * 600, 3);
    expect(rot90.y).toBeCloseTo(20 + 0.1 * 800, 3);
  });

  it('converts a preview percentage box into PDF points and prevents field name collisions', () => {
    const rect = pctBoxToPdfRect({ xPct: 10, yPct: 20, wPct: 40, hPct: 5 }, 600, 800);
    expect(rect.x).toBeCloseTo(60, 5);
    expect(rect.width).toBeCloseTo(240, 5);
    expect(rect.height).toBeCloseTo(40, 5);
    expect(rect.y).toBeCloseTo(600, 5);

    expect(ensureUniqueFieldName('full_name', ['full_name', 'full_name_1'])).toBe('full_name_2');
  });

  it('adds, inspects widgets, fills (including OptionList & Radio), and flattens real AcroForms', async () => {
    const baseDoc = await PDFDocument.create();
    const page = baseDoc.addPage([595.28, 841.89]);
    const font = await baseDoc.embedFont(StandardFonts.Helvetica);
    page.drawText('Form Template', { x: 50, y: 780, size: 16, font });
    const baseBytes = new Uint8Array(await baseDoc.save());

    const withFields = await addPdfFormFields(baseBytes, [
      { name: 'applicant', kind: 'text', pageIndex: 0, x: 50, y: 700, width: 220, height: 24, required: true },
      { name: 'notes', kind: 'multiline', pageIndex: 0, x: 50, y: 600, width: 260, height: 70 },
      { name: 'agree', kind: 'checkbox', pageIndex: 0, x: 50, y: 560, width: 18, height: 18 },
      { name: 'role', kind: 'dropdown', pageIndex: 0, x: 50, y: 510, width: 180, height: 24, options: ['Dev', 'Ops'] },
      { name: 'tags', kind: 'list', pageIndex: 0, x: 50, y: 420, width: 180, height: 60, options: ['Alpha', 'Beta'] },
      { name: 'tier', kind: 'radio', pageIndex: 0, x: 50, y: 370, width: 160, height: 22, options: ['Basic', 'Pro'] },
    ]);

    const diag1 = await inspectPdfDocument(withFields);
    expect(diag1.formFields).toHaveLength(6);
    const applicant = diag1.formFields.find((f) => f.name === 'applicant')!;
    expect(applicant.required).toBe(true);
    expect(applicant.widgets).toHaveLength(1);
    expect(applicant.widgets![0].pageIndex).toBe(0);
    const tier = diag1.formFields.find((f) => f.name === 'tier')!;
    expect(tier.widgets).toHaveLength(2);
    // Verify radio buttons stayed inside the user-drawn 160pt horizontal box (not overflowing off-page)
    expect(tier.widgets![1].xPct).toBeLessThan(40);

    const filled = await fillPdfForm(
      withFields,
      {
        applicant: 'Ada Lovelace',
        notes: 'Line 1\nLine 2',
        agree: true,
        role: 'Ops',
        tags: 'Beta',
        tier: 'Pro',
      },
      false
    );
    const diagFilled = await inspectPdfDocument(filled);
    expect(diagFilled.formFields.find((f) => f.name === 'applicant')?.value).toBe('Ada Lovelace');
    expect(diagFilled.formFields.find((f) => f.name === 'agree')?.value).toBe(true);
    expect(diagFilled.formFields.find((f) => f.name === 'role')?.value).toBe('Ops');
    expect(diagFilled.formFields.find((f) => f.name === 'tags')?.value).toBe('Beta');
    expect(diagFilled.formFields.find((f) => f.name === 'tier')?.value).toBe('Pro');

    const flattened = await fillPdfForm(filled, { applicant: 'Ada Lovelace' }, true);
    const diagFlat = await inspectPdfDocument(flattened);
    expect(diagFlat.formFields).toHaveLength(0);
  });

  it('detects a high-contrast document quadrilateral and preserves color ink in Magic Color filter', () => {
    const width = 200;
    const height = 260;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const paper = x > 24 && x < 176 && y > 28 && y < 232;
        const v = paper ? 245 : 30;
        data[i] = data[i + 1] = data[i + 2] = v;
        data[i + 3] = 255;
      }
    }
    const quad = detectDocumentQuad({ data, width, height });
    expect(quad).not.toBeNull();
    expect(quad![1].x - quad![0].x).toBeGreaterThan(80);

    // Test Magic Color: warm shadowed paper turns pure white while blue ink stays distinctly blue
    const fw = 64;
    const fh = 64;
    const fdata = new Uint8ClampedArray(fw * fh * 4);
    for (let y = 0; y < fh; y++) {
      for (let x = 0; x < fw; x++) {
        const i = (y * fw + x) * 4;
        const isBlueInk = x >= 26 && x <= 38 && y >= 26 && y <= 38;
        fdata[i] = isBlueInk ? 30 : 210;
        fdata[i + 1] = isBlueInk ? 70 : 204;
        fdata[i + 2] = isBlueInk ? 210 : 192;
        fdata[i + 3] = 255;
      }
    }
    applyScanFilter({ data: fdata, width: fw, height: fh }, 'magic');
    // Background pixel normalized to crisp white
    const bgIdx = (4 * fw + 4) * 4;
    expect(fdata[bgIdx]).toBeGreaterThanOrEqual(248);
    expect(fdata[bgIdx + 1]).toBeGreaterThanOrEqual(248);
    expect(fdata[bgIdx + 2]).toBeGreaterThanOrEqual(248);
    // Blue ink preserved as blue (B >> R)
    const inkIdx = (32 * fw + 32) * 4;
    expect(fdata[inkIdx + 2] - fdata[inkIdx]).toBeGreaterThan(80);

    // Test Crisp B&W produces zero speckles on uniform blank paper
    const blank = new Uint8ClampedArray(fw * fh * 4).fill(238);
    for (let i = 3; i < blank.length; i += 4) blank[i] = 255;
    applyScanFilter({ data: blank, width: fw, height: fh }, 'bw');
    for (let i = 0; i < blank.length; i += 4) expect(blank[i]).toBe(255);
  });
});
