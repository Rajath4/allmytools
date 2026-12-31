import { RUNTIME_CHECKSUMS } from '@allmytools/core-shell/client';
import { loadVerifiedBinary } from '@allmytools/storage-opfs';

export interface RecognizedWord {
  text: string;
  confidence: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface StructuredEntities {
  emails: string[];
  urls: string[];
  dates: string[];
  amounts: string[];
  phones: string[];
}

export interface ImageOcrResult {
  text: string;
  words: RecognizedWord[];
  avgConfidence: number;
  width: number;
  height: number;
  entities: StructuredEntities;
  durationMs: number;
}

export const OCR_LANGUAGE_PACKS: Array<{ code: string; label: string }> = [
  { code: 'eng', label: 'English' },
  { code: 'spa', label: 'Español (Spanish)' },
  { code: 'fra', label: 'Français (French)' },
  { code: 'deu', label: 'Deutsch (German)' },
  { code: 'por', label: 'Português (Portuguese)' },
  { code: 'hin', label: 'हिन्दी (Hindi)' },
  { code: 'jpn', label: '日本語 (Japanese)' },
];

export function extractStructuredEntities(text: string): StructuredEntities {
  const dedupe = (arr: string[] | null) => [...new Set((arr || []).map((s) => s.trim()).filter(Boolean))];
  return {
    emails: dedupe(text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)),
    urls: dedupe(text.match(/https?:\/\/[^\s<>()]+/gi)),
    dates: dedupe(
      text.match(
        /\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4})\b/gi
      )
    ),
    amounts: dedupe(text.match(/(?:[$€£¥₹]|USD|EUR|GBP|INR)\s?\d{1,3}(?:,\d{3})*(?:\.\d{2})?|\b\d{1,4}\.\d{2}\b/g)),
    phones: dedupe(text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}/g)),
  };
}

let verifiedPromise: Promise<void> | null = null;

async function ensureLocalTesseractVerified(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!verifiedPromise) {
    verifiedPromise = (async () => {
      for (const id of ['tesseract-worker', 'tesseract-core-simd-lstm'] as const) {
        const asset = RUNTIME_CHECKSUMS[id];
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
      verifiedPromise = null;
      throw err;
    });
  }
  await verifiedPromise;
}

/** Integral-image uneven-lighting normalization + contrast stretch for blurry receipts & photos. */
function preprocessForOcr(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return src;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  const gray = new Float32Array(w * h);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    gray[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  }
  const radius = Math.max(10, Math.round(Math.min(w, h) / 36));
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
      const norm = Math.min(255, (gray[y * w + x] / Math.max(64, bg)) * 252);
      const boosted = Math.max(0, Math.min(255, (norm - 140) * 1.35 + 150));
      const idx = (y * w + x) * 4;
      d[idx] = d[idx + 1] = d[idx + 2] = boosted > 236 ? 255 : boosted;
    }
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

export async function runLocalImageOcr(
  file: File,
  opts?: {
    lang?: string;
    secondaryLang?: string;
    enhanceContrast?: boolean;
    rotateDeg?: number;
    onProgress?: (pct: number, label: string) => void;
  }
): Promise<ImageOcrResult> {
  const t0 = performance.now();
  opts?.onProgress?.(8, 'Verifying SHA-256 local OCR runtime…');
  await ensureLocalTesseractVerified();

  const url = URL.createObjectURL(file);
  let img: HTMLImageElement;
  try {
    img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to decode ${file.name}`));
      el.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }

  const rot = (((opts?.rotateDeg ?? 0) % 360) + 360) % 360;
  const swap = rot === 90 || rot === 270;
  const maxDim = 2600;
  const rawW = swap ? img.naturalHeight : img.naturalWidth;
  const rawH = swap ? img.naturalWidth : img.naturalHeight;
  const scale = Math.max(rawW, rawH) > maxDim ? maxDim / Math.max(rawW, rawH) : 1;
  const w = Math.max(1, Math.round(rawW * scale));
  const h = Math.max(1, Math.round(rawH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(w / 2, h / 2);
  ctx.rotate((rot * Math.PI) / 180);
  const drawW = Math.round(img.naturalWidth * scale);
  const drawH = Math.round(img.naturalHeight * scale);
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

  const ocrInput = opts?.enhanceContrast ? preprocessForOcr(canvas) : canvas;

  const langs = [opts?.lang || 'eng'];
  if (opts?.secondaryLang && opts.secondaryLang !== 'none' && opts.secondaryLang !== langs[0]) {
    langs.push(opts.secondaryLang);
  }

  opts?.onProgress?.(22, `Loading local ${langs.join(' + ').toUpperCase()} OCR model…`);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(langs, 1, {
    workerPath: '/wasm/tesseract/worker.min.js',
    workerBlobURL: false,
    corePath: '/wasm/tesseract',
    langPath: '/wasm/tesseract',
    gzip: true,
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        opts?.onProgress?.(30 + Math.round(m.progress * 66), `Extracting text (${Math.round(m.progress * 100)}%)…`);
      }
    },
  });

  try {
    const res = await worker.recognize(ocrInput, {}, { blocks: true, text: true });
    const words: RecognizedWord[] = [];
    for (const block of res.data.blocks || []) {
      for (const para of block.paragraphs || []) {
        for (const line of para.lines || []) {
          for (const word of line.words || []) {
            const clean = (word.text || '').trim();
            if (!clean || !word.bbox) continue;
            words.push({
              text: clean,
              confidence: word.confidence ?? 0,
              x0: word.bbox.x0,
              y0: word.bbox.y0,
              x1: word.bbox.x1,
              y1: word.bbox.y1,
            });
          }
        }
      }
    }
    const text = (res.data.text || '').trim();
    const avgConfidence = words.length
      ? Math.round(words.reduce((s, item) => s + item.confidence, 0) / words.length)
      : Math.round(res.data.confidence || 0);

    return {
      text,
      words,
      avgConfidence,
      width: w,
      height: h,
      entities: extractStructuredEntities(text),
      durationMs: Math.round(performance.now() - t0),
    };
  } finally {
    await worker.terminate();
  }
}
