/**
 * Pure TypeScript, 100% MIT local Raster-to-SVG Vectorizer & SVG Optimizer/JSX Compiler.
 * Uses 4D Median-Cut palette quantization -> Marching-Squares boundary tracing ->
 * Douglas-Peucker simplification -> Catmull-Rom Cubic Bézier curve fitting.
 */

export interface VectorizeOptions {
  maxColors?: number; // 2..24
  monochrome?: boolean;
  simplifyTolerance?: number; // 0.5..4.0
  minSpeckleArea?: number; // min contour points
  smoothCurves?: boolean;
  maxTraceDim?: number; // default 360px tracing grid scaled back to natural viewBox
}

export interface VectorizeResult {
  svg: string;
  pathCount: number;
  colorCount: number;
  width: number;
  height: number;
  bytes: number;
}

interface Pt {
  x: number;
  y: number;
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b))
      .toString(16)
      .slice(1)
  );
}

/** Simple K-Means / Median-Seeded palette quantizer optimized for clean vector layers (2..24 colors). */
function quantizeForVector(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  k: number,
  monochrome: boolean
): { labels: Int16Array; palette: Array<[number, number, number, number]> } {
  const total = w * h;
  const labels = new Int16Array(total);
  labels.fill(-1);

  if (monochrome) {
    // Otsu threshold for razor-sharp B&W logo vectorization
    const hist = new Uint32Array(256);
    let opaqueCount = 0;
    for (let i = 0; i < total; i++) {
      if (rgba[i * 4 + 3] < 96) continue;
      const lum = Math.round(0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2]);
      hist[lum]++;
      opaqueCount++;
    }
    let sum = 0;
    for (let t = 0; t < 256; t++) sum += t * hist[t];
    let sumB = 0;
    let wB = 0;
    let maxVar = -1;
    let threshold = 128;
    for (let t = 0; t < 256; t++) {
      wB += hist[t];
      if (!wB) continue;
      const wF = opaqueCount - wB;
      if (!wF) break;
      sumB += t * hist[t];
      const mB = sumB / wB;
      const mF = (sum - sumB) / wF;
      const v = wB * wF * (mB - mF) * (mB - mF);
      if (v > maxVar) {
        maxVar = v;
        threshold = t;
      }
    }
    for (let i = 0; i < total; i++) {
      if (rgba[i * 4 + 3] < 96) continue;
      const lum = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
      labels[i] = lum <= threshold ? 0 : -1;
    }
    return { labels, palette: [[17, 17, 16, 255]] };
  }

  // Sample opaque pixels evenly for K-Means++ initialization
  const samples: Array<[number, number, number]> = [];
  const stride = Math.max(1, Math.floor(total / 4000));
  for (let i = 0; i < total; i += stride) {
    if (rgba[i * 4 + 3] >= 96) {
      samples.push([rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]]);
    }
  }
  if (!samples.length) return { labels, palette: [] };

  const targetK = Math.max(2, Math.min(24, k, samples.length));
  const centroids: Array<[number, number, number]> = [samples[0]];

  // Farthest-point deterministic seeding (fast & reproducible)
  while (centroids.length < targetK) {
    let bestIdx = 0;
    let bestDist = -1;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      let minD = Infinity;
      for (const c of centroids) {
        const d = (s[0] - c[0]) ** 2 + (s[1] - c[1]) ** 2 + (s[2] - c[2]) ** 2;
        if (d < minD) minD = d;
      }
      if (minD > bestDist) {
        bestDist = minD;
        bestIdx = i;
      }
    }
    centroids.push([...samples[bestIdx]]);
  }

  // 6 Lloyd iterations on samples
  for (let iter = 0; iter < 6; iter++) {
    const sumR = new Float64Array(targetK);
    const sumG = new Float64Array(targetK);
    const sumB = new Float64Array(targetK);
    const cnt = new Uint32Array(targetK);
    for (const s of samples) {
      let best = 0;
      let minD = Infinity;
      for (let c = 0; c < targetK; c++) {
        const d = (s[0] - centroids[c][0]) ** 2 + (s[1] - centroids[c][1]) ** 2 + (s[2] - centroids[c][2]) ** 2;
        if (d < minD) {
          minD = d;
          best = c;
        }
      }
      sumR[best] += s[0];
      sumG[best] += s[1];
      sumB[best] += s[2];
      cnt[best]++;
    }
    for (let c = 0; c < targetK; c++) {
      if (cnt[c] > 0) {
        centroids[c] = [sumR[c] / cnt[c], sumG[c] / cnt[c], sumB[c] / cnt[c]];
      }
    }
  }

  // Assign every opaque pixel to nearest centroid
  for (let i = 0; i < total; i++) {
    if (rgba[i * 4 + 3] < 96) continue;
    const r = rgba[i * 4];
    const g = rgba[i * 4 + 1];
    const b = rgba[i * 4 + 2];
    let best = 0;
    let minD = Infinity;
    for (let c = 0; c < targetK; c++) {
      const d = (r - centroids[c][0]) ** 2 + (g - centroids[c][1]) ** 2 + (b - centroids[c][2]) ** 2;
      if (d < minD) {
        minD = d;
        best = c;
      }
    }
    labels[i] = best;
  }

  return {
    labels,
    palette: centroids.map(([r, g, b]) => [Math.round(r), Math.round(g), Math.round(b), 255]),
  };
}

/** Extracts directed boundary loops from a binary mask using pixel-edge marching. */
function traceMaskContours(mask: Uint8Array, w: number, h: number): Pt[][] {
  // Build directed half-edges around every foreground cell (x,y) -> unit square [x,x+1]x[y,y+1]
  // Key = encoded start vertex (vx, vy)
  const stride = w + 1;
  const edgeMap = new Map<number, number[]>();

  const addEdge = (x0: number, y0: number, x1: number, y1: number) => {
    const start = y0 * stride + x0;
    const end = y1 * stride + x1;
    let list = edgeMap.get(start);
    if (!list) {
      list = [];
      edgeMap.set(start, list);
    }
    list.push(end);
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      // Top edge
      if (y === 0 || !mask[(y - 1) * w + x]) addEdge(x, y, x + 1, y);
      // Right edge
      if (x === w - 1 || !mask[y * w + (x + 1)]) addEdge(x + 1, y, x + 1, y + 1);
      // Bottom edge
      if (y === h - 1 || !mask[(y + 1) * w + x]) addEdge(x + 1, y + 1, x, y + 1);
      // Left edge
      if (x === 0 || !mask[y * w + (x - 1)]) addEdge(x, y + 1, x, y);
    }
  }

  const loops: Pt[][] = [];
  for (const [startKey, targets] of edgeMap) {
    while (targets.length > 0) {
      const loop: Pt[] = [];
      let cur = startKey;
      let next = targets.pop()!;
      loop.push({ x: cur % stride, y: (cur - (cur % stride)) / stride });

      let guard = 0;
      const maxSteps = w * h * 4 + 16;
      while (next !== startKey && guard++ < maxSteps) {
        cur = next;
        loop.push({ x: cur % stride, y: (cur - (cur % stride)) / stride });
        const nextList = edgeMap.get(cur);
        if (!nextList || !nextList.length) break;
        next = nextList.pop()!;
      }
      if (loop.length >= 4) loops.push(loop);
    }
  }

  return loops;
}

function perpDistance(pt: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(pt.x - a.x, pt.y - a.y);
  const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq));
  return Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy));
}

function simplifyDouglasPeucker(pts: Pt[], tol: number): Pt[] {
  if (pts.length <= 3) return pts;
  let maxDist = 0;
  let idx = 0;
  const last = pts.length - 1;
  for (let i = 1; i < last; i++) {
    const d = perpDistance(pts[i], pts[0], pts[last]);
    if (d > maxDist) {
      maxDist = d;
      idx = i;
    }
  }
  if (maxDist > tol) {
    const left = simplifyDouglasPeucker(pts.slice(0, idx + 1), tol);
    const right = simplifyDouglasPeucker(pts.slice(idx), tol);
    return left.slice(0, -1).concat(right);
  }
  return [pts[0], pts[last]];
}

function polygonArea(pts: Pt[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area) * 0.5;
}

function fmtNum(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

/** Converts a closed polygon into either straight SVG segments or smooth Catmull-Rom cubic Bézier curves. */
function loopToSvgSubpath(pts: Pt[], scaleX: number, scaleY: number, smooth: boolean): string {
  const n = pts.length;
  if (n < 3) return '';
  const s = pts.map((p) => ({ x: p.x * scaleX, y: p.y * scaleY }));
  if (!smooth || n < 4) {
    let d = `M${fmtNum(s[0].x)} ${fmtNum(s[0].y)}`;
    for (let i = 1; i < n; i++) d += `L${fmtNum(s[i].x)} ${fmtNum(s[i].y)}`;
    return d + 'Z';
  }
  let d = `M${fmtNum(s[0].x)} ${fmtNum(s[0].y)}`;
  const tension = 0.22;
  for (let i = 0; i < n; i++) {
    const p0 = s[(i - 1 + n) % n];
    const p1 = s[i];
    const p2 = s[(i + 1) % n];
    const p3 = s[(i + 2) % n];
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;
    d += `C${fmtNum(cp1x)} ${fmtNum(cp1y)} ${fmtNum(cp2x)} ${fmtNum(cp2y)} ${fmtNum(p2.x)} ${fmtNum(p2.y)}`;
  }
  return d + 'Z';
}

export function vectorizeRgbaToSvg(
  rgba: Uint8ClampedArray,
  origWidth: number,
  origHeight: number,
  opts?: VectorizeOptions
): VectorizeResult {
  const maxColors = Math.max(2, Math.min(24, opts?.maxColors ?? 8));
  const monochrome = Boolean(opts?.monochrome);
  const tol = Math.max(0.35, Math.min(5, opts?.simplifyTolerance ?? 1.25));
  const minArea = Math.max(1, opts?.minSpeckleArea ?? 6);
  const smooth = opts?.smoothCurves ?? true;
  const maxDim = Math.max(64, Math.min(512, opts?.maxTraceDim ?? 320));

  // Downsample to crisp tracing grid if large
  let w = origWidth;
  let h = origHeight;
  let grid = rgba;
  if (Math.max(origWidth, origHeight) > maxDim) {
    const ratio = maxDim / Math.max(origWidth, origHeight);
    w = Math.max(8, Math.round(origWidth * ratio));
    h = Math.max(8, Math.round(origHeight * ratio));
    const small = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      const sy = Math.min(origHeight - 1, Math.floor((y + 0.5) / ratio));
      for (let x = 0; x < w; x++) {
        const sx = Math.min(origWidth - 1, Math.floor((x + 0.5) / ratio));
        const si = (sy * origWidth + sx) * 4;
        const di = (y * w + x) * 4;
        small[di] = rgba[si];
        small[di + 1] = rgba[si + 1];
        small[di + 2] = rgba[si + 2];
        small[di + 3] = rgba[si + 3];
      }
    }
    grid = small;
  }

  const { labels, palette } = quantizeForVector(grid, w, h, maxColors, monochrome);
  const scaleX = origWidth / w;
  const scaleY = origHeight / h;

  // Sort palette layers by pixel area descending so larger background fills draw first
  const layerCounts = new Uint32Array(palette.length);
  for (let i = 0; i < labels.length; i++) {
    if (labels[i] >= 0) layerCounts[labels[i]]++;
  }
  const layerOrder = palette.map((_, idx) => idx).sort((a, b) => layerCounts[b] - layerCounts[a]);

  const pathElements: string[] = [];
  const usedColors = new Set<string>();
  const mask = new Uint8Array(w * h);

  for (const colorIdx of layerOrder) {
    if (layerCounts[colorIdx] < minArea) continue;
    mask.fill(0);
    for (let i = 0; i < labels.length; i++) {
      if (labels[i] === colorIdx) mask[i] = 1;
    }

    const loops = traceMaskContours(mask, w, h);
    const subpaths: string[] = [];
    for (const loop of loops) {
      if (polygonArea(loop) < minArea) continue;
      // Split closed loop in half for Douglas-Peucker so start/end doesn't collapse
      const mid = Math.floor(loop.length / 2);
      const a = simplifyDouglasPeucker(loop.slice(0, mid + 1), tol);
      const b = simplifyDouglasPeucker([...loop.slice(mid), loop[0]], tol);
      const simplified = a.slice(0, -1).concat(b.slice(0, -1));
      if (simplified.length < 3) continue;
      const d = loopToSvgSubpath(simplified, scaleX, scaleY, smooth);
      if (d) subpaths.push(d);
    }

    if (subpaths.length) {
      const [r, g, b] = palette[colorIdx];
      const hex = rgbToHex(r, g, b);
      usedColors.add(hex);
      pathElements.push(`  <path fill="${hex}" fill-rule="evenodd" d="${subpaths.join(' ')}" />`);
    }
  }

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${origWidth} ${origHeight}" width="${origWidth}" height="${origHeight}">`,
    ...pathElements,
    `</svg>`,
  ].join('\n');

  return {
    svg,
    pathCount: pathElements.length,
    colorCount: usedColors.size,
    width: origWidth,
    height: origHeight,
    bytes: new TextEncoder().encode(svg).byteLength,
  };
}

/** Pure local SVG optimizer: removes XML headers, comments, editor namespaces, empty groups & rounds precision. */
export function optimizeSvgMarkup(
  rawSvg: string,
  opts?: { precision?: number; useCurrentColor?: boolean; stripDimensions?: boolean }
): { svg: string; originalBytes: number; optimizedBytes: number } {
  const originalBytes = new TextEncoder().encode(rawSvg).byteLength;
  const precision = Math.max(0, Math.min(4, opts?.precision ?? 2));

  let s = rawSvg
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
    .replace(/<title[\s\S]*?<\/title>/gi, '')
    .replace(/<desc[\s\S]*?<\/desc>/gi, '')
    .replace(/\s+(?:xmlns:(?:inkscape|sodipodi|sketch|xlink|dc|cc|rdf)|inkscape:[a-z-]+|sodipodi:[a-z-]+|sketch:[a-z-]+|data-name)="[^"]*"/gi, '')
    .replace(/<g\s*>\s*<\/g>/gi, '');

  // Round decimal numbers inside d="", points="", viewBox="", etc.
  const mult = 10 ** precision;
  s = s.replace(/\d+\.\d{2,}/g, (match) => {
    const val = Number(match);
    if (!Number.isFinite(val)) return match;
    const rounded = Math.round(val * mult) / mult;
    return String(rounded);
  });

  if (opts?.useCurrentColor) {
    s = s.replace(/(fill|stroke)="(?!none|url\()[^"]+"/gi, '$1="currentColor"');
  }

  if (opts?.stripDimensions) {
    s = s.replace(/(<svg\b[^>]*?)\s+width="[^"]*"/i, '$1').replace(/(<svg\b[^>]*?)\s+height="[^"]*"/i, '$1');
  }

  s = s.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
  const optimizedBytes = new TextEncoder().encode(s).byteLength;
  return { svg: s, originalBytes, optimizedBytes };
}

/** Compiles sanitized SVG markup into a clean React / TypeScript SVG component. */
export function svgToReactTsx(svg: string, componentName = 'VectorIcon'): string {
  const jsx = svg
    .replace(/class=/g, 'className=')
    .replace(/fill-rule=/g, 'fillRule=')
    .replace(/clip-rule=/g, 'clipRule=')
    .replace(/stroke-width=/g, 'strokeWidth=')
    .replace(/stroke-linecap=/g, 'strokeLinecap=')
    .replace(/stroke-linejoin=/g, 'strokeLinejoin=')
    .replace(/stroke-dasharray=/g, 'strokeDasharray=')
    .replace(/stop-color=/g, 'stopColor=')
    .replace(/stop-opacity=/g, 'stopOpacity=')
    .replace(/<svg\b([^>]*)>/i, '<svg$1 {...props}>');

  return `import type { SVGProps } from 'react';\n\nexport function ${componentName}(props: SVGProps<SVGSVGElement>) {\n  return (\n    ${jsx}\n  );\n}\n`;
}
