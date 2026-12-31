import { verifySha256, isRealSha256 } from './sha256';

export interface VerifiedEngineRecord {
  id: string;
  name: string;
  url: string;
  sha256: string;
  sizeBytes: number;
  source: 'opfs-cache' | 'network-verified' | 'runtime-preload';
  verifiedAt: number;
}

export interface OpfsHealthReport {
  supported: boolean;
  persisted: boolean;
  usageBytes: number;
  quotaBytes: number;
  cachedModels: Array<{ name: string; sizeBytes: number }>;
  handoffCount: number;
  evictionRiskNote: string;
}

const MODELS_DIR = 'amt-models';
const HANDOFF_DIR = 'amt-handoff';
const LEDGER_KEY = 'amt-verified-engines-v1';

// In-memory ledger mirrored to sessionStorage so main thread Privacy Audit Drawer can inspect worker verifications
const memoryLedger = new Map<string, VerifiedEngineRecord>();

export function recordVerifiedEngine(rec: VerifiedEngineRecord): void {
  memoryLedger.set(rec.id, rec);
  try {
    if (typeof sessionStorage !== 'undefined') {
      const existing = readLedgerFromSession();
      existing[rec.id] = rec;
      sessionStorage.setItem(LEDGER_KEY, JSON.stringify(existing));
    }
  } catch {
    // Worker or restricted storage context
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('amt:engine-verified', { detail: rec }));
  }
}

function readLedgerFromSession(): Record<string, VerifiedEngineRecord> {
  try {
    if (typeof sessionStorage === 'undefined') return {};
    const raw = sessionStorage.getItem(LEDGER_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getVerifiedEngines(): VerifiedEngineRecord[] {
  const map = new Map<string, VerifiedEngineRecord>(Object.entries(readLedgerFromSession()));
  for (const [k, v] of memoryLedger.entries()) map.set(k, v);
  return [...map.values()].sort((a, b) => b.verifiedAt - a.verifiedAt);
}

async function getOpfsSubdir(name: string): Promise<FileSystemDirectoryHandle | null> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return null;
    const root = await navigator.storage.getDirectory();
    return await root.getDirectoryHandle(name, { create: true });
  } catch {
    return null;
  }
}

async function readOpfsFile(dir: FileSystemDirectoryHandle, fileName: string): Promise<Uint8Array | null> {
  try {
    const handle = await dir.getFileHandle(fileName, { create: false });
    const file = await handle.getFile();
    if (file.size === 0) return null;
    return new Uint8Array(await file.arrayBuffer());
  } catch {
    return null;
  }
}

async function writeOpfsFile(dir: FileSystemDirectoryHandle, fileName: string, data: Uint8Array): Promise<void> {
  try {
    const handle = await dir.getFileHandle(fileName, { create: true });
    if ('createWritable' in handle && typeof handle.createWritable === 'function') {
      const writable = await handle.createWritable();
      await writable.write(data as BufferSource);
      await writable.close();
    } else if ('createSyncAccessHandle' in handle) {
      const sync = await (handle as unknown as { createSyncAccessHandle: () => Promise<{ write: (b: Uint8Array, o: { at: number }) => number; flush: () => void; close: () => void; truncate: (n: number) => void }> }).createSyncAccessHandle();
      try {
        sync.truncate(0);
        sync.write(data, { at: 0 });
        sync.flush();
      } finally {
        sync.close();
      }
    }
  } catch {
    // Non-fatal: Safari private browsing or quota exhaustion still works in-memory
  }
}

const CDN_PREFERRED_HOSTS = new Set(['allmytools.app', 'www.allmytools.app']);

export function prefersCdn(hostname: string): boolean {
  return CDN_PREFERRED_HOSTS.has(hostname) || hostname.endsWith('.workers.dev');
}

export function orderAssetCandidates(
  localUrl: string,
  cdnUrl?: string,
  hostname: string = typeof location !== 'undefined' ? location.hostname : ''
): string[] {
  if (!cdnUrl) return [localUrl];
  return prefersCdn(hostname) ? [cdnUrl, localUrl] : [localUrl, cdnUrl];
}

export interface LoadVerifiedBinaryOptions {
  id: string;
  fileName: string;
  url: string;
  /** R2 CDN URL: preferred on deployed hosts to avoid 404s; local-first on localhost/127.0.0.1 so E2E stays zero-third-party. */
  cdnUrl?: string;
  expectedSha256: string;
  expectedSizeBytes?: number;
  onProgress?: (loaded: number, total: number, source: 'opfs' | 'download' | 'verify') => void;
}

export async function loadVerifiedBinary(opts: LoadVerifiedBinaryOptions): Promise<{
  bytes: Uint8Array;
  sha256: string;
  source: 'opfs-cache' | 'network-verified';
}> {
  const dir = await getOpfsSubdir(MODELS_DIR);

  // 1. Check permanent OPFS cache first (guards against Safari 7-day eviction cleanly)
  if (dir) {
    const cached = await readOpfsFile(dir, opts.fileName);
    if (cached && (!opts.expectedSizeBytes || Math.abs(cached.byteLength - opts.expectedSizeBytes) < 1024 || isRealSha256(opts.expectedSha256))) {
      try {
        opts.onProgress?.(cached.byteLength, cached.byteLength, 'verify');
        const { actual } = await verifySha256(cached, opts.expectedSha256, opts.fileName);
        recordVerifiedEngine({
          id: opts.id,
          name: opts.fileName,
          url: opts.url,
          sha256: actual,
          sizeBytes: cached.byteLength,
          source: 'opfs-cache',
          verifiedAt: Date.now(),
        });
        return { bytes: cached, sha256: actual, source: 'opfs-cache' };
      } catch {
        // Corrupted or evicted cache entry; purge and re-fetch cleanly
        try {
          await dir.removeEntry(opts.fileName);
        } catch {
          // ignore
        }
      }
    }
  }

  // 2. Fetch R2 CDN or same-origin (ordered by host) with streaming progress
  const candidates = orderAssetCandidates(opts.url, opts.cdnUrl);
  let res: Response | null = null;
  let usedUrl = candidates[0];
  let lastErr: unknown = null;

  for (const candidate of candidates) {
    try {
      const attempt = await fetch(candidate, { method: 'GET', credentials: 'omit' });
      if (attempt.ok) {
        res = attempt;
        usedUrl = candidate;
        break;
      }
      lastErr = new Error(`HTTP ${attempt.status} fetching ${candidate}`);
    } catch (err) {
      lastErr = err;
    }
  }

  if (!res) {
    throw lastErr instanceof Error ? lastErr : new Error(`Failed to fetch ${opts.fileName}`);
  }

  const total = Number(res.headers.get('content-length')) || opts.expectedSizeBytes || 0;
  let bytes: Uint8Array;

  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      opts.onProgress?.(received, Math.max(total, received), 'download');
    }
    bytes = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
  } else {
    bytes = new Uint8Array(await res.arrayBuffer());
    opts.onProgress?.(bytes.byteLength, bytes.byteLength, 'download');
  }

  // 3. Cryptographic SHA-256 verification BEFORE returning to WASM / ONNX Runtime
  opts.onProgress?.(bytes.byteLength, bytes.byteLength, 'verify');
  const { actual } = await verifySha256(bytes, opts.expectedSha256, opts.fileName);

  // 4. Persist into OPFS cache
  if (dir) {
    await writeOpfsFile(dir, opts.fileName, bytes);
  }

  recordVerifiedEngine({
    id: opts.id,
    name: opts.fileName,
    url: usedUrl,
    sha256: actual,
    sizeBytes: bytes.byteLength,
    source: 'network-verified',
    verifiedAt: Date.now(),
  });

  return { bytes, sha256: actual, source: 'network-verified' };
}

export async function inspectOpfsHealth(): Promise<OpfsHealthReport> {
  const supported = typeof navigator !== 'undefined' && Boolean(navigator.storage?.getDirectory);
  let persisted = false;
  let usageBytes = 0;
  let quotaBytes = 0;

  try {
    if (navigator.storage?.persisted) persisted = await navigator.storage.persisted();
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      usageBytes = est.usage || 0;
      quotaBytes = est.quota || 0;
    }
  } catch {
    // ignore
  }

  const cachedModels: Array<{ name: string; sizeBytes: number }> = [];
  const modelsDir = await getOpfsSubdir(MODELS_DIR);
  if (modelsDir) {
    try {
      for await (const [name, handle] of (modelsDir as unknown as { entries: () => AsyncIterable<[string, FileSystemHandle]> }).entries()) {
        if (handle.kind === 'file') {
          const f = await (handle as FileSystemFileHandle).getFile();
          cachedModels.push({ name, sizeBytes: f.size });
        }
      }
    } catch {
      // ignore
    }
  }

  let handoffCount = 0;
  const handoffDir = await getOpfsSubdir(HANDOFF_DIR);
  if (handoffDir) {
    try {
      for await (const [name] of (handoffDir as unknown as { entries: () => AsyncIterable<[string, FileSystemHandle]> }).entries()) {
        if (name.endsWith('.meta.json')) handoffCount++;
      }
    } catch {
      // ignore
    }
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isSafari = /^((?!chrome|android|crios|fxios|edgios).)*safari/i.test(ua);

  return {
    supported,
    persisted,
    usageBytes,
    quotaBytes,
    cachedModels,
    handoffCount,
    evictionRiskNote: isSafari
      ? 'Safari may evict unvisited OPFS caches after 7 days. Engines automatically re-download & re-verify SHA-256 on next use.'
      : 'Persistent local OPFS cache enabled. Cached ONNX/WASM binaries never leave your device.',
  };
}

export async function evictCachedModel(fileName: string): Promise<boolean> {
  const dir = await getOpfsSubdir(MODELS_DIR);
  if (!dir) return false;
  try {
    await dir.removeEntry(fileName);
    for (const [key, rec] of memoryLedger.entries()) {
      if (rec.name === fileName) memoryLedger.delete(key);
    }
    try {
      if (typeof sessionStorage !== 'undefined') {
        const existing = readLedgerFromSession();
        let changed = false;
        for (const [key, rec] of Object.entries(existing)) {
          if (rec.name === fileName) {
            delete existing[key];
            changed = true;
          }
        }
        if (changed) sessionStorage.setItem(LEDGER_KEY, JSON.stringify(existing));
      }
    } catch {
      // ignore
    }
    return true;
  } catch {
    return false;
  }
}

export async function clearAllOpfsCache(): Promise<void> {
  if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return;
  try {
    const root = await navigator.storage.getDirectory();
    for (const dirName of [MODELS_DIR, HANDOFF_DIR]) {
      try {
        await root.removeEntry(dirName, { recursive: true });
      } catch {
        // directory may not exist
      }
    }
  } catch {
    // ignore
  }
  memoryLedger.clear();
  try {
    sessionStorage.removeItem(LEDGER_KEY);
  } catch {
    // ignore
  }
}
