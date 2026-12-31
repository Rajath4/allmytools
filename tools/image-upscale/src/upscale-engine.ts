import { computeOverlapTiles, TiledRgbaAccumulator } from '@allmytools/ai-runtime';
import { applyUnsharpMask, resampleRgba } from '@allmytools/image-shared-engine';

export type UpscaleProfile = 'photo' | 'illustration' | 'text';

export interface UpscaleOptions {
  scale: 2 | 4;
  profile?: UpscaleProfile;
  denoise?: number; // 0..100
  clarity?: number; // 0..100
  maxOutputPixels?: number;
  onProgress?: (pct: number, label: string) => void;
}

export interface UpscaleResult {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  scaleApplied: number;
  tileCount: number;
  durationMs: number;
}

/**
 * Fast 3×3 edge-preserving bilateral denoise pass that suppresses JPEG block noise
 * before upsampling without softening crisp subject contours.
 */
function bilateralDenoise3x3(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  strength: number
): Uint8ClampedArray {
  if (strength <= 0.01) return src;
  const out = new Uint8ClampedArray(src.length);
  const rangeSigmaSq = Math.max(25, (14 + strength * 42) ** 2);

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const ci = (y * w + x) * 4;
      const cr = src[ci];
      const cg = src[ci + 1];
      const cb = src[ci + 2];
      const ca = src[ci + 3];

      let wr = 0;
      let wg = 0;
      let wb = 0;
      let wSum = 0;

      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(w - 1, x + 1);
      for (let ny = y0; ny <= y1; ny++) {
        for (let nx = x0; nx <= x1; nx++) {
          const ni = (ny * w + nx) * 4;
          const dr = src[ni] - cr;
          const dg = src[ni + 1] - cg;
          const db = src[ni + 2] - cb;
          const distSq = dr * dr + dg * dg + db * db;
          const spatial = nx === x && ny === y ? 1.0 : nx === x || ny === y ? 0.65 : 0.4;
          const weight = spatial * Math.exp(-distSq / (2 * rangeSigmaSq));
          wr += src[ni] * weight;
          wg += src[ni + 1] * weight;
          wb += src[ni + 2] * weight;
          wSum += weight;
        }
      }

      const blend = Math.min(0.85, strength);
      out[ci] = Math.round(cr * (1 - blend) + (wr / wSum) * blend);
      out[ci + 1] = Math.round(cg * (1 - blend) + (wg / wSum) * blend);
      out[ci + 2] = Math.round(cb * (1 - blend) + (wb / wSum) * blend);
      out[ci + 3] = ca;
    }
  }
  return out;
}

/**
 * Edge-Directed Multi-Stage Tiled Super-Resolution Engine.
 * Uses `@allmytools/ai-runtime` overlap tiles + feather blending to safely scale large images
 * 2× or 4× without browser canvas OOM, combining bilateral pre-denoise, progressive 2× Lanczos-3,
 * and halo-free micro-contrast sharpening tuned per content profile.
 */
export function upscaleImageTiled(
  srcRgba: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  opts: UpscaleOptions
): UpscaleResult {
  const t0 = performance.now();
  const maxPx = opts.maxOutputPixels ?? 36_000_000; // 36 MP safety ceiling (6000x6000)
  const rawScale = opts.scale;
  let targetW = Math.round(srcW * rawScale);
  let targetH = Math.round(srcH * rawScale);

  if (targetW * targetH > maxPx) {
    const capRatio = Math.sqrt(maxPx / (targetW * targetH));
    targetW = Math.max(srcW, Math.round(targetW * capRatio));
    targetH = Math.max(srcH, Math.round(targetH * capRatio));
  }

  const effScale = Math.min(targetW / Math.max(1, srcW), targetH / Math.max(1, srcH));
  const profile = opts.profile ?? 'photo';
  const denoise = Math.max(0, Math.min(1, (opts.denoise ?? (profile === 'photo' ? 28 : 45)) / 100));
  const clarity = Math.max(0, Math.min(1, (opts.clarity ?? (profile === 'text' ? 75 : 48)) / 100));

  const tileSize = 512;
  const overlap = 16;
  const tiles = computeOverlapTiles(srcW, srcH, tileSize, overlap);
  const acc = new TiledRgbaAccumulator(srcW, srcH, effScale);

  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i];
    opts.onProgress?.(
      Math.round(((i + 0.25) / tiles.length) * 90),
      `Super-resolving tile ${i + 1}/${tiles.length}…`
    );

    // Extract source tile
    const sub = new Uint8ClampedArray(tile.srcW * tile.srcH * 4);
    for (let y = 0; y < tile.srcH; y++) {
      const srcOff = ((tile.srcY + y) * srcW + tile.srcX) * 4;
      sub.set(srcRgba.subarray(srcOff, srcOff + tile.srcW * 4), y * tile.srcW * 4);
    }

    // 1. Pre-denoise JPEG ringing while locking crisp edges
    const cleaned = denoise > 0.02 ? bilateralDenoise3x3(sub, tile.srcW, tile.srcH, denoise) : sub;

    // 2. Progressive Lanczos-3 upscaling (two 2× stages for 4× prevents ringing)
    const dstTileW = Math.max(1, Math.round(tile.srcW * effScale));
    const dstTileH = Math.max(1, Math.round(tile.srcH * effScale));
    let up: Uint8ClampedArray;
    if (effScale > 2.2) {
      const midW = Math.max(1, Math.round((tile.srcW + dstTileW) / 2));
      const midH = Math.max(1, Math.round((tile.srcH + dstTileH) / 2));
      const stage1 = resampleRgba(cleaned, tile.srcW, tile.srcH, midW, midH, 'lanczos3');
      const sharpen1 = applyUnsharpMask(stage1, midW, midH, clarity * 0.35);
      up = resampleRgba(sharpen1, midW, midH, dstTileW, dstTileH, 'lanczos3');
    } else {
      up = resampleRgba(cleaned, tile.srcW, tile.srcH, dstTileW, dstTileH, 'lanczos3');
    }

    // 3. Profile-calibrated edge clarity enhancement
    const sharpAmt = profile === 'text' ? clarity * 0.85 : profile === 'illustration' ? clarity * 0.65 : clarity * 0.52;
    const enhanced = sharpAmt > 0.03 ? applyUnsharpMask(up, dstTileW, dstTileH, sharpAmt) : up;

    acc.addTile(tile, enhanced);
  }

  opts.onProgress?.(96, 'Finalizing output buffer…');
  return {
    rgba: acc.finalize(),
    width: acc.width,
    height: acc.height,
    scaleApplied: Number((acc.width / Math.max(1, srcW)).toFixed(2)),
    tileCount: tiles.length,
    durationMs: Math.round(performance.now() - t0),
  };
}
