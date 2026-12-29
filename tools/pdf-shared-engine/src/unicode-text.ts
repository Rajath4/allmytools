import fontkit from '@pdf-lib/fontkit';
import type { PDFDocument, PDFPage, RGB } from '@cantoo/pdf-lib';
import { degrees, rgb } from '@cantoo/pdf-lib';

/** Returns true if text fits safely inside PDF Standard WinAnsi (Basic Latin + Windows-1252). */
export function isWinAnsiSafe(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code > 0x00ff) return false;
  }
  return true;
}

/**
 * Renders non-Latin Unicode text (Hindi/Devanagari, Japanese, Arabic, Emoji, etc.)
 * as a crisp high-DPI transparent PNG image via OffscreenCanvas/Canvas so ANY script
 * stamps faithfully into PDFs with zero missing-glyph boxes, even without bundling 25 MB CJK fonts.
 */
export async function drawUnicodeText(
  doc: PDFDocument,
  page: PDFPage,
  text: string,
  opts: {
    x: number;
    y: number;
    size: number;
    colorHex: string;
    opacity: number;
    angleDeg?: number;
    align?: 'left' | 'center' | 'right';
    bold?: boolean;
  }
): Promise<void> {
  const angle = opts.angleDeg || 0;
  const color = hexToRgb(opts.colorHex);

  if (isWinAnsiSafe(text)) {
    const { StandardFonts } = await import('@cantoo/pdf-lib');
    const font = await doc.embedFont(opts.bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica);
    const width = font.widthOfTextAtSize(text, opts.size);
    let drawX = opts.x;
    if (opts.align === 'center') drawX -= width / 2;
    else if (opts.align === 'right') drawX -= width;
    page.drawText(text, {
      x: drawX,
      y: opts.y,
      size: opts.size,
      font,
      color,
      opacity: opts.opacity,
      rotate: degrees(angle),
    });
    return;
  }

  // Ensure fontkit is registered for future custom TTF embedding
  try {
    doc.registerFontkit(fontkit as unknown as Parameters<typeof doc.registerFontkit>[0]);
  } catch {
    // already registered
  }

  // High-DPI transparent PNG stamp fallback for Indic/CJK/RTL/Emoji
  const dpr = 3;
  const fontSpec = `${opts.bold ? '700' : '500'} ${opts.size * dpr}px system-ui, -apple-system, "Segoe UI", "Noto Sans", "Hiragino Sans", "Kohinoor Devanagari", sans-serif`;
  const measureCanvas =
    typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(10, 10) : document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  mCtx.font = fontSpec;
  const metrics = mCtx.measureText(text);
  const pad = 8 * dpr;
  const cw = Math.max(16, Math.ceil(metrics.width + pad * 2));
  const ch = Math.max(16, Math.ceil(opts.size * dpr * 1.45 + pad));

  const canvas =
    typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(cw, ch) : document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  ctx.clearRect(0, 0, cw, ch);
  ctx.font = fontSpec;
  ctx.fillStyle = opts.colorHex;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(text, cw / 2, ch / 2);

  let pngBytes: Uint8Array;
  if ('convertToBlob' in canvas) {
    pngBytes = new Uint8Array(await (await (canvas as OffscreenCanvas).convertToBlob({ type: 'image/png' })).arrayBuffer());
  } else {
    const blob = await new Promise<Blob>((resolve, reject) =>
      (canvas as HTMLCanvasElement).toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png')
    );
    pngBytes = new Uint8Array(await blob.arrayBuffer());
  }

  const img = await doc.embedPng(pngBytes);
  const drawW = cw / dpr;
  const drawH = ch / dpr;
  let drawX = opts.x;
  if (opts.align === 'center') drawX -= drawW / 2;
  else if (opts.align === 'right') drawX -= drawW;

  page.drawImage(img, {
    x: drawX,
    y: opts.y - drawH / 4,
    width: drawW,
    height: drawH,
    opacity: opts.opacity,
    rotate: degrees(angle),
  });
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16) || 0;
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Parses custom page range syntax like "1-3, 5, 8-end" into 0-based page arrays. */
export function parsePageRanges(input: string, totalPages: number): number[][] {
  const groups: number[][] = [];
  const parts = input
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    const dash = part.match(/^(\d+)\s*-\s*(\d+|end)$/i);
    if (dash) {
      const start = parseInt(dash[1], 10);
      const end = dash[2].toLowerCase() === 'end' ? totalPages : parseInt(dash[2], 10);
      if (start < 1 || end > totalPages || start > totalPages || start > end) {
        throw new Error(`Invalid range "${part}" for a ${totalPages}-page PDF.`);
      }
      const pages: number[] = [];
      for (let p = start; p <= end; p++) pages.push(p - 1);
      groups.push(pages);
    } else if (/^\d+$/.test(part)) {
      const p = parseInt(part, 10);
      if (p < 1 || p > totalPages) throw new Error(`Page ${p} is out of bounds (1–${totalPages}).`);
      groups.push([p - 1]);
    } else {
      throw new Error(`Unrecognized range token "${part}". Use format like 1-3, 5, 8-end.`);
    }
  }
  return groups;
}
