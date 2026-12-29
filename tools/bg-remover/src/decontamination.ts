/**
 * State-of-the-art client-side alpha matting & edge refinement engine:
 * 1. Fast Multi-Level Foreground Estimation (Germer et al., 2020) — locally unmixes
 *    C = a*F + (1-a)*B across multi-colored backgrounds to eliminate hair/fur halos.
 * 2. Edge-Band Guided Image Filter (He, Sun, Tang, 2013) — O(N) native-resolution
 *    edge snapping restricted to the narrow boundary uncertainty ribbon.
 * 3. O(N) sliding-window alpha choke/feather refinement & noise-floor cleanup.
 * 4. O(N) exact Euclidean Distance Transform for perfectly round anti-aliased sticker outlines.
 */

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * O(N) separable sliding-window box blur on Float32Array (independent of radius).
 */
function boxBlurFloat(
  src: Float32Array,
  width: number,
  height: number,
  radius: number,
  tmpBuf?: Float32Array,
  outBuf?: Float32Array
): Float32Array {
  const n = width * height;
  const r = Math.max(1, Math.round(radius));
  const win = r * 2 + 1;
  const invWin = 1 / win;
  const tmp = tmpBuf && tmpBuf.length === n ? tmpBuf : new Float32Array(n);
  const out = outBuf && outBuf.length === n ? outBuf : new Float32Array(n);

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let sum = src[row] * (r + 1);
    for (let x = 1; x <= r; x++) {
      sum += src[row + Math.min(width - 1, x)];
    }
    tmp[row] = sum * invWin;
    for (let x = 1; x < width; x++) {
      const addIdx = Math.min(width - 1, x + r);
      const remIdx = Math.max(0, x - r - 1);
      sum += src[row + addIdx] - src[row + remIdx];
      tmp[row + x] = sum * invWin;
    }
  }

  // Vertical pass
  for (let x = 0; x < width; x++) {
    let sum = tmp[x] * (r + 1);
    for (let y = 1; y <= r; y++) {
      sum += tmp[Math.min(height - 1, y) * width + x];
    }
    out[x] = sum * invWin;
    for (let y = 1; y < height; y++) {
      const addY = Math.min(height - 1, y + r);
      const remY = Math.max(0, y - r - 1);
      sum += tmp[addY * width + x] - tmp[remY * width + x];
      out[y * width + x] = sum * invWin;
    }
  }

  return out;
}

/**
 * Strips invisible 1-3/255 background haze specks and locks >=253 solid foreground
 * while preserving the full continuous 4..252 soft matting gradient.
 */
export function cleanAlphaNoise(alpha: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(alpha.length);
  for (let i = 0; i < alpha.length; i++) {
    const a = alpha[i];
    if (a <= 3) out[i] = 0;
    else if (a >= 253) out[i] = 255;
    else out[i] = a;
  }
  return out;
}

/**
 * Edge-Band Guided Image Filter (He, Sun, Tang 2013):
 * Snaps upsampled neural alpha boundaries to true native-resolution RGB edges
 * strictly inside the narrow uncertain boundary ribbon so solid interior and
 * background semantics stay 100% intact.
 */
export function guidedEdgeRefine(
  rgba: Uint8ClampedArray,
  alpha: Uint8ClampedArray,
  width: number,
  height: number,
  radius?: number,
  eps = 0.0006
): Uint8ClampedArray {
  const n = width * height;
  if (n < 64) return new Uint8ClampedArray(alpha);

  // Tight radius preserves 1px thin structures (bicycle spokes, eyelashes, whiskers) without box halos
  const r = radius ?? Math.max(1, Math.min(3, Math.round(Math.max(width, height) / 700)));

  // Guide I = perceptual luminance in [0, 1], input p = alpha in [0, 1]
  const guide = new Float32Array(n);
  const p = new Float32Array(n);
  let hasEdge = false;

  for (let i = 0; i < n; i++) {
    const q = i * 4;
    guide[i] = (0.299 * rgba[q] + 0.587 * rgba[q + 1] + 0.114 * rgba[q + 2]) / 255;
    const a = alpha[i];
    p[i] = a / 255;
    if (a > 4 && a < 251) {
      hasEdge = true;
    }
  }

  if (!hasEdge) return new Uint8ClampedArray(alpha);

  const tmp = new Float32Array(n);
  const meanI = boxBlurFloat(guide, width, height, r, tmp);
  const meanP = boxBlurFloat(p, width, height, r, tmp);

  const corrBuf = new Float32Array(n);
  for (let i = 0; i < n; i++) corrBuf[i] = guide[i] * guide[i];
  const meanII = boxBlurFloat(corrBuf, width, height, r, tmp);

  for (let i = 0; i < n; i++) corrBuf[i] = guide[i] * p[i];
  const meanIP = boxBlurFloat(corrBuf, width, height, r, tmp);

  const aCoeff = new Float32Array(n);
  const bCoeff = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const varI = Math.max(0, meanII[i] - meanI[i] * meanI[i]);
    const covIP = meanIP[i] - meanI[i] * meanP[i];
    const a = covIP / (varI + eps);
    aCoeff[i] = a;
    bCoeff[i] = meanP[i] - a * meanI[i];
  }

  const meanA = boxBlurFloat(aCoeff, width, height, r, tmp);
  const meanB = boxBlurFloat(bCoeff, width, height, r, tmp);

  const out = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) {
    const origA = alpha[i];
    // Strictly preserve confident solid foreground and confident clean background
    // so 1px thin structures (spokes, wires, hairs) NEVER bleed a box halo onto flat walls!
    if (origA <= 4 || origA >= 251) {
      out[i] = origA;
      continue;
    }
    const guidedVal = clamp01(meanA[i] * guide[i] + meanB[i]);
    // Snap transition pixels sharply toward true native RGB edge (55% guided, 45% neural)
    const blended = p[i] * 0.45 + guidedVal * 0.55;
    out[i] = Math.round(clamp01(blended) * 255);
  }

  return cleanAlphaNoise(out);
}

interface PyramidLevel {
  w: number;
  h: number;
  ir: Float32Array;
  ig: Float32Array;
  ib: Float32Array;
  a: Float32Array;
}

function downsampleLevel(src: PyramidLevel): PyramidLevel {
  const w = Math.max(2, Math.ceil(src.w / 2));
  const h = Math.max(2, Math.ceil(src.h / 2));
  const n = w * h;
  const ir = new Float32Array(n);
  const ig = new Float32Array(n);
  const ib = new Float32Array(n);
  const a = new Float32Array(n);

  for (let y = 0; y < h; y++) {
    const sy0 = Math.min(src.h - 1, y * 2);
    const sy1 = Math.min(src.h - 1, sy0 + 1);
    const row0 = sy0 * src.w;
    const row1 = sy1 * src.w;
    const dstRow = y * w;

    for (let x = 0; x < w; x++) {
      const sx0 = Math.min(src.w - 1, x * 2);
      const sx1 = Math.min(src.w - 1, sx0 + 1);
      const i00 = row0 + sx0;
      const i10 = row0 + sx1;
      const i01 = row1 + sx0;
      const i11 = row1 + sx1;

      const idx = dstRow + x;
      ir[idx] = 0.25 * (src.ir[i00] + src.ir[i10] + src.ir[i01] + src.ir[i11]);
      ig[idx] = 0.25 * (src.ig[i00] + src.ig[i10] + src.ig[i01] + src.ig[i11]);
      ib[idx] = 0.25 * (src.ib[i00] + src.ib[i10] + src.ib[i01] + src.ib[i11]);
      a[idx] = 0.25 * (src.a[i00] + src.a[i10] + src.a[i01] + src.a[i11]);
    }
  }

  return { w, h, ir, ig, ib, a };
}

function upsampleChannel(src: Float32Array, sw: number, sh: number, dw: number, dh: number): Float32Array {
  const dst = new Float32Array(dw * dh);
  const scaleX = sw / dw;
  const scaleY = sh / dh;

  for (let y = 0; y < dh; y++) {
    const fy = (y + 0.5) * scaleY - 0.5;
    const y0 = Math.max(0, Math.min(sh - 1, Math.floor(fy)));
    const y1 = Math.min(sh - 1, y0 + 1);
    const ty = Math.max(0, Math.min(1, fy - y0));
    const ity = 1 - ty;
    const row0 = y0 * sw;
    const row1 = y1 * sw;
    const dstRow = y * dw;

    for (let x = 0; x < dw; x++) {
      const fx = (x + 0.5) * scaleX - 0.5;
      const x0 = Math.max(0, Math.min(sw - 1, Math.floor(fx)));
      const x1 = Math.min(sw - 1, x0 + 1);
      const tx = Math.max(0, Math.min(1, fx - x0));
      const itx = 1 - tx;

      const v0 = src[row0 + x0] * itx + src[row0 + x1] * tx;
      const v1 = src[row1 + x0] * itx + src[row1 + x1] * tx;
      dst[dstRow + x] = v0 * ity + v1 * ty;
    }
  }
  return dst;
}

/**
 * Computes the smooth multi-level foreground RGB color field F (Germer et al. 2020)
 * at working resolution (capped at maxSide=1024 for sub-60ms speed on 12 MP photos).
 */
export function estimateForegroundField(
  rgba: Uint8ClampedArray,
  alpha: Uint8ClampedArray,
  width: number,
  height: number,
  maxSide = 1024
): { fw: number; fh: number; fr: Float32Array; fg: Float32Array; fb: Float32Array } {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const fw = Math.max(2, Math.round(width * scale));
  const fh = Math.max(2, Math.round(height * scale));
  const n0 = fw * fh;

  const ir = new Float32Array(n0);
  const ig = new Float32Array(n0);
  const ib = new Float32Array(n0);
  const a0 = new Float32Array(n0);

  if (fw === width && fh === height) {
    for (let i = 0; i < n0; i++) {
      const p = i * 4;
      ir[i] = rgba[p] / 255;
      ig[i] = rgba[p + 1] / 255;
      ib[i] = rgba[p + 2] / 255;
      a0[i] = alpha[i] / 255;
    }
  } else {
    const sx = width / fw;
    const sy = height / fh;
    for (let y = 0; y < fh; y++) {
      const srcY = Math.min(height - 1, Math.floor((y + 0.5) * sy));
      const srcRow = srcY * width;
      const dstRow = y * fw;
      for (let x = 0; x < fw; x++) {
        const srcX = Math.min(width - 1, Math.floor((x + 0.5) * sx));
        const si = srcRow + srcX;
        const sp = si * 4;
        const di = dstRow + x;
        ir[di] = rgba[sp] / 255;
        ig[di] = rgba[sp + 1] / 255;
        ib[di] = rgba[sp + 2] / 255;
        a0[di] = alpha[si] / 255;
      }
    }
  }

  // Build coarse-to-fine pyramid down to <= 8px on shortest side
  const pyramid: PyramidLevel[] = [{ w: fw, h: fh, ir, ig, ib, a: a0 }];
  while (Math.min(pyramid[pyramid.length - 1].w, pyramid[pyramid.length - 1].h) > 8 && pyramid.length < 9) {
    pyramid.push(downsampleLevel(pyramid[pyramid.length - 1]));
  }

  let fr!: Float32Array;
  let fg!: Float32Array;
  let fb!: Float32Array;
  let br!: Float32Array;
  let bg!: Float32Array;
  let bb!: Float32Array;

  const reg = 0.005;

  for (let lvl = pyramid.length - 1; lvl >= 0; lvl--) {
    const cur = pyramid[lvl];
    const { w, h } = cur;

    if (lvl === pyramid.length - 1) {
      // Seed coarsest level with alpha-weighted global foreground/background averages
      // so F immediately starts near true foreground even on small or sparse masks
      let sumFgW = 0, sumFr = 0, sumFg = 0, sumFb = 0;
      let sumBgW = 0, sumBr = 0, sumBg = 0, sumBb = 0;
      const len = w * h;
      for (let i = 0; i < len; i++) {
        const a = cur.a[i];
        const fgW = a * a;
        const bgW = (1 - a) * (1 - a);
        sumFgW += fgW;
        sumFr += cur.ir[i] * fgW;
        sumFg += cur.ig[i] * fgW;
        sumFb += cur.ib[i] * fgW;
        sumBgW += bgW;
        sumBr += cur.ir[i] * bgW;
        sumBg += cur.ig[i] * bgW;
        sumBb += cur.ib[i] * bgW;
      }
      const avgFr = sumFgW > 1e-6 ? sumFr / sumFgW : 0.5;
      const avgFg = sumFgW > 1e-6 ? sumFg / sumFgW : 0.5;
      const avgFb = sumFgW > 1e-6 ? sumFb / sumFgW : 0.5;
      const avgBr = sumBgW > 1e-6 ? sumBr / sumBgW : 0.5;
      const avgBg = sumBgW > 1e-6 ? sumBg / sumBgW : 0.5;
      const avgBb = sumBgW > 1e-6 ? sumBb / sumBgW : 0.5;

      fr = new Float32Array(len);
      fg = new Float32Array(len);
      fb = new Float32Array(len);
      br = new Float32Array(len);
      bg = new Float32Array(len);
      bb = new Float32Array(len);
      for (let i = 0; i < len; i++) {
        const a = cur.a[i];
        fr[i] = a >= 0.9 ? cur.ir[i] : avgFr;
        fg[i] = a >= 0.9 ? cur.ig[i] : avgFg;
        fb[i] = a >= 0.9 ? cur.ib[i] : avgFb;
        br[i] = a <= 0.1 ? cur.ir[i] : avgBr;
        bg[i] = a <= 0.1 ? cur.ig[i] : avgBg;
        bb[i] = a <= 0.1 ? cur.ib[i] : avgBb;
      }
    } else {
      const prev = pyramid[lvl + 1];
      fr = upsampleChannel(fr, prev.w, prev.h, w, h);
      fg = upsampleChannel(fg, prev.w, prev.h, w, h);
      fb = upsampleChannel(fb, prev.w, prev.h, w, h);
      br = upsampleChannel(br, prev.w, prev.h, w, h);
      bg = upsampleChannel(bg, prev.w, prev.h, w, h);
      bb = upsampleChannel(bb, prev.w, prev.h, w, h);
    }

    // Small levels iterate deeply (sub-millisecond); finest full-size level needs only 2 refinement passes
    const maxDim = Math.max(w, h);
    const nIter = maxDim <= 32 ? 12 : maxDim <= 128 ? 6 : maxDim <= 384 ? 4 : 2;
    const wMinus1 = w - 1;
    const hMinus1 = h - 1;

    for (let iter = 0; iter < nIter; iter++) {
      const forward = (iter & 1) === 0;
      const yStart = forward ? 0 : hMinus1;
      const yEnd = forward ? h : -1;
      const yStep = forward ? 1 : -1;
      const xStart = forward ? 0 : wMinus1;
      const xEnd = forward ? w : -1;
      const xStep = forward ? 1 : -1;

      for (let y = yStart; y !== yEnd; y += yStep) {
        const row = y * w;
        const rowUp = (y > 0 ? y - 1 : 0) * w;
        const rowDn = (y < hMinus1 ? y + 1 : hMinus1) * w;

        for (let x = xStart; x !== xEnd; x += xStep) {
          const idx = row + x;
          const xL = x > 0 ? x - 1 : 0;
          const xR = x < wMinus1 ? x + 1 : wMinus1;

          const nU = rowUp + x;
          const nD = rowDn + x;
          const nL = row + xL;
          const nR = row + xR;

          const a = cur.a[idx];
          const oneMinusA = 1 - a;

          // Closed-form 2x2 solution for min ||I - (a*F + (1-a)*B)||^2 + reg*(||F-Fbar||^2 + ||B-Bbar||^2)
          const a00 = a * a + reg;
          const a01 = a * oneMinusA;
          const a11 = oneMinusA * oneMinusA + reg;
          const invDet = 1 / (a00 * a11 - a01 * a01);

          // Red
          const mFr = 0.25 * (fr[nU] + fr[nD] + fr[nL] + fr[nR]);
          const mBr = 0.25 * (br[nU] + br[nD] + br[nL] + br[nR]);
          const irv = cur.ir[idx];
          const b0r = a * irv + reg * mFr;
          const b1r = oneMinusA * irv + reg * mBr;
          fr[idx] = clamp01((a11 * b0r - a01 * b1r) * invDet);
          br[idx] = clamp01((a00 * b1r - a01 * b0r) * invDet);

          // Green
          const mFg = 0.25 * (fg[nU] + fg[nD] + fg[nL] + fg[nR]);
          const mBg = 0.25 * (bg[nU] + bg[nD] + bg[nL] + bg[nR]);
          const igv = cur.ig[idx];
          const b0g = a * igv + reg * mFg;
          const b1g = oneMinusA * igv + reg * mBg;
          fg[idx] = clamp01((a11 * b0g - a01 * b1g) * invDet);
          bg[idx] = clamp01((a00 * b1g - a01 * b0g) * invDet);

          // Blue
          const mFb = 0.25 * (fb[nU] + fb[nD] + fb[nL] + fb[nR]);
          const mBb = 0.25 * (bb[nU] + bb[nD] + bb[nL] + bb[nR]);
          const ibv = cur.ib[idx];
          const b0b = a * ibv + reg * mFb;
          const b1b = oneMinusA * ibv + reg * mBb;
          fb[idx] = clamp01((a11 * b0b - a01 * b1b) * invDet);
          bb[idx] = clamp01((a00 * b1b - a01 * b0b) * invDet);
        }
      }
    }
  }

  return { fw, fh, fr, fg, fb };
}

/**
 * Produces full-resolution decontaminated RGBA pixels using Fast Multi-Level
 * Foreground Estimation. Confident opaque interior pixels (>=250) stay 100%
 * untouched while semi-transparent hair/fur/clothing edges have local background
 * color spill completely unmixed.
 */
export function decontaminateForeground(
  rgba: Uint8ClampedArray,
  alpha: Uint8ClampedArray,
  width: number,
  height: number,
  strength = 1.0
): Uint8ClampedArray {
  const total = width * height;
  const out = new Uint8ClampedArray(rgba);
  const clampedStrength = clamp01(strength);

  // Check if there are any transition pixels at all
  let hasTransition = false;
  let hasFg = false;
  let hasBg = false;
  for (let i = 0; i < total; i++) {
    const a = alpha[i];
    out[i * 4 + 3] = a;
    if (a > 240) hasFg = true;
    else if (a < 15) hasBg = true;
    else hasTransition = true;
  }

  if (clampedStrength <= 0.001 || !hasFg || !hasBg || (!hasTransition && total > 64)) {
    return out;
  }

  const { fw, fh, fr, fg, fb } = estimateForegroundField(rgba, alpha, width, height, 1024);
  const sameSize = fw === width && fh === height;
  const scaleX = fw / width;
  const scaleY = fh / height;

  for (let y = 0; y < height; y++) {
    const fy = sameSize ? y : (y + 0.5) * scaleY - 0.5;
    const y0 = sameSize ? y : Math.max(0, Math.min(fh - 1, Math.floor(fy)));
    const y1 = sameSize ? y : Math.min(fh - 1, y0 + 1);
    const ty = sameSize ? 0 : Math.max(0, Math.min(1, fy - y0));
    const ity = 1 - ty;
    const fRow0 = y0 * fw;
    const fRow1 = y1 * fw;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const idx = row + x;
      const aByte = alpha[idx];
      const p = idx * 4;
      out[p + 3] = aByte;

      // Preserve confident solid foreground interior pixels 100% untouched
      if (aByte >= 250) continue;

      let estR: number;
      let estG: number;
      let estB: number;

      if (sameSize) {
        estR = fr[idx] * 255;
        estG = fg[idx] * 255;
        estB = fb[idx] * 255;
      } else {
        const fx = (x + 0.5) * scaleX - 0.5;
        const x0 = Math.max(0, Math.min(fw - 1, Math.floor(fx)));
        const x1 = Math.min(fw - 1, x0 + 1);
        const tx = Math.max(0, Math.min(1, fx - x0));
        const itx = 1 - tx;

        const i00 = fRow0 + x0;
        const i10 = fRow0 + x1;
        const i01 = fRow1 + x0;
        const i11 = fRow1 + x1;

        estR = ((fr[i00] * itx + fr[i10] * tx) * ity + (fr[i01] * itx + fr[i11] * tx) * ty) * 255;
        estG = ((fg[i00] * itx + fg[i10] * tx) * ity + (fg[i01] * itx + fg[i11] * tx) * ty) * 255;
        estB = ((fb[i00] * itx + fb[i10] * tx) * ity + (fb[i01] * itx + fb[i11] * tx) * ty) * 255;
      }

      // Smooth ramp from alpha=250 -> 210 so there is zero hard seam
      const ramp = aByte <= 210 ? 1 : (250 - aByte) / 40;
      const t = clampedStrength * ramp;

      out[p] = Math.max(0, Math.min(255, Math.round(rgba[p] * (1 - t) + estR * t)));
      out[p + 1] = Math.max(0, Math.min(255, Math.round(rgba[p + 1] * (1 - t) + estG * t)));
      out[p + 2] = Math.max(0, Math.min(255, Math.round(rgba[p + 2] * (1 - t) + estB * t)));
    }
  }

  return out;
}

/**
 * Fast 60fps blend between raw originalRgba and pre-computed decontaminatedRgba
 * when the user scrubs the Decontamination Strength slider in the studio inspector.
 */
export function blendDecontaminatedRgba(
  originalRgba: Uint8ClampedArray,
  decontaminatedRgba: Uint8ClampedArray,
  alpha: Uint8ClampedArray,
  strength: number
): Uint8ClampedArray {
  const n = alpha.length;
  const out = new Uint8ClampedArray(n * 4);
  const s = clamp01(strength);
  if (s >= 0.999) {
    out.set(decontaminatedRgba);
    for (let i = 0; i < n; i++) out[i * 4 + 3] = alpha[i];
    return out;
  }
  if (s <= 0.001) {
    out.set(originalRgba);
    for (let i = 0; i < n; i++) out[i * 4 + 3] = alpha[i];
    return out;
  }
  const inv = 1 - s;
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    out[p] = Math.round(originalRgba[p] * inv + decontaminatedRgba[p] * s);
    out[p + 1] = Math.round(originalRgba[p + 1] * inv + decontaminatedRgba[p + 1] * s);
    out[p + 2] = Math.round(originalRgba[p + 2] * inv + decontaminatedRgba[p + 2] * s);
    out[p + 3] = alpha[i];
  }
  return out;
}

/**
 * Applies optional choke/expand bias (-12..12) and O(N) sliding-window feather
 * smoothing radius (0..8) directly to an alpha matte.
 */
export function refineAlphaMatte(
  alpha: Uint8ClampedArray,
  width: number,
  height: number,
  choke = 0,
  feather = 0
): Uint8ClampedArray {
  const n = width * height;
  const curr = new Uint8ClampedArray(alpha);

  if (choke !== 0) {
    const shift = choke * 5.0;
    const slope = 1 + Math.abs(choke) * 0.08;
    for (let i = 0; i < n; i++) {
      const v = (curr[i] - 127.5 - shift) * slope + 127.5;
      curr[i] = Math.max(0, Math.min(255, Math.round(v)));
    }
  }

  const r = Math.min(8, Math.max(0, Math.round(feather)));
  if (r > 0) {
    const f = new Float32Array(n);
    for (let i = 0; i < n; i++) f[i] = curr[i];
    const blurred = boxBlurFloat(f, width, height, r);
    for (let i = 0; i < n; i++) {
      curr[i] = Math.max(0, Math.min(255, Math.round(blurred[i])));
    }
  }

  return curr;
}

/**
 * 1D squared Euclidean Distance Transform (Felzenszwalb & Huttenlocher, 2012) — O(len).
 * Uses Float64Array so INF + q*q never loses precision on HD/4K/8K images.
 */
function edt1d(
  f: Float64Array,
  d: Float64Array,
  v: Int32Array,
  z: Float64Array,
  len: number
): void {
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < len; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (k > 0 && s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < len; q++) {
    while (z[k + 1] < q) k++;
    const diff = q - v[k];
    d[q] = diff * diff + f[v[k]];
  }
}

/**
 * Generates a perfectly smooth, mathematically round, anti-aliased die-cut
 * sticker outline mask around the subject using an exact O(N) 2D Euclidean Distance Transform.
 */
export function generateOutlineMask(
  alpha: Uint8ClampedArray,
  width: number,
  height: number,
  thicknessPx: number
): Uint8ClampedArray {
  const n = width * height;
  const out = new Uint8ClampedArray(n);
  if (thicknessPx <= 0.5) return out;

  const INF = 1e12;
  const grid = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    grid[i] = alpha[i] >= 128 ? 0 : INF;
  }

  const maxDim = Math.max(width, height);
  const f = new Float64Array(maxDim);
  const d = new Float64Array(maxDim);
  const v = new Int32Array(maxDim);
  const z = new Float64Array(maxDim + 1);

  // Columns pass
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) f[y] = grid[y * width + x];
    edt1d(f, d, v, z, height);
    for (let y = 0; y < height; y++) grid[y * width + x] = d[y];
  }

  // Rows pass
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) f[x] = grid[row + x];
    edt1d(f, d, v, z, width);
    for (let x = 0; x < width; x++) {
      const dist = Math.sqrt(d[x]);
      if (dist <= thicknessPx - 0.75) {
        out[row + x] = 255;
      } else if (dist < thicknessPx + 0.75) {
        // 1.5px anti-aliased outer contour
        const cov = (thicknessPx + 0.75 - dist) / 1.5;
        out[row + x] = Math.round(clamp01(cov) * 255);
      }
    }
  }

  return out;
}
