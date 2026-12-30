import { PDFDocument } from '@allmytools/pdf-shared-engine';
import { computeSafeDimensions, detectDeviceProfile } from '@allmytools/core-shell/client';

export type ScanFilter = 'magic' | 'document' | 'bw' | 'grayscale' | 'contrast' | 'original';

export interface Point {
  x: number;
  y: number;
}

/** Four corners in clockwise order [topLeft, topRight, bottomRight, bottomLeft], normalized to [0..1]. */
export type NormalizedQuad = [Point, Point, Point, Point];

export interface ScanProcessOptions {
  rotate?: number;
  filter?: ScanFilter;
  maxEdge?: number;
  autoCrop?: boolean;
  /** Explicit user-adjusted normalized quad (overrides autoCrop detection). */
  customQuad?: NormalizedQuad | null;
  brightness?: number; // -40..+40
  contrast?: number; // -40..+40
  quality?: number; // 0.6..0.95
}

export const FULL_PAGE_QUAD: NormalizedQuad = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

function luminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function orderQuad(points: Point[]): [Point, Point, Point, Point] {
  const sorted = [...points].sort((a, b) => a.y - b.y || a.x - b.x);
  const top = sorted.slice(0, 2).sort((a, b) => a.x - b.x);
  const bottom = sorted.slice(2).sort((a, b) => a.x - b.x);
  return [top[0], top[1], bottom[1], bottom[0]];
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function isConvexQuad(q: [Point, Point, Point, Point]): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i];
    const b = q[(i + 1) % 4];
    const c = q[(i + 2) % 4];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(cross) < 1e-3) return false;
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return true;
}

function hasReasonableAngles(q: [Point, Point, Point, Point]): boolean {
  for (let i = 0; i < 4; i++) {
    const prev = q[(i + 3) % 4];
    const curr = q[i];
    const next = q[(i + 1) % 4];
    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const mag = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
    if (mag < 1e-3) return false;
    const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / mag));
    const deg = (Math.acos(cos) * 180) / Math.PI;
    if (deg < 35 || deg > 145) return false;
  }
  return true;
}

/**
 * Detect a document quadrilateral from a downscaled RGBA image.
 * Applies 3x3 smoothing to reject desk texture noise, uses Sobel edges,
 * and validates convexity, interior angles, and minimum document area.
 */
export function detectDocumentQuad(image: {
  data: ArrayLike<number>;
  width: number;
  height: number;
}): [Point, Point, Point, Point] | null {
  const { width, height, data } = image;
  if (width < 24 || height < 24) return null;

  const rawGray = new Float32Array(width * height);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    rawGray[p] = luminance(data[i], data[i + 1], data[i + 2]);
  }

  // 3x3 box blur to suppress surface grain and sensor noise
  const gray = new Float32Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      gray[idx] =
        (rawGray[idx - width - 1] +
          rawGray[idx - width] +
          rawGray[idx - width + 1] +
          rawGray[idx - 1] +
          rawGray[idx] +
          rawGray[idx + 1] +
          rawGray[idx + width - 1] +
          rawGray[idx + width] +
          rawGray[idx + width + 1]) /
        9;
    }
  }

  const mag = new Float32Array(width * height);
  let maxMag = 0;
  for (let y = 2; y < height - 2; y++) {
    for (let x = 2; x < width - 2; x++) {
      const i = y * width + x;
      const gx =
        -gray[i - width - 1] +
        gray[i - width + 1] -
        2 * gray[i - 1] +
        2 * gray[i + 1] -
        gray[i + width - 1] +
        gray[i + width + 1];
      const gy =
        -gray[i - width - 1] -
        2 * gray[i - width] -
        gray[i - width + 1] +
        gray[i + width - 1] +
        2 * gray[i + width] +
        gray[i + width + 1];
      const m = Math.hypot(gx, gy);
      mag[i] = m;
      if (m > maxMag) maxMag = m;
    }
  }

  const thresh = Math.max(36, maxMag * 0.26);
  const edgePts: Point[] = [];
  for (let y = 3; y < height - 3; y += 2) {
    for (let x = 3; x < width - 3; x += 2) {
      if (mag[y * width + x] >= thresh) edgePts.push({ x, y });
    }
  }
  if (edgePts.length < 24) return null;

  const corners: Point[] = [
    edgePts.reduce((best, p) => (p.x + p.y < best.x + best.y ? p : best)),
    edgePts.reduce((best, p) => (p.x - p.y > best.x - best.y ? p : best)),
    edgePts.reduce((best, p) => (p.x + p.y > best.x + best.y ? p : best)),
    edgePts.reduce((best, p) => (p.y - p.x > best.y - best.x ? p : best)),
  ];
  const quad = orderQuad(corners);
  const area =
    Math.abs(
      quad[0].x * quad[1].y +
        quad[1].x * quad[2].y +
        quad[2].x * quad[3].y +
        quad[3].x * quad[0].y -
        (quad[0].y * quad[1].x +
          quad[1].y * quad[2].x +
          quad[2].y * quad[3].x +
          quad[3].y * quad[0].x)
    ) / 2;

  if (area < width * height * 0.18) return null;
  if (dist(quad[0], quad[1]) < width * 0.25 || dist(quad[0], quad[3]) < height * 0.25) return null;
  if (!isConvexQuad(quad) || !hasReasonableAngles(quad)) return null;
  return quad;
}

function solveHomography(src: Point[], dst: Point[]): number[] {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const u = dst[i].x;
    const v = dst[i].y;
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const n = 8;
  for (let i = 0; i < n; i++) {
    let max = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[max][i])) max = r;
    [A[i], A[max]] = [A[max], A[i]];
    [b[i], b[max]] = [b[max], b[i]];
    const pivot = A[i][i] || 1e-12;
    for (let c = i; c < n; c++) A[i][c] /= pivot;
    b[i] /= pivot;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = A[r][i];
      for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      b[r] -= f * b[i];
    }
  }
  return [...b, 1];
}

function applyH(h: number[], x: number, y: number): Point {
  const w = h[6] * x + h[7] * y + h[8];
  return { x: (h[0] * x + h[1] * y + h[2]) / w, y: (h[3] * x + h[4] * y + h[5]) / w };
}

function warpQuad(src: ImageData, quad: [Point, Point, Point, Point], outW: number, outH: number): ImageData {
  const dst: Point[] = [
    { x: 0, y: 0 },
    { x: outW - 1, y: 0 },
    { x: outW - 1, y: outH - 1 },
    { x: 0, y: outH - 1 },
  ];
  const h = solveHomography(dst, quad);
  const out = new ImageData(outW, outH);
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const p = applyH(h, x, y);
      const sx = Math.max(0, Math.min(src.width - 1, p.x));
      const sy = Math.max(0, Math.min(src.height - 1, p.y));
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const x1 = Math.min(src.width - 1, x0 + 1);
      const y1 = Math.min(src.height - 1, y0 + 1);
      const dx = sx - x0;
      const dy = sy - y0;
      const i00 = (y0 * src.width + x0) * 4;
      const i10 = (y0 * src.width + x1) * 4;
      const i01 = (y1 * src.width + x0) * 4;
      const i11 = (y1 * src.width + x1) * 4;
      const o = (y * outW + x) * 4;
      const w00 = (1 - dx) * (1 - dy);
      const w10 = dx * (1 - dy);
      const w01 = (1 - dx) * dy;
      const w11 = dx * dy;
      out.data[o] = src.data[i00] * w00 + src.data[i10] * w10 + src.data[i01] * w01 + src.data[i11] * w11;
      out.data[o + 1] = src.data[i00 + 1] * w00 + src.data[i10 + 1] * w10 + src.data[i01 + 1] * w01 + src.data[i11 + 1] * w11;
      out.data[o + 2] = src.data[i00 + 2] * w00 + src.data[i10 + 2] * w10 + src.data[i01 + 2] * w01 + src.data[i11 + 2] * w11;
      out.data[o + 3] = 255;
    }
  }
  return out;
}

function buildIntegral(channel: Float32Array, w: number, h: number): Float64Array {
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 1; y <= h; y++) {
    let row = 0;
    const rowOff = (y - 1) * w;
    const intRow = y * (w + 1);
    const prevRow = (y - 1) * (w + 1);
    for (let x = 1; x <= w; x++) {
      row += channel[rowOff + x - 1];
      integral[intRow + x] = integral[prevRow + x] + row;
    }
  }
  return integral;
}

function boxMean(integral: Float64Array, w: number, x0: number, y0: number, x1: number, y1: number): number {
  const area = (x1 - x0 + 1) * (y1 - y0 + 1);
  const stride = w + 1;
  return (
    (integral[(y1 + 1) * stride + (x1 + 1)] -
      integral[y0 * stride + (x1 + 1)] -
      integral[(y1 + 1) * stride + x0] +
      integral[y0 * stride + x0]) /
    area
  );
}

/**
 * Applies Adobe Scan-grade document filters:
 * - 'magic': Color-preserving local illumination normalization (pure white paper + crisp colored ink/stamps)
 * - 'document': Illumination-normalized anti-aliased grayscale print (crisp text, zero speckles)
 * - 'bw': Adaptive high-contrast B&W with minimum contrast floor (speckle-free receipts/fax)
 * - 'grayscale' / 'contrast' / 'original'
 */
export function applyScanFilter(
  image: { data: Uint8ClampedArray; width: number; height: number },
  filter: ScanFilter,
  opts?: { brightness?: number; contrast?: number }
): void {
  const d = image.data;
  const w = image.width;
  const h = image.height;
  const brightDelta = (opts?.brightness || 0) * 1.4;
  const contrastGain = 1 + (opts?.contrast || 0) / 80;

  if (filter === 'magic') {
    const n = w * h;
    const chR = new Float32Array(n);
    const chG = new Float32Array(n);
    const chB = new Float32Array(n);
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      chR[p] = d[i];
      chG[p] = d[i + 1];
      chB[p] = d[i + 2];
    }
    const intR = buildIntegral(chR, w, h);
    const intG = buildIntegral(chG, w, h);
    const intB = buildIntegral(chB, w, h);
    const radius = Math.max(14, Math.round(Math.min(w, h) / 28));

    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - radius);
      const y1 = Math.min(h - 1, y + radius);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - radius);
        const x1 = Math.min(w - 1, x + radius);
        const bgR = Math.max(60, boxMean(intR, w, x0, y0, x1, y1));
        const bgG = Math.max(60, boxMean(intG, w, x0, y0, x1, y1));
        const bgB = Math.max(60, boxMean(intB, w, x0, y0, x1, y1));
        const idx = (y * w + x) * 4;

        let r = Math.min(255, (d[idx] / bgR) * 252);
        let g = Math.min(255, (d[idx + 1] / bgG) * 252);
        let b = Math.min(255, (d[idx + 2] / bgB) * 252);

        // Snap near-white paper cleanly to pure #FFFFFF while keeping ink saturated & crisp
        const avg = (r + g + b) / 3;
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);
        if (avg > 234 && chroma < 18) {
          r = g = b = 255;
        } else {
          r = (r - 128) * 1.18 * contrastGain + 128 + brightDelta;
          g = (g - 128) * 1.18 * contrastGain + 128 + brightDelta;
          b = (b - 128) * 1.18 * contrastGain + 128 + brightDelta;
        }
        d[idx] = Math.max(0, Math.min(255, r));
        d[idx + 1] = Math.max(0, Math.min(255, g));
        d[idx + 2] = Math.max(0, Math.min(255, b));
      }
    }
    return;
  }

  if (filter === 'document' || filter === 'bw') {
    const gray = new Float32Array(w * h);
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      gray[p] = luminance(d[i], d[i + 1], d[i + 2]);
    }
    const integral = buildIntegral(gray, w, h);
    const radius = Math.max(10, Math.round(Math.min(w, h) / 34));

    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - radius);
      const y1 = Math.min(h - 1, y + radius);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - radius);
        const x1 = Math.min(w - 1, x + radius);
        const mean = boxMean(integral, w, x0, y0, x1, y1);
        const g = gray[y * w + x];
        let v: number;
        if (filter === 'bw') {
          // Adaptive threshold with contrast floor prevents speckles on uniform blank paper
          const isInk = g < mean * 0.9 && mean - g > 14;
          v = isInk ? 0 : 255;
        } else {
          // Anti-aliased clean print grayscale
          const norm = Math.min(255, (g / Math.max(60, mean)) * 252);
          const boosted = (norm - 138) * 1.48 * contrastGain + 148 + brightDelta;
          v = boosted > 232 ? 255 : Math.max(0, Math.min(255, boosted));
        }
        const i = (y * w + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = v;
      }
    }
    return;
  }

  if (filter === 'grayscale' || filter === 'contrast') {
    const baseGain = filter === 'contrast' ? 1.28 * contrastGain : contrastGain;
    for (let i = 0; i < d.length; i += 4) {
      let v = luminance(d[i], d[i + 1], d[i + 2]);
      v = Math.max(0, Math.min(255, (v - 128) * baseGain + 128 + brightDelta));
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    return;
  }

  // 'original' with optional fine-tune brightness/contrast
  if (brightDelta !== 0 || contrastGain !== 1) {
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.max(0, Math.min(255, (d[i] - 128) * contrastGain + 128 + brightDelta));
      d[i + 1] = Math.max(0, Math.min(255, (d[i + 1] - 128) * contrastGain + 128 + brightDelta));
      d[i + 2] = Math.max(0, Math.min(255, (d[i + 2] - 128) * contrastGain + 128 + brightDelta));
    }
  }
}

async function renderRotatedSource(
  source: Blob | ImageBitmap,
  rotateDeg: number,
  maxEdge: number
): Promise<HTMLCanvasElement> {
  const bmp =
    source instanceof Blob
      ? await createImageBitmap(source, { imageOrientation: 'from-image' })
      : source;
  const rotate = ((rotateDeg % 360) + 360) % 360;
  const swap = rotate === 90 || rotate === 270;
  const srcW = bmp.width;
  const srcH = bmp.height;
  const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
  const rawW = Math.max(1, Math.round((swap ? srcH : srcW) * scale));
  const rawH = Math.max(1, Math.round((swap ? srcW : srcH) * scale));
  const safe = computeSafeDimensions(rawW, rawH, detectDeviceProfile().isSafari);

  const canvas = document.createElement('canvas');
  canvas.width = safe.width;
  canvas.height = safe.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    if (source instanceof Blob) bmp.close();
    throw new Error('Canvas unavailable');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, safe.width, safe.height);
  ctx.translate(safe.width / 2, safe.height / 2);
  ctx.rotate((rotate * Math.PI) / 180);
  const drawW = swap ? safe.height : safe.width;
  const drawH = swap ? safe.width : safe.height;
  ctx.drawImage(bmp, -drawW / 2, -drawH / 2, drawW, drawH);
  if (source instanceof Blob) bmp.close();
  return canvas;
}

function detectQuadOnCanvas(canvas: HTMLCanvasElement): NormalizedQuad | null {
  const detectCanvas = document.createElement('canvas');
  const detectScale = Math.min(1, 480 / Math.max(canvas.width, canvas.height));
  detectCanvas.width = Math.max(32, Math.round(canvas.width * detectScale));
  detectCanvas.height = Math.max(32, Math.round(canvas.height * detectScale));
  const dctx = detectCanvas.getContext('2d');
  if (!dctx) return null;
  dctx.drawImage(canvas, 0, 0, detectCanvas.width, detectCanvas.height);
  const quad = detectDocumentQuad(dctx.getImageData(0, 0, detectCanvas.width, detectCanvas.height));
  if (!quad) return null;
  return quad.map((p) => ({
    x: Math.max(0, Math.min(1, p.x / detectCanvas.width)),
    y: Math.max(0, Math.min(1, p.y / detectCanvas.height)),
  })) as NormalizedQuad;
}

/** Generates a rotated source preview + auto-detected normalized quad for interactive 4-corner adjustment. */
export async function prepareCropStage(
  source: Blob,
  rotate = 0
): Promise<{ rawUrl: string; width: number; height: number; detectedQuad: NormalizedQuad | null }> {
  const canvas = await renderRotatedSource(source, rotate, 1400);
  const detectedQuad = detectQuadOnCanvas(canvas);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Preview encode failed'))), 'image/jpeg', 0.88)
  );
  return {
    rawUrl: URL.createObjectURL(blob),
    width: canvas.width,
    height: canvas.height,
    detectedQuad,
  };
}

function isFullPageQuad(q: NormalizedQuad): boolean {
  return (
    q[0].x <= 0.01 &&
    q[0].y <= 0.01 &&
    q[1].x >= 0.99 &&
    q[1].y <= 0.01 &&
    q[2].x >= 0.99 &&
    q[2].y >= 0.99 &&
    q[3].x <= 0.01 &&
    q[3].y >= 0.99
  );
}

export async function processScanImage(
  source: Blob | ImageBitmap,
  opts?: ScanProcessOptions
): Promise<{
  jpeg: Uint8Array;
  width: number;
  height: number;
  previewUrl: string;
  cropped: boolean;
  detectedQuad: NormalizedQuad | null;
  usedQuad: NormalizedQuad;
}> {
  const maxEdge = opts?.maxEdge ?? 2400;
  const canvas = await renderRotatedSource(source, opts?.rotate || 0, maxEdge);
  const ctx = canvas.getContext('2d')!;
  const dw = canvas.width;
  const dh = canvas.height;

  let image = ctx.getImageData(0, 0, dw, dh);
  let cropped = false;
  const detectedQuad = opts?.customQuad !== undefined ? null : detectQuadOnCanvas(canvas);
  const targetQuad =
    opts?.customQuad !== undefined
      ? opts.customQuad
      : opts?.autoCrop !== false
        ? detectedQuad
        : null;

  const usedQuad: NormalizedQuad = targetQuad || FULL_PAGE_QUAD;
  if (targetQuad && !isFullPageQuad(targetQuad)) {
    const pixelQuad = targetQuad.map((p) => ({
      x: Math.max(0, Math.min(dw - 1, p.x * dw)),
      y: Math.max(0, Math.min(dh - 1, p.y * dh)),
    })) as [Point, Point, Point, Point];
    const rawOutW = Math.max(32, Math.round(Math.max(dist(pixelQuad[0], pixelQuad[1]), dist(pixelQuad[3], pixelQuad[2]))));
    const rawOutH = Math.max(32, Math.round(Math.max(dist(pixelQuad[0], pixelQuad[3]), dist(pixelQuad[1], pixelQuad[2]))));
    const safeOut = computeSafeDimensions(rawOutW, rawOutH, detectDeviceProfile().isSafari);
    image = warpQuad(image, pixelQuad, safeOut.width, safeOut.height);
    cropped = true;
  }

  applyScanFilter(image, opts?.filter || 'magic', {
    brightness: opts?.brightness,
    contrast: opts?.contrast,
  });

  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d')!.putImageData(image, 0, 0);

  const quality = Math.max(0.55, Math.min(0.95, opts?.quality ?? 0.88));
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Scan encode failed'))), 'image/jpeg', quality)
  );
  return {
    jpeg: new Uint8Array(await blob.arrayBuffer()),
    width: image.width,
    height: image.height,
    previewUrl: URL.createObjectURL(blob),
    cropped,
    detectedQuad,
    usedQuad,
  };
}

export async function imagesToScanPdf(
  images: Array<{ bytes: Uint8Array; mime: string }>,
  opts?: {
    pageSize?: 'fit' | 'a4' | 'letter';
    orientation?: 'auto' | 'portrait' | 'landscape';
    marginPt?: number;
  }
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const margin = opts?.marginPt ?? 18;
  const orientation = opts?.orientation ?? 'auto';

  for (const img of images) {
    const embedded = img.mime.includes('png') ? await doc.embedPng(img.bytes) : await doc.embedJpg(img.bytes);
    if (!opts?.pageSize || opts.pageSize === 'fit') {
      const page = doc.addPage([embedded.width + margin * 2, embedded.height + margin * 2]);
      page.drawImage(embedded, { x: margin, y: margin, width: embedded.width, height: embedded.height });
    } else {
      const base = opts.pageSize === 'letter' ? { w: 612, h: 792 } : { w: 595.28, h: 841.89 };
      const isLandscape =
        orientation === 'landscape' ||
        (orientation === 'auto' && embedded.width > embedded.height * 1.05);
      const pw = isLandscape ? base.h : base.w;
      const ph = isLandscape ? base.w : base.h;
      const page = doc.addPage([pw, ph]);
      const maxW = Math.max(10, pw - margin * 2);
      const maxH = Math.max(10, ph - margin * 2);
      const scale = Math.min(maxW / embedded.width, maxH / embedded.height);
      const w = embedded.width * scale;
      const h = embedded.height * scale;
      page.drawImage(embedded, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
    }
  }
  return new Uint8Array(await doc.save({ useObjectStreams: true }));
}
