/**
 * Transient OPFS scratchpad for large batch ZIPs and multi-file PDF merges.
 * Uses FileSystemSyncAccessHandle inside Web Workers when available to avoid
 * JS heap OOM spikes; falls back cleanly to chunked in-memory accumulation.
 */
export interface ScratchpadWriter {
  append(chunk: Uint8Array): void;
  finish(): Uint8Array;
  dispose(): void;
  readonly byteLength: number;
  readonly mode: 'opfs-sync' | 'memory';
}

export async function createScratchpad(prefix = 'amt-scratch'): Promise<ScratchpadWriter> {
  const name = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.bin`;

  // Worker-only high-performance sync handle
  if (typeof navigator !== 'undefined' && navigator.storage?.getDirectory && typeof window === 'undefined') {
    try {
      const root = await navigator.storage.getDirectory();
      const dir = await root.getDirectoryHandle('amt-scratchpad', { create: true });
      const fileHandle = await dir.getFileHandle(name, { create: true });
      if ('createSyncAccessHandle' in fileHandle) {
        const handle = await (fileHandle as unknown as {
          createSyncAccessHandle: () => Promise<{
            write: (data: Uint8Array, opts: { at: number }) => number;
            read: (buf: Uint8Array, opts: { at: number }) => number;
            getSize: () => number;
            flush: () => void;
            close: () => void;
          }>;
        }).createSyncAccessHandle();

        let offset = 0;
        let disposed = false;

        return {
          mode: 'opfs-sync',
          get byteLength() {
            return offset;
          },
          append(chunk: Uint8Array) {
            if (disposed || chunk.byteLength === 0) return;
            handle.write(chunk, { at: offset });
            offset += chunk.byteLength;
          },
          finish(): Uint8Array {
            handle.flush();
            const out = new Uint8Array(offset);
            if (offset > 0) handle.read(out, { at: 0 });
            this.dispose();
            return out;
          },
          dispose() {
            if (disposed) return;
            disposed = true;
            try {
              handle.close();
            } catch {
              // ignore
            }
            dir.removeEntry(name).catch(() => {});
          },
        };
      }
    } catch {
      // Fallback to memory accumulator below
    }
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  return {
    mode: 'memory',
    get byteLength() {
      return total;
    },
    append(chunk: Uint8Array) {
      if (chunk.byteLength === 0) return;
      chunks.push(chunk);
      total += chunk.byteLength;
    },
    finish(): Uint8Array {
      const out = new Uint8Array(total);
      let pos = 0;
      for (const c of chunks) {
        out.set(c, pos);
        pos += c.byteLength;
      }
      chunks.length = 0;
      total = 0;
      return out;
    },
    dispose() {
      chunks.length = 0;
      total = 0;
    },
  };
}
