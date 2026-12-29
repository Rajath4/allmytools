/**
 * Edge refinement algorithms for alpha mattes:
 * 1. Foreground color decontamination: removes background color bleed from
 *    semi-transparent hair/fur/clothing edge pixels (0.02 < alpha < 0.96).
 * 2. Edge choke/expand & separable box feather filter.
 */
export function decontaminateForeground(
  rgba: Uint8ClampedArray,
  alpha: Uint8ClampedArray,
  width: number,
  height: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  const total = width * height;

  // Estimate dominant background color from low-alpha border pixels
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  let bgCount = 0;
  const stride = Math.max(1, Math.floor(total / 2500));

  for (let i = 0; i < total; i += stride) {
    if (alpha[i] < 16) {
      const p = i * 4;
      bgR += rgba[p];
      bgG += rgba[p + 1];
      bgB += rgba[p + 2];
      bgCount++;
    }
  }

  if (bgCount === 0) return out;
  bgR /= bgCount;
  bgG /= bgCount;
  bgB /= bgCount;

  // Build quick nearest-confident-foreground color estimate via small local neighborhood
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const aByte = alpha[idx];
      const p = idx * 4;
      out[p + 3] = aByte;

      // Only decontaminate semi-transparent transition pixels
      if (aByte < 6 || aByte > 245) continue;

      const a = aByte / 255;
      // Unmix observed C = a * F + (1 - a) * B  =>  F = (C - (1 - a) * B) / a
      let fR = (rgba[p] - (1 - a) * bgR) / Math.max(0.22, a);
      let fG = (rgba[p + 1] - (1 - a) * bgG) / Math.max(0.22, a);
      let fB = (rgba[p + 2] - (1 - a) * bgB) / Math.max(0.22, a);

      // Pull softly toward strongest opaque neighbor to prevent ringing
      let nR = 0;
      let nG = 0;
      let nB = 0;
      let nW = 0;
      const rad = 2;
      for (let dy = -rad; dy <= rad; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;
        for (let dx = -rad; dx <= rad; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= width) continue;
          const nIdx = ny * width + nx;
          const na = alpha[nIdx];
          if (na >= 220) {
            const np = nIdx * 4;
            nR += rgba[np];
            nG += rgba[np + 1];
            nB += rgba[np + 2];
            nW++;
          }
        }
      }

      if (nW > 0) {
        nR /= nW;
        nG /= nW;
        nB /= nW;
        const mix = 0.55;
        fR = fR * (1 - mix) + nR * mix;
        fG = fG * (1 - mix) + nG * mix;
        fB = fB * (1 - mix) + nB * mix;
      }

      out[p] = Math.max(0, Math.min(255, Math.round(fR)));
      out[p + 1] = Math.max(0, Math.min(255, Math.round(fG)));
      out[p + 2] = Math.max(0, Math.min(255, Math.round(fB)));
    }
  }

  return out;
}

/**
 * Applies optional choke/expand bias (-12..12) and feather smoothing radius (0..8)
 * directly to an alpha channel without allocating large temporary buffers.
 */
export function refineAlphaMatte(
  alpha: Uint8ClampedArray,
  width: number,
  height: number,
  choke = 0,
  feather = 0
): Uint8ClampedArray {
  let curr = new Uint8ClampedArray(alpha);

  if (choke !== 0) {
    // Shift alpha threshold curve smoothly (positive choke tightens edges, negative expands)
    const shift = choke * 4.5;
    const slope = 1 + Math.abs(choke) * 0.08;
    for (let i = 0; i < curr.length; i++) {
      const v = (curr[i] - 127.5 - shift) * slope + 127.5;
      curr[i] = Math.max(0, Math.min(255, Math.round(v)));
    }
  }

  const r = Math.min(8, Math.max(0, Math.round(feather)));
  if (r > 0) {
    const tmp = new Uint8ClampedArray(curr.length);
    const out = new Uint8ClampedArray(curr.length);
    const win = r * 2 + 1;

    // Horizontal pass
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let k = -r; k <= r; k++) {
          const sx = Math.max(0, Math.min(width - 1, x + k));
          sum += curr[row + sx];
        }
        tmp[row + x] = Math.round(sum / win);
      }
    }

    // Vertical pass
    for (let x = 0; x < width; x++) {
      for (let y = 0; y < height; y++) {
        let sum = 0;
        for (let k = -r; k <= r; k++) {
          const sy = Math.max(0, Math.min(height - 1, y + k));
          sum += tmp[sy * width + x];
        }
        out[y * width + x] = Math.round(sum / win);
      }
    }
    curr = out;
  }

  return curr;
}
