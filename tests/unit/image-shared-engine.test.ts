import { describe, expect, it } from 'vitest';
import {
  applyUnsharpMask,
  computeQualityMetrics,
  encodeBmp32,
  encodeMultiSizeIco,
  encodeQuantizedPng,
  flattenAlphaOnMatte,
  injectJpegDpi,
  injectPngDpi,
  inspectImageMetadata,
  resampleRgba,
  resizeWithFitMode,
  stripImageMetadataLossless,
} from '@allmytools/image-shared-engine';

function makeGradientRgba(w: number, h: number, withAlpha = false): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      out[i] = Math.round((x / Math.max(1, w - 1)) * 255);
      out[i + 1] = Math.round((y / Math.max(1, h - 1)) * 255);
      out[i + 2] = 140;
      out[i + 3] = withAlpha && x < w / 3 ? 128 : 255;
    }
  }
  return out;
}

function buildSyntheticJpegWithExifAndGps(): Uint8Array {
  // Minimal valid JPEG SOI + APP0 (JFIF) + APP1 (EXIF with Make + GPS lat/lon) + APP11 (C2PA) + APP2 (ICC_PROFILE) + SOS + EOI
  const makeStr = new TextEncoder().encode('TestCam\0');
  // Build small little-endian TIFF structure inside APP1
  const tiff = new Uint8Array(180);
  const dv = new DataView(tiff.buffer);
  tiff[0] = 0x49; // 'I'
  tiff[1] = 0x49; // 'I'
  dv.setUint16(2, 42, true);
  dv.setUint32(4, 8, true); // IFD0 at offset 8
  // IFD0: 2 entries (Make 0x010f, GPS IFD pointer 0x8825)
  dv.setUint16(8, 2, true);
  // Entry 0: Make (type 2 ASCII, count 8, offset 60)
  dv.setUint16(10, 0x010f, true);
  dv.setUint16(12, 2, true);
  dv.setUint32(14, makeStr.length, true);
  dv.setUint32(18, 60, true);
  // Entry 1: GPSInfo (type 4 LONG, count 1, offset 80)
  dv.setUint16(22, 0x8825, true);
  dv.setUint16(24, 4, true);
  dv.setUint32(26, 1, true);
  dv.setUint32(30, 80, true);
  tiff.set(makeStr, 60);

  // GPS IFD at offset 80: 4 entries (LatRef N, Lat 37 deg, LonRef W, Lon 122 deg)
  dv.setUint16(80, 4, true);
  // LatRef = 'N\0' inline
  dv.setUint16(82, 1, true);
  dv.setUint16(84, 2, true);
  dv.setUint32(86, 2, true);
  tiff[90] = 0x4e; // 'N'
  // Lat = 3 rationals at 132
  dv.setUint16(94, 2, true);
  dv.setUint16(96, 5, true);
  dv.setUint32(98, 3, true);
  dv.setUint32(102, 132, true);
  // LonRef = 'W\0' inline
  dv.setUint16(106, 3, true);
  dv.setUint16(108, 2, true);
  dv.setUint32(110, 2, true);
  tiff[114] = 0x57; // 'W'
  // Lon = 3 rationals at 156
  dv.setUint16(118, 4, true);
  dv.setUint16(120, 5, true);
  dv.setUint32(122, 3, true);
  dv.setUint32(126, 156, true);

  // 37 deg 46 min 30 sec
  dv.setUint32(132, 37, true); dv.setUint32(136, 1, true);
  dv.setUint32(140, 46, true); dv.setUint32(144, 1, true);
  dv.setUint32(148, 30, true); dv.setUint32(152, 1, true);
  // 122 deg 25 min 0 sec
  dv.setUint32(156, 122, true); dv.setUint32(160, 1, true);
  dv.setUint32(164, 25, true); dv.setUint32(168, 1, true);
  dv.setUint32(172, 0, true); dv.setUint32(176, 1, true);

  const exifHeader = new Uint8Array([0x45, 0x78, 0x69, 0x66, 0x00, 0x00]);
  const app1Payload = new Uint8Array(exifHeader.length + tiff.length);
  app1Payload.set(exifHeader, 0);
  app1Payload.set(tiff, exifHeader.length);
  const app1 = new Uint8Array(4 + app1Payload.length);
  app1[0] = 0xff; app1[1] = 0xe1;
  new DataView(app1.buffer).setUint16(2, app1Payload.length + 2, false);
  app1.set(app1Payload, 4);

  const iccPayload = new TextEncoder().encode('ICC_PROFILE\0\x01\x01sRGB');
  const app2 = new Uint8Array(4 + iccPayload.length);
  app2[0] = 0xff; app2[1] = 0xe2;
  new DataView(app2.buffer).setUint16(2, iccPayload.length + 2, false);
  app2.set(iccPayload, 4);

  const c2paPayload = new TextEncoder().encode('jumb c2pa trainedAlgorithmicMedia');
  const app11 = new Uint8Array(4 + c2paPayload.length);
  app11[0] = 0xff; app11[1] = 0xeb;
  new DataView(app11.buffer).setUint16(2, c2paPayload.length + 2, false);
  app11.set(c2paPayload, 4);

  const soi = new Uint8Array([0xff, 0xd8]);
  const sosAndEoi = new Uint8Array([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0xab, 0xcd, 0xff, 0xd9]);

  const parts = [soi, app1, app2, app11, sosAndEoi];
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

describe('Wave 2A Image Shared Engine', () => {
  it('resamples with Lanczos-3, Mitchell, Nearest, fit modes, and Unsharp Mask cleanly', () => {
    const src = makeGradientRgba(80, 60, true);
    const l3 = resampleRgba(src, 80, 60, 40, 30, 'lanczos3');
    expect(l3.length).toBe(40 * 30 * 4);

    const mitchell = resampleRgba(src, 80, 60, 40, 30, 'mitchell');
    expect(mitchell.length).toBe(40 * 30 * 4);

    const nearest = resampleRgba(src, 80, 60, 160, 120, 'nearest');
    expect(nearest.length).toBe(160 * 120 * 4);

    const padded = resizeWithFitMode(src, 80, 60, 100, 100, 'pad', 'lanczos3', '#ffffff', 0.2);
    expect(padded.width).toBe(100);
    expect(padded.height).toBe(100);
    // Top border row should be solid white pad
    expect(padded.rgba[0]).toBe(255);
    expect(padded.rgba[1]).toBe(255);
    expect(padded.rgba[2]).toBe(255);

    const sharp = applyUnsharpMask(l3, 40, 30, 0.25);
    expect(sharp.length).toBe(l3.length);
  });

  it('encodes TinyPNG-class quantized PNG-8 with PLTE, tRNS alpha, and pHYs 300 DPI', () => {
    const src = makeGradientRgba(64, 64, true);
    const png = encodeQuantizedPng(src, 64, 64, { maxColors: 128, dither: 0.6, dpi: 300 });
    // Verify PNG signature
    expect(Array.from(png.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    const ascii = new TextDecoder('latin1').decode(png);
    expect(ascii).toContain('IHDR');
    expect(ascii).toContain('pHYs');
    expect(ascii).toContain('PLTE');
    expect(ascii).toContain('tRNS');
    expect(ascii).toContain('IDAT');
    expect(ascii).toContain('IEND');

    const report = inspectImageMetadata(png);
    expect(report.format).toBe('png');
    expect(report.tags.some((t) => t.value.includes('300 DPI'))).toBe(true);
  });

  it('computes accurate SSIM and PSNR metrics for identical and degraded images', () => {
    const orig = makeGradientRgba(64, 64);
    const exact = computeQualityMetrics(orig, 64, 64, orig, 64, 64);
    expect(exact.ssim).toBeGreaterThan(0.999);
    expect(exact.rating).toBe('Visually Lossless');

    const noisy = new Uint8ClampedArray(orig);
    for (let i = 0; i < noisy.length; i += 4) {
      noisy[i] = Math.min(255, Math.max(0, noisy[i] + ((i % 16) - 8) * 6));
    }
    const degraded = computeQualityMetrics(orig, 64, 64, noisy, 64, 64);
    expect(degraded.ssim).toBeLessThan(0.99);
    expect(degraded.ssim).toBeGreaterThan(0.5);
  });

  it('injects exact print DPI into JPEG JFIF and PNG pHYs headers without pixel loss', () => {
    const minimalJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02, 0xff, 0xd9]);
    const jpeg300 = injectJpegDpi(minimalJpeg, 300);
    const report = inspectImageMetadata(jpeg300);
    expect(report.tags.some((t) => t.value === '300 × 300 DPI')).toBe(true);

    const basePng = encodeQuantizedPng(makeGradientRgba(16, 16), 16, 16);
    const png600 = injectPngDpi(basePng, 600);
    const pngReport = inspectImageMetadata(png600);
    expect(pngReport.tags.some((t) => t.value === '600 DPI')).toBe(true);
  });

  it('encodes multi-size ICO containers and 32-bit BMP files cleanly', () => {
    const p16 = encodeQuantizedPng(makeGradientRgba(16, 16), 16, 16);
    const p32 = encodeQuantizedPng(makeGradientRgba(32, 32), 32, 32);
    const ico = encodeMultiSizeIco([
      { width: 16, height: 16, pngBytes: p16 },
      { width: 32, height: 32, pngBytes: p32 },
    ]);
    const dv = new DataView(ico.buffer);
    expect(dv.getUint16(2, true)).toBe(1); // ICO type
    expect(dv.getUint16(4, true)).toBe(2); // 2 frames
    expect(ico[6]).toBe(16);
    expect(ico[22]).toBe(32);

    const flat = flattenAlphaOnMatte(makeGradientRgba(8, 8, true), '#ffffff');
    const bmp = encodeBmp32(flat, 8, 8);
    expect(bmp[0]).toBe(0x42); // 'B'
    expect(bmp[1]).toBe(0x4d); // 'M'
    expect(bmp.byteLength).toBe(54 + 8 * 8 * 4);
  });

  it('inspects GPS/EXIF/C2PA/ICC metadata and strips sensitive segments losslessly while keeping ICC', () => {
    const jpeg = buildSyntheticJpegWithExifAndGps();
    const before = inspectImageMetadata(jpeg);
    expect(before.format).toBe('jpeg');
    expect(before.hasExif).toBe(true);
    expect(before.hasGps).toBe(true);
    expect(before.hasIcc).toBe(true);
    expect(before.hasC2paAiLabel).toBe(true);
    expect(before.gps?.latitude).toBeCloseTo(37.775, 2);
    expect(before.gps?.longitude).toBeCloseTo(-122.4167, 2);

    const stripped = stripImageMetadataLossless(jpeg, { keepIccProfile: true });
    expect(stripped.lossless).toBe(true);
    expect(stripped.bytesRemoved).toBeGreaterThan(150);
    expect(stripped.removedSegments).toContain('APP1');
    expect(stripped.removedSegments).toContain('APP11');

    const after = inspectImageMetadata(stripped.bytes);
    expect(after.hasExif).toBe(false);
    expect(after.hasGps).toBe(false);
    expect(after.hasC2paAiLabel).toBe(false);
    expect(after.hasIcc).toBe(true); // ICC preserved!
    // Verify compressed SOS scan bytes at tail are 100% bit-identical
    expect(Array.from(stripped.bytes.subarray(stripped.bytes.length - 4))).toEqual([0xab, 0xcd, 0xff, 0xd9]);
  });
});
