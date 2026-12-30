import {
  PDFArray,
  PDFCheckBox,
  PDFDict,
  PDFDocument,
  PDFDropdown,
  PDFName,
  PDFNumber,
  PDFOptionList,
  PDFRadioGroup,
  PDFRawStream,
  PDFTextField,
} from '@cantoo/pdf-lib';
import { unzlibSync } from 'fflate';
import { extractBookmarks } from './bookmark-remapper';

export interface PdfFormWidgetRect {
  pageIndex: number;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  optionLabel?: string;
}

export interface PdfFormFieldInfo {
  name: string;
  kind: 'text' | 'checkbox' | 'dropdown' | 'radio' | 'list' | 'other';
  value: string | boolean;
  options?: string[];
  multiline?: boolean;
  required?: boolean;
  readOnly?: boolean;
  widgets?: PdfFormWidgetRect[];
}

export interface PdfMetadataFields {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  hasXmp: boolean;
}

export interface PdfDiagnosticReport {
  pdfVersion: string;
  fileSizeBytes: number;
  pageCount: number;
  linearized: boolean;
  pageSummary: string;
  bookmarksCount: number;
  annotationsCount: number;
  formFields: PdfFormFieldInfo[];
  images: {
    count: number;
    jpegCount: number;
    flateCount: number;
    otherCount: number;
    totalBytes: number;
  };
  metadata: PdfMetadataFields;
}

export interface ExtractedPdfImage {
  index: number;
  name: string;
  width: number;
  height: number;
  mime: 'image/jpeg' | 'image/png';
  bytes: Uint8Array;
}

function classifyPaperSize(w: number, h: number): string {
  const lo = Math.min(w, h);
  const hi = Math.max(w, h);
  const near = (a: number, b: number) => Math.abs(a - b) <= 8;
  const orient = w > h ? 'Landscape' : 'Portrait';
  if (near(lo, 595.28) && near(hi, 841.89)) return `A4 ${orient}`;
  if (near(lo, 612) && near(hi, 792)) return `US Letter ${orient}`;
  if (near(lo, 612) && near(hi, 1008)) return `US Legal ${orient}`;
  if (near(lo, 841.89) && near(hi, 1190.55)) return `A3 ${orient}`;
  return `${Math.round(w)}×${Math.round(h)} pt`;
}

export async function inspectPdfDocument(bytes: Uint8Array): Promise<PdfDiagnosticReport> {
  const headerSlice = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(2048, bytes.byteLength)));
  const verMatch = headerSlice.match(/%PDF-(\d+\.\d+)/);
  const pdfVersion = verMatch ? verMatch[1] : '1.7';
  const linearized = /\/Linearized\b/.test(headerSlice);

  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const pages = doc.getPages();
  const pageCount = pages.length;

  let pageSummary = '0 pages';
  if (pageCount > 0) {
    const first = pages[0].getSize();
    pageSummary = classifyPaperSize(first.width, first.height);
  }

  let annotationsCount = 0;
  for (const page of pages) {
    const annots = page.node.lookup(PDFName.of('Annots'));
    if (annots instanceof PDFArray) annotationsCount += annots.size();
  }

  const bookmarksCount = extractBookmarks(doc).length;

  // Map page references and annotation widget references for exact on-page form overlays
  const pageIndexByRef = new Map<string, number>();
  const annotPageByRef = new Map<string, number>();
  pages.forEach((p, idx) => {
    pageIndexByRef.set(p.ref.toString(), idx);
    const annots = p.node.lookup(PDFName.of('Annots'));
    if (annots instanceof PDFArray) {
      for (let i = 0; i < annots.size(); i++) {
        const ref = annots.get(i);
        if (ref) annotPageByRef.set(ref.toString(), idx);
      }
    }
  });

  const extractWidgets = (
    field: PDFTextField | PDFCheckBox | PDFDropdown | PDFRadioGroup | PDFOptionList,
    options?: string[]
  ): PdfFormWidgetRect[] => {
    const out: PdfFormWidgetRect[] = [];
    try {
      const widgets = field.acroField.getWidgets();
      widgets.forEach((w, idx) => {
        const pRef = w.P()?.toString();
        let pageIndex = pRef ? pageIndexByRef.get(pRef) : undefined;
        if (pageIndex === undefined) {
          const wRef = doc.context.getObjectRef(w.dict);
          if (wRef) pageIndex = annotPageByRef.get(wRef.toString());
        }
        if (pageIndex === undefined) pageIndex = 0;
        const page = pages[pageIndex];
        if (!page) return;
        const crop = page.getCropBox();
        const rot = ((page.getRotation().angle % 360) + 360) % 360;
        const rect = w.getRectangle();
        const cx = crop.x || 0;
        const cy = crop.y || 0;
        const cw = Math.max(1, crop.width);
        const ch = Math.max(1, crop.height);
        const rx = rect.x - cx;
        const ry = rect.y - cy;
        let xPct: number;
        let yPct: number;
        let wPct: number;
        let hPct: number;
        if (rot === 90) {
          xPct = (ry / ch) * 100;
          yPct = (rx / cw) * 100;
          wPct = (rect.height / ch) * 100;
          hPct = (rect.width / cw) * 100;
        } else if (rot === 180) {
          xPct = ((cw - rx - rect.width) / cw) * 100;
          yPct = (ry / ch) * 100;
          wPct = (rect.width / cw) * 100;
          hPct = (rect.height / ch) * 100;
        } else if (rot === 270) {
          xPct = ((ch - ry - rect.height) / ch) * 100;
          yPct = ((cw - rx - rect.width) / cw) * 100;
          wPct = (rect.height / ch) * 100;
          hPct = (rect.width / cw) * 100;
        } else {
          xPct = (rx / cw) * 100;
          yPct = ((ch - ry - rect.height) / ch) * 100;
          wPct = (rect.width / cw) * 100;
          hPct = (rect.height / ch) * 100;
        }
        out.push({
          pageIndex,
          xPct: Math.max(0, Math.min(99, xPct)),
          yPct: Math.max(0, Math.min(99, yPct)),
          wPct: Math.max(1, Math.min(100, wPct)),
          hPct: Math.max(1, Math.min(100, hPct)),
          optionLabel: options?.[idx],
        });
      });
    } catch {
      // ignore malformed widgets
    }
    return out;
  };

  // Inspect AcroForm fields
  const formFields: PdfFormFieldInfo[] = [];
  try {
    const form = doc.getForm();
    for (const field of form.getFields()) {
      const name = field.getName();
      const required = (() => { try { return field.isRequired(); } catch { return false; } })();
      const readOnly = (() => { try { return field.isReadOnly(); } catch { return false; } })();
      if (field instanceof PDFTextField) {
        formFields.push({
          name,
          kind: 'text',
          value: field.getText() || '',
          multiline: field.isMultiline(),
          required,
          readOnly,
          widgets: extractWidgets(field),
        });
      } else if (field instanceof PDFCheckBox) {
        formFields.push({
          name,
          kind: 'checkbox',
          value: field.isChecked(),
          required,
          readOnly,
          widgets: extractWidgets(field),
        });
      } else if (field instanceof PDFDropdown) {
        const opts = field.getOptions();
        formFields.push({
          name,
          kind: 'dropdown',
          value: field.getSelected()[0] || '',
          options: opts,
          required,
          readOnly,
          widgets: extractWidgets(field),
        });
      } else if (field instanceof PDFOptionList) {
        const opts = field.getOptions();
        formFields.push({
          name,
          kind: 'list',
          value: field.getSelected()[0] || '',
          options: opts,
          required,
          readOnly,
          widgets: extractWidgets(field),
        });
      } else if (field instanceof PDFRadioGroup) {
        const opts = field.getOptions();
        formFields.push({
          name,
          kind: 'radio',
          value: field.getSelected() || '',
          options: opts,
          required,
          readOnly,
          widgets: extractWidgets(field, opts),
        });
      } else {
        formFields.push({ name, kind: 'other', value: '', required, readOnly });
      }
    }
  } catch {
    // Document has no AcroForm
  }

  // Inspect embedded Image XObjects
  let imgCount = 0;
  let jpegCount = 0;
  let flateCount = 0;
  let otherCount = 0;
  let totalImgBytes = 0;

  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const dict = obj.dict;
    if (!(dict instanceof PDFDict)) continue;
    const subtype = dict.lookup(PDFName.of('Subtype'));
    if (!(subtype instanceof PDFName) || subtype.asString() !== '/Image') continue;
    if (dict.has(PDFName.of('ImageMask'))) continue;
    imgCount++;
    totalImgBytes += obj.contents?.byteLength || 0;
    const filter = dict.lookup(PDFName.of('Filter'));
    const fStr = filter instanceof PDFName ? filter.asString() : '';
    if (fStr === '/DCTDecode') jpegCount++;
    else if (fStr === '/FlateDecode') flateCount++;
    else otherCount++;
  }

  const metadata: PdfMetadataFields = {
    title: doc.getTitle() || '',
    author: doc.getAuthor() || '',
    subject: doc.getSubject() || '',
    keywords: doc.getKeywords() || '',
    creator: doc.getCreator() || '',
    producer: doc.getProducer() || '',
    hasXmp: doc.catalog.has(PDFName.of('Metadata')),
  };

  return {
    pdfVersion,
    fileSizeBytes: bytes.byteLength,
    pageCount,
    linearized,
    pageSummary,
    bookmarksCount,
    annotationsCount,
    formFields,
    images: {
      count: imgCount,
      jpegCount,
      flateCount,
      otherCount,
      totalBytes: totalImgBytes,
    },
    metadata,
  };
}

/**
 * Extracts raw embedded images (JPEG /DCTDecode and 8-bpc RGB/Gray /FlateDecode)
 * directly from PDF XObjects at their original native resolution.
 */
export async function extractEmbeddedImages(bytes: Uint8Array): Promise<ExtractedPdfImage[]> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const results: ExtractedPdfImage[] = [];
  let idx = 0;

  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const dict = obj.dict;
    if (!(dict instanceof PDFDict)) continue;
    const subtype = dict.lookup(PDFName.of('Subtype'));
    if (!(subtype instanceof PDFName) || subtype.asString() !== '/Image') continue;
    if (dict.has(PDFName.of('ImageMask'))) continue;

    const wObj = dict.lookup(PDFName.of('Width'));
    const hObj = dict.lookup(PDFName.of('Height'));
    const width = wObj instanceof PDFNumber ? wObj.asNumber() : 0;
    const height = hObj instanceof PDFNumber ? hObj.asNumber() : 0;
    if (width < 24 || height < 24) continue;

    const filter = dict.lookup(PDFName.of('Filter'));
    const fStr = filter instanceof PDFName ? filter.asString() : '';

    if (fStr === '/DCTDecode') {
      idx++;
      results.push({
        index: idx,
        name: `image-${String(idx).padStart(2, '0')}.jpg`,
        width,
        height,
        mime: 'image/jpeg',
        bytes: new Uint8Array(obj.contents),
      });
    } else if (fStr === '/FlateDecode' && typeof OffscreenCanvas !== 'undefined') {
      const cs = dict.lookup(PDFName.of('ColorSpace'));
      const csStr = cs instanceof PDFName ? cs.asString() : '';
      const bpc = dict.lookup(PDFName.of('BitsPerComponent'));
      if (
        bpc instanceof PDFNumber &&
        bpc.asNumber() === 8 &&
        (csStr === '/DeviceRGB' || csStr === '/DeviceGray') &&
        width * height <= 20_000_000
      ) {
        try {
          const pixels = unzlibSync(obj.contents);
          const ch = csStr === '/DeviceGray' ? 1 : 3;
          const expected = width * height * ch;
          if (pixels.byteLength < expected) continue;
          const rgba = new Uint8ClampedArray(width * height * 4);
          if (ch === 3) {
            for (let s = 0, d = 0; s < expected; s += 3, d += 4) {
              rgba[d] = pixels[s];
              rgba[d + 1] = pixels[s + 1];
              rgba[d + 2] = pixels[s + 2];
              rgba[d + 3] = 255;
            }
          } else {
            for (let s = 0, d = 0; s < expected; s++, d += 4) {
              const v = pixels[s];
              rgba[d] = v;
              rgba[d + 1] = v;
              rgba[d + 2] = v;
              rgba[d + 3] = 255;
            }
          }
          const canvas = new OffscreenCanvas(width, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.putImageData(new ImageData(rgba, width, height), 0, 0);
          const blob = await canvas.convertToBlob({ type: 'image/png' });
          idx++;
          results.push({
            index: idx,
            name: `image-${String(idx).padStart(2, '0')}.png`,
            width,
            height,
            mime: 'image/png',
            bytes: new Uint8Array(await blob.arrayBuffer()),
          });
        } catch {
          // Skip unsupported predictor/flate streams cleanly
        }
      }
    }
  }

  return results;
}

export function applyPdfMetadata(
  doc: PDFDocument,
  meta: Partial<Omit<PdfMetadataFields, 'hasXmp'>>
): void {
  if (meta.title !== undefined) doc.setTitle(meta.title);
  if (meta.author !== undefined) doc.setAuthor(meta.author);
  if (meta.subject !== undefined) doc.setSubject(meta.subject);
  if (meta.keywords !== undefined) {
    doc.setKeywords(
      meta.keywords
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );
  }
  if (meta.creator !== undefined) doc.setCreator(meta.creator);
  if (meta.producer !== undefined) doc.setProducer(meta.producer);
}

export function applyFormFieldValues(
  doc: PDFDocument,
  values: Record<string, string | boolean>,
  flatten = false
): number {
  let updated = 0;
  try {
    const form = doc.getForm();
    for (const [name, val] of Object.entries(values)) {
      try {
        const field = form.getField(name);
        if (field instanceof PDFTextField && typeof val === 'string') {
          field.setText(val);
          updated++;
        } else if (field instanceof PDFCheckBox && typeof val === 'boolean') {
          if (val) field.check();
          else field.uncheck();
          updated++;
        } else if (field instanceof PDFDropdown && typeof val === 'string') {
          if (val) field.select(val);
          else field.clear();
          updated++;
        } else if (field instanceof PDFOptionList && typeof val === 'string') {
          if (val) field.select(val);
          else field.clear();
          updated++;
        } else if (field instanceof PDFRadioGroup && typeof val === 'string') {
          if (val) field.select(val);
          else field.clear();
          updated++;
        }
      } catch {
        // Ignore single field failure
      }
    }
    if (flatten) {
      form.flatten();
    }
  } catch {
    // No form in PDF
  }
  return updated;
}
