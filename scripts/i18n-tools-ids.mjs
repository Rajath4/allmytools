export const TOOL_IDS = [
  'bg-remover',
  'pdf-merge',
  'pdf-split',
  'pdf-compress',
  'pdf-organize',
  'pdf-to-jpg',
  'jpg-to-pdf',
  'pdf-protect',
  'pdf-unlock',
  'pdf-watermark',
  'pdf-sign',
  'pdf-edit',
  'pdf-crop',
  'pdf-redact',
  'pdf-to-markdown',
  'pdf-compare',
  'pdf-repair',
  'scan-to-pdf',
  'pdf-forms',
  'ocr-pdf',
];

export function toolsFromRows(rows) {
  if (rows.length !== TOOL_IDS.length) {
    throw new Error(`Tool row count ${rows.length} != ${TOOL_IDS.length}`);
  }
  return Object.fromEntries(TOOL_IDS.map((id, i) => {
    const [name, tagline, h1] = rows[i];
    return [id, { name, tagline, h1 }];
  }));
}
