/**
 * Cross-route zero-copy tool handoff via OPFS transient slots (/handoff/<uuid>).
 * Survives Astro MPA route navigations with zero server uploads and auto-purges
 * on read or after 15 minutes TTL. Falls back to IndexedDB if OPFS is unavailable.
 */
const HANDOFF_DIR = 'amt-handoff';
const TTL_MS = 15 * 60 * 1000;
const IDB_NAME = 'amt-handoff-idb-v1';
const IDB_STORE = 'slots';

export interface HandoffFileMeta {
  name: string;
  type: string;
  size: number;
  binName: string;
}

export interface HandoffEnvelopeMeta {
  uuid: string;
  sourceTool: string;
  createdAt: number;
  files: HandoffFileMeta[];
}

export interface HandoffPayload {
  sourceTool: string;
  files: File[];
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `h-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function getHandoffDir(): Promise<FileSystemDirectoryHandle | null> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return null;
    const root = await navigator.storage.getDirectory();
    return await root.getDirectoryHandle(HANDOFF_DIR, { create: true });
  } catch {
    return null;
  }
}

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'uuid' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function writeHandoff(files: File[], sourceTool: string): Promise<string> {
  const uuid = makeUuid();
  const dir = await getHandoffDir();

  if (dir) {
    try {
      const metaFiles: HandoffFileMeta[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const binName = `${uuid}-${i}.bin`;
        const fh = await dir.getFileHandle(binName, { create: true });
        const writable = await fh.createWritable();
        await writable.write(file);
        await writable.close();
        metaFiles.push({
          name: file.name,
          type: file.type || 'application/octet-stream',
          size: file.size,
          binName,
        });
      }
      const meta: HandoffEnvelopeMeta = {
        uuid,
        sourceTool,
        createdAt: Date.now(),
        files: metaFiles,
      };
      const metaHandle = await dir.getFileHandle(`${uuid}.meta.json`, { create: true });
      const metaWritable = await metaHandle.createWritable();
      await metaWritable.write(JSON.stringify(meta));
      await metaWritable.close();
      return uuid;
    } catch {
      // Fall through to IDB fallback
    }
  }

  const db = await openIdb();
  if (db) {
    const serialized = await Promise.all(
      files.map(async (f) => ({
        name: f.name,
        type: f.type || 'application/octet-stream',
        buffer: await f.arrayBuffer(),
      }))
    );
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({ uuid, sourceTool, createdAt: Date.now(), files: serialized });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return uuid;
  }

  throw new Error('Local handoff storage unavailable in this browser context.');
}

export async function readAndPurgeHandoff(uuid: string): Promise<HandoffPayload | null> {
  if (!uuid) return null;

  const dir = await getHandoffDir();
  if (dir) {
    try {
      const metaHandle = await dir.getFileHandle(`${uuid}.meta.json`, { create: false });
      const metaFile = await metaHandle.getFile();
      const meta = JSON.parse(await metaFile.text()) as HandoffEnvelopeMeta;
      const files: File[] = [];

      for (const f of meta.files) {
        const fh = await dir.getFileHandle(f.binName, { create: false });
        const blob = await fh.getFile();
        files.push(new File([await blob.arrayBuffer()], f.name, { type: f.type }));
        await dir.removeEntry(f.binName).catch(() => {});
      }
      await dir.removeEntry(`${uuid}.meta.json`).catch(() => {});

      if (Date.now() - meta.createdAt > TTL_MS) return null;
      return { sourceTool: meta.sourceTool, files };
    } catch {
      // Check IDB fallback
    }
  }

  const db = await openIdb();
  if (db) {
    const record = await new Promise<{
      sourceTool: string;
      createdAt: number;
      files: Array<{ name: string; type: string; buffer: ArrayBuffer }>;
    } | null>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const getReq = store.get(uuid);
      getReq.onsuccess = () => {
        const val = getReq.result || null;
        if (val) store.delete(uuid);
        resolve(val);
      };
      getReq.onerror = () => resolve(null);
    });
    db.close();
    if (!record || Date.now() - record.createdAt > TTL_MS) return null;
    return {
      sourceTool: record.sourceTool,
      files: record.files.map((f) => new File([f.buffer], f.name, { type: f.type })),
    };
  }

  return null;
}

export async function purgeExpiredHandoffs(maxAgeMs = TTL_MS): Promise<void> {
  const dir = await getHandoffDir();
  if (dir) {
    try {
      const now = Date.now();
      for await (const [name, handle] of (dir as unknown as { entries: () => AsyncIterable<[string, FileSystemHandle]> }).entries()) {
        if (!name.endsWith('.meta.json') || handle.kind !== 'file') continue;
        try {
          const f = await (handle as FileSystemFileHandle).getFile();
          const meta = JSON.parse(await f.text()) as HandoffEnvelopeMeta;
          if (now - meta.createdAt > maxAgeMs) {
            for (const item of meta.files) await dir.removeEntry(item.binName).catch(() => {});
            await dir.removeEntry(name).catch(() => {});
          }
        } catch {
          await dir.removeEntry(name).catch(() => {});
        }
      }
    } catch {
      // ignore
    }
  }
}

/** Convenience helper to navigate cleanly to another tool with zero-copy OPFS handoff. */
export async function chainToTool(targetSlug: string, files: File[], sourceTool: string, destPath = ''): Promise<void> {
  const uuid = await writeHandoff(files, sourceTool);
  const base = destPath.startsWith('/')
    ? destPath
    : destPath
      ? `/${destPath}/${targetSlug}`
      : `/${targetSlug}`;
  window.location.href = `${base}?handoff=${encodeURIComponent(uuid)}`;
}
