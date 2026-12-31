/**
 * Pure-TypeScript Binary Image Metadata Inspector & Lossless Stripper (MIT).
 *
 * Inspects JPEG (APP1 EXIF/GPS/XMP, APP2 ICC, APP11 JUMBF/C2PA, APP13 IPTC, COM),
 * PNG (IHDR, eXIf, tEXt, iTXt, zTXt, pHYs, iCCP, c2pa), and WebP (RIFF VP8X/EXIF/XMP/ICCP).
 *
 * Strips sensitive metadata LOSSLESSLY at the container byte level with 0% pixel
 * re-encoding and optional ICC color profile preservation.
 */

export interface ExifTagEntry {
  group: 'Camera' | 'Exposure' | 'GPS' | 'Software & Dates' | 'XMP / Text' | 'Color & Print' | 'AI / C2PA';
  tag: string;
  value: string;
  sensitive?: boolean;
}

export interface GpsSummary {
  latitude: number;
  longitude: number;
  altitudeMeters?: number;
  formatted: string;
}

export interface ImageMetadataReport {
  format: 'jpeg' | 'png' | 'webp' | 'other';
  fileBytes: number;
  metadataBytes: number;
  hasExif: boolean;
  hasGps: boolean;
  hasXmp: boolean;
  hasIptc: boolean;
  hasIcc: boolean;
  hasC2paAiLabel: boolean;
  gps?: GpsSummary;
  tags: ExifTagEntry[];
  segmentsFound: string[];
}

export interface StripMetadataOptions {
  /** Retain ICC color profile (default true so Display-P3/AdobeRGB colors never shift). */
  keepIccProfile?: boolean;
  /** Retain physical print DPI chunks (pHYs / JFIF APP0). Default true. */
  keepDpi?: boolean;
}

export interface StripMetadataResult {
  bytes: Uint8Array;
  format: 'jpeg' | 'png' | 'webp' | 'other';
  lossless: boolean;
  removedSegments: string[];
  bytesRemoved: number;
}

const IFD0_TAGS: Record<number, { name: string; group: ExifTagEntry['group']; sensitive?: boolean }> = {
  0x010f: { name: 'Camera Make', group: 'Camera' },
  0x0110: { name: 'Camera Model', group: 'Camera' },
  0x0112: { name: 'Orientation', group: 'Camera' },
  0x011a: { name: 'X Resolution', group: 'Color & Print' },
  0x011b: { name: 'Y Resolution', group: 'Color & Print' },
  0x0131: { name: 'Software', group: 'Software & Dates' },
  0x0132: { name: 'Modified Date', group: 'Software & Dates', sensitive: true },
  0x013b: { name: 'Artist / Author', group: 'Software & Dates', sensitive: true },
  0x8298: { name: 'Copyright', group: 'Software & Dates' },
};

const EXIF_SUB_TAGS: Record<number, { name: string; group: ExifTagEntry['group']; sensitive?: boolean }> = {
  0x829a: { name: 'Exposure Time', group: 'Exposure' },
  0x829d: { name: 'F-Number', group: 'Exposure' },
  0x8827: { name: 'ISO Speed', group: 'Exposure' },
  0x9003: { name: 'Date Taken (Original)', group: 'Software & Dates', sensitive: true },
  0x9004: { name: 'Create Date', group: 'Software & Dates', sensitive: true },
  0x920a: { name: 'Focal Length', group: 'Exposure' },
  0xa430: { name: 'Camera Owner', group: 'Camera', sensitive: true },
  0xa431: { name: 'Body Serial Number', group: 'Camera', sensitive: true },
  0xa433: { name: 'Lens Make', group: 'Camera' },
  0xa434: { name: 'Lens Model', group: 'Camera' },
  0xa435: { name: 'Lens Serial Number', group: 'Camera', sensitive: true },
};

function decodeAscii(bytes: Uint8Array, start: number, len: number): string {
  const slice = bytes.subarray(start, Math.min(bytes.length, start + len));
  let end = slice.length;
  while (end > 0 && (slice[end - 1] === 0 || slice[end - 1] === 32)) end--;
  return new TextDecoder('utf-8', { fatal: false }).decode(slice.subarray(0, end)).trim();
}

function readRational(dv: DataView, off: number, le: boolean, signed = false): number {
  if (off + 8 > dv.byteLength) return 0;
  const num = signed ? dv.getInt32(off, le) : dv.getUint32(off, le);
  const den = signed ? dv.getInt32(off + 4, le) : dv.getUint32(off + 4, le);
  return den ? num / den : 0;
}

function readIfdValue(
  bytes: Uint8Array,
  dv: DataView,
  tiffStart: number,
  entryOff: number,
  le: boolean
): { type: number; count: number; rawOff: number } | null {
  if (entryOff + 12 > bytes.length) return null;
  const type = dv.getUint16(entryOff + 2, le);
  const count = dv.getUint32(entryOff + 4, le);
  const typeSize = type === 1 || type === 2 || type === 6 || type === 7 ? 1 : type === 3 || type === 8 ? 2 : type === 4 || type === 9 || type === 11 ? 4 : type === 5 || type === 10 || type === 12 ? 8 : 1;
  const byteLen = count * typeSize;
  const rawOff = byteLen <= 4 ? entryOff + 8 : tiffStart + dv.getUint32(entryOff + 8, le);
  if (rawOff < 0 || rawOff + Math.min(byteLen, 4) > bytes.length) return null;
  return { type, count, rawOff };
}

function formatTagValue(
  bytes: Uint8Array,
  dv: DataView,
  tagId: number,
  info: { type: number; count: number; rawOff: number },
  le: boolean
): string {
  const { type, count, rawOff } = info;
  if (type === 2) return decodeAscii(bytes, rawOff, Math.min(count, 256));
  if (type === 3 && rawOff + 2 <= bytes.length) {
    const val = dv.getUint16(rawOff, le);
    if (tagId === 0x0112) {
      const names: Record<number, string> = {
        1: 'Normal (1)',
        3: 'Rotated 180° (3)',
        6: 'Rotated 90° CW (6)',
        8: 'Rotated 270° CW (8)',
      };
      return names[val] || String(val);
    }
    return String(val);
  }
  if (type === 4 && rawOff + 4 <= bytes.length) return String(dv.getUint32(rawOff, le));
  if ((type === 5 || type === 10) && rawOff + 8 <= bytes.length) {
    const r = readRational(dv, rawOff, le, type === 10);
    if (tagId === 0x829a && r > 0 && r < 1) return `1/${Math.round(1 / r)} s`;
    if (tagId === 0x829d) return `f/${r.toFixed(1)}`;
    if (tagId === 0x920a) return `${r.toFixed(1)} mm`;
    return Number.isInteger(r) ? String(r) : r.toFixed(2);
  }
  return '';
}

function parseTiffExif(
  bytes: Uint8Array,
  tiffStart: number,
  tags: ExifTagEntry[]
): GpsSummary | undefined {
  if (tiffStart + 8 > bytes.length) return undefined;
  const le = bytes[tiffStart] === 0x49 && bytes[tiffStart + 1] === 0x49;
  const be = bytes[tiffStart] === 0x4d && bytes[tiffStart + 1] === 0x4d;
  if (!le && !be) return undefined;

  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint16(tiffStart + 2, le) !== 42) return undefined;

  const ifd0Off = tiffStart + dv.getUint32(tiffStart + 4, le);
  let exifSubOff = 0;
  let gpsIfdOff = 0;

  const scanIfd = (
    offset: number,
    dict: Record<number, { name: string; group: ExifTagEntry['group']; sensitive?: boolean }>
  ) => {
    if (offset <= 0 || offset + 2 > bytes.length) return;
    const count = Math.min(200, dv.getUint16(offset, le));
    for (let i = 0; i < count; i++) {
      const entryOff = offset + 2 + i * 12;
      if (entryOff + 12 > bytes.length) break;
      const tagId = dv.getUint16(entryOff, le);
      if (tagId === 0x8769) {
        exifSubOff = tiffStart + dv.getUint32(entryOff + 8, le);
        continue;
      }
      if (tagId === 0x8825) {
        gpsIfdOff = tiffStart + dv.getUint32(entryOff + 8, le);
        continue;
      }
      const meta = dict[tagId];
      if (!meta) continue;
      const valInfo = readIfdValue(bytes, dv, tiffStart, entryOff, le);
      if (!valInfo) continue;
      const formatted = formatTagValue(bytes, dv, tagId, valInfo, le);
      if (formatted) {
        tags.push({ group: meta.group, tag: meta.name, value: formatted, sensitive: meta.sensitive });
      }
    }
  };

  scanIfd(ifd0Off, IFD0_TAGS);
  if (exifSubOff > 0) scanIfd(exifSubOff, EXIF_SUB_TAGS);

  if (gpsIfdOff > 0 && gpsIfdOff + 2 <= bytes.length) {
    let latRef = 'N';
    let lonRef = 'E';
    let latVal: number | null = null;
    let lonVal: number | null = null;
    let altVal: number | undefined;
    let altRef = 0;

    const gpsCount = Math.min(64, dv.getUint16(gpsIfdOff, le));
    for (let i = 0; i < gpsCount; i++) {
      const entryOff = gpsIfdOff + 2 + i * 12;
      if (entryOff + 12 > bytes.length) break;
      const tagId = dv.getUint16(entryOff, le);
      const valInfo = readIfdValue(bytes, dv, tiffStart, entryOff, le);
      if (!valInfo) continue;

      if (tagId === 1) latRef = decodeAscii(bytes, valInfo.rawOff, 2) || 'N';
      else if (tagId === 3) lonRef = decodeAscii(bytes, valInfo.rawOff, 2) || 'E';
      else if (tagId === 5) altRef = bytes[valInfo.rawOff] || 0;
      else if ((tagId === 2 || tagId === 4) && valInfo.count >= 3 && valInfo.rawOff + 24 <= bytes.length) {
        const deg = readRational(dv, valInfo.rawOff, le);
        const min = readRational(dv, valInfo.rawOff + 8, le);
        const sec = readRational(dv, valInfo.rawOff + 16, le);
        const dec = deg + min / 60 + sec / 3600;
        if (tagId === 2) latVal = dec;
        else lonVal = dec;
      } else if (tagId === 6 && valInfo.rawOff + 8 <= bytes.length) {
        altVal = readRational(dv, valInfo.rawOff, le);
      }
    }

    if (latVal !== null && lonVal !== null) {
      const lat = latRef.toUpperCase() === 'S' ? -latVal : latVal;
      const lon = lonRef.toUpperCase() === 'W' ? -lonVal : lonVal;
      const alt = altVal !== undefined ? (altRef === 1 ? -altVal : altVal) : undefined;
      const formatted = `${Math.abs(lat).toFixed(5)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(5)}° ${lon >= 0 ? 'E' : 'W'}`;
      tags.push({ group: 'GPS', tag: 'GPS Coordinates', value: formatted, sensitive: true });
      if (alt !== undefined) {
        tags.push({ group: 'GPS', tag: 'GPS Altitude', value: `${alt.toFixed(1)} m`, sensitive: true });
      }
      return { latitude: lat, longitude: lon, altitudeMeters: alt, formatted };
    }
  }

  return undefined;
}

function detectFormat(bytes: Uint8Array): 'jpeg' | 'png' | 'webp' | 'other' {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  if (bytes.length >= 8 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) return 'png';
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'webp';
  }
  return 'other';
}

function hasC2paSignature(slice: Uint8Array): boolean {
  const sample = new TextDecoder('latin1').decode(slice.subarray(0, Math.min(slice.length, 4096)));
  return /c2pa|jumb|contentauth|trainedAlgorithmicMedia|digitalSourceType/i.test(sample);
}

export function inspectImageMetadata(bytes: Uint8Array): ImageMetadataReport {
  const format = detectFormat(bytes);
  const tags: ExifTagEntry[] = [];
  const segmentsFound: string[] = [];
  let metadataBytes = 0;
  let hasExif = false;
  let hasXmp = false;
  let hasIptc = false;
  let hasIcc = false;
  let hasC2paAiLabel = false;
  let gps: GpsSummary | undefined;

  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (format === 'jpeg') {
    let pos = 2;
    while (pos + 4 <= bytes.length) {
      if (bytes[pos] !== 0xff) break;
      while (pos < bytes.length && bytes[pos] === 0xff) pos++;
      if (pos >= bytes.length) break;
      const marker = bytes[pos++];
      if (marker === 0xd9 || marker === 0xda) break; // EOI or SOS (compressed image data)
      if (marker >= 0xd0 && marker <= 0xd8) continue;
      if (pos + 2 > bytes.length) break;
      const segLen = dv.getUint16(pos, false);
      if (segLen < 2 || pos + segLen > bytes.length) break;
      const payloadStart = pos + 2;
      const payload = bytes.subarray(payloadStart, pos + segLen);

      if (marker === 0xe0 && payload.length >= 12 && decodeAscii(payload, 0, 5) === 'JFIF') {
        const units = payload[7];
        const xDens = (payload[8] << 8) | payload[9];
        const yDens = (payload[10] << 8) | payload[11];
        if (units === 1 && xDens > 0) {
          tags.push({ group: 'Color & Print', tag: 'Print Density (JFIF)', value: `${xDens} × ${yDens} DPI` });
        }
      } else if (marker === 0xe1) {
        const head6 = decodeAscii(payload, 0, 6);
        if (head6 === 'Exif') {
          hasExif = true;
          metadataBytes += segLen + 2;
          segmentsFound.push('APP1 (EXIF)');
          const parsedGps = parseTiffExif(bytes, payloadStart + 6, tags);
          if (parsedGps) gps = parsedGps;
        } else if (decodeAscii(payload, 0, 28).includes('ns.adobe.com/xap')) {
          hasXmp = true;
          metadataBytes += segLen + 2;
          segmentsFound.push('APP1 (XMP)');
          if (hasC2paSignature(payload)) {
            hasC2paAiLabel = true;
            tags.push({ group: 'AI / C2PA', tag: 'AI / XMP Content Tag', value: 'Detected inside XMP stream', sensitive: true });
          } else {
            tags.push({ group: 'XMP / Text', tag: 'Adobe XMP Stream', value: `${segLen} bytes` });
          }
        }
      } else if (marker === 0xe2) {
        if (decodeAscii(payload, 0, 11) === 'ICC_PROFILE') {
          hasIcc = true;
          segmentsFound.push('APP2 (ICC Profile)');
          if (!tags.some((t) => t.tag === 'ICC Color Profile')) {
            tags.push({ group: 'Color & Print', tag: 'ICC Color Profile', value: 'Embedded' });
          }
        }
      } else if (marker === 0xeb) {
        metadataBytes += segLen + 2;
        segmentsFound.push('APP11 (JUMBF)');
        if (hasC2paSignature(payload)) {
          hasC2paAiLabel = true;
          tags.push({ group: 'AI / C2PA', tag: 'C2PA Content Credentials', value: `Embedded JUMBF (${segLen} B)`, sensitive: true });
        }
      } else if (marker === 0xed) {
        hasIptc = true;
        metadataBytes += segLen + 2;
        segmentsFound.push('APP13 (IPTC / Photoshop)');
        tags.push({ group: 'XMP / Text', tag: 'IPTC / Photoshop Block', value: `${segLen} bytes` });
      } else if (marker === 0xfe) {
        metadataBytes += segLen + 2;
        segmentsFound.push('COM (Comment)');
        const txt = decodeAscii(payload, 0, Math.min(payload.length, 200));
        if (txt) tags.push({ group: 'XMP / Text', tag: 'JPEG Comment', value: txt });
      }

      pos += segLen;
    }
  } else if (format === 'png') {
    let pos = 8;
    while (pos + 12 <= bytes.length) {
      const len = dv.getUint32(pos, false);
      const type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
      const dataStart = pos + 8;
      if (dataStart + len + 4 > bytes.length) break;
      const payload = bytes.subarray(dataStart, dataStart + len);

      if (type === 'eXIf') {
        hasExif = true;
        metadataBytes += len + 12;
        segmentsFound.push('eXIf');
        const parsedGps = parseTiffExif(bytes, dataStart, tags);
        if (parsedGps) gps = parsedGps;
      } else if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt') {
        metadataBytes += len + 12;
        segmentsFound.push(type);
        const nul = payload.indexOf(0);
        const key = nul > 0 ? decodeAscii(payload, 0, nul) : type;
        const val = type === 'tEXt' && nul > 0 ? decodeAscii(payload, nul + 1, Math.min(180, payload.length - nul - 1)) : `${len} bytes`;
        if (/xml:com\.adobe\.xmp/i.test(key)) hasXmp = true;
        if (hasC2paSignature(payload) || /parameters|prompt|workflow|c2pa/i.test(key)) {
          hasC2paAiLabel = true;
          tags.push({ group: 'AI / C2PA', tag: `PNG ${key}`, value: val.slice(0, 120) || `${len} bytes`, sensitive: true });
        } else {
          tags.push({ group: 'XMP / Text', tag: `PNG ${key}`, value: val.slice(0, 120) || `${len} bytes` });
        }
      } else if (type === 'iCCP') {
        hasIcc = true;
        segmentsFound.push('iCCP');
        tags.push({ group: 'Color & Print', tag: 'ICC Color Profile', value: `${len} bytes` });
      } else if (type === 'pHYs' && len >= 9 && payload[8] === 1) {
        const ppmX = dv.getUint32(dataStart, false);
        const dpi = Math.round(ppmX * 0.0254);
        if (dpi > 0) tags.push({ group: 'Color & Print', tag: 'Print Density (pHYs)', value: `${dpi} DPI` });
      } else if (type === 'caBX') {
        hasC2paAiLabel = true;
        metadataBytes += len + 12;
        segmentsFound.push('caBX (C2PA)');
        tags.push({ group: 'AI / C2PA', tag: 'C2PA Manifest (caBX)', value: `${len} bytes`, sensitive: true });
      }

      pos += 12 + len;
      if (type === 'IEND') break;
    }
  } else if (format === 'webp') {
    let pos = 12;
    while (pos + 8 <= bytes.length) {
      const fourcc = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      const chunkLen = dv.getUint32(pos + 4, true);
      const dataStart = pos + 8;
      const padded = chunkLen + (chunkLen & 1);
      if (dataStart + chunkLen > bytes.length) break;
      const payload = bytes.subarray(dataStart, dataStart + chunkLen);

      if (fourcc === 'EXIF') {
        hasExif = true;
        metadataBytes += 8 + padded;
        segmentsFound.push('EXIF');
        const tiffOff = decodeAscii(payload, 0, 6) === 'Exif' ? dataStart + 6 : dataStart;
        const parsedGps = parseTiffExif(bytes, tiffOff, tags);
        if (parsedGps) gps = parsedGps;
      } else if (fourcc === 'XMP ') {
        hasXmp = true;
        metadataBytes += 8 + padded;
        segmentsFound.push('XMP');
        if (hasC2paSignature(payload)) {
          hasC2paAiLabel = true;
          tags.push({ group: 'AI / C2PA', tag: 'WebP XMP / C2PA', value: `${chunkLen} bytes`, sensitive: true });
        } else {
          tags.push({ group: 'XMP / Text', tag: 'WebP XMP Stream', value: `${chunkLen} bytes` });
        }
      } else if (fourcc === 'ICCP') {
        hasIcc = true;
        segmentsFound.push('ICCP');
        tags.push({ group: 'Color & Print', tag: 'ICC Color Profile', value: `${chunkLen} bytes` });
      }

      pos += 8 + padded;
    }
  }

  return {
    format,
    fileBytes: bytes.byteLength,
    metadataBytes,
    hasExif,
    hasGps: Boolean(gps),
    hasXmp,
    hasIptc,
    hasIcc,
    hasC2paAiLabel,
    gps,
    tags,
    segmentsFound: [...new Set(segmentsFound)],
  };
}

/**
 * Losslessly removes EXIF, GPS, IPTC, XMP, C2PA, and comment segments directly
 * from JPEG, PNG, and WebP container bytes without decoding or re-encoding pixels.
 */
export function stripImageMetadataLossless(
  bytes: Uint8Array,
  opts: StripMetadataOptions = {}
): StripMetadataResult {
  const keepIcc = opts.keepIccProfile ?? true;
  const keepDpi = opts.keepDpi ?? true;
  const format = detectFormat(bytes);
  const removedSegments: string[] = [];
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (format === 'jpeg') {
    const outParts: Uint8Array[] = [bytes.subarray(0, 2)]; // SOI
    let pos = 2;

    while (pos + 2 <= bytes.length) {
      if (bytes[pos] !== 0xff) {
        outParts.push(bytes.subarray(pos));
        break;
      }
      const segStart = pos;
      while (pos < bytes.length && bytes[pos] === 0xff) pos++;
      if (pos >= bytes.length) break;
      const marker = bytes[pos++];

      // Start of Scan (compressed pixel stream) or EOI -> copy verbatim to EOF
      if (marker === 0xda || marker === 0xd9) {
        outParts.push(bytes.subarray(segStart));
        break;
      }
      if (marker >= 0xd0 && marker <= 0xd8) {
        outParts.push(bytes.subarray(segStart, pos));
        continue;
      }
      if (pos + 2 > bytes.length) {
        outParts.push(bytes.subarray(segStart));
        break;
      }
      const segLen = dv.getUint16(pos, false);
      const segEnd = Math.min(bytes.length, pos + segLen);
      const payload = bytes.subarray(pos + 2, segEnd);

      const isIcc = marker === 0xe2 && decodeAscii(payload, 0, 11) === 'ICC_PROFILE';
      const isApp0 = marker === 0xe0;
      const isMetadataApp = marker >= 0xe1 && marker <= 0xef;
      const isComment = marker === 0xfe;

      if (isMetadataApp || isComment) {
        if (isIcc && keepIcc) {
          outParts.push(bytes.subarray(segStart, segEnd));
        } else {
          removedSegments.push(isComment ? 'COM' : `APP${marker - 0xe0}`);
        }
      } else if (isApp0 && !keepDpi) {
        removedSegments.push('APP0');
      } else {
        outParts.push(bytes.subarray(segStart, segEnd));
      }

      pos = segEnd;
    }

    const total = outParts.reduce((s, p) => s + p.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const p of outParts) {
      out.set(p, off);
      off += p.length;
    }
    return {
      bytes: out,
      format: 'jpeg',
      lossless: true,
      removedSegments: [...new Set(removedSegments)],
      bytesRemoved: Math.max(0, bytes.byteLength - out.byteLength),
    };
  }

  if (format === 'png') {
    const STRIP_TYPES = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME', 'caBX']);
    if (!keepIcc) STRIP_TYPES.add('iCCP');
    if (!keepDpi) STRIP_TYPES.add('pHYs');

    const outParts: Uint8Array[] = [bytes.subarray(0, 8)];
    let pos = 8;
    while (pos + 12 <= bytes.length) {
      const len = dv.getUint32(pos, false);
      const type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
      const total = 12 + len;
      if (pos + total > bytes.length) break;

      if (STRIP_TYPES.has(type)) {
        removedSegments.push(type);
      } else {
        outParts.push(bytes.subarray(pos, pos + total));
      }
      pos += total;
      if (type === 'IEND') break;
    }

    const total = outParts.reduce((s, p) => s + p.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const p of outParts) {
      out.set(p, off);
      off += p.length;
    }
    return {
      bytes: out,
      format: 'png',
      lossless: true,
      removedSegments: [...new Set(removedSegments)],
      bytesRemoved: Math.max(0, bytes.byteLength - out.byteLength),
    };
  }

  if (format === 'webp') {
    const STRIP_CHUNKS = new Set(['EXIF', 'XMP ']);
    if (!keepIcc) STRIP_CHUNKS.add('ICCP');

    const chunks: Uint8Array[] = [];
    let pos = 12;
    while (pos + 8 <= bytes.length) {
      const fourcc = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      const chunkLen = dv.getUint32(pos + 4, true);
      const padded = chunkLen + (chunkLen & 1);
      if (pos + 8 + padded > bytes.length) break;

      if (STRIP_CHUNKS.has(fourcc)) {
        removedSegments.push(fourcc.trim());
      } else {
        const chunkCopy = new Uint8Array(bytes.subarray(pos, pos + 8 + padded));
        // Clear EXIF (bit 3) and XMP (bit 2) and optionally ICCP (bit 5) flags in VP8X header
        if (fourcc === 'VP8X' && chunkCopy.length >= 12) {
          let flags = chunkCopy[8];
          flags &= ~(1 << 3); // EXIF
          flags &= ~(1 << 2); // XMP
          if (!keepIcc) flags &= ~(1 << 5); // ICCP
          chunkCopy[8] = flags;
        }
        chunks.push(chunkCopy);
      }
      pos += 8 + padded;
    }

    const bodyLen = 4 + chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(8 + bodyLen);
    out.set(bytes.subarray(0, 4), 0); // RIFF
    new DataView(out.buffer).setUint32(4, bodyLen, true);
    out.set(bytes.subarray(8, 12), 8); // WEBP
    let off = 12;
    for (const c of chunks) {
      out.set(c, off);
      off += c.length;
    }
    return {
      bytes: out,
      format: 'webp',
      lossless: true,
      removedSegments: [...new Set(removedSegments)],
      bytesRemoved: Math.max(0, bytes.byteLength - out.byteLength),
    };
  }

  return {
    bytes: new Uint8Array(bytes),
    format: 'other',
    lossless: false,
    removedSegments: [],
    bytesRemoved: 0,
  };
}
