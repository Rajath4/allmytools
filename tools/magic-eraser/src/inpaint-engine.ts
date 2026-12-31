/**
 * Alexandru Telea Fast Marching Method (FMM) Image Inpainting Engine (MIT pure-TS).
 * Reference: Telea (2004), "An Image Inpainting Technique Based on the Fast Marching Method",
 * Journal of Graphics Tools 9(1):23-34.
 * Propagates boundary intensity + directional gradients smoothly inward via a binary min-heap,
 * followed by a localized diffusion smoothing pass over masked pixels only.
 */

const KNOWN = 0;
const BAND = 1;
const INSIDE = 2;

class MinHeap {
  private keys: Float32Array;
  private vals: Int32Array;
  public size = 0;

  constructor(cap: number) {
    this.keys = new Float32Array(Math.max(64, cap));
    this.vals = new Int32Array(Math.max(64, cap));
  }

  private grow() {
    const nextCap = this.keys.length * 2;
    const nk = new Float32Array(nextCap);
    const nv = new Int32Array(nextCap);
    nk.set(this.keys);
    nv.set(this.vals);
    this.keys = nk;
    this.vals = nv;
  }

  push(key: number, val: number) {
    if (this.size >= this.keys.length) this.grow();
    let i = this.size++;
    this.keys[i] = key;
    this.vals[i] = val;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.keys[p] <= this.keys[i]) break;
      const tk = this.keys[p];
      const tv = this.vals[p];
      this.keys[p] = this.keys[i];
      this.vals[p] = this.vals[i];
      this.keys[i] = tk;
      this.vals[i] = tv;
      i = p;
    }
  }

  pop(): number {
    const top = this.vals[0];
    const last = --this.size;
    if (last > 0) {
      this.keys[0] = this.keys[last];
      this.vals[0] = this.vals[last];
      let i = 0;
      while (true) {
        const l = (i << 1) + 1;
        const r = l + 1;
        let smallest = i;
        if (l < last && this.keys[l] < this.keys[smallest]) smallest = l;
        if (r < last && this.keys[r] < this.keys[smallest]) smallest = r;
        if (smallest === i) break;
        const tk = this.keys[i];
        const tv = this.vals[i];
        this.keys[i] = this.keys[smallest];
        this.vals[i] = this.vals[smallest];
        this.keys[smallest] = tk;
        this.vals[smallest] = tv;
        i = smallest;
      }
    }
    return top;
  }
}

function solveEikonal(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w: number,
  h: number,
  flags: Uint8Array,
  dist: Float32Array
): number {
  let sol = 1e6;
  const f1 = x1 >= 0 && x1 < w && y1 >= 0 && y1 < h ? flags[y1 * w + x1] : INSIDE;
  const f2 = x2 >= 0 && x2 < w && y2 >= 0 && y2 < h ? flags[y2 * w + x2] : INSIDE;

  if (f1 === KNOWN) {
    const t1 = dist[y1 * w + x1];
    if (f2 === KNOWN) {
      const t2 = dist[y2 * w + x2];
      const r = Math.sqrt(Math.max(0, 2 - (t1 - t2) * (t1 - t2)));
      let s = (t1 + t2 - r) * 0.5;
      if (s >= t1 && s >= t2) {
        sol = s;
      } else {
        s += r;
        if (s >= t1 && s >= t2) sol = s;
      }
    } else {
      sol = 1 + t1;
    }
  } else if (f2 === KNOWN) {
    sol = 1 + dist[y2 * w + x2];
  }
  return sol;
}

export interface InpaintResult {
  rgba: Uint8ClampedArray;
  maskedPixels: number;
  durationMs: number;
}

/**
 * Inpaints all pixels where `mask[y * w + x] > 0` using Telea's Fast Marching Method.
 * Only operates within the padded bounding box of the painted mask for real-time speed
 * even on 4K photos.
 */
export function inpaintTeleaRgba(
  srcRgba: Uint8ClampedArray,
  width: number,
  height: number,
  mask: Uint8Array,
  radius = 5
): InpaintResult {
  const t0 = performance.now();
  const out = new Uint8ClampedArray(srcRgba);

  // Locate tight bounding box around painted mask
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let maskedPixels = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mask[y * width + x] > 0) {
        maskedPixels++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maskedPixels === 0) {
    return { rgba: out, maskedPixels: 0, durationMs: 0 };
  }

  const r = Math.max(3, Math.min(12, Math.round(radius)));
  const pad = r + 6;
  const rx0 = Math.max(0, minX - pad);
  const ry0 = Math.max(0, minY - pad);
  const rx1 = Math.min(width - 1, maxX + pad);
  const ry1 = Math.min(height - 1, maxY + pad);
  const rw = rx1 - rx0 + 1;
  const rh = ry1 - ry0 + 1;

  const flags = new Uint8Array(rw * rh);
  const dist = new Float32Array(rw * rh);
  const heap = new MinHeap(maskedPixels);

  // Initialize flags: INSIDE vs KNOWN
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const gx = rx0 + x;
      const gy = ry0 + y;
      const idx = y * rw + x;
      if (mask[gy * width + gx] > 0) {
        flags[idx] = INSIDE;
        dist[idx] = 1e6;
      } else {
        flags[idx] = KNOWN;
        dist[idx] = 0;
      }
    }
  }

  // Seed narrow band: INSIDE pixels touching at least one KNOWN 4-neighbor
  // Compute their initial inpainted value from KNOWN neighbors immediately before marching inward!
  const initialBand: number[] = [];
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const idx = y * rw + x;
      if (flags[idx] !== INSIDE) continue;
      if (
        (x > 0 && flags[idx - 1] === KNOWN) ||
        (x + 1 < rw && flags[idx + 1] === KNOWN) ||
        (y > 0 && flags[idx - rw] === KNOWN) ||
        (y + 1 < rh && flags[idx + rw] === KNOWN)
      ) {
        flags[idx] = BAND;
        dist[idx] = 1;
        initialBand.push(idx);
      }
    }
  }

  const rSq = r * r;

  const inpaintPixel = (lx: number, ly: number) => {
    const idx = ly * rw + lx;
    const gx = rx0 + lx;
    const gy = ry0 + ly;

    // Distance field gradient at (lx, ly)
    let gradX = 0;
    let gradY = 0;
    if (lx > 0 && lx + 1 < rw && flags[idx - 1] === KNOWN && flags[idx + 1] === KNOWN) {
      gradX = (dist[idx + 1] - dist[idx - 1]) * 0.5;
    } else if (lx > 0 && flags[idx - 1] === KNOWN) {
      gradX = dist[idx] - dist[idx - 1];
    } else if (lx + 1 < rw && flags[idx + 1] === KNOWN) {
      gradX = dist[idx + 1] - dist[idx];
    }

    if (ly > 0 && ly + 1 < rh && flags[idx - rw] === KNOWN && flags[idx + rw] === KNOWN) {
      gradY = (dist[idx + rw] - dist[idx - rw]) * 0.5;
    } else if (ly > 0 && flags[idx - rw] === KNOWN) {
      gradY = dist[idx] - dist[idx - rw];
    } else if (ly + 1 < rh && flags[idx + rw] === KNOWN) {
      gradY = dist[idx + rw] - dist[idx];
    }

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let sumW = 0;

    const ny0 = Math.max(0, ly - r);
    const ny1 = Math.min(rh - 1, ly + r);
    const nx0 = Math.max(0, lx - r);
    const nx1 = Math.min(rw - 1, lx + r);

    for (let ny = ny0; ny <= ny1; ny++) {
      const dy = ly - ny;
      for (let nx = nx0; nx <= nx1; nx++) {
        const dx = lx - nx;
        const d2 = dx * dx + dy * dy;
        if (d2 === 0 || d2 > rSq) continue;
        const nIdx = ny * rw + nx;
        if (flags[nIdx] !== KNOWN) continue;

        const len = Math.sqrt(d2);
        const dir = Math.abs(dx * gradX + dy * gradY) / len + 1e-4;
        const dst = 1 / (d2 * len);
        const lev = 1 / (1 + Math.abs(dist[idx] - dist[nIdx]));
        const w = dir * dst * lev;

        const gOff = ((ry0 + ny) * width + (rx0 + nx)) * 4;
        sumR += out[gOff] * w;
        sumG += out[gOff + 1] * w;
        sumB += out[gOff + 2] * w;
        sumW += w;
      }
    }

    if (sumW > 0) {
      const dstOff = (gy * width + gx) * 4;
      out[dstOff] = Math.max(0, Math.min(255, Math.round(sumR / sumW)));
      out[dstOff + 1] = Math.max(0, Math.min(255, Math.round(sumG / sumW)));
      out[dstOff + 2] = Math.max(0, Math.min(255, Math.round(sumB / sumW)));
    }
  };

  for (const idx of initialBand) {
    const lx = idx % rw;
    const ly = (idx - lx) / rw;
    inpaintPixel(lx, ly);
    heap.push(1, idx);
  }

  // Fast Marching loop
  const dx4 = [-1, 1, 0, 0];
  const dy4 = [0, 0, -1, 1];
  while (heap.size > 0) {
    const idx = heap.pop();
    if (flags[idx] === KNOWN) continue;
    flags[idx] = KNOWN;

    const lx = idx % rw;
    const ly = (idx - lx) / rw;

    for (let k = 0; k < 4; k++) {
      const nx = lx + dx4[k];
      const ny = ly + dy4[k];
      if (nx < 0 || nx >= rw || ny < 0 || ny >= rh) continue;
      const nIdx = ny * rw + nx;
      if (flags[nIdx] === KNOWN) continue;

      const d1 = solveEikonal(nx - 1, ny, nx, ny - 1, rw, rh, flags, dist);
      const d2 = solveEikonal(nx + 1, ny, nx, ny - 1, rw, rh, flags, dist);
      const d3 = solveEikonal(nx - 1, ny, nx, ny + 1, rw, rh, flags, dist);
      const d4 = solveEikonal(nx + 1, ny, nx, ny + 1, rw, rh, flags, dist);
      const bestDist = Math.min(d1, d2, d3, d4);

      if (bestDist < dist[nIdx]) {
        dist[nIdx] = bestDist;
        inpaintPixel(nx, ny);
        flags[nIdx] = BAND;
        heap.push(bestDist, nIdx);
      }
    }
  }

  // 2 localized seamless diffusion passes strictly inside the masked pixels to eliminate seam creases
  const tmp = new Uint8ClampedArray(out.length);
  for (let pass = 0; pass < 2; pass++) {
    tmp.set(out);
    for (let y = Math.max(1, minY); y <= Math.min(height - 2, maxY); y++) {
      for (let x = Math.max(1, minX); x <= Math.min(width - 2, maxX); x++) {
        if (mask[y * width + x] === 0) continue;
        const c = (y * width + x) * 4;
        const l = c - 4;
        const ri = c + 4;
        const u = c - width * 4;
        const d = c + width * 4;
        for (let ch = 0; ch < 3; ch++) {
          out[c + ch] = Math.round(
            (tmp[c + ch] * 4 + tmp[l + ch] + tmp[ri + ch] + tmp[u + ch] + tmp[d + ch]) / 8
          );
        }
      }
    }
  }

  return {
    rgba: out,
    maskedPixels,
    durationMs: Math.round(performance.now() - t0),
  };
}
