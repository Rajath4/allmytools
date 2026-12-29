import { PDFDocument } from '@cantoo/pdf-lib';
import { qpdfDecrypt, qpdfRepair } from './qpdf-service';

export interface LoadPdfOptions {
  password?: string;
  allowQpdfRepair?: boolean;
}

/**
 * Resilient PDF loader:
 * - Detects encryption reliably and throws PDF_ENCRYPTED so UI opens inline unlock modal.
 * - Automatically pre-normalizes malformed XRef tables via QPDF WASM before retrying.
 */
export async function loadPdfResilient(
  bytes: Uint8Array,
  opts: LoadPdfOptions = {}
): Promise<{ doc: PDFDocument; normalizedBytes: Uint8Array; repaired: boolean }> {
  let working = bytes;
  let repaired = false;

  if (opts.password) {
    working = await qpdfDecrypt(working, opts.password);
    repaired = true;
  }

  // First quick heuristic check for /Encrypt in PDF trailer? Actually pdf-lib handles this cleanly
  try {
    const doc = await PDFDocument.load(working, {
      ignoreEncryption: false,
      updateMetadata: false,
    });
    return { doc, normalizedBytes: working, repaired };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/encrypt|password/i.test(msg)) {
      throw new Error('PDF_ENCRYPTED: This PDF is password-protected.');
    }

    if (opts.allowQpdfRepair !== false) {
      try {
        const repairedBytes = await qpdfRepair(working);
        const doc = await PDFDocument.load(repairedBytes, {
          ignoreEncryption: false,
          updateMetadata: false,
        });
        return { doc, normalizedBytes: repairedBytes, repaired: true };
      } catch (repairErr) {
        const rMsg = repairErr instanceof Error ? repairErr.message : String(repairErr);
        if (/encrypt|password/i.test(rMsg)) {
          throw new Error('PDF_ENCRYPTED: This PDF is password-protected.');
        }
      }
    }

    throw new Error(`CORRUPT_PDF: Could not parse PDF document (${msg}).`);
  }
}
