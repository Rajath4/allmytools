/**
 * Pure-TypeScript multi-size Windows/Browser .ICO (PNG-payload) and 32-bit .BMP encoders.
 */

export interface IcoFrame {
  width: number;
  height: number;
  pngBytes: Uint8Array;
}

export function encodeMultiSizeIco(frames: IcoFrame[]): Uint8Array {
  const count = frames.length;
  const headerSize = 6 + count * 16;
  const totalBytes = headerSize + frames.reduce((s, f) => s + f.pngBytes.length, 0);
  const out = new Uint8Array(totalBytes);
  const dv = new DataView(out.buffer);

  // ICONDIR header
  dv.setUint16(0, 0, true); // reserved
  dv.setUint16(2, 1, true); // type = 1 (ICO)
  dv.setUint16(4, count, true);

  let dataOffset = headerSize;
  for (let i = 0; i < count; i++) {
    const f = frames[i];
    const entryOff = 6 + i * 16;
    out[entryOff] = f.width >= 256 ? 0 : f.width;
    out[entryOff + 1] = f.height >= 256 ? 0 : f.height;
    out[entryOff + 2] = 0; // palette
    out[entryOff + 3] = 0; // reserved
    dv.setUint16(entryOff + 4, 1, true); // color planes
    dv.setUint16(entryOff + 6, 32, true); // bits per pixel
    dv.setUint32(entryOff + 8, f.pngBytes.length, true);
    dv.setUint32(entryOff + 12, dataOffset, true);

    out.set(f.pngBytes, dataOffset);
    dataOffset += f.pngBytes.length;
  }

  return out;
}

/**
 * Encodes RGBA pixel data into a standard 32-bit uncompressed BGRA BMP file.
 */
export function encodeBmp32(rgba: Uint8ClampedArray, width: number, height: number): Uint8Array {
  const pixelBytes = width * height * 4;
  const fileSize = 54 + pixelBytes;
  const out = new Uint8Array(fileSize);
  const dv = new DataView(out.buffer);

  // BITMAPFILEHEADER (14 bytes)
  out[0] = 0x42; // 'B'
  out[1] = 0x4d; // 'M'
  dv.setUint32(2, fileSize, true);
  dv.setUint32(10, 54, true);

  // BITMAPINFOHEADER (40 bytes)
  dv.setUint32(14, 40, true);
  dv.setInt32(18, width, true);
  dv.setInt32(22, -height, true); // top-down
  dv.setUint16(26, 1, true);
  dv.setUint16(28, 32, true);
  dv.setUint32(30, 0, true);
  dv.setUint32(34, pixelBytes, true);
  dv.setInt32(38, 2835, true); // 72 DPI
  dv.setInt32(42, 2835, true);

  let dst = 54;
  for (let i = 0; i < rgba.length; i += 4) {
    out[dst] = rgba[i + 2]; // B
    out[dst + 1] = rgba[i + 1]; // G
    out[dst + 2] = rgba[i]; // R
    out[dst + 3] = rgba[i + 3]; // A
    dst += 4;
  }
  return out;
}
