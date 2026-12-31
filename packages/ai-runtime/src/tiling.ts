/**
 * Overlap-tile scheduler and feather-weighted blender for local WebGPU/WASM
 * high-resolution vision models (Real-ESRGAN / SPAN 2x-4x upscalers, Big-LaMa
 * inpainting, and BiRefNet-HR matting) to prevent browser VRAM OOM up to 8K/16K.
 */

export interface TileRect {
  index: number;
  total: number;
  /** Source pixel coordinates (inclusive start, exclusive end via width/height). */
  srcX: number;
  srcY: number;
  srcW: number;
  srcH: number;
  /** Overlap margins on each side in source pixels. */
  padLeft: number;
  padTop: number;
  padRight: number;
  padBottom: number;
}

export function computeOverlapTiles(
  width: number,
  height: number,
  tileSize = 256,
  overlap = 24
): TileRect[] {
  if (width <= 0 || height <= 0) return [];
  const safeTile = Math.max(32, Math.floor(tileSize));
  const safeOverlap = Math.max(0, Math.min(Math.floor(overlap), Math.floor(safeTile / 3)));
  const step = Math.max(16, safeTile - safeOverlap * 2);

  const xs: number[] = [];
  for (let x = 0; x < width; x += step) {
    xs.push(x);
    if (x + safeTile >= width) break;
  }
  const ys: number[] = [];
  for (let y = 0; y < height; y += step) {
    ys.push(y);
    if (y + safeTile >= height) break;
  }

  const raw: Omit<TileRect, 'index' | 'total'>[] = [];
  for (let row = 0; row < ys.length; row++) {
    for (let col = 0; col < xs.length; col++) {
      const srcX = xs[col];
      const srcY = ys[row];
      const srcW = Math.min(safeTile, width - srcX);
      const srcH = Math.min(safeTile, height - srcY);
      raw.push({
        srcX,
        srcY,
        srcW,
        srcH,
        padLeft: col > 0 ? safeOverlap : 0,
        padTop: row > 0 ? safeOverlap : 0,
        padRight: col < xs.length - 1 ? safeOverlap : 0,
        padBottom: row < ys.length - 1 ? safeOverlap : 0,
      });
    }
  }

  return raw.map((r, index) => ({ ...r, index, total: raw.length }));
}

/**
 * Accumulates RGBA tiles into an output RGBA buffer using linear ramp feathering
 * across overlap seams so tile boundaries are completely invisible.
 */
export class TiledRgbaAccumulator {
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  private readonly accum: Float32Array;
  private readonly weights: Float32Array;

  constructor(srcWidth: number, srcHeight: number, scale = 1) {
    this.scale = scale;
    this.width = Math.round(srcWidth * scale);
    this.height = Math.round(srcHeight * scale);
    this.accum = new Float32Array(this.width * this.height * 4);
    this.weights = new Float32Array(this.width * this.height);
  }

  addTile(tile: TileRect, rgba: Uint8ClampedArray | Uint8Array): void {
    const s = this.scale;
    const outX0 = Math.round(tile.srcX * s);
    const outY0 = Math.round(tile.srcY * s);
    const outW = Math.round(tile.srcW * s);
    const outH = Math.round(tile.srcH * s);
    const featherL = Math.round(tile.padLeft * s);
    const featherT = Math.round(tile.padTop * s);
    const featherR = Math.round(tile.padRight * s);
    const featherB = Math.round(tile.padBottom * s);

    for (let y = 0; y < outH; y++) {
      const gy = outY0 + y;
      if (gy < 0 || gy >= this.height) continue;
      let wy = 1;
      if (featherT > 0 && y < featherT) wy = Math.min(wy, (y + 1) / (featherT + 1));
      if (featherB > 0 && y >= outH - featherB) wy = Math.min(wy, (outH - y) / (featherB + 1));

      for (let x = 0; x < outW; x++) {
        const gx = outX0 + x;
        if (gx < 0 || gx >= this.width) continue;
        let wx = 1;
        if (featherL > 0 && x < featherL) wx = Math.min(wx, (x + 1) / (featherL + 1));
        if (featherR > 0 && x >= outW - featherR) wx = Math.min(wx, (outW - x) / (featherR + 1));

        const w = Math.max(0.001, wx * wy);
        const srcIdx = (y * outW + x) * 4;
        const dstPx = gy * this.width + gx;
        const dstIdx = dstPx * 4;

        this.accum[dstIdx] += rgba[srcIdx] * w;
        this.accum[dstIdx + 1] += rgba[srcIdx + 1] * w;
        this.accum[dstIdx + 2] += rgba[srcIdx + 2] * w;
        this.accum[dstIdx + 3] += rgba[srcIdx + 3] * w;
        this.weights[dstPx] += w;
      }
    }
  }

  finalize(): Uint8ClampedArray {
    const out = new Uint8ClampedArray(this.width * this.height * 4);
    const pxCount = this.width * this.height;
    for (let p = 0; p < pxCount; p++) {
      const w = this.weights[p] || 1;
      const i = p * 4;
      out[i] = Math.round(this.accum[i] / w);
      out[i + 1] = Math.round(this.accum[i + 1] / w);
      out[i + 2] = Math.round(this.accum[i + 2] / w);
      out[i + 3] = Math.round(this.accum[i + 3] / w);
    }
    return out;
  }
}
