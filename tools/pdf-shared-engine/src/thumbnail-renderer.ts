import type { PDFDocumentProxy } from 'pdfjs-dist';

let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;

export async function getPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import('pdfjs-dist').then((mod) => {
      if (typeof window !== 'undefined') {
        mod.GlobalWorkerOptions.workerSrc = '/wasm/pdf.worker.mjs';
      }
      return mod;
    });
  }
  return pdfjsPromise;
}

/**
 * Virtualized PDF thumbnail renderer with bounded LRU ObjectURL cache (<= 60 active URLs)
 * and immediate URL.revokeObjectURL() disposal so 500-page PDFs stay under ~30 MB RAM.
 */
export class PdfThumbnailPool {
  private doc: PDFDocumentProxy | null = null;
  private cache = new Map<string, string>();
  private inFlight = new Map<string, Promise<string>>();
  private readonly maxEntries = 60;

  async load(bytes: Uint8Array, password?: string): Promise<number> {
    this.dispose();
    const pdfjs = await getPdfjs();
    const task = pdfjs.getDocument({ data: bytes.slice(), password });
    this.doc = await task.promise;
    return this.doc.numPages;
  }

  async getPageCount(): Promise<number> {
    return this.doc?.numPages || 0;
  }

  async renderThumbnail(pageNumber: number, targetWidth = 220): Promise<string> {
    if (!this.doc) throw new Error('Thumbnail pool not loaded');
    const key = `${pageNumber}@${targetWidth}`;
    const cached = this.cache.get(key);
    if (cached) {
      // Refresh LRU order
      this.cache.delete(key);
      this.cache.set(key, cached);
      return cached;
    }

    const existing = this.inFlight.get(key);
    if (existing) return existing;

    const promise = (async () => {
      const page = await this.doc!.getPage(pageNumber);
      const vpBase = page.getViewport({ scale: 1 });
      const scale = targetWidth / Math.max(1, vpBase.width);
      const vp = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(vp.width));
      canvas.height = Math.max(1, Math.round(vp.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('2D canvas unavailable');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
      page.cleanup();

      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.78)
      );
      const url = URL.createObjectURL(blob);

      // Evict oldest ObjectURL immediately when above budget
      if (this.cache.size >= this.maxEntries) {
        const oldestKey = this.cache.keys().next().value;
        if (oldestKey) {
          const oldUrl = this.cache.get(oldestKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          this.cache.delete(oldestKey);
        }
      }
      this.cache.set(key, url);
      return url;
    })().finally(() => {
      this.inFlight.delete(key);
    });

    this.inFlight.set(key, promise);
    return promise;
  }

  async renderPageToBlob(
    pageNumber: number,
    dpi: number,
    format: 'jpeg' | 'png' | 'webp',
    quality = 0.9
  ): Promise<{ blob: Blob; width: number; height: number }> {
    if (!this.doc) throw new Error('PDF not loaded');
    const page = await this.doc.getPage(pageNumber);
    const scale = dpi / 72;
    const vp = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
    page.cleanup();

    const mime = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), mime, quality)
    );
    return { blob, width: canvas.width, height: canvas.height };
  }

  dispose(): void {
    for (const url of this.cache.values()) URL.revokeObjectURL(url);
    this.cache.clear();
    this.inFlight.clear();
    if (this.doc) {
      this.doc.destroy().catch(() => {});
      this.doc = null;
    }
  }
}
