import { PDFDocument, PDFName } from '@cantoo/pdf-lib';

/**
 * Strips identifying PDF metadata:
 * 1. Info dictionary (Title, Author, Subject, Keywords, Creator, Producer, CreationDate, ModDate)
 * 2. Catalog /Metadata XMP XML stream
 * 3. Embedded page /Thumb preview thumbnails
 */
export function scrubPdfMetadata(doc: PDFDocument): { removedFields: number; removedXmp: boolean; removedThumbs: number } {
  let removedFields = 0;
  let removedXmp = false;
  let removedThumbs = 0;

  try {
    const infoRef = doc.context.trailerInfo.Info;
    if (infoRef) {
      const infoDict = doc.context.lookup(infoRef);
      if (infoDict && typeof (infoDict as { delete?: unknown }).delete === 'function') {
        const keys = [
          'Title',
          'Author',
          'Subject',
          'Keywords',
          'Creator',
          'Producer',
          'CreationDate',
          'ModDate',
          'Trapped',
        ];
        const dict = infoDict as unknown as {
          get: (k: PDFName) => unknown;
          delete: (k: PDFName) => void;
          keys?: () => PDFName[];
        };
        const existingKeys = typeof dict.keys === 'function' ? [...dict.keys()] : keys.map((k) => PDFName.of(k));
        for (const k of existingKeys) {
          if (dict.get(k) !== undefined) {
            dict.delete(k);
            removedFields++;
          }
        }
      }
      delete (doc.context.trailerInfo as Record<string, unknown>).Info;
    }
  } catch {
    // Non-fatal if Info dictionary is absent
  }

  try {
    const metaName = PDFName.of('Metadata');
    if (doc.catalog.has(metaName)) {
      doc.catalog.delete(metaName);
      removedXmp = true;
    }
  } catch {
    // ignore
  }

  try {
    const thumbName = PDFName.of('Thumb');
    for (const page of doc.getPages()) {
      if (page.node.has(thumbName)) {
        page.node.delete(thumbName);
        removedThumbs++;
      }
    }
  } catch {
    // ignore
  }

  return { removedFields, removedXmp, removedThumbs };
}
