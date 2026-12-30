import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT, 'apps/web/dist');
const HEADERS_OUT = path.join(DIST_DIR, '_headers');

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

if (!fs.existsSync(DIST_DIR)) {
  console.error('[patch-csp-hashes] dist/ not found.');
  process.exit(1);
}

const hashes = new Set();
const scriptRe = /<script(?![^>]*\bsrc=)(?![^>]*type=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/gi;

const htmlFiles = walkHtml(DIST_DIR);
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  let match;
  while ((match = scriptRe.exec(html)) !== null) {
    const body = match[1];
    if (!body) continue;
    const digest = crypto.createHash('sha256').update(body, 'utf8').digest('base64');
    hashes.add(`'sha256-${digest}'`);
  }
}

const scriptSrcHashes = [...hashes].sort().join(' ');
const scriptSrc = scriptSrcHashes
  ? `'self' ${scriptSrcHashes} 'wasm-unsafe-eval'`
  : `'self' 'wasm-unsafe-eval'`;

const csp = [
  `default-src 'self'`,
  `script-src ${scriptSrc}`,
  `style-src 'self' 'unsafe-inline'`,
  `img-src 'self' blob: data:`,
  `font-src 'self'`,
  `media-src 'self' blob:`,
  `worker-src 'self' blob:`,
  `connect-src 'self' https://models.allmytools.app blob: data:`,
  `manifest-src 'self'`,
  `form-action 'self'`,
  `object-src 'none'`,
  `base-uri 'self'`,
  `frame-ancestors 'none'`,
].join('; ');

function loadScanCameraPaths() {
  const slugPath = path.join(ROOT, 'packages/core-shell/src/localized-slugs.ts');
  const source = fs.readFileSync(slugPath, 'utf8');
  const start = source.indexOf('export const LOCALIZED_SLUGS');
  const assign = source.indexOf('= {', start);
  let depth = 0;
  let end = -1;
  for (let i = assign + 2; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  const localizedSlugs = Function(`return ${source.slice(assign + 2, end + 1)}`)();
  const routes = ['/scan-to-pdf*'];
  for (const [locale, map] of Object.entries(localizedSlugs)) {
    const slug = map['scan-to-pdf'];
    if (slug) routes.push(`/${locale}/${slug}*`);
  }
  return routes;
}

const cameraHeaderBlocks = loadScanCameraPaths()
  .map((route) => `${route}\n  Permissions-Policy: camera=(self), microphone=(), geolocation=(), payment=()`)
  .join('\n\n');

const headersContent = `/*
  Cache-Control: public, max-age=0, must-revalidate
  Content-Security-Policy: ${csp};
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()

/models/*
  Cache-Control: public, max-age=31536000, immutable
  Cross-Origin-Resource-Policy: cross-origin
  X-Content-Type-Options: nosniff
  X-Robots-Tag: noindex, nofollow

/wasm/*
  Cache-Control: public, max-age=31536000, immutable
  Cross-Origin-Resource-Policy: cross-origin
  X-Content-Type-Options: nosniff
  X-Robots-Tag: noindex, nofollow

/ort/*
  Cache-Control: public, max-age=31536000, immutable
  Cross-Origin-Resource-Policy: cross-origin
  X-Content-Type-Options: nosniff
  X-Robots-Tag: noindex, nofollow

/fonts/*
  Cache-Control: public, max-age=31536000, immutable
  X-Content-Type-Options: nosniff

/_astro/*
  Cache-Control: public, max-age=31536000, immutable
  X-Robots-Tag: noindex, nofollow

/samples/*
  Cache-Control: public, max-age=31536000, immutable
  X-Content-Type-Options: nosniff

/samples/sample-document.pdf
  X-Robots-Tag: noindex, nofollow

/samples/sample-locked.pdf
  X-Robots-Tag: noindex, nofollow

/samples/sample-scanned.pdf
  X-Robots-Tag: noindex, nofollow

/samples/sample-form.pdf
  X-Robots-Tag: noindex, nofollow

/samples/sample-appendix.pdf
  X-Robots-Tag: noindex, nofollow

/icons/*
  Cache-Control: public, max-age=31536000, immutable
  X-Content-Type-Options: nosniff

/og-card.jpg
  Cache-Control: public, max-age=86400
  X-Content-Type-Options: nosniff

/og-remove-bg.jpg
  Cache-Control: public, max-age=86400
  X-Content-Type-Options: nosniff

/og-pdf-tools.jpg
  Cache-Control: public, max-age=86400
  X-Content-Type-Options: nosniff

/favicon.ico
  Cache-Control: public, max-age=31536000, immutable
  X-Content-Type-Options: nosniff

/manifest.webmanifest
  Cache-Control: public, max-age=86400

/llms.txt
  Cache-Control: public, max-age=86400

/llms-full.txt
  Cache-Control: public, max-age=86400

/tools-catalog.json
  Cache-Control: public, max-age=86400
  Access-Control-Allow-Origin: *

/opensearch.xml
  Cache-Control: public, max-age=86400

/.well-known/security.txt
  Cache-Control: public, max-age=86400

/robots.txt
  Cache-Control: public, max-age=3600

/sitemap-index.xml
  Cache-Control: public, max-age=3600

/sitemap-core.xml
  Cache-Control: public, max-age=3600

/sitemap-presets.xml
  Cache-Control: public, max-age=3600

/sitemap-guides.xml
  Cache-Control: public, max-age=3600

/sitemap-i18n.xml
  Cache-Control: public, max-age=3600

/feed.xml
  Cache-Control: public, max-age=3600

/sw.js
  Cache-Control: no-cache, must-revalidate

/convert-video*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp

${cameraHeaderBlocks}
`;

fs.writeFileSync(HEADERS_OUT, headersContent);
console.log(`[patch-csp-hashes] Scanned ${htmlFiles.length} HTML pages, locked ${hashes.size} inline script SHA-256 hash(es) into dist/_headers (no 'unsafe-inline' in script-src).`);
