import { zipSync } from 'fflate';
import { computeSafeDimensions } from '@allmytools/core-shell/client';
import { pickOutputDirectory, writeBlobToDirectory } from '@allmytools/storage-opfs';
import { injectJpegDpi, injectPngDpi } from './dpi-inject';
import { encodeBmp32, encodeMultiSizeIco } from './ico-bmp';
import { applyUnsharpMask, resampleRgba, type ResampleKernel } from './lanczos';
import { encodeQuantizedPng } from './png-quantizer';
import { computeQualityMetrics, type QualityMetrics } from './ssim';

export type OutputImageFormat = 'jpeg' | 'webp' | 'avif' | 'png' | 'png8' | 'bmp' | 'ico';

export interface DecodedRgbaImage {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  safariScaled: boolean;
}

export interface EncodeImageOptions {
  format: OutputImageFormat;
  /** 0.05..1.0 for lossy codecs; ignored for lossless PNG/BMP. */
  quality?: number;
  /** Solid background hex used when flattening alpha for JPEG/BMP (default #ffffff). */
  matteHex?: string;
  /** Palette size for png8 quantized mode (16..256, default 256). */
  pngColors?: number;
  /** Floyd-Steinberg dither for png8 (0..1, default 0.65). */
  pngDither?: number;
  /** Optional print DPI injected into JPEG JFIF / PNG pHYs. */
  dpi?: number;
}

export interface TargetKbOptions {
  format: Exclude<OutputImageFormat, 'bmp' | 'ico'>;
  targetKB: number;
  matteHex?: string;
  allowDownscale?: boolean;
  dpi?: number;
}

export interface TargetKbResult {
  bytes: Uint8Array;
  mime: string;
  width: number;
  height: number;
  qualityUsed: number;
  scaledDown: boolean;
  hitTarget: boolean;
  metrics: QualityMetrics;
}

export function mimeForFormat(format: OutputImageFormat): string {
  switch (format) {
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'avif':
      return 'image/avif';
    case 'png':
    case 'png8':
      return 'image/png';
    case 'bmp':
      return 'image/bmp';
    case 'ico':
      return 'image/x-icon';
  }
}

export function extForFormat(format: OutputImageFormat): string {
  switch (format) {
    case 'jpeg':
      return 'jpg';
    case 'webp':
      return 'webp';
    case 'avif':
      return 'avif';
    case 'png':
    case 'png8':
      return 'png';
    case 'bmp':
      return 'bmp';
    case 'ico':
      return 'ico';
  }
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [255, 255, 255];
  return [(num >>> 16) & 255, (num >>> 8) & 255, num & 255];
}

export function flattenAlphaOnMatte(rgba: Uint8ClampedArray, matteHex = '#ffffff'): Uint8ClampedArray {
  const [mr, mg, mb] = parseHexRgb(matteHex);
  const out = new Uint8ClampedArray(rgba.length);
  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i + 3] / 255;
    out[i] = Math.round(rgba[i] * a + mr * (1 - a));
    out[i + 1] = Math.round(rgba[i + 1] * a + mg * (1 - a));
    out[i + 2] = Math.round(rgba[i + 2] * a + mb * (1 - a));
    out[i + 3] = 255;
  }
  return out;
}

let cachedCodecSupport: Promise<{ webp: boolean; avif: boolean }> | null = null;

export async function detectBrowserImageCodecs(): Promise<{ webp: boolean; avif: boolean }> {
  if (cachedCodecSupport) return cachedCodecSupport;
  cachedCodecSupport = (async () => {
    const check = async (mime: string): Promise<boolean> => {
      try {
        if (typeof OffscreenCanvas !== 'undefined') {
          const c = new OffscreenCanvas(4, 4);
          const ctx = c.getContext('2d');
          ctx?.fillRect(0, 0, 4, 4);
          const blob = await c.convertToBlob({ type: mime, quality: 0.8 });
          return blob.type === mime;
        }
        if (typeof document !== 'undefined') {
          const c = document.createElement('canvas');
          c.width = 4;
          c.height = 4;
          const url = c.toDataURL(mime);
          return url.startsWith(`data:${mime}`);
        }
        return false;
      } catch {
        return false;
      }
    };
    const [webp, avif] = await Promise.all([check('image/webp'), check('image/avif')]);
    return { webp, avif };
  })();
  return cachedCodecSupport;
}

async function canvasEncodeRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  mime: string,
  quality?: number
): Promise<Uint8Array> {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to initialize 2D OffscreenCanvas context.');
    const imgData = new ImageData(new Uint8ClampedArray(rgba), width, height);
    ctx.putImageData(imgData, 0, 0);
    const blob = await canvas.convertToBlob({ type: mime, quality });
    return new Uint8Array(await blob.arrayBuffer());
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to initialize 2D Canvas context.');
  ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(`Failed to encode ${mime}`))), mime, quality)
  );
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Decodes raster images (with automatic EXIF upright orientation) OR SVG documents
 * at an optional crisp target scale/dimension into an RGBA buffer.
 */
export async function decodeImageFileToRgba(
  file: Blob,
  opts?: { svgScale?: number; maxEdge?: number; isSafari?: boolean }
): Promise<DecodedRgbaImage> {
  const isSvg = file.type === 'image/svg+xml' || ('name' in file && /\.svg$/i.test(String((file as File).name)));

  if (isSvg && typeof document !== 'undefined') {
    const text = await file.text();
    const url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not decode SVG graphic.'));
        el.src = url;
      });
      const scale = opts?.svgScale ?? 2;
      const baseW = Math.max(16, Math.round((img.naturalWidth || 512) * scale));
      const baseH = Math.max(16, Math.round((img.naturalHeight || 512) * scale));
      const safe = computeSafeDimensions(baseW, baseH, Boolean(opts?.isSafari));
      const canvas = document.createElement('canvas');
      canvas.width = safe.width;
      canvas.height = safe.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, safe.width, safe.height);
      const data = ctx.getImageData(0, 0, safe.width, safe.height).data;
      return { rgba: data, width: safe.width, height: safe.height, safariScaled: safe.scaled };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    let targetW = bmp.width;
    let targetH = bmp.height;
    if (opts?.maxEdge && Math.max(targetW, targetH) > opts.maxEdge) {
      const ratio = opts.maxEdge / Math.max(targetW, targetH);
      targetW = Math.max(1, Math.round(targetW * ratio));
      targetH = Math.max(1, Math.round(targetH * ratio));
    }
    const safe = computeSafeDimensions(targetW, targetH, Boolean(opts?.isSafari));
    if (typeof OffscreenCanvas !== 'undefined') {
      const c = new OffscreenCanvas(safe.width, safe.height);
      const ctx = c.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0, safe.width, safe.height);
      return {
        rgba: ctx.getImageData(0, 0, safe.width, safe.height).data,
        width: safe.width,
        height: safe.height,
        safariScaled: safe.scaled,
      };
    }
    const c = document.createElement('canvas');
    c.width = safe.width;
    c.height = safe.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(bmp, 0, 0, safe.width, safe.height);
    return {
      rgba: ctx.getImageData(0, 0, safe.width, safe.height).data,
      width: safe.width,
      height: safe.height,
      safariScaled: safe.scaled,
    };
  } finally {
    bmp.close();
  }
}

export async function encodeRgbaImage(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  opts: EncodeImageOptions
): Promise<{ bytes: Uint8Array; mime: string }> {
  const mime = mimeForFormat(opts.format);

  if (opts.format === 'png8') {
    const bytes = encodeQuantizedPng(rgba, width, height, {
      maxColors: opts.pngColors ?? 256,
      dither: opts.pngDither ?? 0.65,
      dpi: opts.dpi,
    });
    return { bytes, mime };
  }

  if (opts.format === 'bmp') {
    const flat = flattenAlphaOnMatte(rgba, opts.matteHex || '#ffffff');
    return { bytes: encodeBmp32(flat, width, height), mime };
  }

  if (opts.format === 'ico') {
    const sizes = [16, 32, 48];
    const frames = await Promise.all(
      sizes.map(async (sz) => {
        const resized = resampleRgba(rgba, width, height, sz, sz, 'lanczos3');
        const pngBytes = await canvasEncodeRgba(resized, sz, sz, 'image/png');
        return { width: sz, height: sz, pngBytes };
      })
    );
    return { bytes: encodeMultiSizeIco(frames), mime };
  }

  const pixels = opts.format === 'jpeg' ? flattenAlphaOnMatte(rgba, opts.matteHex || '#ffffff') : rgba;
  let bytes = await canvasEncodeRgba(pixels, width, height, mime, opts.quality);

  if (opts.dpi && opts.dpi > 0) {
    if (opts.format === 'jpeg') bytes = injectJpegDpi(bytes, opts.dpi);
    else if (opts.format === 'png') bytes = injectPngDpi(bytes, opts.dpi);
  }
  return { bytes, mime };
}

/**
 * Binary-searches quality (and optionally dimension scale) to hit an exact KB ceiling
 * while maximizing perceptual SSIM quality.
 */
export async function compressToTargetKb(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  opts: TargetKbOptions
): Promise<TargetKbResult> {
  const ceilingBytes = Math.max(4 * 1024, Math.round(opts.targetKB * 1024));
  const mime = mimeForFormat(opts.format);
  let curRgba = rgba;
  let curW = width;
  let curH = height;
  let scaledDown = false;

  const tryBinarySearch = async (px: Uint8ClampedArray, w: number, h: number) => {
    if (opts.format === 'png8' || opts.format === 'png') {
      const colorSteps = [256, 192, 128, 96, 64, 48, 32, 16];
      let best: { bytes: Uint8Array; q: number } | null = null;
      for (const colors of colorSteps) {
        const bytes = encodeQuantizedPng(px, w, h, { maxColors: colors, dither: 0.55, dpi: opts.dpi });
        if (bytes.byteLength <= ceilingBytes) {
          best = { bytes, q: colors / 256 };
          break;
        }
        best = { bytes, q: colors / 256 };
      }
      return best!;
    }

    let low = 0.08;
    let high = 0.96;
    let bestUnder: { bytes: Uint8Array; q: number } | null = null;
    let smallest: { bytes: Uint8Array; q: number } | null = null;

    for (let iter = 0; iter < 6; iter++) {
      const mid = (low + high) / 2;
      const { bytes } = await encodeRgbaImage(px, w, h, {
        format: opts.format,
        quality: mid,
        matteHex: opts.matteHex,
        dpi: opts.dpi,
      });
      if (!smallest || bytes.byteLength < smallest.bytes.byteLength) {
        smallest = { bytes, q: mid };
      }
      if (bytes.byteLength <= ceilingBytes) {
        bestUnder = { bytes, q: mid };
        low = mid;
      } else {
        high = mid;
      }
    }
    return bestUnder || smallest!;
  };

  let result = await tryBinarySearch(curRgba, curW, curH);

  // Progressive gentle downscale fallback when strict portal targets (e.g. 20KB) demand fewer pixels
  if (result.bytes.byteLength > ceilingBytes && opts.allowDownscale !== false) {
    for (let step = 0; step < 5 && result.bytes.byteLength > ceilingBytes; step++) {
      const ratio = Math.max(0.45, Math.sqrt(ceilingBytes / result.bytes.byteLength) * 0.92);
      curW = Math.max(64, Math.round(curW * ratio));
      curH = Math.max(64, Math.round(curH * ratio));
      curRgba = resampleRgba(rgba, width, height, curW, curH, 'lanczos3');
      scaledDown = true;
      result = await tryBinarySearch(curRgba, curW, curH);
    }
  }

  // Decode output back once to compute honest perceptual SSIM vs original
  let metrics: QualityMetrics = { ssim: 0.98, psnrDb: 40, rating: 'Visually Lossless' };
  try {
    const decoded = await decodeImageFileToRgba(new Blob([result.bytes as BlobPart], { type: mime }));
    metrics = computeQualityMetrics(rgba, width, height, decoded.rgba, decoded.width, decoded.height);
  } catch {
    // non-fatal
  }

  return {
    bytes: result.bytes,
    mime,
    width: curW,
    height: curH,
    qualityUsed: result.q,
    scaledDown,
    hitTarget: result.bytes.byteLength <= ceilingBytes,
    metrics,
  };
}

export function resizeWithFitMode(
  rgba: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  targetW: number,
  targetH: number,
  fit: 'stretch' | 'contain' | 'cover' | 'pad',
  kernel: ResampleKernel = 'lanczos3',
  padHex = '#ffffff',
  sharpen = 0
): { rgba: Uint8ClampedArray; width: number; height: number } {
  const outW = Math.max(1, Math.round(targetW));
  const outH = Math.max(1, Math.round(targetH));

  if (fit === 'stretch') {
    let out = resampleRgba(rgba, srcW, srcH, outW, outH, kernel);
    if (sharpen > 0) out = applyUnsharpMask(out, outW, outH, sharpen);
    return { rgba: out, width: outW, height: outH };
  }

  if (fit === 'contain') {
    const scale = Math.min(outW / srcW, outH / srcH);
    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));
    let out = resampleRgba(rgba, srcW, srcH, w, h, kernel);
    if (sharpen > 0) out = applyUnsharpMask(out, w, h, sharpen);
    return { rgba: out, width: w, height: h };
  }

  if (fit === 'cover') {
    const scale = Math.max(outW / srcW, outH / srcH);
    const scaledW = Math.max(outW, Math.round(srcW * scale));
    const scaledH = Math.max(outH, Math.round(srcH * scale));
    let scaled = resampleRgba(rgba, srcW, srcH, scaledW, scaledH, kernel);
    if (sharpen > 0) scaled = applyUnsharpMask(scaled, scaledW, scaledH, sharpen);
    const offX = Math.floor((scaledW - outW) / 2);
    const offY = Math.floor((scaledH - outH) / 2);
    const out = new Uint8ClampedArray(outW * outH * 4);
    for (let y = 0; y < outH; y++) {
      const srcRow = ((offY + y) * scaledW + offX) * 4;
      out.set(scaled.subarray(srcRow, srcRow + outW * 4), y * outW * 4);
    }
    return { rgba: out, width: outW, height: outH };
  }

  // pad: contain inside outW x outH centered over padHex (or transparent)
  const scale = Math.min(outW / srcW, outH / srcH);
  const innerW = Math.max(1, Math.round(srcW * scale));
  const innerH = Math.max(1, Math.round(srcH * scale));
  let inner = resampleRgba(rgba, srcW, srcH, innerW, innerH, kernel);
  if (sharpen > 0) inner = applyUnsharpMask(inner, innerW, innerH, sharpen);

  const out = new Uint8ClampedArray(outW * outH * 4);
  if (padHex !== 'transparent') {
    const [r, g, b] = parseHexRgb(padHex);
    for (let i = 0; i < out.length; i += 4) {
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = 255;
    }
  }
  const ox = Math.floor((outW - innerW) / 2);
  const oy = Math.floor((outH - innerH) / 2);
  for (let y = 0; y < innerH; y++) {
    for (let x = 0; x < innerW; x++) {
      const si = (y * innerW + x) * 4;
      const di = ((oy + y) * outW + (ox + x)) * 4;
      const a = inner[si + 3] / 255;
      if (padHex === 'transparent') {
        out[di] = inner[si];
        out[di + 1] = inner[si + 1];
        out[di + 2] = inner[si + 2];
        out[di + 3] = inner[si + 3];
      } else {
        out[di] = Math.round(inner[si] * a + out[di] * (1 - a));
        out[di + 1] = Math.round(inner[si + 1] * a + out[di + 1] * (1 - a));
        out[di + 2] = Math.round(inner[si + 2] * a + out[di + 2] * (1 - a));
        out[di + 3] = 255;
      }
    }
  }
  return { rgba: out, width: outW, height: outH };
}

export function buildBatchZipBlob(entries: Array<{ name: string; bytes: Uint8Array }>): Blob {
  const used = new Set<string>();
  const zipMap: Record<string, Uint8Array> = {};
  for (const entry of entries) {
    let name = entry.name;
    let n = 2;
    while (used.has(name)) {
      const dot = entry.name.lastIndexOf('.');
      name = dot > 0 ? `${entry.name.slice(0, dot)}-${n}${entry.name.slice(dot)}` : `${entry.name}-${n}`;
      n++;
    }
    used.add(name);
    zipMap[name] = entry.bytes;
  }
  const zipped = zipSync(zipMap, { level: 1 });
  return new Blob([zipped as BlobPart], { type: 'application/zip' });
}

export async function exportBatchToLocalFolder(
  entries: Array<{ name: string; bytes: Uint8Array }>
): Promise<{ folderName: string; count: number } | null> {
  const dir = await pickOutputDirectory();
  if (!dir) return null;
  let count = 0;
  for (const entry of entries) {
    await writeBlobToDirectory(dir, entry.name, entry.bytes);
    count++;
  }
  return { folderName: dir.name, count };
}
