import {
  PDFDocument,
  PDFTextField,
  PDFCheckBox,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  rgb,
  StandardFonts,
  type PDFPage,
} from '@allmytools/pdf-shared-engine';

export interface FormFillValues {
  [name: string]: string | boolean;
}

export type FormFieldKind = 'text' | 'multiline' | 'date' | 'checkbox' | 'dropdown' | 'radio' | 'list';

export interface NewFormField {
  name: string;
  kind: FormFieldKind;
  pageIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  options?: string[];
  required?: boolean;
  defaultValue?: string | boolean;
  fontSize?: number;
  radioDirection?: 'horizontal' | 'vertical';
}

export interface PctBox {
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
}

/** Convert a top-left percentage box from the page preview into PDF user-space points. */
export function pctBoxToPdfRect(
  box: PctBox,
  pageWidthPt: number,
  pageHeightPt: number,
  cropOrigin?: { x: number; y: number }
): { x: number; y: number; width: number; height: number } {
  const ox = cropOrigin?.x ?? 0;
  const oy = cropOrigin?.y ?? 0;
  const width = Math.max(8, (box.wPct / 100) * pageWidthPt);
  const height = Math.max(8, (box.hPct / 100) * pageHeightPt);
  const x = ox + (box.xPct / 100) * pageWidthPt;
  const y = oy + pageHeightPt - ((box.yPct + box.hPct) / 100) * pageHeightPt;
  return { x, y, width, height };
}

/** Generates a collision-free AcroForm field name given existing + draft field names. */
export function ensureUniqueFieldName(baseName: string, taken: Iterable<string>): string {
  const clean = (baseName || 'field').trim().replace(/[^a-zA-Z0-9_.-]+/g, '_') || 'field';
  const used = new Set(taken);
  if (!used.has(clean)) return clean;
  let i = 1;
  while (used.has(`${clean}_${i}`)) i++;
  return `${clean}_${i}`;
}

export async function fillPdfForm(
  bytes: Uint8Array,
  values: FormFillValues,
  flatten = false
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const form = doc.getForm();
  const font = await doc.embedFont(StandardFonts.Helvetica);

  for (const field of form.getFields()) {
    const name = field.getName();
    if (!(name in values)) continue;
    const value = values[name];
    try {
      if (field instanceof PDFCheckBox) {
        if (Boolean(value)) field.check();
        else field.uncheck();
      } else if (field instanceof PDFDropdown) {
        const str = String(value ?? '');
        if (!str) {
          field.clear();
        } else {
          if (!field.getOptions().includes(str)) field.addOptions([str]);
          field.select(str);
        }
      } else if (field instanceof PDFOptionList) {
        const str = String(value ?? '');
        if (!str) {
          field.clear();
        } else {
          if (!field.getOptions().includes(str)) field.addOptions([str]);
          field.select(str);
        }
      } else if (field instanceof PDFRadioGroup) {
        const str = String(value ?? '');
        if (!str) field.clear();
        else if (field.getOptions().includes(str)) field.select(str);
      } else if (field instanceof PDFTextField) {
        field.setText(String(value ?? ''));
      }
    } catch {
      // skip incompatible or read-only field gracefully
    }
  }

  try {
    form.updateFieldAppearances(font);
  } catch {
    // Some legacy forms omit default appearance dictionaries
  }

  if (flatten) {
    form.flatten();
  }
  return new Uint8Array(await doc.save({ useObjectStreams: true }));
}

export async function addPdfFormFields(bytes: Uint8Array, fields: NewFormField[]): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const form = doc.getForm();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();

  const existingNames = new Set(form.getFields().map((f) => f.getName()));

  for (const spec of fields) {
    const page: PDFPage | undefined = pages[spec.pageIndex];
    if (!page) continue;
    const safeName = ensureUniqueFieldName(spec.name, existingNames);
    existingNames.add(safeName);

    if (spec.kind === 'checkbox') {
      const side = Math.max(12, Math.min(spec.width, spec.height));
      const box = form.createCheckBox(safeName);
      box.addToPage(page, {
        x: spec.x,
        y: spec.y + Math.max(0, (spec.height - side) / 2),
        width: side,
        height: side,
        borderColor: rgb(0.25, 0.25, 0.24),
        borderWidth: 1,
        backgroundColor: rgb(1, 1, 1),
      });
      if (spec.defaultValue === true) box.check();
    } else if (spec.kind === 'dropdown') {
      const dd = form.createDropdown(safeName);
      const opts = spec.options?.length ? spec.options : ['Option 1', 'Option 2'];
      dd.addOptions(opts);
      dd.addToPage(page, {
        x: spec.x,
        y: spec.y,
        width: spec.width,
        height: spec.height,
        font,
        borderColor: rgb(0.25, 0.25, 0.24),
        borderWidth: 1,
        backgroundColor: rgb(1, 1, 1),
      });
      if (typeof spec.defaultValue === 'string' && opts.includes(spec.defaultValue)) {
        dd.select(spec.defaultValue);
      }
    } else if (spec.kind === 'list') {
      const list = form.createOptionList(safeName);
      const opts = spec.options?.length ? spec.options : ['Item 1', 'Item 2'];
      list.addOptions(opts);
      list.addToPage(page, {
        x: spec.x,
        y: spec.y,
        width: spec.width,
        height: Math.max(spec.height, 44),
        font,
        borderColor: rgb(0.25, 0.25, 0.24),
        borderWidth: 1,
        backgroundColor: rgb(1, 1, 1),
      });
      if (typeof spec.defaultValue === 'string' && opts.includes(spec.defaultValue)) {
        list.select(spec.defaultValue);
      }
    } else if (spec.kind === 'radio') {
      const group = form.createRadioGroup(safeName);
      const options = spec.options?.length ? spec.options : ['Yes', 'No'];
      const vertical = spec.radioDirection === 'vertical' || spec.height > spec.width * 1.1;
      const count = options.length;
      if (vertical) {
        const step = spec.height / Math.max(1, count);
        const side = Math.max(10, Math.min(18, step * 0.72, spec.width));
        options.forEach((opt, i) => {
          const yTop = spec.y + spec.height - (i + 1) * step + (step - side) / 2;
          group.addOptionToPage(opt, page, {
            x: spec.x,
            y: Math.max(0, yTop),
            width: side,
            height: side,
            borderColor: rgb(0.25, 0.25, 0.24),
            borderWidth: 1,
          });
        });
      } else {
        const step = spec.width / Math.max(1, count);
        const side = Math.max(10, Math.min(18, spec.height * 0.85, step * 0.6));
        options.forEach((opt, i) => {
          group.addOptionToPage(opt, page, {
            x: spec.x + i * step,
            y: spec.y + Math.max(0, (spec.height - side) / 2),
            width: side,
            height: side,
            borderColor: rgb(0.25, 0.25, 0.24),
            borderWidth: 1,
          });
        });
      }
      if (typeof spec.defaultValue === 'string' && options.includes(spec.defaultValue)) {
        group.select(spec.defaultValue);
      }
    } else {
      const tf = form.createTextField(safeName);
      if (spec.kind === 'multiline') tf.enableMultiline();
      tf.addToPage(page, {
        x: spec.x,
        y: spec.y,
        width: spec.width,
        height: spec.height,
        font,
        borderColor: rgb(0.25, 0.25, 0.24),
        borderWidth: 1,
        backgroundColor: rgb(1, 1, 1),
      });
      if (spec.fontSize && spec.fontSize >= 6 && spec.fontSize <= 48) {
        try {
          tf.setFontSize(spec.fontSize);
        } catch {
          // ignore
        }
      }
      if (typeof spec.defaultValue === 'string' && spec.defaultValue) {
        tf.setText(spec.defaultValue);
      } else if (spec.kind === 'date') {
        tf.setText(new Date().toISOString().slice(0, 10));
      }
    }

    if (spec.required) {
      try {
        form.getField(safeName).enableRequired();
      } catch {
        // ignore
      }
    }
  }

  try {
    form.updateFieldAppearances(font);
  } catch {
    // ignore
  }

  return new Uint8Array(await doc.save({ useObjectStreams: true }));
}
