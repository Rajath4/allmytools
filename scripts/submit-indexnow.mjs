import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT, 'apps/web/dist');
const HOST = process.env.INDEXNOW_HOST || 'allmytools.app';
const KEY = process.env.INDEXNOW_KEY || 'amt2026indexnow8c4f9e2a7b1d6053';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = process.env.INDEXNOW_ENDPOINT || 'https://api.indexnow.org/indexnow';
const DRY_RUN = process.argv.includes('--dry-run');

const SITEMAPS = ['sitemap-core.xml', 'sitemap-presets.xml', 'sitemap-guides.xml', 'sitemap-i18n.xml'];

if (!fs.existsSync(DIST_DIR)) {
  console.error('[indexnow] apps/web/dist/ not found. Run `pnpm run build` first.');
  process.exit(1);
}

const keyFile = path.join(DIST_DIR, `${KEY}.txt`);
if (!fs.existsSync(keyFile)) {
  console.error(`[indexnow] Verification key file missing in dist/: ${KEY}.txt`);
  process.exit(1);
}

const urls = new Set();
for (const sm of SITEMAPS) {
  const full = path.join(DIST_DIR, sm);
  if (!fs.existsSync(full)) continue;
  const xml = fs.readFileSync(full, 'utf8');
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    urls.add(m[1].trim());
  }
}

const urlList = [...urls];
console.log(`[indexnow] Collected ${urlList.length} canonical URLs from built sitemaps for ${HOST}.`);

if (DRY_RUN) {
  console.log(`[indexnow] Dry-run verified. Key location: ${KEY_LOCATION}`);
  console.log(`[indexnow] Sample URLs: ${urlList.slice(0, 5).join(', ')}`);
  process.exit(0);
}

const BATCH_SIZE = 10_000;
for (let i = 0; i < urlList.length; i += BATCH_SIZE) {
  const batch = urlList.slice(i, i + BATCH_SIZE);
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: batch,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    console.error(`[indexnow] Batch ${i / BATCH_SIZE + 1} failed (${res.status}): ${body}`);
    process.exit(1);
  }
  console.log(`[indexnow] Submitted batch ${i / BATCH_SIZE + 1} (${batch.length} URLs) -> HTTP ${res.status}`);
}
console.log('[indexnow] Instant indexing submission complete (Bing, Yandex, Naver, Seznam, ChatGPT Search).');
