import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'apps/web/public');
const ORT_OUT = path.join(PUBLIC_DIR, 'ort');
const WASM_OUT = path.join(PUBLIC_DIR, 'wasm');
const CHECKSUM_FILE = path.join(ROOT, 'packages/core-shell/src/runtime-checksums.ts');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function findPackageDir(pkgName) {
  const candidates = [
    path.join(ROOT, 'apps/web/node_modules', pkgName),
    path.join(ROOT, 'node_modules', pkgName),
    path.join(ROOT, 'tools/ocr-pdf/node_modules', pkgName),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return fs.realpathSync(candidate);
  }
  const pnpmDir = path.join(ROOT, 'node_modules/.pnpm');
  if (fs.existsSync(pnpmDir)) {
    const prefix = `${pkgName.replace('/', '+')}@`;
    for (const entry of fs.readdirSync(pnpmDir)) {
      if (!entry.startsWith(prefix) && entry !== pkgName) continue;
      const nested = path.join(pnpmDir, entry, 'node_modules', pkgName);
      if (fs.existsSync(nested)) return fs.realpathSync(nested);
    }
  }
  throw new Error(`Could not locate package: ${pkgName}`);
}

ensureDir(ORT_OUT);
ensureDir(WASM_OUT);

// 1. Copy ONNX Runtime Web WASM & loader files (single-threaded + jsep/webgpu)
const ortDist = path.join(findPackageDir('onnxruntime-web'), 'dist');
const ortFiles = [
  'ort-wasm-simd-threaded.wasm',
  'ort-wasm-simd-threaded.mjs',
  'ort-wasm-simd-threaded.jsep.wasm',
  'ort-wasm-simd-threaded.jsep.mjs',
  'ort-wasm-simd-threaded.jspi.wasm',
  'ort-wasm-simd-threaded.jspi.mjs',
  'ort-wasm-simd-threaded.asyncify.wasm',
  'ort-wasm-simd-threaded.asyncify.mjs',
];

const checksums = {};

for (const file of ortFiles) {
  const src = path.join(ortDist, file);
  if (fs.existsSync(src)) {
    const dest = path.join(ORT_OUT, file);
    fs.copyFileSync(src, dest);
    if (file === 'ort-wasm-simd-threaded.wasm' || file === 'ort-wasm-simd-threaded.jsep.wasm') {
      const stat = fs.statSync(dest);
      checksums[file.replace(/\.wasm$/, '')] = {
        name: file,
        url: `/ort/${file}`,
        ...(stat.size > 25 * 1024 * 1024 ? { cdnUrl: `https://models.allmytools.app/ort/${file}` } : {}),
        sha256: sha256File(dest),
        sizeBytes: stat.size,
        license: 'MIT',
      };
    }
  }
}

// 2. Copy pdfjs-dist worker
const pdfjsDir = findPackageDir('pdfjs-dist');
const pdfWorkerSrc = path.join(pdfjsDir, 'build', 'pdf.worker.min.mjs');
const pdfWorkerDest = path.join(WASM_OUT, 'pdf.worker.mjs');
fs.copyFileSync(pdfWorkerSrc, pdfWorkerDest);
checksums['pdfjs-worker'] = {
  name: 'pdf.worker.mjs',
  url: '/wasm/pdf.worker.mjs',
  sha256: sha256File(pdfWorkerDest),
  sizeBytes: fs.statSync(pdfWorkerDest).size,
  license: 'Apache-2.0',
};

// Also copy standard fonts & cmaps? Keep lightweight standard_fonts only if present
const stdFontsSrc = path.join(pdfjsDir, 'standard_fonts');
if (fs.existsSync(stdFontsSrc)) {
  const stdFontsDest = path.join(WASM_OUT, 'standard_fonts');
  ensureDir(stdFontsDest);
  for (const f of fs.readdirSync(stdFontsSrc)) {
    fs.copyFileSync(path.join(stdFontsSrc, f), path.join(stdFontsDest, f));
  }
}

// 3. Copy @wasm-zoo/qpdf self-hosted runtime files
const qpdfDir = findPackageDir('@wasm-zoo/qpdf');
for (const file of ['qpdf-core.wasm', 'qpdf-core.js', 'browser-qpdf.js']) {
  const src = path.join(qpdfDir, file);
  const dest = path.join(WASM_OUT, file);
  fs.copyFileSync(src, dest);
}
checksums['qpdf-wasm'] = {
  name: 'qpdf-core.wasm',
  url: '/wasm/qpdf-core.wasm',
  sha256: sha256File(path.join(WASM_OUT, 'qpdf-core.wasm')),
  sizeBytes: fs.statSync(path.join(WASM_OUT, 'qpdf-core.wasm')).size,
  license: 'Apache-2.0',
};
checksums['qpdf-core-js'] = {
  name: 'qpdf-core.js',
  url: '/wasm/qpdf-core.js',
  sha256: sha256File(path.join(WASM_OUT, 'qpdf-core.js')),
  sizeBytes: fs.statSync(path.join(WASM_OUT, 'qpdf-core.js')).size,
  license: 'Apache-2.0',
};

// 4. Copy Tesseract.js worker/core and self-host language packs (zero third-party OCR CDN)
const tessOut = path.join(WASM_OUT, 'tesseract');
ensureDir(tessOut);
try {
  const tessDir = findPackageDir('tesseract.js');
  const tessCoreDir = (() => {
    try {
      return findPackageDir('tesseract.js-core');
    } catch {
      return path.join(tessDir, '..', 'tesseract.js-core');
    }
  })();
  const tessFiles = [
    [path.join(tessDir, 'dist', 'worker.min.js'), 'worker.min.js'],
    [path.join(tessCoreDir, 'tesseract-core-simd-lstm.wasm.js'), 'tesseract-core-simd-lstm.wasm.js'],
    [path.join(tessCoreDir, 'tesseract-core-simd-lstm.wasm'), 'tesseract-core-simd-lstm.wasm'],
    [path.join(tessCoreDir, 'tesseract-core-lstm.wasm.js'), 'tesseract-core-lstm.wasm.js'],
    [path.join(tessCoreDir, 'tesseract-core-lstm.wasm'), 'tesseract-core-lstm.wasm'],
  ];
  for (const [src, name] of tessFiles) {
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(tessOut, name));
  }
} catch (err) {
  console.warn(`[copy-runtime-assets] Tesseract runtime copy skipped: ${err.message}`);
}

const tessLangs = ['eng', 'spa', 'deu', 'fra', 'por', 'hin', 'jpn'];
for (const lang of tessLangs) {
  const destGz = path.join(tessOut, `${lang}.traineddata.gz`);
  if (fs.existsSync(destGz)) continue;
  const urls = [
    `https://cdn.jsdelivr.net/npm/@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`,
    `https://github.com/tesseract-ocr/tessdata_fast/raw/main/${lang}.traineddata`,
  ];
  let saved = false;
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(destGz, url.endsWith('.gz') ? buf : zlib.gzipSync(buf, { level: 9 }));
      saved = true;
      break;
    } catch {
      // try next mirror
    }
  }
  if (!saved) console.warn(`[copy-runtime-assets] Could not fetch Tesseract language pack: ${lang}`);
}

const tessWorker = path.join(tessOut, 'worker.min.js');
if (fs.existsSync(tessWorker)) {
  checksums['tesseract-worker'] = {
    name: 'worker.min.js',
    url: '/wasm/tesseract/worker.min.js',
    sha256: sha256File(tessWorker),
    sizeBytes: fs.statSync(tessWorker).size,
    license: 'Apache-2.0',
  };
}
const tessCore = path.join(tessOut, 'tesseract-core-simd-lstm.wasm');
if (fs.existsSync(tessCore)) {
  checksums['tesseract-core-simd-lstm'] = {
    name: 'tesseract-core-simd-lstm.wasm',
    url: '/wasm/tesseract/tesseract-core-simd-lstm.wasm',
    sha256: sha256File(tessCore),
    sizeBytes: fs.statSync(tessCore).size,
    license: 'Apache-2.0',
  };
}

const fontsOut = path.join(WASM_OUT, 'fonts');
ensureDir(fontsOut);
const fontDownloads = [
  {
    dest: 'NotoSansDevanagari-Regular.ttf',
    urls: [
      'https://github.com/notofonts/devanagari/raw/main/fonts/NotoSansDevanagari/full/ttf/NotoSansDevanagari-Regular.ttf',
      'https://github.com/googlefonts/noto-fonts/raw/main/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Regular.ttf',
    ],
  },
  {
    dest: 'NotoSansJP-Regular.otf',
    urls: [
      'https://github.com/notofonts/noto-cjk/raw/main/Sans/SubsetOTF/JP/NotoSansJP-Regular.otf',
      'https://github.com/notofonts/noto-cjk/raw/main/Sans/OTF/Japanese/NotoSansCJKjp-Regular.otf',
    ],
  },
];
for (const font of fontDownloads) {
  const dest = path.join(fontsOut, font.dest);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 10_000) continue;
  let saved = false;
  for (const url of font.urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
      saved = true;
      break;
    } catch {
      // try next mirror
    }
  }
  if (!saved) console.warn(`[copy-runtime-assets] Could not fetch OCR font: ${font.dest}`);
}

// Write generated TypeScript checksum module
const lines = [
  'export interface RuntimeAssetChecksum {',
  '  name: string;',
  '  url: string;',
  '  cdnUrl?: string;',
  '  sha256: string;',
  '  sizeBytes: number;',
  '  license: string;',
  '}',
  '',
  '/**',
  ' * Auto-generated by scripts/copy-runtime-assets.mjs.',
  ' * Used for cryptographic SHA-256 verification before WASM instantiation.',
  ' */',
  `export const RUNTIME_CHECKSUMS: Record<string, RuntimeAssetChecksum> = ${JSON.stringify(checksums, null, 2)};`,
  '',
];

fs.writeFileSync(CHECKSUM_FILE, lines.join('\n'));

console.log('[copy-runtime-assets] Copied runtime assets and updated runtime-checksums.ts:');
for (const [k, v] of Object.entries(checksums)) {
  console.log(`  - ${k}: ${v.name} (${(v.sizeBytes / 1024 / 1024).toFixed(2)} MB) sha256=${v.sha256.slice(0, 16)}...`);
}
