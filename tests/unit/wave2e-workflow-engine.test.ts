import { describe, expect, it } from 'vitest';
import { PDFDocument } from '@allmytools/pdf-shared-engine';
import {
  BUILTIN_RECIPES,
  packageWorkflowOutputs,
  parseRecipeJson,
  runWorkflowPipeline,
  serializeRecipeJson,
} from '@allmytools/workflow-builder/engine';

describe('Wave 2E Local Visual Workflow Pipeline Engine', () => {
  it('serializes and parses workflow JSON recipes losslessly and rejects invalid recipes', () => {
    const serialized = serializeRecipeJson(BUILTIN_RECIPES[0]);
    const restored = parseRecipeJson(serialized);
    expect(restored.name).toBe(BUILTIN_RECIPES[0].name);
    expect(restored.steps).toHaveLength(3);
    expect(() => parseRecipeJson('{"version":2}')).toThrow();
  });

  it('executes the 3-step Litigation PDF Discovery Pipeline (Merge -> Legal Bates -> Scrub Metadata)', async () => {
    const makePdf = async (title: string) => {
      const d = await PDFDocument.create();
      d.setTitle(title);
      d.setAuthor('Secret Author');
      d.addPage([595, 842]);
      return await d.save();
    };
    const pdfA = await makePdf('Exhibit A');
    const pdfB = await makePdf('Exhibit B');

    const litigationRecipe = BUILTIN_RECIPES[2]; // Merge -> Bates -> Scrub
    const res = await runWorkflowPipeline(
      [
        { name: 'a.pdf', mimeType: 'application/pdf', bytes: pdfA },
        { name: 'b.pdf', mimeType: 'application/pdf', bytes: pdfB },
      ],
      litigationRecipe
    );

    expect(res.logs).toHaveLength(3);
    expect(res.outputs).toHaveLength(1);

    const outDoc = await PDFDocument.load(res.outputs[0].bytes);
    expect(outDoc.getPageCount()).toBe(2);
    expect(outDoc.getAuthor() || '').toBe('');

    const pkg = await packageWorkflowOutputs(res.outputs);
    expect(pkg.fileName).toBe('workflow-merged.pdf');
    expect(pkg.blob.size).toBeGreaterThan(500);
  });

  it('executes the 2-Up Print Handout PDF Pipeline cleanly', async () => {
    const d = await PDFDocument.create();
    const p1 = d.addPage([595, 842]);
    p1.drawText('Slide 1 Content', { x: 40, y: 780, size: 16 });
    const p2 = d.addPage([595, 842]);
    p2.drawText('Slide 2 Content', { x: 40, y: 780, size: 16 });
    const bytes = await d.save();

    const handoutRecipe = BUILTIN_RECIPES[3]; // Merge -> 2-Up -> Scrub
    const res = await runWorkflowPipeline(
      [{ name: 'slides.pdf', mimeType: 'application/pdf', bytes }],
      handoutRecipe
    );
    const outDoc = await PDFDocument.load(res.outputs[0].bytes);
    expect(outDoc.getPageCount()).toBe(1); // 2 pages imposed onto 1 landscape 2-up sheet
  });
});
