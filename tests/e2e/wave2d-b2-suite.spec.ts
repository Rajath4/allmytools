import { test, expect } from '@playwright/test';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function attachZeroEgressGuards(page: import('@playwright/test').Page) {
  const uploads: string[] = [];
  const csp: string[] = [];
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
      const violations = await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp || []);
      csp.push(...violations);
      expect(uploads, 'zero outbound file uploads').toEqual([]);
      expect(csp, 'zero CSP violations').toEqual([]);
      expect(errs, 'zero console/page errors').toEqual([]);
    },
  };
}

test.describe('Wave 2D Batch 2 — Data Tools Hub, Data Explorer, Archive, QR, Markdown PDF & EPUB PDF', () => {
  test('/data-tools hub renders all 3 data studios & presets cleanly', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/data-tools');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Data Explorer');
    await expect(page.locator('a[href="/csv-explorer"]').first()).toBeVisible();
    await expect(page.locator('a[href="/unzip-online"]').first()).toBeVisible();
    await expect(page.locator('a[href="/qr-code-generator"]').first()).toBeVisible();
    await page.screenshot({ path: 'test-results/wave2d-b2-hub-desktop.png', fullPage: false });
    await guard.assertClean();
  });

  test('/csv-explorer runs local SQL query and downloads JSON', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/csv-explorer');
    await expect(page.getByTestId('data-explorer-table')).toBeVisible();
    await page.getByTestId('toggle-sql-btn').click();
    await expect(page.getByTestId('data-sql-input')).toBeVisible();
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('data-export-json').click(),
    ]);
    expect(dl.suggestedFilename()).toContain('.json');
    await page.screenshot({ path: 'test-results/wave2d-b2-csv-explorer.png', fullPage: false });
    await guard.assertClean();
  });

  test('/unzip-online inspects sample ZIP inline and extracts single file', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/unzip-online');
    await page.getByTestId('archive-sample-btn').click();
    await expect(page.getByTestId('archive-entry-list')).toContainText('README.md');
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('extract-entry-README-md').click(),
    ]);
    expect(dl.suggestedFilename()).toBe('README.md');
    await page.screenshot({ path: 'test-results/wave2d-b2-unzip.png', fullPage: false });
    await guard.assertClean();
  });

  test('/qr-code-generator encodes Wi-Fi QR and exports SVG', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/qr-code-generator');
    await expect(page.getByTestId('qr-preview-img')).toBeVisible();
    await page.getByTestId('qr-kind-wifi').click();
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('qr-download-svg-btn').click(),
    ]);
    expect(dl.suggestedFilename()).toBe('qrcode-wifi.svg');
    await page.screenshot({ path: 'test-results/wave2d-b2-qr.png', fullPage: false });
    await guard.assertClean();
  });

  test('/markdown-to-pdf switches ATS Resume template and downloads vector PDF', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/markdown-to-pdf');
    await expect(page.getByTestId('md-live-preview')).toBeVisible();
    await page.getByTestId('md-template-resume').click();
    await expect(page.getByTestId('md-live-preview')).toContainText('Alex Rivera');
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('md-export-pdf-btn').click(),
    ]);
    expect(dl.suggestedFilename()).toBe('alex-rivera-resume.pdf');
    await page.screenshot({ path: 'test-results/wave2d-b2-md-pdf.png', fullPage: false });
    await guard.assertClean();
  });

  test('/epub-to-pdf loads sample EPUB, reads chapter, and exports vector PDF', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/epub-to-pdf');
    await page.getByTestId('epub-sample-btn').click();
    await expect(page.getByTestId('epub-chapter-list')).toContainText('Chapter 1');
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('epub-export-pdf-btn').click(),
    ]);
    expect(dl.suggestedFilename()).toContain('.pdf');
    await page.screenshot({ path: 'test-results/wave2d-b2-epub-pdf.png', fullPage: false });
    await guard.assertClean();
  });

  test('mobile 390px viewport has zero horizontal overflow on /csv-explorer & /qr-code-generator', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ['/data-tools', '/csv-explorer', '/qr-code-generator', '/markdown-to-pdf']) {
      await page.goto(route);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `zero horizontal overflow on ${route}`).toBeLessThanOrEqual(1);
    }
    await page.goto('/qr-code-generator');
    await page.screenshot({ path: 'test-results/wave2d-b2-mobile-390.png', fullPage: false });
  });
});
