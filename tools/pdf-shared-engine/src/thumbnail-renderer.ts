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

export interface PageContentBounds {
  topPct: number;
  rightPct: number;
  bottomPct: number;
  leftPct: number;
}

/**
 * Virtualized PDF thumbnail & high-DPI page renderer with bounded LRU ObjectURL cache
 * (<= 60 active URLs) and immediate URL.revokeObjectURL() disposal so 500-page PDFs stay low-RAM.
 */
export class PdfThumbnailPool {
  private doc: PDFDocumentProxy | null = null;
  private loadingTask: { destroy: () => Promise<void> } | null = null;
  private cache = new Map<string, string>();
  private inFlight = new Map<string, Promise<string>>();
  private readonly maxEntries = 60;

  async load(bytes: Uint8Array, password?: string): Promise<number> {
    this.dispose();
    const pdfjs = await getPdfjs();
    const task = pdfjs.getDocument({
      data: bytes.slice(),
      password,
      standardFontDataUrl: typeof window !== 'undefined' ? '/wasm/standard_fonts/' : undefined,
    });
    this.loadingTask = task;
    this.doc = await task.promise;
    return this.doc.numPages;
  }

  getPageCount(): number {
    return this.doc?.numPages || 0;
  }

  async getPageSizePt(pageNumber: number): Promise<{ width: number; height: number }> {
    if (!this.doc) throw new Error('Thumbnail pool not loaded');
    const page = await this.doc.getPage(pageNumber);
    const vp = page.getViewport({ scale: 1 });
    return { width: vp.width, height: vp.height };
  }

  async renderThumbnail(pageNumber: number, targetWidth = 220): Promise<string> {
    if (!this.doc) throw new Error('Thumbnail pool not loaded');
    const key = `${pageNumber}@${targetWidth}`;
    const cached = this.cache.get(key);
    if (cached) {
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
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.82)
      );
      const url = URL.createObjectURL(blob);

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

  async renderPageToCanvas(
    pageNumber: number,
    targetWidth: number,
    opts?: { transparent?: boolean }
  ): Promise<{ canvas: HTMLCanvasElement; width: number; height: number; pageWidthPt: number; pageHeightPt: number }> {
    if (!this.doc) throw new Error('PDF not loaded');
    const page = await this.doc.getPage(pageNumber);
    const vpBase = page.getViewport({ scale: 1 });
    const scale = targetWidth / Math.max(1, vpBase.width);
    const vp = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    if (!opts?.transparent) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
    page.cleanup();
    return {
      canvas,
      width: canvas.width,
      height: canvas.height,
      pageWidthPt: vpBase.width,
      pageHeightPt: vpBase.height,
    };
  }

  async renderPageToBlob(
    pageNumber: number,
    dpi: number,
    format: 'jpeg' | 'png' | 'webp',
    quality = 0.9,
    opts?: { transparent?: boolean }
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
    if (!(format === 'png' && opts?.transparent)) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
    page.cleanup();

    const mime = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), mime, quality)
    );
    return { blob, width: canvas.width, height: canvas.height };
  }

  /**
   * Scans rendered page pixels to detect tight non-white content bounds (for Crop PDF Auto-Trim).
   */
  async detectContentBounds(pageNumber: number, paddingPct = 2): Promise<PageContentBounds> {
    const { canvas } = await this.renderPageToCanvas(pageNumber, 420);
    const ctx = canvas.getContext('2d');
    if (!ctx) return { topPct: 0, rightPct: 0, bottomPct: 0, leftPct: 0 };
    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;

    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    let found = false;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          found = true;
        }
      }
    }

    if (!found) return { topPct: 0, rightPct: 0, bottomPct: 0, leftPct: 0 };

    const topPct = Math.max(0, (minY / height) * 100 - paddingPct);
    const bottomPct = Math.max(0, ((height - 1 - maxY) / height) * 100 - paddingPct);
    const leftPct = Math.max(0, (minX / width) * 100 - paddingPct);
    const rightPct = Math.max(0, ((width - 1 - maxX) / width) * 100 - paddingPct);
    return {
      topPct: Math.round(topPct * 10) / 10,
      rightPct: Math.round(rightPct * 10) / 10,
      bottomPct: Math.round(bottomPct * 10) / 10,
      leftPct: Math.round(leftPct * 10) / 10,
    };
  }

  dispose(): void {
    for (const url of this.cache.values()) URL.revokeObjectURL(url);
    this.cache.clear();
    this.inFlight.clear();
    if (this.loadingTask) {
      this.loadingTask.destroy().catch(() => {});
      this.loadingTask = null;
    }
    this.doc = null;
  }
}
