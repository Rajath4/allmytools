/**
 * Pure-TypeScript separable high-precision image resamplers:
 * - Lanczos-3 (a=3) for razor-sharp photographic & UI downscaling/upscaling
 * - Mitchell-Netravali (B=1/3, C=1/3) for artifact-free smooth bicubic scaling
 * - Nearest-Neighbor for crisp pixel-art & QR scaling
 *
 * Uses premultiplied alpha so transparent PNG edges never bleed dark fringes.
 */

export type ResampleKernel = 'lanczos3' | 'mitchell' | 'nearest';

function sinc(x: number): number {
  if (x === 0) return 1;
  const px = Math.PI * x;
  return Math.sin(px) / px;
}

function lanczos3Weight(x: number): number {
  const ax = Math.abs(x);
  if (ax >= 3) return 0;
  return sinc(ax) * sinc(ax / 3);
}

function mitchellWeight(x: number): number {
  const ax = Math.abs(x);
  if (ax >= 2) return 0;
  const ax2 = ax * ax;
  const ax3 = ax2 * ax;
  // B = 1/3, C = 1/3
  if (ax < 1) {
    return (7 * ax3 - 12 * ax2 + 5.3333333333) / 6;
  }
  return (-2.3333333333 * ax3 + 12 * ax2 - 20 * ax + 10.6666666667) / 6;
}

interface TapPlan {
  starts: Int32Array;
  counts: Int32Array;
  weights: Float32Array;
  maxTaps: number;
}

function buildPlan(srcLen: number, dstLen: number, kernel: 'lanczos3' | 'mitchell'): TapPlan {
  const radius = kernel === 'lanczos3' ? 3 : 2;
  const weightFn = kernel === 'lanczos3' ? lanczos3Weight : mitchellWeight;
  const ratio = srcLen / dstLen;
  const scale = ratio > 1 ? ratio : 1;
  const support = radius * scale;
  const maxTaps = Math.ceil(support * 2) + 2;

  const starts = new Int32Array(dstLen);
  const counts = new Int32Array(dstLen);
  const weights = new Float32Array(dstLen * maxTaps);

  for (let dst = 0; dst < dstLen; dst++) {
    const center = (dst + 0.5) * ratio - 0.5;
    const left = Math.max(0, Math.floor(center - support));
    const right = Math.min(srcLen - 1, Math.ceil(center + support));
    starts[dst] = left;
    const count = right - left + 1;
    counts[dst] = count;

    let sum = 0;
    const base = dst * maxTaps;
    for (let i = 0; i < count; i++) {
      const w = weightFn((left + i - center) / scale);
      weights[base + i] = w;
      sum += w;
    }
    if (sum !== 0) {
      const inv = 1 / sum;
      for (let i = 0; i < count; i++) weights[base + i] *= inv;
    } else {
      weights[base] = 1;
    }
  }

  return { starts, counts, weights, maxTaps };
}

export function resampleRgba(
  src: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  kernel: ResampleKernel = 'lanczos3'
): Uint8ClampedArray {
  const outW = Math.max(1, Math.round(dstW));
  const outH = Math.max(1, Math.round(dstH));
  if (outW === srcW && outH === srcH) return new Uint8ClampedArray(src);

  if (kernel === 'nearest') {
    const out = new Uint8ClampedArray(outW * outH * 4);
    for (let y = 0; y < outH; y++) {
      const sy = Math.min(srcH - 1, Math.floor((y * srcH) / outH));
      for (let x = 0; x < outW; x++) {
        const sx = Math.min(srcW - 1, Math.floor((x * srcW) / outW));
        const si = (sy * srcW + sx) * 4;
        const di = (y * outW + x) * 4;
        out[di] = src[si];
        out[di + 1] = src[si + 1];
        out[di + 2] = src[si + 2];
        out[di + 3] = src[si + 3];
      }
    }
    return out;
  }

  // Pass 1: Horizontal (premultiplied RGBA -> Float32Array [outW x srcH x 4])
  const hPlan = buildPlan(srcW, outW, kernel);
  const tmp = new Float32Array(outW * srcH * 4);

  for (let y = 0; y < srcH; y++) {
    const rowOff = y * srcW * 4;
    const dstRowOff = y * outW * 4;
    for (let x = 0; x < outW; x++) {
      const start = hPlan.starts[x];
      const count = hPlan.counts[x];
      const wBase = x * hPlan.maxTaps;
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let k = 0; k < count; k++) {
        const w = hPlan.weights[wBase + k];
        const si = rowOff + (start + k) * 4;
        const alpha = src[si + 3] / 255;
        r += src[si] * alpha * w;
        g += src[si + 1] * alpha * w;
        b += src[si + 2] * alpha * w;
        a += src[si + 3] * w;
      }
      const di = dstRowOff + x * 4;
      tmp[di] = r;
      tmp[di + 1] = g;
      tmp[di + 2] = b;
      tmp[di + 3] = a;
    }
  }

  // Pass 2: Vertical (Float32Array -> unpremultiplied Uint8ClampedArray)
  const vPlan = buildPlan(srcH, outH, kernel);
  const out = new Uint8ClampedArray(outW * outH * 4);

  for (let y = 0; y < outH; y++) {
    const start = vPlan.starts[y];
    const count = vPlan.counts[y];
    const wBase = y * vPlan.maxTaps;
    const dstRow = y * outW * 4;
    for (let x = 0; x < outW; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let k = 0; k < count; k++) {
        const w = vPlan.weights[wBase + k];
        const si = ((start + k) * outW + x) * 4;
        r += tmp[si] * w;
        g += tmp[si + 1] * w;
        b += tmp[si + 2] * w;
        a += tmp[si + 3] * w;
      }
      const clampedA = Math.max(0, Math.min(255, Math.round(a)));
      const di = dstRow + x * 4;
      if (clampedA > 0) {
        const invA = 255 / clampedA;
        out[di] = Math.max(0, Math.min(255, Math.round(r * invA)));
        out[di + 1] = Math.max(0, Math.min(255, Math.round(g * invA)));
        out[di + 2] = Math.max(0, Math.min(255, Math.round(b * invA)));
        out[di + 3] = clampedA;
      } else {
        out[di] = 0;
        out[di + 1] = 0;
        out[di + 2] = 0;
        out[di + 3] = 0;
      }
    }
  }

  return out;
}

/**
 * Lightweight 3x3 Unsharp Mask micro-sharpening to restore crisp edges after downscaling.
 * amount: 0..1 (e.g. 0.25 = subtle studio clarity)
 */
export function applyUnsharpMask(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  amount = 0.25
): Uint8ClampedArray {
  if (amount <= 0 || width < 3 || height < 3) return rgba;
  const out = new Uint8ClampedArray(rgba);
  const strength = Math.min(1.5, Math.max(0, amount));

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const blur =
          (rgba[((y - 1) * width + (x - 1)) * 4 + c] +
            rgba[((y - 1) * width + x) * 4 + c] * 2 +
            rgba[((y - 1) * width + (x + 1)) * 4 + c] +
            rgba[(y * width + (x - 1)) * 4 + c] * 2 +
            rgba[idx + c] * 4 +
            rgba[(y * width + (x + 1)) * 4 + c] * 2 +
            rgba[((y + 1) * width + (x - 1)) * 4 + c] +
            rgba[((y + 1) * width + x) * 4 + c] * 2 +
            rgba[((y + 1) * width + (x + 1)) * 4 + c]) /
          16;
        const val = rgba[idx + c] + (rgba[idx + c] - blur) * strength;
        out[idx + c] = Math.max(0, Math.min(255, Math.round(val)));
      }
    }
  }
  return out;
}
