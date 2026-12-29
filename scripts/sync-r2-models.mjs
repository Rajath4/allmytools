import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'apps/web/public');
const OUT_MANIFEST = path.join(ROOT, 'r2-manifest.json');

/**
 * Generates an immutable R2 upload manifest with SHA-256 checksums for all
 * ONNX models and WASM binaries deployed to https://models.allmytools.app.
 * Set CLOUDFLARE_R2_BUCKET & run with wrangler for production publishing.
 */
const targets = [
  { dir: path.join(PUBLIC_DIR, 'models'), prefix: 'models' },
  { dir: path.join(PUBLIC_DIR, 'wasm'), prefix: 'wasm' },
  { dir: path.join(PUBLIC_DIR, 'ort'), prefix: 'ort' },
];

const entries = [];
for (const { dir, prefix } of targets) {
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir)) {
    const full = path.join(dir, file);
    if (!fs.statSync(full).isFile()) continue;
    if (file.endsWith('.json')) continue;
    const buf = fs.readFileSync(full);
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    entries.push({
      key: `${prefix}/${file}`,
      url: `https://models.allmytools.app/${prefix}/${file}`,
      sizeBytes: buf.byteLength,
      sha256,
      cacheControl: 'public, max-age=31536000, immutable',
    });
  }
}

fs.writeFileSync(OUT_MANIFEST, JSON.stringify({ generatedAt: new Date().toISOString(), entries }, null, 2));
console.log(`[sync-r2-models] Indexed ${entries.length} immutable CDN artifacts -> r2-manifest.json`);
