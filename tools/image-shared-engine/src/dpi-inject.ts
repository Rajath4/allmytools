import { makePngChunk } from './png-quantizer';

/**
 * Injects exact physical DPI metadata into JPEG (JFIF APP0) and PNG (pHYs chunk)
 * binaries without re-encoding pixels so print houses, InDesign, and portals read exact DPI.
 */

export function injectJpegDpi(jpeg: Uint8Array, dpi: number): Uint8Array {
  if (dpi <= 0 || jpeg.length < 4 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return jpeg;
  const rounded = Math.max(1, Math.min(65535, Math.round(dpi)));

  // Check if APP0 JFIF segment is already immediately after SOI
  if (
    jpeg.length >= 18 &&
    jpeg[2] === 0xff &&
    jpeg[3] === 0xe0 &&
    jpeg[6] === 0x4a &&
    jpeg[7] === 0x46 &&
    jpeg[8] === 0x49 &&
    jpeg[9] === 0x46 &&
    jpeg[10] === 0x00
  ) {
    const out = new Uint8Array(jpeg);
    out[13] = 1; // units = pixels per inch (DPI)
    out[14] = (rounded >>> 8) & 0xff;
    out[15] = rounded & 0xff;
    out[16] = (rounded >>> 8) & 0xff;
    out[17] = rounded & 0xff;
    return out;
  }

  // Insert clean 18-byte JFIF APP0 segment immediately after SOI
  const app0 = new Uint8Array([
    0xff, 0xe0, 0x00, 0x10,
    0x4a, 0x46, 0x49, 0x46, 0x00, // "JFIF\0"
    0x01, 0x01, // version 1.1
    0x01, // units = DPI
    (rounded >>> 8) & 0xff, rounded & 0xff,
    (rounded >>> 8) & 0xff, rounded & 0xff,
    0x00, 0x00, // no thumbnail
  ]);
  const out = new Uint8Array(jpeg.length + app0.length);
  out.set(jpeg.subarray(0, 2), 0);
  out.set(app0, 2);
  out.set(jpeg.subarray(2), 2 + app0.length);
  return out;
}

export function injectPngDpi(png: Uint8Array, dpi: number): Uint8Array {
  if (dpi <= 0 || png.length < 33) return png;
  if (png[0] !== 137 || png[1] !== 80 || png[2] !== 78 || png[3] !== 71) return png;

  const ppm = Math.round(dpi / 0.0254);
  const physData = new Uint8Array(9);
  const pv = new DataView(physData.buffer);
  pv.setUint32(0, ppm, false);
  pv.setUint32(4, ppm, false);
  physData[8] = 1; // meters
  const physChunk = makePngChunk('pHYs', physData);

  const dv = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const parts: Uint8Array[] = [png.subarray(0, 8)];
  let pos = 8;
  let inserted = false;

  while (pos + 12 <= png.length) {
    const len = dv.getUint32(pos, false);
    const type = String.fromCharCode(png[pos + 4], png[pos + 5], png[pos + 6], png[pos + 7]);
    const total = 12 + len;
    if (pos + total > png.length) break;

    if (type === 'pHYs') {
      // Replace existing pHYs chunk
      parts.push(physChunk);
      inserted = true;
    } else {
      parts.push(png.subarray(pos, pos + total));
      if (type === 'IHDR' && !inserted) {
        parts.push(physChunk);
        inserted = true;
      }
    }
    pos += total;
    if (type === 'IEND') break;
  }

  const totalLen = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(totalLen);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}
