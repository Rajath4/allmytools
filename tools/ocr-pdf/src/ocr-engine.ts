import fontkit from '@pdf-lib/fontkit';
import {
  PDFDocument,
  StandardFonts,
  TextRenderingMode,
  rgb,
  pushGraphicsState,
  popGraphicsState,
  concatTransformationMatrix,
  extractPdfTextPages,
  parsePageRanges,
  type PDFFont,
  type PDFPage,
} from '@allmytools/pdf-shared-engine';
import { PdfThumbnailPool } from '@allmytools/pdf-shared-engine/thumbnails';
import {
  RUNTIME_CHECKSUMS,
  computeSafeDimensions,
  detectDeviceProfile,
} from '@allmytools/core-shell/client';
import { loadVerifiedBinary } from '@allmytools/storage-opfs';

export interface OcrWordBox {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  confidence: number;
  lineIndex?: number;
  baselineY?: number;
}

export interface OcrPageResult {
  pageNumber: number;
  text: string;
  source: 'native' | 'ocr' | 'skipped';
  words: OcrWordBox[];
  avgConfidence: number;
  imageWidth?: number;
  imageHeight?: number;
}

export interface OcrDocumentAnalysis {
  pageCount: number;
  scannedPages: number[];
  nativePages: number[];
  perPageChars: number[];
}

export interface MappedOcrWord {
  text: string;
  x: number;
  y: number;
  size: number;
  widthPt: number;
  heightPt: number;
  rotationDeg: number;
}

interface TesseractWordLike {
  text?: string;
  confidence?: number;
  bbox?: { x0: number; y0: number; x1: number; y1: number };
}

interface TesseractLineLike {
  words?: TesseractWordLike[];
  baseline?: { x0: number; y0: number; x1: number; y1: number; has_baseline?: boolean };
}

interface TesseractParagraphLike {
  lines?: TesseractLineLike[];
}

interface TesseractBlockLike {
  paragraphs?: TesseractParagraphLike[];
}

/**
 * Extracts positioned word boxes from Tesseract.js v6 hierarchical `blocks` output
 * (blocks -> paragraphs -> lines -> words), with fallback for legacy flat `words` arrays.
 */
export function extractWordsFromBlocks(
  blocks: TesseractBlockLike[] | null | undefined,
  minConfidence = 30,
  legacyWords?: TesseractWordLike[] | null
): OcrWordBox[] {
  const out: OcrWordBox[] = [];
  let lineIndex = 0;

  if (Array.isArray(blocks) && blocks.length > 0) {
    for (const block of blocks) {
      for (const para of block.paragraphs || []) {
        for (const line of para.lines || []) {
          const base = line.baseline?.has_baseline
            ? (line.baseline.y0 + line.baseline.y1) / 2
            : undefined;
          let lineHasWord = false;
          for (const w of line.words || []) {
            const text = (w.text || '').trim();
            const conf = w.confidence ?? 0;
            if (!text || conf < minConfidence || !w.bbox) continue;
            out.push({
              text,
              x0: w.bbox.x0,
              y0: w.bbox.y0,
              x1: w.bbox.x1,
              y1: w.bbox.y1,
              confidence: conf,
              lineIndex,
              baselineY: base,
            });
            lineHasWord = true;
          }
          if (lineHasWord) lineIndex++;
        }
      }
    }
    return out;
  }

  if (Array.isArray(legacyWords)) {
    for (const w of legacyWords) {
      const text = (w.text || '').trim();
      const conf = w.confidence ?? 0;
      if (!text || conf < minConfidence || !w.bbox) continue;
      out.push({
        text,
        x0: w.bbox.x0,
        y0: w.bbox.y0,
        x1: w.bbox.x1,
        y1: w.bbox.y1,
        confidence: conf,
      });
    }
  }
  return out;
}

/**
 * Map a Tesseract pixel bounding box (top-left origin, visually upright) onto PDF user space
 * (bottom-left origin), accounting for CropBox offset and page /Rotate (0, 90, 180, 270).
 */
export function mapOcrWordToPdf(
  word: OcrWordBox,
  imageWidth: number,
  imageHeight: number,
  pageWidthPt: number,
  pageHeightPt: number,
  opts?: { cropX?: number; cropY?: number; rotationDeg?: number }
): MappedOcrWord {
  const w = Math.max(1, imageWidth);
  const h = Math.max(1, imageHeight);
  const cx = opts?.cropX ?? 0;
  const cy = opts?.cropY ?? 0;
  const rot = (((opts?.rotationDeg ?? 0) % 360) + 360) % 360;

  const u0 = word.x0 / w;
  const u1 = word.x1 / w;
  const boxH = Math.max(1, word.y1 - word.y0);
  // Use baseline if valid and inside/near the box; otherwise slightly above bbox bottom for descenders
  const rawBaseY =
    word.baselineY !== undefined && word.baselineY >= word.y0 && word.baselineY <= word.y1 + boxH * 0.25
      ? word.baselineY
      : word.y1;
  const vBase = rawBaseY / h;

  const visualPageW = rot === 90 || rot === 270 ? pageHeightPt : pageWidthPt;
  const visualPageH = rot === 90 || rot === 270 ? pageWidthPt : pageHeightPt;

  const widthPt = Math.max(1, (u1 - u0) * visualPageW);
  const heightPt = Math.max(4, (boxH / h) * visualPageH);
  const size = Math.max(4, heightPt * 0.92);

  let x: number;
  let y: number;
  if (rot === 90) {
    x = cx + vBase * pageWidthPt;
    y = cy + u0 * pageHeightPt;
  } else if (rot === 180) {
    x = cx + (1 - u0) * pageWidthPt;
    y = cy + vBase * pageHeightPt;
  } else if (rot === 270) {
    x = cx + (1 - vBase) * pageWidthPt;
    y = cy + (1 - u0) * pageHeightPt;
  } else {
    x = cx + u0 * pageWidthPt;
    y = cy + (1 - vBase) * pageHeightPt;
  }

  return {
    text: word.text,
    x,
    y,
    size,
    widthPt,
    heightPt,
    rotationDeg: rot,
  };
}

/**
 * Enhances a rendered scan canvas purely for recognition accuracy (never alters the visible PDF):
 * removes uneven lighting/shadows via integral-image background normalization and stretches contrast.
 */
export function enhanceCanvasForOcr(source: HTMLCanvasElement): HTMLCanvasElement {
  const w = source.width;
  const h = source.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return source;
  ctx.drawImage(source, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  const gray = new Float32Array(w * h);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    gray[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  }

  const radius = Math.max(12, Math.round(Math.min(w, h) / 36));
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 1; y <= h; y++) {
    let row = 0;
    for (let x = 1; x <= w; x++) {
      row += gray[(y - 1) * w + (x - 1)];
      integral[y * (w + 1) + x] = integral[(y - 1) * (w + 1) + x] + row;
    }
  }

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h - 1, y + radius);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const bg =
        (integral[(y1 + 1) * (w + 1) + (x1 + 1)] -
          integral[y0 * (w + 1) + (x1 + 1)] -
          integral[(y1 + 1) * (w + 1) + x0] +
          integral[y0 * (w + 1) + x0]) /
        area;
      const g = gray[y * w + x];
      const norm = Math.min(255, (g / Math.max(64, bg)) * 252);
      // Smooth contrast boost while keeping anti-aliased glyph edges for LSTM OCR
      const boosted = Math.max(0, Math.min(255, (norm - 140) * 1.35 + 150));
      const idx = (y * w + x) * 4;
      d[idx] = d[idx + 1] = d[idx + 2] = boosted > 236 ? 255 : boosted;
    }
  }

  ctx.putImageData(img, 0, 0);
  return out;
}

let tesseractVerifiedPromise: Promise<void> | null = null;

/** Verifies Tesseract worker + SIMD WASM checksums against RUNTIME_CHECKSUMS and logs to OPFS audit ledger. */
async function ensureTesseractVerified(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!tesseractVerifiedPromise) {
    tesseractVerifiedPromise = (async () => {
      const entries = [
        { id: 'tesseract-worker', asset: RUNTIME_CHECKSUMS['tesseract-worker'] },
        { id: 'tesseract-core-simd-lstm', asset: RUNTIME_CHECKSUMS['tesseract-core-simd-lstm'] },
      ];
      for (const { id, asset } of entries) {
        if (!asset) continue;
        await loadVerifiedBinary({
          id,
          fileName: asset.name,
          url: asset.url,
          expectedSha256: asset.sha256,
          expectedSizeBytes: asset.sizeBytes,
        });
      }
    })().catch((err) => {
      tesseractVerifiedPromise = null;
      throw err;
    });
  }
  await tesseractVerifiedPromise;
}

async function loadOcrFont(doc: PDFDocument, langs: string[]): Promise<PDFFont> {
  const hasHin = langs.includes('hin');
  const hasJpn = langs.includes('jpn');
  const urls: string[] = [];
  if (hasHin) urls.push('/wasm/fonts/NotoSansDevanagari-Regular.ttf');
  if (hasJpn) urls.push('/wasm/fonts/NotoSansJP-Regular.otf', '/wasm/fonts/NotoSansJP-Regular.ttf');
  urls.push('/wasm/standard_fonts/LiberationSans-Regular.ttf');

  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      doc.registerFontkit(fontkit as unknown as Parameters<typeof doc.registerFontkit>[0]);
      // @pdf-lib/fontkit subset encode throws on these OFL fonts; embed full face cleanly.
      return await doc.embedFont(new Uint8Array(await res.arrayBuffer()), { subset: false });
    } catch {
      // try next candidate
    }
  }
  return doc.embedFont(StandardFonts.Helvetica);
}

function drawAlignedInvisibleWord(page: PDFPage, font: PDFFont, mapped: MappedOcrWord): void {
  let naturalWidth = 0;
  try {
    naturalWidth = font.widthOfTextAtSize(mapped.text, mapped.size);
  } catch {
    return;
  }
  if (!Number.isFinite(naturalWidth) || naturalWidth <= 0) return;
  const scaleX = Math.max(0.45, Math.min(2.2, mapped.widthPt / naturalWidth));
  const rad = (mapped.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  page.pushOperators(
    pushGraphicsState(),
    concatTransformationMatrix(cos * scaleX, sin * scaleX, -sin, cos, mapped.x, mapped.y)
  );
  try {
    page.drawText(mapped.text, {
      x: 0,
      y: 0,
      size: mapped.size,
      font,
      color: rgb(0, 0, 0),
      renderMode: TextRenderingMode.Invisible,
    });
  } finally {
    page.pushOperators(popGraphicsState());
  }
}

/** Fast pre-OCR scan to classify which pages already have native selectable text vs scanned images. */
export async function analyzePdfForOcr(
  bytes: Uint8Array,
  password?: string
): Promise<OcrDocumentAnalysis> {
  const native = await extractPdfTextPages(bytes, { password });
  const scannedPages: number[] = [];
  const nativePages: number[] = [];
  const perPageChars: number[] = [];
  for (const page of native) {
    const nonSpace = page.plainText.replace(/\s+/g, '').length;
    perPageChars.push(nonSpace);
    if (nonSpace < 12) scannedPages.push(page.pageNumber);
    else nativePages.push(page.pageNumber);
  }
  return { pageCount: native.length, scannedPages, nativePages, perPageChars };
}

export async function ocrPdfToSearchable(
  bytes: Uint8Array,
  opts?: {
    lang?: string;
    secondaryLang?: string;
    dpi?: number;
    password?: string;
    forceOcr?: boolean;
    enhanceScan?: boolean;
    minConfidence?: number;
    pageRange?: string;
    signal?: AbortSignal;
    onProgress?: (pct: number, msg: string) => void;
  }
): Promise<{ pdf: Uint8Array; pages: OcrPageResult[]; plainText: string; avgConfidence: number; totalWords: number }> {
  const primary = opts?.lang || 'eng';
  const langs =
    opts?.secondaryLang && opts.secondaryLang !== primary
      ? [primary, opts.secondaryLang]
      : [primary];
  const dpi = opts?.dpi ?? 220;
  const minConf = opts?.minConfidence ?? 30;
  const enhance = opts?.enhanceScan !== false;

  opts?.onProgress?.(5, 'Inspecting existing PDF text layers…');
  const native = await extractPdfTextPages(bytes, { password: opts?.password });
  const pageCount = native.length;

  let targetSet: Set<number> | null = null;
  if (opts?.pageRange?.trim()) {
    const groups = parsePageRanges(opts.pageRange.trim(), pageCount);
    targetSet = new Set(groups.flat().map((z) => z + 1));
  }

  // Determine which pages actually require OCR
  const pagesNeedingOcr: number[] = [];
  for (let i = 1; i <= pageCount; i++) {
    if (targetSet && !targetSet.has(i)) continue;
    const pageNative = native[i - 1]?.plainText?.trim() || '';
    if (Boolean(opts?.forceOcr) || pageNative.replace(/\s+/g, '').length < 12) {
      pagesNeedingOcr.push(i);
    }
  }

  // Modify loaded PDF in place so bookmarks, links, metadata, and native vector pages stay intact
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const results: OcrPageResult[] = [];

  if (pagesNeedingOcr.length === 0) {
    for (let i = 1; i <= pageCount; i++) {
      const txt = native[i - 1]?.plainText?.trim() || '';
      results.push({
        pageNumber: i,
        text: txt,
        source: targetSet && !targetSet.has(i) ? 'skipped' : 'native',
        words: [],
        avgConfidence: txt ? 100 : 0,
      });
    }
    const pdf = new Uint8Array(await doc.save({ useObjectStreams: true }));
    return {
      pdf,
      pages: results,
      plainText: results.map((p) => p.text).filter(Boolean).join('\n\n'),
      avgConfidence: 100,
      totalWords: 0,
    };
  }

  if (opts?.signal?.aborted) throw new Error('OCR cancelled.');

  opts?.onProgress?.(10, 'Verifying SHA-256 checksums for local OCR runtime…');
  await ensureTesseractVerified();

  if (opts?.signal?.aborted) throw new Error('OCR cancelled.');

  opts?.onProgress?.(15, `Loading ${langs.join(' + ').toUpperCase()} OCR language pack…`);
  const [font, { createWorker }] = await Promise.all([
    loadOcrFont(doc, langs),
    import('tesseract.js'),
  ]);

  // Single worker reused across all pages (5-10x faster than spawning per page)
  const worker = await createWorker(langs, 1, {
    workerPath: '/wasm/tesseract/worker.min.js',
    workerBlobURL: false,
    corePath: '/wasm/tesseract',
    langPath: '/wasm/tesseract',
    gzip: true,
    logger: () => undefined,
  });

  const pool = new PdfThumbnailPool();
  await pool.load(bytes, opts?.password);
  const device = detectDeviceProfile();

  try {
    const ocrIndexByPage = new Map<number, number>();
    pagesNeedingOcr.forEach((p, idx) => ocrIndexByPage.set(p, idx));

    for (let i = 1; i <= pageCount; i++) {
      if (opts?.signal?.aborted) throw new Error('OCR cancelled.');
      const pageNative = native[i - 1]?.plainText?.trim() || '';

      if (targetSet && !targetSet.has(i)) {
        results.push({ pageNumber: i, text: pageNative, source: 'skipped', words: [], avgConfidence: 0 });
        continue;
      }

      if (!ocrIndexByPage.has(i)) {
        results.push({ pageNumber: i, text: pageNative, source: 'native', words: [], avgConfidence: 100 });
        continue;
      }

      const ocrPos = ocrIndexByPage.get(i)!;
      const pctStart = 18 + Math.round((ocrPos / pagesNeedingOcr.length) * 76);
      opts?.onProgress?.(
        pctStart,
        `Recognizing page ${i} of ${pageCount} (${ocrPos + 1}/${pagesNeedingOcr.length})…`
      );

      const page = doc.getPage(i - 1);
      const crop = page.getCropBox();
      const rot = ((page.getRotation().angle % 360) + 360) % 360;
      const visualW = rot === 90 || rot === 270 ? crop.height : crop.width;
      const visualH = rot === 90 || rot === 270 ? crop.width : crop.height;
      const rawTargetW = Math.max(960, Math.round(visualW * (dpi / 72)));
      const rawTargetH = Math.round(rawTargetW * (visualH / Math.max(1, visualW)));
      const safeDims = computeSafeDimensions(rawTargetW, rawTargetH, device.isSafari);

      const rendered = await pool.renderPageToCanvas(i, safeDims.width);
      const ocrCanvas = enhance ? enhanceCanvasForOcr(rendered.canvas) : rendered.canvas;

      const rec = await worker.recognize(ocrCanvas, {}, { text: true, blocks: true });
      const rawData = rec.data as {
        text?: string;
        confidence?: number;
        blocks?: TesseractBlockLike[] | null;
        words?: TesseractWordLike[] | null;
      };
      const words = extractWordsFromBlocks(rawData.blocks, minConf, rawData.words);

      for (const word of words) {
        const mapped = mapOcrWordToPdf(
          word,
          rendered.width,
          rendered.height,
          crop.width,
          crop.height,
          { cropX: crop.x, cropY: crop.y, rotationDeg: rot }
        );
        try {
          drawAlignedInvisibleWord(page, font, mapped);
        } catch {
          // skip glyphs unsupported by the active font
        }
      }

      const wordAvgConf = words.length
        ? Math.round(words.reduce((s, w) => s + w.confidence, 0) / words.length)
        : Math.round(rawData.confidence ?? 0);

      results.push({
        pageNumber: i,
        text: (rawData.text || '').trim() || pageNative,
        source: 'ocr',
        words,
        avgConfidence: wordAvgConf,
        imageWidth: rendered.width,
        imageHeight: rendered.height,
      });
    }
  } finally {
    pool.dispose();
    await worker.terminate().catch(() => undefined);
  }

  opts?.onProgress?.(96, 'Finalizing searchable PDF locally…');
  const pdf = new Uint8Array(await doc.save({ useObjectStreams: true }));
  const ocrPages = results.filter((p) => p.source === 'ocr');
  const totalWords = ocrPages.reduce((sum, p) => sum + p.words.length, 0);
  const avgConfidence = ocrPages.length
    ? Math.round(ocrPages.reduce((sum, p) => sum + p.avgConfidence, 0) / ocrPages.length)
    : 100;

  return {
    pdf,
    pages: results,
    plainText: results
      .filter((p) => p.text)
      .map((p) => (pageCount > 1 ? `=== Page ${p.pageNumber} ===\n${p.text}` : p.text))
      .join('\n\n'),
    avgConfidence,
    totalWords,
  };
}
