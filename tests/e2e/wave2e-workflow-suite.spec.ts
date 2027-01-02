import fs from 'node:fs';
import { test, expect } from '@playwright/test';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function attachZeroEgressGuards(page: import('@playwright/test').Page) {
  const uploads: string[] = [];
  const errs: string[] = [];
  page.on('request', (req) => {
    if (MUTATING.has(req.method())) uploads.push(`${req.method()} ${req.url()}`);
  });
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errs.push(msg.text());
  });
  page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => {
      (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective}: ${e.blockedURI}`);
    });
  });
  return {
    async assertClean() {
      const csp = await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp || []);
      expect(uploads, 'zero outbound file uploads').toEqual([]);
      expect(csp, 'zero CSP violations').toEqual([]);
      expect(errs, 'zero console/page errors').toEqual([]);
    },
  };
}

test.describe('Wave 2E — Local Visual Workflow Pipeline Builder (/workflows)', () => {
  test('executes 3-step E-Commerce Image Pipeline (EXIF -> Lanczos-3 -> WebP) & downloads ZIP', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/workflows');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Workflows');
    await page.getByTestId('workflow-sample-btn').click();
    await expect(page.getByTestId('workflow-run-btn')).toBeEnabled();

    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('workflow-run-btn').click(),
    ]);
    expect(dl.suggestedFilename()).toContain('.zip');
    const p = await dl.path();
    expect(p ? fs.statSync(p).size : 0).toBeGreaterThan(5_000);
    await expect(page.getByTestId('workflow-run-log')).toContainText('Lanczos-3 Resize');
    await page.screenshot({ path: 'test-results/wave2e-workflows-image.png', fullPage: false });
    await guard.assertClean();
  });

  test('executes 3-step Litigation PDF Pipeline (Merge -> Legal Bates -> Scrub) & exports JSON recipe', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/workflows');
    await page.getByTestId('workflow-recipe-2').click();
    await page.getByTestId('workflow-sample-btn').click();

    const [dlPdf] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('workflow-run-btn').click(),
    ]);
    expect(dlPdf.suggestedFilename()).toBe('workflow-merged.pdf');
    const pdfPath = await dlPdf.path();
    expect(pdfPath ? fs.statSync(pdfPath).size : 0).toBeGreaterThan(5_000);
    await expect(page.getByTestId('workflow-run-log')).toContainText('Legal Bates Numbering');
    await page.screenshot({ path: 'test-results/wave2e-workflows-pdf.png', fullPage: false });

    const [dlRecipe] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('workflow-export-recipe-btn').click(),
    ]);
    expect(dlRecipe.suggestedFilename()).toContain('.amt-workflow.json');
    await guard.assertClean();
  });

  test('mobile 390px viewport has zero horizontal overflow on /workflows', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/workflows');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.screenshot({ path: 'test-results/wave2e-workflows-mobile.png', fullPage: false });
  });
});
