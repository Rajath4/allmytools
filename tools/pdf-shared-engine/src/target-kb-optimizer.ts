import {
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFNumber,
  PDFDict,
} from '@cantoo/pdf-lib';
import { unzlibSync } from 'fflate';
import { scrubPdfMetadata } from './metadata-scrubber';
import { qpdfOptimizeAndLinearize } from './qpdf-service';
import { loadPdfResilient } from './pdf-loader';

export type CompressionMode = 'lossless' | 'balanced' | 'extreme' | 'target-kb';

export interface CompressPdfOptions {
  mode: CompressionMode;
  targetKB?: number;
  stripMetadata?: boolean;
  linearize?: boolean;
  grayscale?: boolean;
  allowRasterFallback?: boolean;
  onProgress?: (percent: number, message: string) => void;
}

export interface CompressPdfResult {
  bytes: Uint8Array;
  originalBytes: number;
  finalBytes: number;
  ratioPct: number;
  modeUsed: CompressionMode | 'raster-fallback';
  vectorFloorBytes?: number;
  vectorFloorExceeded?: boolean;
  imagesReencoded: number;
  iterations: number;
  linearized: boolean;
}

function drawBitmapToCanvas(
  bitmap: ImageBitmap | OffscreenCanvas,
  targetW: number,
  targetH: number,
  grayscale: boolean
): OffscreenCanvas | null {
  const canvas = new OffscreenCanvas(targetW, targetH);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (grayscale && 'filter' in ctx) {
    ctx.filter = 'grayscale(100%)';
  }
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  if (grayscale && !('filter' in ctx)) {
    const imgData = ctx.getImageData(0, 0, targetW, targetH);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const y = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      d[i] = y;
      d[i + 1] = y;
      d[i + 2] = y;
    }
    ctx.putImageData(imgData, 0, 0);
  }
  return canvas;
}

/**
 * Decodes an 8-bpc /FlateDecode RGB or Grayscale PDF Image XObject into an OffscreenCanvas
 * so large PNG/Figma/Canva/Word raster embeds can also be optimized cleanly.
 */
function decodeFlateImageToCanvas(
  raw: Uint8Array,
  width: number,
  height: number,
  channels: 1 | 3
): OffscreenCanvas | null {
  try {
    const pixels = unzlibSync(raw);
    const expected = width * height * channels;
    if (pixels.byteLength < expected) return null;
    const rgba = new Uint8ClampedArray(width * height * 4);
    if (channels === 3) {
      for (let s = 0, d = 0; s < expected; s += 3, d += 4) {
        rgba[d] = pixels[s];
        rgba[d + 1] = pixels[s + 1];
        rgba[d + 2] = pixels[s + 2];
        rgba[d + 3] = 255;
      }
    } else {
      for (let s = 0, d = 0; s < expected; s++, d += 4) {
        const v = pixels[s];
        rgba[d] = v;
        rgba[d + 1] = v;
        rgba[d + 2] = v;
        rgba[d + 3] = 255;
      }
    }
    const srcCanvas = new OffscreenCanvas(width, height);
    const sCtx = srcCanvas.getContext('2d');
    if (!sCtx) return null;
    sCtx.putImageData(new ImageData(rgba, width, height), 0, 0);
    return srcCanvas;
  } catch {
    return null;
  }
}

/**
 * Re-encodes JPEG (/DCTDecode) and large RGB/Gray (/FlateDecode) image XObjects in-place
 * while strictly preserving vector text, /SMask alpha pairs, and CMYK color integrity.
 */
async function reencodeImageXObjects(
  baseBytes: Uint8Array,
  quality: number,
  maxDimension: number,
  stripMetadata: boolean,
  grayscale = false
): Promise<{ bytes: Uint8Array; reencodedCount: number }> {
  const doc = await PDFDocument.load(baseBytes, { updateMetadata: false });
  if (stripMetadata) scrubPdfMetadata(doc);

  const canCanvas = typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function';
  let reencodedCount = 0;

  if (canCanvas) {
    const indirectObjects = doc.context.enumerateIndirectObjects();
    for (const [, obj] of indirectObjects) {
      if (!(obj instanceof PDFRawStream)) continue;
      const dict = obj.dict;
      if (!(dict instanceof PDFDict)) continue;

      const subtype = dict.lookup(PDFName.of('Subtype'));
      if (!(subtype instanceof PDFName) || subtype.asString() !== '/Image') continue;

      // Never re-encode stencil masks or hard-masked images
      if (dict.has(PDFName.of('ImageMask')) || dict.has(PDFName.of('Mask'))) continue;
      const hasSMask = dict.has(PDFName.of('SMask'));

      const filterObj = dict.lookup(PDFName.of('Filter'));
      const filterStr = filterObj instanceof PDFName ? filterObj.asString() : '';

      const csObj = dict.lookup(PDFName.of('ColorSpace'));
      const csStr = csObj instanceof PDFName ? csObj.asString() : '';
      // Skip CMYK / Indexed / Lab / Separation color spaces to guarantee zero color shifts
      if (csStr && csStr !== '/DeviceRGB' && csStr !== '/DeviceGray') continue;

      const raw = obj.contents;
      if (!raw || raw.byteLength < 6000) continue; // skip tiny icons/logos

      try {
        let origW = 0;
        let origH = 0;
        let sourceDrawable: ImageBitmap | OffscreenCanvas | null = null;
        let closeBitmap: ImageBitmap | null = null;

        if (filterStr === '/DCTDecode') {
          const blob = new Blob([raw as BlobPart], { type: 'image/jpeg' });
          const bitmap = await createImageBitmap(blob);
          origW = bitmap.width;
          origH = bitmap.height;
          sourceDrawable = bitmap;
          closeBitmap = bitmap;
        } else if (filterStr === '/FlateDecode' && !hasSMask && !dict.has(PDFName.of('DecodeParms'))) {
          // Only re-encode large raw RGB / Grayscale Flate images (common in Figma/Canva/PowerPoint PDFs)
          const bpc = dict.lookup(PDFName.of('BitsPerComponent'));
          const wObj = dict.lookup(PDFName.of('Width'));
          const hObj = dict.lookup(PDFName.of('Height'));
          if (
            bpc instanceof PDFNumber &&
            bpc.asNumber() === 8 &&
            wObj instanceof PDFNumber &&
            hObj instanceof PDFNumber &&
            (csStr === '/DeviceRGB' || csStr === '/DeviceGray')
          ) {
            origW = wObj.asNumber();
            origH = hObj.asNumber();
            if (origW * origH <= 24_000_000 && origW >= 64 && origH >= 64) {
              sourceDrawable = decodeFlateImageToCanvas(raw, origW, origH, csStr === '/DeviceGray' ? 1 : 3);
            }
          }
        }

        if (!sourceDrawable || !origW || !origH) {
          closeBitmap?.close();
          continue;
        }

        // CRITICAL: Never rescale an image with an attached /SMask so dimensions stay 1:1 with the mask!
        const scale = hasSMask ? 1 : Math.min(1, maxDimension / Math.max(origW, origH));
        const targetW = Math.max(16, Math.round(origW * scale));
        const targetH = Math.max(16, Math.round(origH * scale));

        const canvas = drawBitmapToCanvas(sourceDrawable, targetW, targetH, grayscale);
        closeBitmap?.close();
        if (!canvas) continue;

        const encodedBlob = await canvas.convertToBlob({
          type: 'image/jpeg',
          quality: Math.max(0.18, Math.min(0.95, quality)),
        });
        const newBytes = new Uint8Array(await encodedBlob.arrayBuffer());

        // Replace ONLY when strictly smaller (or grayscale conversion was explicitly requested)
        if (newBytes.byteLength < raw.byteLength * 0.96 || (grayscale && newBytes.byteLength <= raw.byteLength)) {
          (obj as unknown as { contents: Uint8Array }).contents = newBytes;
          dict.set(PDFName.of('Width'), PDFNumber.of(targetW));
          dict.set(PDFName.of('Height'), PDFNumber.of(targetH));
          dict.set(PDFName.of('Length'), PDFNumber.of(newBytes.byteLength));
          dict.set(PDFName.of('ColorSpace'), PDFName.of('/DeviceRGB'));
          dict.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));
          dict.set(PDFName.of('Filter'), PDFName.of('/DCTDecode'));
          dict.delete(PDFName.of('DecodeParms'));
          reencodedCount++;
        }
      } catch {
        // Leave unsupported stream untouched cleanly
      }
    }
  }

  const saved = await doc.save({ useObjectStreams: true, addDefaultPage: false });
  return { bytes: new Uint8Array(saved), reencodedCount };
}

/**
 * Renders PDF pages into clean flattened JPEGs via pdfjs-dist + OffscreenCanvas.
 * When `onlyPages` (0-based Set) is supplied, unmentioned pages are copied losslessly as vectors
 * (ideal for irreversible selective page redaction!).
 */
export async function flattenPdfToRaster(
  baseBytes: Uint8Array,
  dpi: number,
  jpegQuality: number,
  opts?: {
    grayscale?: boolean;
    onlyPages?: Set<number>;
    pageOverlays?: Map<number, (ctx: OffscreenCanvasRenderingContext2D, width: number, height: number) => void>;
    onProgress?: (percent: number, message: string) => void;
  }
): Promise<Uint8Array> {
  const pdfjs = await import('pdfjs-dist');
  if (typeof window !== 'undefined') {
    pdfjs.GlobalWorkerOptions.workerSrc = '/wasm/pdf.worker.mjs';
  }

  const loadingTask = pdfjs.getDocument({
    data: baseBytes.slice(),
    standardFontDataUrl: typeof window !== 'undefined' ? '/wasm/standard_fonts/' : undefined,
  });
  const srcPdf = await loadingTask.promise;
  const srcLibDoc = opts?.onlyPages ? await PDFDocument.load(baseBytes, { updateMetadata: false }) : null;
  const outDoc = await PDFDocument.create();

  try {
    const scale = dpi / 72;
    for (let p = 1; p <= srcPdf.numPages; p++) {
      const zeroIdx = p - 1;
      opts?.onProgress?.(Math.round((p / srcPdf.numPages) * 90), `Rendering page ${p} of ${srcPdf.numPages}…`);

      if (opts?.onlyPages && !opts.onlyPages.has(zeroIdx) && srcLibDoc) {
        const [copied] = await outDoc.copyPages(srcLibDoc, [zeroIdx]);
        outDoc.addPage(copied);
        continue;
      }

      const page = await srcPdf.getPage(p);
      const vpOrig = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale });
      const canvas = new OffscreenCanvas(Math.max(1, Math.round(vp.width)), Math.max(1, Math.round(vp.height)));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not acquire 2D canvas context');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: ctx as unknown as CanvasRenderingContext2D,
        viewport: vp,
        canvas: canvas as unknown as HTMLCanvasElement,
      }).promise;

      if (opts?.grayscale) {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const y = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
          d[i] = y;
          d[i + 1] = y;
          d[i + 2] = y;
        }
        ctx.putImageData(imgData, 0, 0);
      }

      const overlay = opts?.pageOverlays?.get(zeroIdx);
      if (overlay) overlay(ctx, canvas.width, canvas.height);

      const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: jpegQuality });
      const jpgBytes = new Uint8Array(await blob.arrayBuffer());
      const img = await outDoc.embedJpg(jpgBytes);
      const outPage = outDoc.addPage([vpOrig.width, vpOrig.height]);
      outPage.drawImage(img, { x: 0, y: 0, width: vpOrig.width, height: vpOrig.height });
      page.cleanup();
    }
  } finally {
    await loadingTask.destroy().catch(() => {});
  }

  return new Uint8Array(await outDoc.save({ useObjectStreams: true }));
}

export async function compressPdf(
  inputBytes: Uint8Array,
  opts: CompressPdfOptions
): Promise<CompressPdfResult> {
  const originalBytes = inputBytes.byteLength;
  const stripMetadata = opts.stripMetadata !== false;
  const linearize = opts.linearize !== false;
  const grayscale = Boolean(opts.grayscale);

  opts.onProgress?.(10, 'Parsing PDF structure & repairing XRef…');
  const { doc } = await loadPdfResilient(inputBytes, { allowQpdfRepair: true });
  if (stripMetadata) scrubPdfMetadata(doc);
  const scrubbedBytes = new Uint8Array(await doc.save({ useObjectStreams: true }));

  opts.onProgress?.(25, 'Running QPDF lossless stream optimization…');
  let losslessBytes = scrubbedBytes;
  let didLinearize = false;
  try {
    losslessBytes = await qpdfOptimizeAndLinearize(scrubbedBytes, { linearize });
    didLinearize = linearize;
  } catch {
    losslessBytes = scrubbedBytes;
  }

  if (losslessBytes.byteLength > scrubbedBytes.byteLength && opts.mode === 'lossless') {
    losslessBytes = scrubbedBytes;
    didLinearize = false;
  }

  if (opts.mode === 'lossless') {
    opts.onProgress?.(100, 'Lossless optimization complete.');
    return {
      bytes: losslessBytes,
      originalBytes,
      finalBytes: losslessBytes.byteLength,
      ratioPct: Math.max(0, Math.round((1 - losslessBytes.byteLength / originalBytes) * 100)),
      modeUsed: 'lossless',
      imagesReencoded: 0,
      iterations: 1,
      linearized: didLinearize,
    };
  }

  if (opts.mode === 'balanced' || opts.mode === 'extreme') {
    const isExtreme = opts.mode === 'extreme';
    opts.onProgress?.(
      55,
      isExtreme
        ? 'Running aggressive image downsampling (96 DPI)…'
        : 'Optimizing embedded images (Balanced 150 DPI)…'
    );
    const step = await reencodeImageXObjects(
      scrubbedBytes,
      isExtreme ? 0.46 : 0.72,
      isExtreme ? 920 : 1360,
      stripMetadata,
      grayscale
    );
    let best = step.bytes;
    if (linearize) {
      try {
        const lin = await qpdfOptimizeAndLinearize(step.bytes, { linearize: true });
        if (lin.byteLength <= step.bytes.byteLength * 1.05) {
          best = lin;
          didLinearize = true;
        }
      } catch {
        // keep pdf-lib output
      }
    }
    if (!grayscale && losslessBytes.byteLength < best.byteLength) best = losslessBytes;
    opts.onProgress?.(100, isExtreme ? 'Extreme compression complete.' : 'Balanced compression complete.');
    return {
      bytes: best,
      originalBytes,
      finalBytes: best.byteLength,
      ratioPct: Math.max(0, Math.round((1 - best.byteLength / originalBytes) * 100)),
      modeUsed: opts.mode,
      imagesReencoded: step.reencodedCount,
      iterations: 1,
      linearized: didLinearize,
    };
  }

  // --- Target-KB 5-iteration binary search ---
  const targetBytes = Math.max(10_240, (opts.targetKB || 200) * 1024);

  if (!grayscale && losslessBytes.byteLength <= targetBytes) {
    opts.onProgress?.(100, `Already under ${opts.targetKB} KB after lossless optimization.`);
    return {
      bytes: losslessBytes,
      originalBytes,
      finalBytes: losslessBytes.byteLength,
      ratioPct: Math.max(0, Math.round((1 - losslessBytes.byteLength / originalBytes) * 100)),
      modeUsed: 'target-kb',
      imagesReencoded: 0,
      iterations: 1,
      linearized: didLinearize,
    };
  }

  // Binary search across image compression factor t in [0, 1] (0 = smallest, 1 = highest quality)
  let lo = 0;
  let hi = 1;
  let bestUnder: { bytes: Uint8Array; count: number } | null = null;
  let smallestCandidate: { bytes: Uint8Array; count: number } = { bytes: losslessBytes, count: 0 };
  let iterations = 0;

  for (let i = 0; i < 5; i++) {
    iterations++;
    const t = i === 0 ? 0.45 : (lo + hi) / 2;
    const quality = 0.2 + t * 0.7;
    const maxDim = Math.round(420 + t * 1480);

    opts.onProgress?.(35 + i * 11, `Binary search pass ${i + 1}/5 (q=${Math.round(quality * 100)}%, max ${maxDim}px)…`);
    const attempt = await reencodeImageXObjects(scrubbedBytes, quality, maxDim, stripMetadata, grayscale);
    const sz = attempt.bytes.byteLength;

    if (sz < smallestCandidate.bytes.byteLength) {
      smallestCandidate = { bytes: attempt.bytes, count: attempt.reencodedCount };
    }

    if (sz <= targetBytes) {
      if (!bestUnder || sz > bestUnder.bytes.byteLength) {
        bestUnder = { bytes: attempt.bytes, count: attempt.reencodedCount };
      }
      if (sz >= targetBytes * 0.92) break;
      lo = t;
    } else {
      hi = t;
    }
  }

  // Check if vector-only floor prevents hitting target without raster flattening
  if (!bestUnder && smallestCandidate.bytes.byteLength > targetBytes) {
    if (opts.allowRasterFallback && typeof OffscreenCanvas !== 'undefined') {
      let rLo = 0;
      let rHi = 1;
      let rBest: Uint8Array | null = null;
      let rSmallest = smallestCandidate.bytes;

      for (let i = 0; i < 4; i++) {
        const t = i === 0 ? 0.4 : (rLo + rHi) / 2;
        const dpi = Math.round(52 + t * 108);
        const q = 0.24 + t * 0.56;
        opts.onProgress?.(82 + i * 4, `Raster fallback pass ${i + 1}/4 (${dpi} DPI, q=${Math.round(q * 100)}%)…`);
        const flat = await flattenPdfToRaster(scrubbedBytes, dpi, q, { grayscale });
        if (flat.byteLength < rSmallest.byteLength) rSmallest = flat;
        if (flat.byteLength <= targetBytes) {
          if (!rBest || flat.byteLength > rBest.byteLength) rBest = flat;
          rLo = t;
        } else {
          rHi = t;
        }
      }

      const finalBytes = rBest || rSmallest;
      return {
        bytes: finalBytes,
        originalBytes,
        finalBytes: finalBytes.byteLength,
        ratioPct: Math.max(0, Math.round((1 - finalBytes.byteLength / originalBytes) * 100)),
        modeUsed: 'raster-fallback',
        vectorFloorBytes: smallestCandidate.bytes.byteLength,
        vectorFloorExceeded: finalBytes.byteLength > targetBytes,
        imagesReencoded: smallestCandidate.count,
        iterations: iterations + 4,
        linearized: false,
      };
    }

    return {
      bytes: smallestCandidate.bytes,
      originalBytes,
      finalBytes: smallestCandidate.bytes.byteLength,
      ratioPct: Math.max(0, Math.round((1 - smallestCandidate.bytes.byteLength / originalBytes) * 100)),
      modeUsed: 'target-kb',
      vectorFloorBytes: smallestCandidate.bytes.byteLength,
      vectorFloorExceeded: true,
      imagesReencoded: smallestCandidate.count,
      iterations,
      linearized: false,
    };
  }

  let finalOut = bestUnder ? bestUnder.bytes : smallestCandidate.bytes;
  if (linearize && finalOut.byteLength <= targetBytes * 0.96) {
    try {
      const lin = await qpdfOptimizeAndLinearize(finalOut, { linearize: true });
      if (lin.byteLength <= targetBytes) {
        finalOut = lin;
        didLinearize = true;
      }
    } catch {
      // keep non-linearized candidate under target
    }
  }

  opts.onProgress?.(100, 'Target-KB compression complete.');
  return {
    bytes: finalOut,
    originalBytes,
    finalBytes: finalOut.byteLength,
    ratioPct: Math.max(0, Math.round((1 - finalOut.byteLength / originalBytes) * 100)),
    modeUsed: 'target-kb',
    imagesReencoded: bestUnder?.count ?? smallestCandidate.count,
    iterations,
    linearized: didLinearize,
  };
}
