import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { registerHooks } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT, 'apps/web/dist');
const HEADERS_OUT = path.join(DIST_DIR, '_headers');
const CORE_SRC = path.join(ROOT, 'packages/core-shell/src');

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && context.parentURL?.startsWith('file://') && !path.extname(specifier)) {
      const parentDir = path.dirname(new URL(context.parentURL).pathname);
      const tsCandidate = path.resolve(parentDir, `${specifier}.ts`);
      if (fs.existsSync(tsCandidate)) {
        return { url: new URL(`file://${tsCandidate}`).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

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

function buildCsp(connectSrc) {
  return [
    `default-src 'self'`,
    `script-src ${scriptSrc}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' blob: data:`,
    `font-src 'self'`,
    `media-src 'self' blob:`,
    `worker-src 'self' blob:`,
    `connect-src ${connectSrc}`,
    `manifest-src 'self'`,
    `form-action 'self'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `frame-ancestors 'none'`,
  ].join('; ');
}

const localCsp = buildCsp(`'self' https://models.allmytools.app blob: data:`);
const hybridCsp = buildCsp(`'self' https://models.allmytools.app https://api.allmytools.app blob: data:`);

const { TOOL_REGISTRY, LOCALIZED_SLUGS } = await import(
  new URL(`file://${path.join(CORE_SRC, 'registry.ts')}`).href
);

function expandAllLocalePaths(enSlug) {
  const routes = [`/${enSlug}*`];
  for (const [locale, map] of Object.entries(LOCALIZED_SLUGS)) {
    const localized = map[enSlug];
    if (localized) routes.push(`/${locale}/${localized}*`);
  }
  return routes;
}

function formatPermissionsPolicy(perms) {
  const set = new Set(perms || []);
  const camera = set.has('camera') ? '(self)' : '()';
  const mic = set.has('microphone') ? '(self)' : '()';
  const display = set.has('display-capture') ? '(self)' : null;
  const parts = [
    `camera=${camera}`,
    `microphone=${mic}`,
    `geolocation=()`,
    `payment=()`,
  ];
  if (display) parts.push(`display-capture=${display}`);
  return parts.join(', ');
}

// Build registry-driven per-route header blocks across all 56 locales
const dynamicRouteRules = new Map();
function addHeader(route, headerLine) {
  if (!dynamicRouteRules.has(route)) dynamicRouteRules.set(route, []);
  const list = dynamicRouteRules.get(route);
  if (!list.includes(headerLine)) list.push(headerLine);
}

// Reserve Wave 2B multi-threaded video fallback path cleanly
addHeader('/convert-video*', 'Cross-Origin-Opener-Policy: same-origin');
addHeader('/convert-video*', 'Cross-Origin-Embedder-Policy: require-corp');

for (const tool of TOOL_REGISTRY) {
  const hasCoi = Boolean(tool.requiresCOI);
  const hasPerms = Array.isArray(tool.permissions) && tool.permissions.length > 0;
  const isHybrid = tool.executionMode === 'hybrid' || tool.executionMode === 'server';
  if (!hasCoi && !hasPerms && !isHybrid) continue;

  const slugs = [tool.slug, ...(tool.presets || []).map((p) => p.slug)];
  for (const slug of slugs) {
    const routes = slug === tool.slug ? expandAllLocalePaths(slug) : [`/${slug}*`];
    for (const route of routes) {
      if (hasCoi) {
        addHeader(route, 'Cross-Origin-Opener-Policy: same-origin');
        addHeader(route, 'Cross-Origin-Embedder-Policy: require-corp');
      }
      if (hasPerms) {
        addHeader(route, `Permissions-Policy: ${formatPermissionsPolicy(tool.permissions)}`);
      }
      if (isHybrid) {
        addHeader(route, `Content-Security-Policy: ${hybridCsp};`);
      }
    }
  }
}

const dynamicBlocks = [...dynamicRouteRules.entries()]
  .map(([route, lines]) => `${route}\n${lines.map((l) => `  ${l}`).join('\n')}`)
  .join('\n\n');

const headersContent = `/*
  Cache-Control: public, max-age=0, must-revalidate
  Content-Security-Policy: ${localCsp};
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

${dynamicBlocks}
`;

fs.writeFileSync(HEADERS_OUT, headersContent);
console.log(`[patch-csp-hashes] Scanned ${htmlFiles.length} HTML pages, locked ${hashes.size} inline script SHA-256 hash(es) & ${dynamicRouteRules.size} scoped route rule(s) into dist/_headers.`);
