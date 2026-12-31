import { PDFDocument, StandardFonts, rgb } from '@allmytools/pdf-shared-engine';

export type SheetSizeId = 'A4' | 'Letter';
export type NupLayout = 2 | 4 | 6 | 9;
export type BatesCorner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'bottom-center';

function sheetDimensions(size: SheetSizeId, landscape: boolean): [number, number] {
  const [w, h]: [number, number] = size === 'Letter' ? [612, 792] : [595.28, 841.89];
  return landscape ? [h, w] : [w, h];
}

/** Places 2, 4, 6, or 9 PDF pages per sheet cleanly with vector fidelity (zero rasterization). */
export async function imposePdfNup(
  pdfBytes: Uint8Array,
  opts: {
    pagesPerSheet: NupLayout;
    sheetSize?: SheetSizeId;
    landscape?: boolean;
    marginPt?: number;
    gapPt?: number;
    drawBorders?: boolean;
    password?: string;
  }
): Promise<{ bytes: Uint8Array; inputPages: number; outputSheets: number }> {
  const src = await PDFDocument.load(pdfBytes, { password: opts.password, ignoreEncryption: false });
  const srcCount = src.getPageCount();
  const out = await PDFDocument.create();

  const cols = opts.pagesPerSheet === 2 ? 2 : opts.pagesPerSheet === 4 ? 2 : opts.pagesPerSheet === 6 ? 3 : 3;
  const rows = opts.pagesPerSheet === 2 ? 1 : opts.pagesPerSheet === 4 ? 2 : opts.pagesPerSheet === 6 ? 2 : 3;
  const landscape = opts.landscape ?? (opts.pagesPerSheet === 2 || opts.pagesPerSheet === 6);
  const [sheetW, sheetH] = sheetDimensions(opts.sheetSize || 'A4', landscape);
  const margin = opts.marginPt ?? 24;
  const gap = opts.gapPt ?? 12;

  const cellW = (sheetW - margin * 2 - gap * (cols - 1)) / cols;
  const cellH = (sheetH - margin * 2 - gap * (rows - 1)) / rows;

  const embedded = await out.embedPdf(src, src.getPageIndices());

  for (let start = 0; start < srcCount; start += opts.pagesPerSheet) {
    const sheet = out.addPage([sheetW, sheetH]);
    for (let slot = 0; slot < opts.pagesPerSheet; slot++) {
      const idx = start + slot;
      if (idx >= srcCount) break;
      const ep = embedded[idx];
      const col = slot % cols;
      const row = Math.floor(slot / cols);

      const scale = Math.min(cellW / Math.max(1, ep.width), cellH / Math.max(1, ep.height));
      const drawW = ep.width * scale;
      const drawH = ep.height * scale;

      const cellX = margin + col * (cellW + gap);
      const cellY = sheetH - margin - (row + 1) * cellH - row * gap;

      const dx = cellX + (cellW - drawW) / 2;
      const dy = cellY + (cellH - drawH) / 2;

      sheet.drawPage(ep, { x: dx, y: dy, width: drawW, height: drawH });
      if (opts.drawBorders) {
        sheet.drawRectangle({
          x: dx,
          y: dy,
          width: drawW,
          height: drawH,
          borderColor: rgb(0.75, 0.75, 0.73),
          borderWidth: 0.6,
        });
      }
    }
  }

  return {
    bytes: await out.save({ useObjectStreams: true }),
    inputPages: srcCount,
    outputSheets: out.getPageCount(),
  };
}

/**
 * Saddle-Stitch Booklet Imposition: pads page count to multiple of 4 and orders spreads
 * [N, 1], [2, N-1], [N-2, 3], [4, N-3] for duplex double-sided center-fold printing.
 */
export async function imposePdfBooklet(
  pdfBytes: Uint8Array,
  opts?: { sheetSize?: SheetSizeId; drawFoldLine?: boolean; password?: string }
): Promise<{ bytes: Uint8Array; inputPages: number; outputSheets: number }> {
  const src = await PDFDocument.load(pdfBytes, { password: opts?.password, ignoreEncryption: false });
  const srcCount = src.getPageCount();
  const padded = Math.ceil(srcCount / 4) * 4;
  const out = await PDFDocument.create();
  const [sheetW, sheetH] = sheetDimensions(opts?.sheetSize || 'A4', true);
  const embedded = await out.embedPdf(src, src.getPageIndices());

  const halfW = sheetW / 2;
  const margin = 16;
  const cellW = halfW - margin * 1.5;
  const cellH = sheetH - margin * 2;

  const drawSlot = (sheet: ReturnType<PDFDocument['addPage']>, pageIdx: number, isRight: boolean) => {
    if (pageIdx < 0 || pageIdx >= srcCount) return;
    const ep = embedded[pageIdx];
    const scale = Math.min(cellW / Math.max(1, ep.width), cellH / Math.max(1, ep.height));
    const drawW = ep.width * scale;
    const drawH = ep.height * scale;
    const boxX = isRight ? halfW + margin * 0.5 : margin;
    sheet.drawPage(ep, {
      x: boxX + (cellW - drawW) / 2,
      y: margin + (cellH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  };

  for (let i = 0; i < padded / 2; i++) {
    const sheet = out.addPage([sheetW, sheetH]);
    const isFront = i % 2 === 0;
    const leftIdx = isFront ? padded - 1 - i : i;
    const rightIdx = isFront ? i : padded - 1 - i;
    drawSlot(sheet, leftIdx, false);
    drawSlot(sheet, rightIdx, true);

    if (opts?.drawFoldLine) {
      sheet.drawLine({
        start: { x: halfW, y: 12 },
        end: { x: halfW, y: sheetH - 12 },
        color: rgb(0.75, 0.75, 0.73),
        thickness: 0.5,
        dashArray: [4, 4],
      });
    }
  }

  return {
    bytes: await out.save({ useObjectStreams: true }),
    inputPages: srcCount,
    outputSheets: out.getPageCount(),
  };
}

/** Stamps sequential Legal Bates Numbers (e.g., EXHIBIT-0001..EXHIBIT-0120) onto every PDF page. */
export async function applyBatesNumbering(
  pdfBytes: Uint8Array,
  opts: {
    prefix?: string;
    suffix?: string;
    startNumber?: number;
    digits?: number;
    fontSize?: number;
    corner?: BatesCorner;
    password?: string;
  }
): Promise<{ bytes: Uint8Array; pageCount: number; firstLabel: string; lastLabel: string }> {
  const doc = await PDFDocument.load(pdfBytes, { password: opts.password, ignoreEncryption: false });
  const font = await doc.embedFont(StandardFonts.CourierBold);
  const pages = doc.getPages();
  const prefix = opts.prefix ?? 'EXHIBIT-';
  const suffix = opts.suffix ?? '';
  const start = Math.max(0, Math.floor(opts.startNumber ?? 1));
  const digits = Math.max(2, Math.min(8, Math.floor(opts.digits ?? 4)));
  const size = Math.max(7, Math.min(20, opts.fontSize ?? 10));
  const corner = opts.corner ?? 'bottom-right';
  const margin = 24;

  const formatLabel = (num: number) => `${prefix}${String(num).padStart(digits, '0')}${suffix}`;

  pages.forEach((page, i) => {
    const label = formatLabel(start + i);
    const { width, height } = page.getSize();
    const textW = font.widthOfTextAtSize(label, size);
    const x =
      corner.endsWith('left')
        ? margin
        : corner.endsWith('center')
          ? (width - textW) / 2
          : width - margin - textW;
    const y = corner.startsWith('top') ? height - margin - size : margin;

    // Clean opaque white backing box for crisp readability over dense legal scans
    page.drawRectangle({
      x: x - 4,
      y: y - 3,
      width: textW + 8,
      height: size + 6,
      color: rgb(1, 1, 1),
      opacity: 0.9,
    });
    page.drawText(label, { x, y, size, font, color: rgb(0.08, 0.08, 0.08) });
  });

  return {
    bytes: await doc.save({ useObjectStreams: true }),
    pageCount: pages.length,
    firstLabel: formatLabel(start),
    lastLabel: formatLabel(start + Math.max(0, pages.length - 1)),
  };
}
