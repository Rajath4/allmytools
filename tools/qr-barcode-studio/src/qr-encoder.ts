/**
 * Pure-TypeScript ISO/IEC 18004 QR Code Matrix Encoder (100% MIT, zero external deps).
 * Implements Byte-mode encoding, Versions 1–10 (up to 271 bytes @ L / 119 bytes @ H),
 * exact GF(256) Reed-Solomon error correction (polynomial 0x11D), alignment/timing/finder
 * patterns, all 8 ISO mask evaluations with penalty scoring, and crisp Vector SVG output.
 */

export type QrEcLevel = 'L' | 'M' | 'Q' | 'H';

export interface QrMatrixResult {
  version: number;
  size: number;
  modules: Uint8Array; // 1 = dark, 0 = light (row-major size*size)
  ecLevel: QrEcLevel;
}

// GF(256) tables with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11D)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecCount - 1] = 0;
    for (let j = 0; j < ecCount; j++) {
      res[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return res;
}

// [totalDataCodewords, ecCodewordsPerBlock, numBlocks] for Versions 1..10
type VersionSpec = [number, number, number];
const VERSION_SPECS: Record<QrEcLevel, VersionSpec[]> = {
  L: [
    [19, 7, 1], [34, 10, 1], [55, 15, 1], [80, 20, 1], [108, 26, 1],
    [136, 18, 2], [156, 20, 2], [194, 24, 2], [232, 30, 2], [274, 18, 4],
  ],
  M: [
    [16, 10, 1], [28, 16, 1], [44, 26, 1], [64, 18, 2], [86, 24, 2],
    [108, 16, 4], [124, 18, 4], [154, 22, 4], [182, 22, 5], [216, 26, 5],
  ],
  Q: [
    [13, 13, 1], [22, 22, 1], [34, 18, 2], [48, 26, 2], [62, 18, 4],
    [76, 24, 4], [88, 18, 6], [110, 22, 6], [132, 20, 8], [154, 24, 8],
  ],
  H: [
    [9, 17, 1], [16, 28, 1], [26, 22, 2], [36, 16, 4], [46, 22, 4],
    [60, 28, 4], [66, 26, 5], [86, 26, 6], [100, 24, 8], [122, 28, 8],
  ],
};

const ALIGNMENT_CENTERS: number[][] = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
];

const EC_FORMAT_BITS: Record<QrEcLevel, number> = { L: 1, M: 0, Q: 3, H: 2 };

function computeFormatBits(ec: QrEcLevel, mask: number): number {
  const data = (EC_FORMAT_BITS[ec] << 3) | mask;
  let rem = data << 10;
  for (let i = 4; i >= 0; i--) {
    if (rem & (1 << (i + 10))) rem ^= 0x537 << i;
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function computeVersionBits(version: number): number {
  let rem = version << 12;
  for (let i = 5; i >= 0; i--) {
    if (rem & (1 << (i + 12))) rem ^= 0x1f25 << i;
  }
  return (version << 12) | rem;
}

function encodeDataCodewords(bytes: Uint8Array, version: number, totalDataCw: number): Uint8Array {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  // Byte mode indicator (0100) + character count (8 bits for V1-V9, 16 bits for V10+)
  pushBits(0b0100, 4);
  pushBits(bytes.length, version >= 10 ? 16 : 8);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = totalDataCw * 8;
  const term = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < term; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const out = new Uint8Array(totalDataCw);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i + b];
    out[byteIdx++] = v;
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (byteIdx < totalDataCw) {
    out[byteIdx++] = padBytes[padIdx++ & 1];
  }
  return out;
}

function interleaveBlocks(dataCw: Uint8Array, ecPerBlock: number, numBlocks: number): Uint8Array {
  const baseLen = Math.floor(dataCw.length / numBlocks);
  const extraBlocks = dataCw.length % numBlocks;
  const shortBlocks = numBlocks - extraBlocks;

  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;

  for (let b = 0; b < numBlocks; b++) {
    const len = baseLen + (b >= shortBlocks ? 1 : 0);
    const slice = dataCw.subarray(offset, offset + len);
    offset += len;
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, ecPerBlock));
  }

  const out = new Uint8Array(dataCw.length + numBlocks * ecPerBlock);
  let pos = 0;
  const maxDataLen = baseLen + (extraBlocks > 0 ? 1 : 0);
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < numBlocks; b++) {
      if (i < dataBlocks[b].length) out[pos++] = dataBlocks[b][i];
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (let b = 0; b < numBlocks; b++) {
      out[pos++] = ecBlocks[b][i];
    }
  }
  return out;
}

function maskCond(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function evaluatePenalty(mod: Uint8Array, size: number): number {
  let score = 0;
  // Rule 1: adjacent runs >= 5
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (mod[r * size + c] === mod[r * size + c - 1]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (mod[r * size + c] === mod[(r - 1) * size + c]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = mod[r * size + c];
      if (v === mod[r * size + c + 1] && v === mod[(r + 1) * size + c] && v === mod[(r + 1) * size + c + 1]) {
        score += 3;
      }
    }
  }
  // Rule 4: dark ratio balance
  let dark = 0;
  for (let i = 0; i < mod.length; i++) dark += mod[i];
  const pct = (dark * 100) / mod.length;
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

export function encodeQrMatrix(text: string, ecLevel: QrEcLevel = 'M'): QrMatrixResult {
  const bytes = new TextEncoder().encode(text);
  const specs = VERSION_SPECS[ecLevel];

  let version = -1;
  let spec: VersionSpec = specs[0];
  for (let v = 1; v <= specs.length; v++) {
    const headerBytes = v >= 10 ? 3 : 2; // 4 bits mode + 8/16 bits len -> conservative byte headroom
    if (bytes.length + headerBytes <= specs[v - 1][0]) {
      version = v;
      spec = specs[v - 1];
      break;
    }
  }
  if (version === -1) {
    throw new Error(`Payload (${bytes.length} bytes) exceeds QR Version 10 capacity at EC ${ecLevel}. Shorten text or lower Error Correction to L.`);
  }

  const size = 17 + version * 4;
  const isFunc = new Uint8Array(size * size);
  const baseMod = new Uint8Array(size * size);

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    isFunc[r * size + c] = 1;
    baseMod[r * size + c] = dark ? 1 : 0;
  };

  // Finder patterns + separators
  const drawFinder = (tr: number, tc: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = tr + dr;
        const c = tc + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark =
          inside &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(r, c, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const centers = ALIGNMENT_CENTERS[version] || [];
  for (const ar of centers) {
    for (const ac of centers) {
      if (isFunc[ar * size + ac]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(ar + dr, ac + dc, dark);
        }
      }
    }
  }

  // Reserve format info + dark module
  for (let i = 0; i <= 8; i++) {
    if (!isFunc[8 * size + i]) setFunc(8, i, false);
    if (!isFunc[i * size + 8]) setFunc(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }
  setFunc(size - 8, 8, true);

  // Version info bits (V7+)
  if (version >= 7) {
    const vBits = computeVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = Boolean((vBits >>> i) & 1);
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // Place interleaved data + EC codewords in zigzag upward/downward 2-column strips
  const dataCw = encodeDataCodewords(bytes, version, spec[0]);
  const fullCw = interleaveBlocks(dataCw, spec[1], spec[2]);
  let bitIdx = 0;
  const totalBits = fullCw.length * 8;
  let upward = true;

  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (isFunc[r * size + c]) continue;
        let dark = false;
        if (bitIdx < totalBits) {
          dark = Boolean((fullCw[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1);
          bitIdx++;
        }
        baseMod[r * size + c] = dark ? 1 : 0;
      }
    }
    upward = !upward;
  }

  // Evaluate all 8 ISO masks and pick lowest penalty score
  let bestMod = baseMod;
  let bestScore = Infinity;

  for (let m = 0; m < 8; m++) {
    const cand = new Uint8Array(baseMod);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r * size + c] && maskCond(m, r, c)) {
          cand[r * size + c] ^= 1;
        }
      }
    }

    // Write format info bits
    const fBits = computeFormatBits(ecLevel, m);
    for (let i = 0; i <= 5; i++) cand[8 * size + i] = (fBits >>> (14 - i)) & 1;
    cand[8 * size + 7] = (fBits >>> 8) & 1;
    cand[8 * size + 8] = (fBits >>> 7) & 1;
    cand[7 * size + 8] = (fBits >>> 6) & 1;
    for (let i = 9; i < 15; i++) cand[(14 - i) * size + 8] = (fBits >>> (14 - i)) & 1;

    for (let i = 0; i < 8; i++) cand[8 * size + (size - 1 - i)] = (fBits >>> i) & 1;
    for (let i = 8; i < 15; i++) cand[(size - 15 + i) * size + 8] = (fBits >>> i) & 1;

    const score = evaluatePenalty(cand, size);
    if (score < bestScore) {
      bestScore = score;
      bestMod = cand;
    }
  }

  return { version, size, modules: bestMod, ecLevel };
}

export function renderQrSvg(
  qr: QrMatrixResult,
  opts?: { fgColor?: string; bgColor?: string; quietZone?: number; rounded?: boolean }
): string {
  const fg = opts?.fgColor || '#111110';
  const bg = opts?.bgColor || '#ffffff';
  const qz = opts?.quietZone ?? 4;
  const total = qr.size + qz * 2;
  const rounded = Boolean(opts?.rounded);

  const shapes: string[] = [];
  if (rounded) {
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r * qr.size + c]) {
          shapes.push(`<rect x="${c + qz}" y="${r + qz}" width="1" height="1" rx="0.32" />`);
        }
      }
    }
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="512" height="512" shape-rendering="geometricPrecision">`,
      `  <rect width="100%" height="100%" fill="${bg}" />`,
      `  <g fill="${fg}">${shapes.join('')}</g>`,
      `</svg>`,
    ].join('\n');
  }

  // Compact single-path SVG (minimal file size, crisp edges at any print DPI)
  const parts: string[] = [];
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.modules[r * qr.size + c]) {
        parts.push(`M${c + qz} ${r + qz}h1v1h-1z`);
      }
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="512" height="512" shape-rendering="crispEdges">`,
    `  <rect width="100%" height="100%" fill="${bg}" />`,
    `  <path fill="${fg}" d="${parts.join('')}" />`,
    `</svg>`,
  ].join('\n');
}

export function buildWifiQrPayload(ssid: string, password: string, auth: 'WPA' | 'WEP' | 'nopass', hidden = false): string {
  const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
  return `WIFI:T:${auth};S:${esc(ssid)};P:${auth === 'nopass' ? '' : esc(password)};H:${hidden ? 'true' : 'false'};;`;
}

export function buildVcardQrPayload(v: { name: string; org?: string; phone?: string; email?: string; url?: string }): string {
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${v.name}`];
  if (v.org) lines.push(`ORG:${v.org}`);
  if (v.phone) lines.push(`TEL:${v.phone}`);
  if (v.email) lines.push(`EMAIL:${v.email}`);
  if (v.url) lines.push(`URL:${v.url}`);
  lines.push('END:VCARD');
  return lines.join('\n');
}
