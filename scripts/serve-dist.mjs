import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT, 'apps/web/dist');
const PORT = Number(process.env.PORT || 4322);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.wasm': 'application/wasm',
  '.onnx': 'application/octet-stream',
  '.pdf': 'application/pdf',
  '.csv': 'text/csv; charset=utf-8',
};

function parseHeadersFile(headersPath) {
  const rules = [];
  if (!fs.existsSync(headersPath)) return rules;
  let current = null;
  for (const raw of fs.readFileSync(headersPath, 'utf8').split('\n')) {
    const line = raw.trimEnd();
    if (!line || line.trimStart().startsWith('#')) continue;
    if (!line.startsWith(' ')) {
      current = { pattern: line.trim(), headers: {} };
      rules.push(current);
    } else if (current) {
      const idx = line.indexOf(':');
      if (idx > 0) {
        current.headers[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
    }
  }
  return rules;
}

function matchPattern(pattern, pathname) {
  if (pattern === '/*') return true;
  if (pattern.endsWith('*')) return pathname.startsWith(pattern.slice(0, -1));
  return pathname === pattern;
}

function parseRedirects(filePath) {
  const map = new Map();
  if (!fs.existsSync(filePath)) return map;
  for (const raw of fs.readFileSync(filePath, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [from, to, code] = line.split(/\s+/);
    if (from && to) map.set(from, { to, status: Number(code) || 301 });
  }
  return map;
}

const headersPath = path.join(DIST_DIR, '_headers');
const redirectsPath = path.join(DIST_DIR, '_redirects');
let headersMtime = -1;
let redirectsMtime = -1;
let headerRules = [];
let redirects = new Map();

function syncRuntimeTables() {
  if (fs.existsSync(headersPath)) {
    const mt = fs.statSync(headersPath).mtimeMs;
    if (mt !== headersMtime) {
      headersMtime = mt;
      headerRules = parseHeadersFile(headersPath);
    }
  }
  if (fs.existsSync(redirectsPath)) {
    const mt = fs.statSync(redirectsPath).mtimeMs;
    if (mt !== redirectsMtime) {
      redirectsMtime = mt;
      redirects = parseRedirects(redirectsPath);
    }
  }
}

syncRuntimeTables();

const server = http.createServer((req, res) => {
  syncRuntimeTables();
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const pathname = decodeURIComponent(url.pathname);
  const redirect = redirects.get(pathname);
  if (redirect) {
    res.writeHead(redirect.status, { Location: redirect.to });
    res.end();
    return;
  }

  let filePath = path.join(DIST_DIR, pathname);
  if (pathname.endsWith('/')) {
    filePath = path.join(DIST_DIR, pathname, 'index.html');
  } else if (!path.extname(filePath)) {
    const dirIndex = path.join(filePath, 'index.html');
    if (fs.existsSync(dirIndex)) filePath = dirIndex;
    else if (fs.existsSync(`${filePath}.html`)) filePath = `${filePath}.html`;
  }

  let status = 200;
  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    const notFound = path.join(DIST_DIR, '404.html');
    if (fs.existsSync(notFound)) {
      filePath = notFound;
      status = 404;
    } else {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  for (const rule of headerRules) {
    if (matchPattern(rule.pattern, pathname)) {
      for (const [k, v] of Object.entries(rule.headers)) {
        res.setHeader(k, v);
      }
    }
  }

  const stat = fs.statSync(filePath);
  res.setHeader('Content-Length', String(stat.size));
  res.writeHead(status);
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[serve-dist] Serving ${DIST_DIR} with strict _headers on http://127.0.0.1:${PORT}`);
});
