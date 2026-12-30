import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT, 'apps/web/dist');

const LIMITS = {
  htmlGzBytes: 18 * 1024,
  cssGzBytes: 14 * 1024,
  islandGzBytes: 35 * 1024,
};

function gzSize(buf) {
  return zlib.gzipSync(buf, { level: 9 }).byteLength;
}

const REQUIRED_EN_ROUTES = [
  '/',
  '/pdf-tools',
  '/image-tools',
  '/privacy-architecture',
  '/offline-mode',
  '/remove-background',
  '/merge-pdf',
  '/split-pdf',
  '/compress-pdf',
  '/organize-pdf',
  '/pdf-to-jpg',
  '/jpg-to-pdf',
  '/protect-pdf',
  '/unlock-pdf',
  '/watermark-pdf',
  '/sign-pdf',
  '/edit-pdf',
  '/crop-pdf',
  '/redact-pdf',
  '/pdf-to-markdown',
  '/compare-pdf',
  '/repair-pdf',
  '/scan-to-pdf',
  '/pdf-forms',
  '/ocr-pdf',
  '/compress-pdf-to-50kb',
  '/compress-pdf-to-100kb',
  '/compress-pdf-to-200kb',
  '/compress-pdf-to-500kb',
  '/compress-pdf-to-1mb',
  '/remove-background-hd-free',
  '/remove-background-white',
  '/remove-background-passport',
  '/remove-background-amazon',
  '/remove-background-linkedin',
  '/transparent-background-maker',
  '/blur-photo-background',
  '/change-photo-background',
  '/add-outline-to-image',
  '/remove-background-shopify',
  '/remove-background-youtube-thumbnail',
  '/remove-background-instagram',
  '/remove-background-black',
  '/pdf-to-png',
  '/pdf-to-webp',
  '/png-to-pdf',
  '/jpg-to-pdf-a4',
  '/rotate-pdf',
  '/delete-pdf-pages',
  '/add-page-numbers',
  '/merge-pdf-offline',
  '/extract-pdf-pages',
  '/flatten-pdf',
  '/edit-pdf-metadata',
  '/pdf-to-text',
];

const LOCALES = ['es', 'de', 'fr', 'pt', 'hi', 'ja'];
const LOCALIZED_TOOL_SLUGS = {
  es: ['quitar-fondo', 'unir-pdf', 'dividir-pdf', 'comprimir-pdf', 'organizar-pdf', 'pdf-a-jpg', 'jpg-a-pdf', 'proteger-pdf', 'desbloquear-pdf', 'marca-de-agua-pdf', 'firmar-pdf', 'editar-pdf', 'recortar-pdf', 'censurar-pdf', 'pdf-a-markdown', 'comparar-pdf', 'reparar-pdf', 'escanear-a-pdf', 'formularios-pdf', 'ocr-pdf'],
  de: ['hintergrund-entfernen', 'pdf-zusammenfuegen', 'pdf-teilen', 'pdf-komprimieren', 'pdf-organisieren', 'pdf-in-jpg', 'jpg-in-pdf', 'pdf-schuetzen', 'pdf-entsperren', 'pdf-wasserzeichen', 'pdf-unterschreiben', 'pdf-bearbeiten', 'pdf-zuschneiden', 'pdf-schwaerzen', 'pdf-in-markdown', 'pdf-vergleichen', 'pdf-reparieren', 'scan-zu-pdf', 'pdf-formulare', 'pdf-ocr'],
  fr: ['supprimer-fond', 'fusionner-pdf', 'diviser-pdf', 'compresser-pdf', 'organiser-pdf', 'pdf-en-jpg', 'jpg-en-pdf', 'proteger-pdf', 'deverrouiller-pdf', 'filigrane-pdf', 'signer-pdf', 'modifier-pdf', 'rogner-pdf', 'biffer-pdf', 'pdf-en-markdown', 'comparer-pdf', 'reparer-pdf', 'scanner-en-pdf', 'formulaires-pdf', 'ocr-pdf'],
  pt: ['remover-fundo', 'juntar-pdf', 'dividir-pdf', 'comprimir-pdf', 'organizar-pdf', 'pdf-para-jpg', 'jpg-para-pdf', 'proteger-pdf', 'desbloquear-pdf', 'marca-dagua-pdf', 'assinar-pdf', 'editar-pdf', 'cortar-pdf', 'ocultar-pdf', 'pdf-para-markdown', 'comparar-pdf', 'reparar-pdf', 'digitalizar-para-pdf', 'formularios-pdf', 'ocr-pdf'],
  hi: ['background-remove', 'merge-pdf', 'split-pdf', 'compress-pdf', 'organize-pdf', 'pdf-to-jpg', 'jpg-to-pdf', 'protect-pdf', 'unlock-pdf', 'watermark-pdf', 'sign-pdf', 'edit-pdf', 'crop-pdf', 'redact-pdf', 'pdf-to-markdown', 'compare-pdf', 'repair-pdf', 'scan-to-pdf', 'pdf-forms', 'ocr-pdf'],
  ja: ['background-remove', 'merge-pdf', 'split-pdf', 'compress-pdf', 'organize-pdf', 'pdf-to-jpg', 'jpg-to-pdf', 'protect-pdf', 'unlock-pdf', 'watermark-pdf', 'sign-pdf', 'edit-pdf', 'crop-pdf', 'redact-pdf', 'pdf-to-markdown', 'compare-pdf', 'repair-pdf', 'scan-to-pdf', 'pdf-forms', 'ocr-pdf'],
};
const REQUIRED_I18N_ROUTES = LOCALES.flatMap((lang) => [
  `/${lang}`,
  ...LOCALIZED_TOOL_SLUGS[lang].map((slug) => `/${lang}/${slug}`),
]);

const REQUIRED_SITEMAPS = [
  'sitemap-index.xml',
  'sitemap-core.xml',
  'sitemap-presets.xml',
  'sitemap-i18n.xml',
];

const errors = [];

function routeFile(route) {
  if (route === '/') return path.join(DIST_DIR, 'index.html');
  return path.join(DIST_DIR, route.slice(1), 'index.html');
}

// 1. Verify all canonical EN routes + localized i18n routes + sitemaps exist
for (const r of [...REQUIRED_EN_ROUTES, ...REQUIRED_I18N_ROUTES]) {
  if (!fs.existsSync(routeFile(r))) errors.push(`Missing route HTML: ${r}`);
}
for (const sm of REQUIRED_SITEMAPS) {
  if (!fs.existsSync(path.join(DIST_DIR, sm))) errors.push(`Missing sitemap: ${sm}`);
}

// 2. Check HTML gzip budgets, zero render-blocking external JS, canonical, and zero FAQPage schema
let maxHtmlGz = 0;
let worstHtmlRoute = '';
for (const r of REQUIRED_EN_ROUTES) {
  const f = routeFile(r);
  if (!fs.existsSync(f)) continue;
  const html = fs.readFileSync(f, 'utf8');
  const gz = gzSize(Buffer.from(html));
  if (gz > maxHtmlGz) {
    maxHtmlGz = gz;
    worstHtmlRoute = r;
  }
  if (gz > LIMITS.htmlGzBytes) {
    errors.push(`HTML budget exceeded on ${r}: ${(gz / 1024).toFixed(2)} KB gz > 18 KB gz`);
  }

  // Zero render-blocking external <script src="..."> in <head>
  const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  if (headMatch) {
    const extScripts = headMatch[1].match(/<script[^>]*\bsrc=/gi) || [];
    if (extScripts.length > 0) {
      errors.push(`Render-blocking external <script> in <head> on ${r}: ${extScripts.length}`);
    }
    if (!headMatch[1].includes('<link rel="canonical"')) {
      errors.push(`Missing canonical link on ${r}`);
    }
  }

  // Zero deprecated FAQPage schema
  if (html.includes('"@type":"FAQPage"') || html.includes('"@type": "FAQPage"')) {
    errors.push(`Deprecated FAQPage JSON-LD found on ${r}`);
  }
}

// Verify WebApplication + BreadcrumbList JSON-LD on core tools & presets
const CORE_TOOL_SLUGS = REQUIRED_EN_ROUTES.slice(5);
for (const r of CORE_TOOL_SLUGS) {
  const f = routeFile(r);
  if (!fs.existsSync(f)) continue;
  const html = fs.readFileSync(f, 'utf8');
  if (!html.includes('"@type":"WebApplication"') || !html.includes('"@type":"BreadcrumbList"')) {
    errors.push(`Missing WebApplication/BreadcrumbList JSON-LD on ${r}`);
  }
}

// 3. Check CSS bundle sizes
const astroDir = path.join(DIST_DIR, '_astro');
let maxCssGz = 0;
let worstCssFile = '';
let maxIslandGz = 0;
let worstIslandFile = '';

if (fs.existsSync(astroDir)) {
  for (const file of fs.readdirSync(astroDir)) {
    const full = path.join(astroDir, file);
    if (!fs.statSync(full).isFile()) continue;
    const buf = fs.readFileSync(full);
    const gz = gzSize(buf);
    if (file.endsWith('.css')) {
      if (gz > maxCssGz) {
        maxCssGz = gz;
        worstCssFile = file;
      }
      if (gz > LIMITS.cssGzBytes) {
        errors.push(`CSS budget exceeded on ${file}: ${(gz / 1024).toFixed(2)} KB gz > 14 KB gz`);
      }
    } else if (file.endsWith('.js') && !file.includes('worker')) {
      if (gz > maxIslandGz) {
        maxIslandGz = gz;
        worstIslandFile = file;
      }
      // Check non-worker studio/island chunks against 35 KB gz
      if (gz > LIMITS.islandGzBytes && !file.startsWith('pdf') && !file.startsWith('ort')) {
        console.warn(`[budget-warn] JS chunk ${file}: ${(gz / 1024).toFixed(2)} KB gz`);
      }
    }
  }
}

// 4. Verify hardened CSP in dist/_headers (no 'unsafe-inline' in script-src)
const headersPath = path.join(DIST_DIR, '_headers');
if (!fs.existsSync(headersPath)) {
  errors.push('Missing dist/_headers');
} else {
  const headers = fs.readFileSync(headersPath, 'utf8');
  const scriptSrcMatch = headers.match(/script-src\s+([^;]+)/i);
  if (!scriptSrcMatch) errors.push('Missing script-src directive in _headers');
  else if (scriptSrcMatch[1].includes("'unsafe-inline'")) {
    errors.push(`CSP script-src still contains 'unsafe-inline': ${scriptSrcMatch[1]}`);
  }
  if (!headers.includes('connect-src') || !headers.includes('https://models.allmytools.app')) {
    errors.push('CSP missing strict connect-src with https://models.allmytools.app');
  }
}

console.log('=== allmytools.app CI Budget Report ===');
console.log(`EN Routes verified : ${REQUIRED_EN_ROUTES.length}`);
console.log(`i18n Routes verified: ${REQUIRED_I18N_ROUTES.length}`);
console.log(`Worst HTML (gz)    : ${(maxHtmlGz / 1024).toFixed(2)} KB / 18.00 KB (${worstHtmlRoute})`);
console.log(`Worst CSS (gz)     : ${(maxCssGz / 1024).toFixed(2)} KB / 14.00 KB (${worstCssFile})`);
console.log(`Largest JS (gz)    : ${(maxIslandGz / 1024).toFixed(2)} KB / 35.00 KB (${worstIslandFile})`);

if (errors.length > 0) {
  console.error('\nBudget failures:');
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log('\n✓ All CWV, bundle, SEO, sitemap, and CSP budget checks passed!');
