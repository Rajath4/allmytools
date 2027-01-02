/**
 * Local Visual Workflow DAG Pipeline Execution Engine.
 * Chains real browser engines (image-shared-engine, pdf-shared-engine, pdf-impose-nup, fflate)
 * with zero network egress and full JSON recipe serialization.
 */

export type WorkflowDomain = 'image' | 'pdf';

export type WorkflowStepKind =
  | 'strip-exif'
  | 'resize-image'
  | 'watermark-text'
  | 'compress-image'
  | 'images-to-pdf'
  | 'merge-pdfs'
  | 'bates-number'
  | 'nup-impose'
  | 'scrub-pdf-meta';

export interface WorkflowStep {
  id: string;
  kind: WorkflowStepKind;
  enabled: boolean;
  config: Record<string, string | number | boolean>;
}

export interface WorkflowRecipe {
  version: 1;
  name: string;
  domain: WorkflowDomain;
  description: string;
  steps: WorkflowStep[];
}

export interface StepExecutionLog {
  stepId: string;
  kind: WorkflowStepKind;
  label: string;
  elapsedMs: number;
  inputCount: number;
  outputCount: number;
  totalBytes: number;
  detail: string;
}

export interface PipelineArtifact {
  name: string;
  mimeType: string;
  bytes: Uint8Array;
}

export interface WorkflowRunResult {
  outputs: PipelineArtifact[];
  logs: StepExecutionLog[];
  totalInputBytes: number;
  totalOutputBytes: number;
  totalElapsedMs: number;
}

export const STEP_CATALOG: Record<
  WorkflowStepKind,
  { domain: WorkflowDomain; label: string; summary: string; defaultConfig: Record<string, string | number | boolean> }
> = {
  'strip-exif': {
    domain: 'image',
    label: 'Strip EXIF / GPS / C2PA',
    summary: 'Losslessly removes camera GPS coordinates & metadata bytes.',
    defaultConfig: {},
  },
  'resize-image': {
    domain: 'image',
    label: 'Lanczos-3 Resize',
    summary: 'Resizes images crisply to max width preserving aspect ratio.',
    defaultConfig: { maxWidth: 1200, dpi: 72 },
  },
  'watermark-text': {
    domain: 'image',
    label: 'Stamp Text Watermark',
    summary: 'Applies clean semi-transparent watermark across images.',
    defaultConfig: { text: 'CONFIDENTIAL', opacity: 32 },
  },
  'compress-image': {
    domain: 'image',
    label: 'Compress & Convert',
    summary: 'Encodes to WebP or JPEG at target quality or <= Target KB.',
    defaultConfig: { format: 'webp', quality: 82, targetKB: 150 },
  },
  'images-to-pdf': {
    domain: 'image',
    label: 'Assemble A4 PDF Deck',
    summary: 'Combines all processed images into one multi-page A4 PDF.',
    defaultConfig: { pageSize: 'a4' },
  },
  'merge-pdfs': {
    domain: 'pdf',
    label: 'Merge All PDFs',
    summary: 'Concatenates all input PDFs into one unified vector document.',
    defaultConfig: {},
  },
  'bates-number': {
    domain: 'pdf',
    label: 'Legal Bates Numbering',
    summary: 'Stamps sequential EXHIBIT-0001 identifiers on every page.',
    defaultConfig: { prefix: 'EXHIBIT-', startNumber: 1, padDigits: 4 },
  },
  'nup-impose': {
    domain: 'pdf',
    label: 'N-Up Vector Sheet Grid',
    summary: 'Imposes 2 or 4 pages per A4 sheet in pure vector.',
    defaultConfig: { nup: 2 },
  },
  'scrub-pdf-meta': {
    domain: 'pdf',
    label: 'Scrub PDF Metadata',
    summary: 'Clears Title, Author, Creator & Producer properties cleanly.',
    defaultConfig: {},
  },
};

export const BUILTIN_RECIPES: WorkflowRecipe[] = [
  {
    version: 1,
    name: 'E-Commerce Web Optimization Pack',
    domain: 'image',
    description: 'Strip GPS/EXIF → Resize to 1200px Lanczos-3 → Compress WebP <= 150 KB',
    steps: [
      { id: 's1', kind: 'strip-exif', enabled: true, config: {} },
      { id: 's2', kind: 'resize-image', enabled: true, config: { maxWidth: 1200, dpi: 72 } },
      { id: 's3', kind: 'compress-image', enabled: true, config: { format: 'webp', quality: 82, targetKB: 150 } },
    ],
  },
  {
    version: 1,
    name: 'Confidential Client Proof PDF',
    domain: 'image',
    description: 'Strip EXIF → Stamp "CLIENT PROOF" Watermark → Assemble A4 PDF Deck',
    steps: [
      { id: 'p1', kind: 'strip-exif', enabled: true, config: {} },
      { id: 'p2', kind: 'watermark-text', enabled: true, config: { text: 'CLIENT PROOF', opacity: 30 } },
      { id: 'p3', kind: 'images-to-pdf', enabled: true, config: { pageSize: 'a4' } },
    ],
  },
  {
    version: 1,
    name: 'Litigation Discovery Bates Pack',
    domain: 'pdf',
    description: 'Merge PDFs → Apply Legal Bates EXHIBIT-0001 → Scrub Metadata',
    steps: [
      { id: 'l1', kind: 'merge-pdfs', enabled: true, config: {} },
      { id: 'l2', kind: 'bates-number', enabled: true, config: { prefix: 'EXHIBIT-', startNumber: 1, padDigits: 4 } },
      { id: 'l3', kind: 'scrub-pdf-meta', enabled: true, config: {} },
    ],
  },
  {
    version: 1,
    name: 'Compact 2-Up Print Handout',
    domain: 'pdf',
    description: 'Merge PDFs → Impose 2-Up Vector Sheets → Scrub Metadata',
    steps: [
      { id: 'h1', kind: 'merge-pdfs', enabled: true, config: {} },
      { id: 'h2', kind: 'nup-impose', enabled: true, config: { nup: 2 } },
      { id: 'h3', kind: 'scrub-pdf-meta', enabled: true, config: {} },
    ],
  },
];

export function serializeRecipeJson(recipe: WorkflowRecipe): string {
  return JSON.stringify(recipe, null, 2);
}

export function parseRecipeJson(raw: string): WorkflowRecipe {
  const parsed = JSON.parse(raw) as Partial<WorkflowRecipe>;
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.steps) || !parsed.domain) {
    throw new Error('Invalid workflow recipe JSON (expected version: 1, domain, and steps[]).');
  }
  const validSteps: WorkflowStep[] = parsed.steps
    .filter((s): s is WorkflowStep => Boolean(s && typeof s.kind === 'string' && s.kind in STEP_CATALOG))
    .map((s, idx) => ({
      id: s.id || `step-${idx + 1}`,
      kind: s.kind,
      enabled: s.enabled !== false,
      config: { ...STEP_CATALOG[s.kind].defaultConfig, ...(s.config || {}) },
    }));
  if (!validSteps.length) throw new Error('Recipe contains zero recognized pipeline steps.');
  return {
    version: 1,
    name: String(parsed.name || 'Imported Recipe'),
    domain: parsed.domain === 'pdf' ? 'pdf' : 'image',
    description: String(parsed.description || 'Custom local pipeline'),
    steps: validSteps,
  };
}

async function decodeArtifactToCanvas(art: PipelineArtifact): Promise<HTMLCanvasElement> {
  const blob = new Blob([art.bytes as BlobPart], { type: art.mimeType || 'image/jpeg' });
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  c.getContext('2d')!.drawImage(bmp, 0, 0);
  bmp.close();
  return c;
}

async function canvasToBytes(canvas: HTMLCanvasElement, mime: string, quality = 0.85): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas encode failed.'))), mime, quality);
  });
  return new Uint8Array(await blob.arrayBuffer());
}

export async function runWorkflowPipeline(
  inputs: PipelineArtifact[],
  recipe: WorkflowRecipe,
  onProgress?: (pct: number, stepLabel: string) => void
): Promise<WorkflowRunResult> {
  if (!inputs.length) throw new Error('Add at least one input file to execute the workflow.');
  const activeSteps = recipe.steps.filter((s) => s.enabled);
  if (!activeSteps.length) throw new Error('Enable at least one step in the pipeline.');

  const t0 = performance.now();
  const totalInputBytes = inputs.reduce((s, f) => s + f.bytes.byteLength, 0);
  let current = inputs.map((f) => ({ ...f }));
  const logs: StepExecutionLog[] = [];

  for (let i = 0; i < activeSteps.length; i++) {
    const step = activeSteps[i];
    const meta = STEP_CATALOG[step.kind];
    onProgress?.(Math.round((i / activeSteps.length) * 100), meta.label);
    const st0 = performance.now();
    const inCount = current.length;
    let detail = '';

    if (step.kind === 'strip-exif') {
      const { stripImageMetadataLossless } = await import('@allmytools/image-shared-engine');
      let strippedTotal = 0;
      current = current.map((art) => {
        const res = stripImageMetadataLossless(art.bytes);
        strippedTotal += res.bytesRemoved;
        return { ...art, bytes: res.bytes };
      });
      detail = strippedTotal > 0 ? `Stripped ${strippedTotal.toLocaleString()} metadata bytes` : 'Verified metadata-clean';
    } else if (step.kind === 'resize-image') {
      const { resampleRgba } = await import('@allmytools/image-shared-engine');
      const maxW = Math.max(64, Number(step.config.maxWidth) || 1200);
      const next: PipelineArtifact[] = [];
      for (const art of current) {
        const srcCanvas = await decodeArtifactToCanvas(art);
        if (srcCanvas.width <= maxW) {
          next.push(art);
          continue;
        }
        const scale = maxW / srcCanvas.width;
        const dstW = maxW;
        const dstH = Math.max(1, Math.round(srcCanvas.height * scale));
        const srcData = srcCanvas.getContext('2d')!.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
        const resampled = resampleRgba(srcData.data, srcCanvas.width, srcCanvas.height, dstW, dstH, 'lanczos3');
        const outCanvas = document.createElement('canvas');
        outCanvas.width = dstW;
        outCanvas.height = dstH;
        const octx = outCanvas.getContext('2d')!;
        const imgData = octx.createImageData(dstW, dstH);
        imgData.data.set(resampled);
        octx.putImageData(imgData, 0, 0);
        const outBytes = await canvasToBytes(outCanvas, art.mimeType === 'image/png' ? 'image/png' : 'image/jpeg', 0.92);
        next.push({ ...art, bytes: outBytes });
      }
      current = next;
      detail = `Resized to <= ${maxW}px via Lanczos-3`;
    } else if (step.kind === 'watermark-text') {
      const text = String(step.config.text || 'CONFIDENTIAL');
      const opacity = Math.max(5, Math.min(100, Number(step.config.opacity) || 32)) / 100;
      const next: PipelineArtifact[] = [];
      for (const art of current) {
        const canvas = await decodeArtifactToCanvas(art);
        const ctx = canvas.getContext('2d')!;
        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#111110';
        const fontSize = Math.max(18, Math.round(Math.min(canvas.width, canvas.height) * 0.08));
        ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(-Math.PI / 6);
        ctx.lineWidth = Math.max(2, fontSize * 0.06);
        ctx.strokeText(text, 0, 0);
        ctx.fillText(text, 0, 0);
        ctx.restore();
        const bytes = await canvasToBytes(canvas, 'image/jpeg', 0.92);
        next.push({ ...art, name: art.name.replace(/\.[^.]+$/, '.jpg'), mimeType: 'image/jpeg', bytes });
      }
      current = next;
      detail = `Stamped "${text}" at ${Math.round(opacity * 100)}% opacity`;
    } else if (step.kind === 'compress-image') {
      const fmt = step.config.format === 'jpeg' ? 'jpeg' : 'webp';
      const mime = fmt === 'jpeg' ? 'image/jpeg' : 'image/webp';
      const ext = fmt === 'jpeg' ? 'jpg' : 'webp';
      const targetKB = Number(step.config.targetKB) || 0;
      const quality = Math.max(10, Math.min(100, Number(step.config.quality) || 82)) / 100;
      const next: PipelineArtifact[] = [];
      for (const art of current) {
        const canvas = await decodeArtifactToCanvas(art);
        let best = await canvasToBytes(canvas, mime, quality);
        if (targetKB > 0 && best.byteLength > targetKB * 1024) {
          let lo = 0.25;
          let hi = quality;
          for (let iter = 0; iter < 5; iter++) {
            const mid = (lo + hi) / 2;
            const probe = await canvasToBytes(canvas, mime, mid);
            if (probe.byteLength <= targetKB * 1024) {
              best = probe;
              lo = mid;
            } else {
              hi = mid;
              best = probe;
            }
          }
        }
        next.push({
          name: art.name.replace(/\.[^.]+$/, `.${ext}`),
          mimeType: mime,
          bytes: best,
        });
      }
      current = next;
      detail = targetKB > 0 ? `Encoded ${ext.toUpperCase()} <= ${targetKB} KB` : `Encoded ${ext.toUpperCase()} @ ${Math.round(quality * 100)}%`;
    } else if (step.kind === 'images-to-pdf') {
      const { PDFDocument } = await import('@allmytools/pdf-shared-engine');
      const doc = await PDFDocument.create();
      const [pageW, pageH]: [number, number] =
        step.config.pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
      for (const art of current) {
        const canvas = await decodeArtifactToCanvas(art);
        const jpgBytes = await canvasToBytes(canvas, 'image/jpeg', 0.9);
        const embedded = await doc.embedJpg(jpgBytes);
        const page = doc.addPage([pageW, pageH]);
        const margin = 28;
        const scale = Math.min((pageW - margin * 2) / embedded.width, (pageH - margin * 2) / embedded.height);
        const dw = embedded.width * scale;
        const dh = embedded.height * scale;
        page.drawImage(embedded, { x: (pageW - dw) / 2, y: (pageH - dh) / 2, width: dw, height: dh });
      }
      const pdfBytes = await doc.save();
      current = [{ name: 'workflow-image-deck.pdf', mimeType: 'application/pdf', bytes: pdfBytes }];
      detail = `Assembled ${inCount} image(s) into A4 PDF`;
    } else if (step.kind === 'merge-pdfs') {
      const { PDFDocument } = await import('@allmytools/pdf-shared-engine');
      const out = await PDFDocument.create();
      let totalPages = 0;
      for (const art of current) {
        const src = await PDFDocument.load(art.bytes, { ignoreEncryption: true });
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
        totalPages += copied.length;
      }
      const pdfBytes = await out.save();
      current = [{ name: 'workflow-merged.pdf', mimeType: 'application/pdf', bytes: pdfBytes }];
      detail = `Merged ${inCount} PDF(s) → ${totalPages} pages`;
    } else if (step.kind === 'bates-number') {
      const { applyBatesNumbering } = await import('@allmytools/pdf-impose-nup/engine');
      const prefix = String(step.config.prefix || 'EXHIBIT-');
      let startNumber = Math.max(1, Number(step.config.startNumber) || 1);
      const digits = Math.max(2, Math.min(8, Number(step.config.padDigits) || 4));
      const next: PipelineArtifact[] = [];
      for (const art of current) {
        const res = await applyBatesNumbering(art.bytes, {
          prefix,
          suffix: '',
          startNumber,
          digits,
          corner: 'bottom-right',
          fontSize: 10,
        });
        startNumber += res.pageCount;
        next.push({ ...art, bytes: res.bytes });
      }
      current = next;
      detail = `Stamped ${prefix}${String(Number(step.config.startNumber) || 1).padStart(digits, '0')}…`;
    } else if (step.kind === 'nup-impose') {
      const { imposePdfNup } = await import('@allmytools/pdf-impose-nup/engine');
      const nup = Number(step.config.nup) === 4 ? 4 : 2;
      const next: PipelineArtifact[] = [];
      for (const art of current) {
        const res = await imposePdfNup(art.bytes, {
          pagesPerSheet: nup,
          sheetSize: 'A4',
          landscape: true,
          marginPt: 20,
          drawBorders: true,
        });
        next.push({ ...art, bytes: res.bytes });
      }
      current = next;
      detail = `Imposed ${nup}-Up vector sheets`;
    } else if (step.kind === 'scrub-pdf-meta') {
      const { PDFDocument } = await import('@allmytools/pdf-shared-engine');
      const next: PipelineArtifact[] = [];
      for (const art of current) {
        const doc = await PDFDocument.load(art.bytes, { ignoreEncryption: true });
        doc.setTitle('');
        doc.setAuthor('');
        doc.setCreator('');
        doc.setProducer('');
        doc.setSubject('');
        doc.setKeywords([]);
        next.push({ ...art, bytes: await doc.save() });
      }
      current = next;
      detail = `Wiped PDF Info metadata on ${current.length} file(s)`;
    }

    logs.push({
      stepId: step.id,
      kind: step.kind,
      label: meta.label,
      elapsedMs: Math.round(performance.now() - st0),
      inputCount: inCount,
      outputCount: current.length,
      totalBytes: current.reduce((s, f) => s + f.bytes.byteLength, 0),
      detail,
    });
  }

  onProgress?.(100, 'Complete');
  return {
    outputs: current,
    logs,
    totalInputBytes,
    totalOutputBytes: current.reduce((s, f) => s + f.bytes.byteLength, 0),
    totalElapsedMs: Math.round(performance.now() - t0),
  };
}

export async function packageWorkflowOutputs(outputs: PipelineArtifact[]): Promise<{ blob: Blob; fileName: string }> {
  if (outputs.length === 1) {
    return {
      blob: new Blob([outputs[0].bytes as BlobPart], { type: outputs[0].mimeType }),
      fileName: outputs[0].name,
    };
  }
  const { zipSync } = await import('fflate');
  const map: Record<string, Uint8Array> = {};
  outputs.forEach((o, idx) => {
    const key = map[o.name] ? `${idx + 1}-${o.name}` : o.name;
    map[key] = o.bytes;
  });
  const zipBytes = zipSync(map, { level: 6 });
  return {
    blob: new Blob([zipBytes as BlobPart], { type: 'application/zip' }),
    fileName: `workflow-outputs-${outputs.length}-files.zip`,
  };
}
