import { gunzipSync, unzipSync, zipSync } from 'fflate';

export interface ArchiveEntry {
  path: string;
  size: number;
  bytes: Uint8Array;
  isText: boolean;
  isImage: boolean;
}

const TEXT_RE = /\.(txt|json|md|csv|tsv|yaml|yml|xml|html?|css|js|ts|tsx|jsx|svg|log|env|ini|toml|sql)$/i;
const IMAGE_RE = /\.(png|jpe?g|webp|gif|bmp|svg)$/i;

export function inspectArchiveBytes(fileName: string, rawBytes: Uint8Array): ArchiveEntry[] {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.gz') && !lower.endsWith('.tar.gz')) {
    const plain = gunzipSync(rawBytes);
    const innerName = fileName.replace(/\.gz$/i, '') || 'decompressed.bin';
    return [
      {
        path: innerName,
        size: plain.byteLength,
        bytes: plain,
        isText: TEXT_RE.test(innerName),
        isImage: IMAGE_RE.test(innerName),
      },
    ];
  }

  const unzipped = unzipSync(rawBytes);
  return Object.entries(unzipped)
    .filter(([p, b]) => !p.endsWith('/') && !p.startsWith('__MACOSX/') && b.byteLength >= 0)
    .map(([p, bytes]) => ({
      path: p,
      size: bytes.byteLength,
      bytes,
      isText: TEXT_RE.test(p),
      isImage: IMAGE_RE.test(p),
    }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

export function buildZipArchive(
  files: Array<{ path: string; bytes: Uint8Array }>,
  level: 0 | 1 | 6 | 9 = 6
): Uint8Array {
  const map: Record<string, Uint8Array> = {};
  for (const f of files) {
    const cleanPath = f.path.replace(/^\/+/, '');
    map[cleanPath] = f.bytes;
  }
  return zipSync(map, { level });
}
