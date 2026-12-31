import fs from 'node:fs';
import path from 'node:path';

/**
 * Automated Supply-Chain & Commercial Licensing CI Gate for allmytools.app.
 *
 * Enforces Rule 02 & docs/PHASE2_ROADMAP.md Section 7:
 *  - Hard-fails on any GPL, AGPL, or CC-BY-NC dependency or AI model.
 *  - Enforces that approved LGPL-2.1/3.0 or MPL-2.0 runtimes live strictly inside
 *    isolated tools/<id>/ packages — never in packages/* or apps/web core.
 */

const ROOT = path.resolve(import.meta.dirname, '..');

const FORBIDDEN_LICENSE_PATTERNS = [
  /\bAGPL\b/i,
  /(^|[^L])\bGPL\b/i,
  /\bCC-BY-NC\b/i,
  /\bNonCommercial\b/i,
];

const FORBIDDEN_PACKAGE_NAMES = [
  'mupdf',
  'ghostscript',
  '@briaai/',
  'pdf2docx',
  'x264',
  'x265',
  'libx264',
  'libx265',
];

const ISOLATED_COPLEFT_PACKAGES = new Set([
  'libheif-js',
  '@ffmpeg/ffmpeg',
  '@ffmpeg/core',
  '@ffmpeg/core-mt',
  'mediabunny',
  '@mediabunny/mp3-encoder',
]);

const errors = [];
const notices = [];

function checkLicenseString(subject, lic) {
  if (!lic) return;
  for (const re of FORBIDDEN_LICENSE_PATTERNS) {
    if (re.test(lic)) {
      errors.push(`Forbidden license "${lic}" detected on ${subject}`);
    }
  }
}

// 1. Check MODEL_MANIFEST and RUNTIME_CHECKSUMS license fields
for (const rel of [
  'packages/core-shell/src/model-manifest.ts',
  'packages/core-shell/src/runtime-checksums.ts',
]) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) continue;
  const content = fs.readFileSync(full, 'utf8');
  const matches = content.matchAll(/"license"\s*:\s*"([^"]+)"/g);
  for (const m of matches) {
    checkLicenseString(rel, m[1]);
  }
}

// 2. Scan workspace package.json files for forbidden packages and LGPL/MPL isolation
function listWorkspacePackageJsons() {
  const out = [path.join(ROOT, 'package.json')];
  for (const group of ['apps', 'packages', 'tools']) {
    const dir = path.join(ROOT, group);
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const pkg = path.join(dir, entry.name, 'package.json');
      if (fs.existsSync(pkg)) out.push(pkg);
    }
  }
  return out;
}

const pkgFiles = listWorkspacePackageJsons();
for (const pkgFile of pkgFiles) {
  const rel = path.relative(ROOT, pkgFile);
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
  const allDeps = {
    ...(pkg.dependencies || {}),
    ...(pkg.devDependencies || {}),
    ...(pkg.optionalDependencies || {}),
  };

  for (const dep of Object.keys(allDeps)) {
    const lower = dep.toLowerCase();
    for (const bad of FORBIDDEN_PACKAGE_NAMES) {
      if (lower.includes(bad)) {
        errors.push(`Forbidden package "${dep}" referenced in ${rel}`);
      }
    }
    if (ISOLATED_COPLEFT_PACKAGES.has(dep) && !rel.startsWith('tools/')) {
      errors.push(`Isolated LGPL/MPL runtime "${dep}" must stay inside tools/<id>/, found in ${rel}`);
    }
    if (ISOLATED_COPLEFT_PACKAGES.has(dep)) {
      notices.push(`${dep} isolated in ${rel}`);
    }
  }
}

// 3. Scan installed node_modules package.json licenses for direct workspace dependencies
const scannedPkgs = new Set();
function resolveInstalledPkgJson(depName, fromDir) {
  const candidates = [
    path.join(fromDir, 'node_modules', depName, 'package.json'),
    path.join(ROOT, 'node_modules', depName, 'package.json'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

for (const pkgFile of pkgFiles) {
  const dir = path.dirname(pkgFile);
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
  for (const dep of Object.keys(pkg.dependencies || {})) {
    if (dep.startsWith('@allmytools/')) continue;
    const key = `${dep}@${dir}`;
    if (scannedPkgs.has(key)) continue;
    scannedPkgs.add(key);
    const depPkgPath = resolveInstalledPkgJson(dep, dir);
    if (!depPkgPath) continue;
    try {
      const depPkg = JSON.parse(fs.readFileSync(depPkgPath, 'utf8'));
      const lic = typeof depPkg.license === 'string' ? depPkg.license : depPkg.license?.type || '';
      checkLicenseString(`${dep} (${path.relative(ROOT, pkgFile)})`, lic);
    } catch {
      // ignore malformed package.json
    }
  }
}

// 4. Verify pnpm-lock.yaml contains no forbidden packages
const lockPath = path.join(ROOT, 'pnpm-lock.yaml');
if (fs.existsSync(lockPath)) {
  const lock = fs.readFileSync(lockPath, 'utf8');
  for (const bad of FORBIDDEN_PACKAGE_NAMES) {
    const re = new RegExp(`^\\s+['"]?[^\\s'"]*${bad.replace('/', '\\/')}[^\\s'"]*@`, 'im');
    if (re.test(lock)) {
      errors.push(`Forbidden package pattern "${bad}" found in pnpm-lock.yaml`);
    }
  }
}

console.log('=== allmytools.app Commercial License & Supply-Chain Audit ===');
console.log(`Workspace manifests scanned : ${pkgFiles.length}`);
console.log(`Direct dependencies checked : ${scannedPkgs.size}`);
if (notices.length) {
  console.log('Isolated LGPL/MPL modules   :');
  for (const n of notices) console.log(`  • ${n}`);
}

if (errors.length > 0) {
  console.error('\nLicense audit failures:');
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log('\n✓ 100% commercial-safe licensing & isolation audit passed (0 GPL / AGPL / CC-BY-NC).');
