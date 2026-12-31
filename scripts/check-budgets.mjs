import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT, 'apps/web/dist');

const LIMITS = {
  htmlGzBytes: 18 * 1024,
  cssGzBytes: 14 * 1024,
  islandGzBytes: 35 * 1024,
  maxStaticFilesFree: 19_000,
  maxSingleAssetBytes: 25 * 1024 * 1024,
};

function countDistAssets(dir) {
  let count = 0;
  let largestBytes = 0;
  let largestPath = '';
  const walk = (cur) => {
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else {
        count += 1;
        const size = fs.statSync(full).size;
        if (size > largestBytes) {
          largestBytes = size;
          largestPath = path.relative(dir, full);
        }
      }
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return { count, largestBytes, largestPath };
}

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
  '/compress-pdf-to-300kb',
  '/compress-pdf-to-2mb',
  '/split-pdf-by-size',
  '/pdf-to-html',
  '/pdf-to-json',
  '/make-pdf-searchable',
  '/create-fillable-pdf',
  '/fill-pdf-form',
  '/scan-receipts-to-pdf',
  '/webp-to-pdf',
  '/jpg-to-pdf-letter',
  '/remove-background-ebay',
];

const REQUIRED_GROWTH_ROUTES = [
  '/languages',
  '/alternatives',
  '/remove-bg-alternative',
  '/ilovepdf-alternative',
  '/smallpdf-alternative',
  '/adobe-acrobat-alternative',
  '/guides',
  '/guides/compress-pdf-for-visa-and-job-portals',
  '/guides/permanent-pdf-redaction-security',
  '/guides/passport-photo-requirements-by-country',
  '/guides/ecommerce-product-photo-specifications',
  '/guides/offline-pdf-ocr-searchable-documents',
  '/guides/pdf-aes-256-encryption-guide',
];

function loadLocalizedSlugs() {
  const source = fs.readFileSync(path.join(ROOT, 'packages/core-shell/src/localized-slugs.ts'), 'utf8');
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
  return Function(`return ${source.slice(assign + 2, end + 1)}`)();
}

const LOCALIZED_SLUGS = loadLocalizedSlugs();
const LOCALES = Object.keys(LOCALIZED_SLUGS);
const REQUIRED_I18N_ROUTES = LOCALES.flatMap((lang) => [
  `/${lang}`,
  ...Object.values(LOCALIZED_SLUGS[lang]).map((slug) => `/${lang}/${slug}`),
]);

const REQUIRED_SITEMAPS = [
  'sitemap-index.xml',
  'sitemap-core.xml',
  'sitemap-presets.xml',
  'sitemap-guides.xml',
  'sitemap-i18n.xml',
  'feed.xml',
  'robots.txt',
  'llms.txt',
  'llms-full.txt',
  'tools-catalog.json',
  'opensearch.xml',
  '.well-known/security.txt',
  'og-card.jpg',
  'og-remove-bg.jpg',
  'og-pdf-tools.jpg',
];

const errors = [];

function routeFile(route) {
  if (route === '/') return path.join(DIST_DIR, 'index.html');
  return path.join(DIST_DIR, route.slice(1), 'index.html');
}

const ALL_EN_ROUTES = [...REQUIRED_EN_ROUTES, ...REQUIRED_GROWTH_ROUTES];

// 1. Verify all canonical EN routes + localized i18n routes + sitemaps exist
for (const r of [...ALL_EN_ROUTES, ...REQUIRED_I18N_ROUTES]) {
  if (!fs.existsSync(routeFile(r))) errors.push(`Missing route HTML: ${r}`);
}
for (const sm of REQUIRED_SITEMAPS) {
  if (!fs.existsSync(path.join(DIST_DIR, sm))) errors.push(`Missing sitemap: ${sm}`);
}

// 2. Check HTML gzip budgets, zero render-blocking external JS, canonical, JSON-LD, unique titles, and zero FAQPage schema
let maxHtmlGz = 0;
let worstHtmlRoute = '';
const seenTitles = new Map();
for (const r of [...ALL_EN_ROUTES, ...REQUIRED_I18N_ROUTES]) {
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
    const titleMatch = headMatch[1].match(/<title>([\s\S]*?)<\/title>/i);
    const title = titleMatch?.[1]?.trim() || '';
    if (!title) {
      errors.push(`Missing <title> on ${r}`);
    } else if (seenTitles.has(title)) {
      errors.push(`Duplicate <title> "${title}" on ${r} and ${seenTitles.get(title)}`);
    } else {
      seenTitles.set(title, r);
    }
    if (!headMatch[1].includes('application/ld+json')) {
      errors.push(`Missing JSON-LD structured data on ${r}`);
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
      // Enforce <= 35 KB gz on UI islands and ToolStudioRouter; prevent multi-locale dictionary leaks into client JS
      if ((file.startsWith('ToolStudioRouter') || file.startsWith('Studio.') || file.startsWith('ShellChromeIsland') || file.startsWith('UniversalDropzoneIsland')) && gz > LIMITS.islandGzBytes) {
        errors.push(`UI island chunk exceeded 35 KB gz budget on ${file}: ${(gz / 1024).toFixed(2)} KB gz`);
      }
      if ((file.startsWith('ShellChromeIsland') || file.startsWith('UniversalDropzoneIsland') || file.startsWith('ToolStudioRouter')) && /import\s[^"']*["']\.\/worker[^"']*["']/.test(buf.toString('utf8'))) {
        errors.push(`Entry island ${file} statically imports a heavy worker bundle`);
      }
      if (file.startsWith('ToolStudioRouter')) {
        const text = buf.toString('utf8');
        if (text.includes('Hair strands') && text.includes('خصلات الشعر')) {
          errors.push(`Multi-locale DROPZONE_CAPTIONS leaked into client chunk ${file}`);
        }
      }
      if (file.startsWith('src.') && gz < 100 * 1024) {
        const text = buf.toString('utf8');
        if (text.includes('quitar-fondo') && text.includes('hintergrund-entfernen')) {
          errors.push(`Full multi-locale LOCALIZED_SLUGS barrel leaked into client chunk ${file}`);
        }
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
  for (const [lang, map] of Object.entries(LOCALIZED_SLUGS)) {
    const scanRoute = `/${lang}/${map['scan-to-pdf']}*`;
    if (!headers.includes(scanRoute)) {
      errors.push(`Missing camera Permissions-Policy header rule for localized scan route: ${scanRoute}`);
    }
  }
}

// 5. Verify sitemap-i18n.xml covers every localized route
const i18nSitemapPath = path.join(DIST_DIR, 'sitemap-i18n.xml');
if (fs.existsSync(i18nSitemapPath)) {
  const xml = fs.readFileSync(i18nSitemapPath, 'utf8');
  const urlCount = (xml.match(/<url>/g) || []).length;
  if (urlCount !== REQUIRED_I18N_ROUTES.length) {
    errors.push(`sitemap-i18n.xml URL count (${urlCount}) != localized routes (${REQUIRED_I18N_ROUTES.length})`);
  }
}

// 6. Verify Cloudflare Static Assets file-count ceiling (20,000 Free / 100,000 Paid)
const assetStats = countDistAssets(DIST_DIR);
if (assetStats.count > LIMITS.maxStaticFilesFree) {
  errors.push(`Static asset count (${assetStats.count}) exceeded Cloudflare Free safety threshold (${LIMITS.maxStaticFilesFree})`);
}

console.log('=== allmytools.app CI Budget Report ===');
console.log(`EN Routes verified : ${ALL_EN_ROUTES.length}`);
console.log(`i18n Routes verified: ${REQUIRED_I18N_ROUTES.length}`);
console.log(`Total dist files   : ${assetStats.count} / 20,000 Free cap`);
console.log(`Worst HTML (gz)    : ${(maxHtmlGz / 1024).toFixed(2)} KB / 18.00 KB (${worstHtmlRoute})`);
console.log(`Worst CSS (gz)     : ${(maxCssGz / 1024).toFixed(2)} KB / 14.00 KB (${worstCssFile})`);
console.log(`Largest JS (gz)    : ${(maxIslandGz / 1024).toFixed(2)} KB / 35.00 KB (${worstIslandFile})`);

if (errors.length > 0) {
  console.error('\nBudget failures:');
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log('\n✓ All CWV, bundle, SEO, sitemap, and CSP budget checks passed!');
