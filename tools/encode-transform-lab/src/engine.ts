import { gzipSync, gunzipSync } from 'fflate';

export type TransformOpId =
  | 'base64-encode'
  | 'base64-decode'
  | 'base64url-encode'
  | 'base64url-decode'
  | 'url-encode'
  | 'url-decode'
  | 'html-encode'
  | 'html-decode'
  | 'hex-encode'
  | 'hex-decode'
  | 'gzip-b64'
  | 'gunzip-b64'
  | 'rot13'
  | 'camel-case'
  | 'snake-case'
  | 'kebab-case';

function bytesToB64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function b64ToBytes(b64: string): Uint8Array {
  const clean = b64.trim().replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function splitWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function applyTransformOp(input: string, op: TransformOpId): string {
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  switch (op) {
    case 'base64-encode':
      return bytesToB64(enc.encode(input));
    case 'base64-decode':
      return dec.decode(b64ToBytes(input));
    case 'base64url-encode':
      return bytesToB64(enc.encode(input)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    case 'base64url-decode':
      return dec.decode(b64ToBytes(input));
    case 'url-encode':
      return encodeURIComponent(input);
    case 'url-decode':
      return decodeURIComponent(input);
    case 'html-encode':
      return input
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    case 'html-decode':
      return input
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&gt;/g, '>')
        .replace(/&lt;/g, '<')
        .replace(/&amp;/g, '&');
    case 'hex-encode':
      return [...enc.encode(input)].map((b) => b.toString(16).padStart(2, '0')).join(' ');
    case 'hex-decode': {
      const hex = input.replace(/[^0-9a-fA-F]/g, '');
      if (hex.length % 2 !== 0) throw new Error('Hex string must have an even number of hex characters.');
      const out = new Uint8Array(hex.length / 2);
      for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      return dec.decode(out);
    }
    case 'gzip-b64':
      return bytesToB64(gzipSync(enc.encode(input)));
    case 'gunzip-b64':
      return dec.decode(gunzipSync(b64ToBytes(input)));
    case 'rot13':
      return input.replace(/[a-zA-Z]/g, (ch) => {
        const base = ch <= 'Z' ? 65 : 97;
        return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
      });
    case 'camel-case': {
      const words = splitWords(input);
      return words.map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join('');
    }
    case 'snake-case':
      return splitWords(input).map((w) => w.toLowerCase()).join('_');
    case 'kebab-case':
      return splitWords(input).map((w) => w.toLowerCase()).join('-');
  }
}

export function runTransformPipeline(input: string, ops: TransformOpId[]): string {
  return ops.reduce((acc, op) => applyTransformOp(acc, op), input);
}

// ── Color & WCAG 2.2 / OKLCH Color Math ─────────────────────────────────────────

export function parseHexColor(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) throw new Error(`Invalid hex color "${hex}"`);
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(r: number, g: number, b: number): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function wcagContrastRatio(fgHex: string, bgHex: string): number {
  const [fr, fg, fb] = parseHexColor(fgHex);
  const [br, bg, bb] = parseHexColor(bgHex);
  const l1 = relativeLuminance(fr, fg, fb);
  const l2 = relativeLuminance(br, bg, bb);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

/** Exact sRGB -> Björn Ottosson OKLab -> OKLCH conversion. */
export function rgbToOklch(r: number, g: number, b: number): { l: number; c: number; h: number; css: string } {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bVal = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.sqrt(a * a + bVal * bVal);
  let H = (Math.atan2(bVal, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  const lPct = Math.round(L * 1000) / 10;
  const cRound = Math.round(C * 1000) / 1000;
  const hRound = C < 0.0005 ? 0 : Math.round(H * 10) / 10;

  return {
    l: lPct,
    c: cRound,
    h: hRound,
    css: `oklch(${lPct}% ${cRound} ${hRound})`,
  };
}

export function rgbToHsl(r: number, g: number, b: number): string {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
}
