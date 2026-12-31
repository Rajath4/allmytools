/**
 * Progressive-enhancement adapter for the File System Access API.
 * Enables zero-RAM-spike local folder batch export (100-500+ files straight to disk)
 * on Chromium desktop while gracefully falling back to ZIP download on Safari/Firefox/mobile.
 */

export interface DirectoryHandleLike {
  name: string;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<{
    createWritable(): Promise<{
      write(data: Blob | Uint8Array | BufferSource): Promise<void>;
      close(): Promise<void>;
    }>;
  }>;
  values?(): AsyncIterable<FileSystemHandle>;
}

export function isFolderAccessSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function'
  );
}

export async function pickOutputDirectory(): Promise<DirectoryHandleLike | null> {
  if (!isFolderAccessSupported()) return null;
  try {
    const picker = (
      window as unknown as {
        showDirectoryPicker: (opts?: { mode?: 'read' | 'readwrite'; id?: string }) => Promise<DirectoryHandleLike>;
      }
    ).showDirectoryPicker;
    return await picker({ mode: 'readwrite', id: 'allmytools-batch-output' });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return null;
    throw err;
  }
}

function sanitizeOutputName(fileName: string): string {
  const clean = fileName.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').trim();
  return clean || 'output.bin';
}

export async function writeBlobToDirectory(
  dir: DirectoryHandleLike,
  fileName: string,
  data: Blob | Uint8Array
): Promise<string> {
  const safeName = sanitizeOutputName(fileName);
  const fileHandle = await dir.getFileHandle(safeName, { create: true });
  const writable = await fileHandle.createWritable();
  try {
    await writable.write(data instanceof Blob ? data : (data as BufferSource));
  } finally {
    await writable.close();
  }
  return safeName;
}

export async function pickInputFolderFiles(
  acceptExtensions?: string[],
  maxFiles = 500
): Promise<{ folderName: string; files: File[] } | null> {
  if (!isFolderAccessSupported()) return null;
  try {
    const picker = (
      window as unknown as {
        showDirectoryPicker: (opts?: { mode?: 'read'; id?: string }) => Promise<DirectoryHandleLike>;
      }
    ).showDirectoryPicker;
    const dir = await picker({ mode: 'read', id: 'allmytools-batch-input' });
    const allowed = acceptExtensions?.length
      ? new Set(acceptExtensions.map((ext) => ext.toLowerCase()))
      : null;
    const files: File[] = [];
    if (dir.values) {
      for await (const entry of dir.values()) {
        if (entry.kind !== 'file') continue;
        const file = await (entry as FileSystemFileHandle).getFile();
        if (allowed) {
          const dot = file.name.lastIndexOf('.');
          const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : '';
          if (!allowed.has(ext)) continue;
        }
        files.push(file);
        if (files.length >= maxFiles) break;
      }
    }
    files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    return { folderName: dir.name, files };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return null;
    throw err;
  }
}
