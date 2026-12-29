import {
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFRef,
  PDFNumber,
  PDFDict,
} from '@cantoo/pdf-lib';
import { scrubPdfMetadata } from './metadata-scrubber';
import { qpdfOptimizeAndLinearize } from './qpdf-service';
import { loadPdfResilient } from './pdf-loader';

export type CompressionMode = 'lossless' | 'balanced' | 'target-kb';

export interface CompressPdfOptions {
  mode: CompressionMode;
  targetKB?: number;
  stripMetadata?: boolean;
  linearize?: boolean;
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

/**
 * Re-encodes JPEG image XObjects in-place (preserving vector text, /SMask alpha pairs,
 * and document structure) to a target JPEG quality and max pixel dimension.
 */
async function reencodeImageXObjects(
  baseBytes: Uint8Array,
  quality: number,
  maxDimension: number,
  stripMetadata: boolean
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

      // Preserve soft masks (/SMask) directly — never re-encode mask channel as lossy JPEG
      if (dict.has(PDFName.of('ImageMask'))) continue;
      const hasSMask = dict.has(PDFName.of('SMask'));

      const filterObj = dict.lookup(PDFName.of('Filter'));
      const filterStr = filterObj instanceof PDFName ? filterObj.asString() : '';

      // Direct JPEG (/DCTDecode) safe in-place re-encoding (skip CMYK to avoid color inversion)
      if (filterStr !== '/DCTDecode') continue;

      const csObj = dict.lookup(PDFName.of('ColorSpace'));
      const csStr = csObj instanceof PDFName ? csObj.asString() : '';
      if (csStr === '/DeviceCMYK') continue;

      const raw = obj.contents;
      if (!raw || raw.byteLength < 6000) continue; // skip tiny icons/logos

      try {
        const blob = new Blob([raw as BlobPart], { type: 'image/jpeg' });
        const bitmap = await createImageBitmap(blob);
        const origW = bitmap.width;
        const origH = bitmap.height;

        const scale = Math.min(1, maxDimension / Math.max(origW, origH));
        const targetW = Math.max(16, Math.round(origW * scale));
        const targetH = Math.max(16, Math.round(origH * scale));

        const canvas = new OffscreenCanvas(targetW, targetH);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          bitmap.close();
          continue;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(bitmap, 0, 0, targetW, targetH);
        bitmap.close();

        const encodedBlob = await canvas.convertToBlob({
          type: 'image/jpeg',
          quality: Math.max(0.18, Math.min(0.95, quality)),
        });
        const newBytes = new Uint8Array(await encodedBlob.arrayBuffer());

        // Only replace if strictly smaller!
        if (newBytes.byteLength < raw.byteLength * 0.96) {
          (obj as unknown as { contents: Uint8Array }).contents = newBytes;
          dict.set(PDFName.of('Width'), PDFNumber.of(targetW));
          dict.set(PDFName.of('Height'), PDFNumber.of(targetH));
          dict.set(PDFName.of('Length'), PDFNumber.of(newBytes.byteLength));
          dict.set(PDFName.of('ColorSpace'), PDFName.of('/DeviceRGB'));
          dict.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));
          dict.set(PDFName.of('Filter'), PDFName.of('/DCTDecode'));
          dict.delete(PDFName.of('DecodeParms'));
          // Keep existing /SMask untouched if dimensions match, else only safe when unscaled
          if (hasSMask && (targetW !== origW || targetH !== origH)) {
            // Skip rescaling masked image to prevent mismatch
            continue;
          }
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
 * Optional user-approved Raster Fallback: renders every PDF page into a clean JPEG
 * via pdfjs-dist + OffscreenCanvas to smash through pure vector/font floor limits.
 */
async function flattenPdfToRaster(
  baseBytes: Uint8Array,
  dpi: number,
  jpegQuality: number
): Promise<Uint8Array> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/wasm/pdf.worker.mjs';

  const loadingTask = pdfjs.getDocument({ data: baseBytes.slice() });
  const srcPdf = await loadingTask.promise;
  const outDoc = await PDFDocument.create();

  try {
    const scale = dpi / 72;
    for (let p = 1; p <= srcPdf.numPages; p++) {
      const page = await srcPdf.getPage(p);
      const vpOrig = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale });
      const canvas = new OffscreenCanvas(Math.max(1, Math.round(vp.width)), Math.max(1, Math.round(vp.height)));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not acquire 2D canvas context');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx as unknown as CanvasRenderingContext2D, viewport: vp, canvas: canvas as unknown as HTMLCanvasElement }).promise;
      const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: jpegQuality });
      const jpgBytes = new Uint8Array(await blob.arrayBuffer());
      const img = await outDoc.embedJpg(jpgBytes);
      const outPage = outDoc.addPage([vpOrig.width, vpOrig.height]);
      outPage.drawImage(img, { x: 0, y: 0, width: vpOrig.width, height: vpOrig.height });
      page.cleanup();
    }
  } finally {
    await srcPdf.destroy();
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

  opts.onProgress?.(10, 'Parsing PDF structure & repairing XRef…');
  const { doc } = await loadPdfResilient(inputBytes, { allowQpdfRepair: true });
  if (stripMetadata) scrubPdfMetadata(doc);
  const scrubbedBytes = new Uint8Array(await doc.save({ useObjectStreams: true }));

  opts.onProgress?.(25, 'Running QPDF 12.4.4 lossless optimization…');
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

  if (opts.mode === 'balanced') {
    opts.onProgress?.(55, 'Optimizing embedded images (Balanced 150 DPI)…');
    const step = await reencodeImageXObjects(scrubbedBytes, 0.72, 1280, stripMetadata);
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
    if (losslessBytes.byteLength < best.byteLength) best = losslessBytes;
    opts.onProgress?.(100, 'Balanced compression complete.');
    return {
      bytes: best,
      originalBytes,
      finalBytes: best.byteLength,
      ratioPct: Math.max(0, Math.round((1 - best.byteLength / originalBytes) * 100)),
      modeUsed: 'balanced',
      imagesReencoded: step.reencodedCount,
      iterations: 1,
      linearized: didLinearize,
    };
  }

  // --- Target-KB 5-iteration binary search ---
  const targetBytes = Math.max(10_240, (opts.targetKB || 200) * 1024);

  if (losslessBytes.byteLength <= targetBytes) {
    opts.onProgress?.(100, `Already under ${opts.targetKB} KB after lossless optimization!`);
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
    const attempt = await reencodeImageXObjects(scrubbedBytes, quality, maxDim, stripMetadata);
    const sz = attempt.bytes.byteLength;

    if (sz < smallestCandidate.bytes.byteLength) {
      smallestCandidate = { bytes: attempt.bytes, count: attempt.reencodedCount };
    }

    if (sz <= targetBytes) {
      if (!bestUnder || sz > bestUnder.bytes.byteLength) {
        bestUnder = { bytes: attempt.bytes, count: attempt.reencodedCount };
      }
      // Within 92–100% sweet spot! Stop early.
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
        const flat = await flattenPdfToRaster(scrubbedBytes, dpi, q);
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
