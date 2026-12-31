/**
 * Perceptual quality metrics (SSIM & PSNR) computed on RGBA image buffers.
 * Uses Wang et al. 8x8 luminance windows (C1=(0.01*255)^2, C2=(0.03*255)^2)
 * so users get objective, enterprise-grade compression fidelity telemetry.
 */

export interface QualityMetrics {
  ssim: number;
  psnrDb: number;
  rating: 'Visually Lossless' | 'High Fidelity' | 'Balanced' | 'Compact';
}

function toLumaGrid(rgba: Uint8ClampedArray, w: number, h: number, maxDim = 256): { data: Float32Array; gw: number; gh: number } {
  const scale = Math.min(1, maxDim / Math.max(w, h));
  const gw = Math.max(8, Math.round(w * scale));
  const gh = Math.max(8, Math.round(h * scale));
  const data = new Float32Array(gw * gh);

  for (let y = 0; y < gh; y++) {
    const sy = Math.min(h - 1, Math.floor((y * h) / gh));
    for (let x = 0; x < gw; x++) {
      const sx = Math.min(w - 1, Math.floor((x * w) / gw));
      const i = (sy * w + sx) * 4;
      const a = rgba[i + 3] / 255;
      // Blend over neutral white for transparent pixels
      const r = rgba[i] * a + 255 * (1 - a);
      const g = rgba[i + 1] * a + 255 * (1 - a);
      const b = rgba[i + 2] * a + 255 * (1 - a);
      data[y * gw + x] = 0.299 * r + 0.587 * g + 0.114 * b;
    }
  }
  return { data, gw, gh };
}

export function computeQualityMetrics(
  origRgba: Uint8ClampedArray,
  origW: number,
  origH: number,
  optRgba: Uint8ClampedArray,
  optW: number,
  optH: number
): QualityMetrics {
  const targetMax = 256;
  const a = toLumaGrid(origRgba, origW, origH, targetMax);
  const b = toLumaGrid(optRgba, optW, optH, targetMax);

  // Align comparison dimensions cleanly if output was downscaled
  const gw = Math.min(a.gw, b.gw);
  const gh = Math.min(a.gh, b.gh);
  const C1 = 6.5025; // (0.01 * 255)^2
  const C2 = 58.5225; // (0.03 * 255)^2

  let mseSum = 0;
  let pxCount = 0;
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const va = a.data[Math.floor((y * a.gh) / gh) * a.gw + Math.floor((x * a.gw) / gw)];
      const vb = b.data[Math.floor((y * b.gh) / gh) * b.gw + Math.floor((x * b.gw) / gw)];
      const d = va - vb;
      mseSum += d * d;
      pxCount++;
    }
  }
  const mse = mseSum / Math.max(1, pxCount);
  const psnrDb = mse <= 0.0001 ? 99 : Math.min(99, 10 * Math.log10((255 * 255) / mse));

  const win = 8;
  let ssimTotal = 0;
  let windows = 0;
  for (let wy = 0; wy + win <= gh; wy += win) {
    for (let wx = 0; wx + win <= gw; wx += win) {
      let meanA = 0;
      let meanB = 0;
      const n = win * win;
      for (let dy = 0; dy < win; dy++) {
        for (let dx = 0; dx < win; dx++) {
          const va = a.data[Math.floor(((wy + dy) * a.gh) / gh) * a.gw + Math.floor(((wx + dx) * a.gw) / gw)];
          const vb = b.data[Math.floor(((wy + dy) * b.gh) / gh) * b.gw + Math.floor(((wx + dx) * b.gw) / gw)];
          meanA += va;
          meanB += vb;
        }
      }
      meanA /= n;
      meanB /= n;

      let varA = 0;
      let varB = 0;
      let cov = 0;
      for (let dy = 0; dy < win; dy++) {
        for (let dx = 0; dx < win; dx++) {
          const va = a.data[Math.floor(((wy + dy) * a.gh) / gh) * a.gw + Math.floor(((wx + dx) * a.gw) / gw)] - meanA;
          const vb = b.data[Math.floor(((wy + dy) * b.gh) / gh) * b.gw + Math.floor(((wx + dx) * b.gw) / gw)] - meanB;
          varA += va * va;
          varB += vb * vb;
          cov += va * vb;
        }
      }
      varA /= n - 1;
      varB /= n - 1;
      cov /= n - 1;

      const num = (2 * meanA * meanB + C1) * (2 * cov + C2);
      const den = (meanA * meanA + meanB * meanB + C1) * (varA + varB + C2);
      ssimTotal += num / den;
      windows++;
    }
  }

  const ssim = Math.max(0, Math.min(1, windows > 0 ? ssimTotal / windows : 1));
  const rating =
    ssim >= 0.97 ? 'Visually Lossless' : ssim >= 0.93 ? 'High Fidelity' : ssim >= 0.86 ? 'Balanced' : 'Compact';

  return { ssim, psnrDb, rating };
}
