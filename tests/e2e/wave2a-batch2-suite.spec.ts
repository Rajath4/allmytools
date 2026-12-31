import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const ORIGIN = `http://127.0.0.1:${process.env.E2E_PORT || 4322}`;
const SHOTS_DIR = process.env.AMT_SHOTS_DIR || path.join(os.tmpdir(), 'amt-wave2a-b2-shots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

test.describe('Wave 2A Batch 2 Image Suite — E2E, Zero-Egress & Visual QA', () => {
  test('all 6 Batch 2 image studios run 100% locally with 0 uploads, 0 CSP violations, real exports & 0 mobile overflow', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const badRequests: string[] = [];
    const violations: string[] = [];
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.addInitScript(() => {
      (window as unknown as { __cspViolations: string[] }).__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        (window as unknown as { __cspViolations: string[] }).__cspViolations.push(
          `${e.violatedDirective} blocked ${e.blockedURI}`
        );
      });
    });

    page.on('request', (req) => {
      const urlStr = req.url();
      if (urlStr.startsWith('blob:') || urlStr.startsWith('data:')) return;
      let parsed: URL;
      try {
        parsed = new URL(urlStr);
      } catch {
        return;
      }
      if (parsed.origin !== ORIGIN) {
        badRequests.push(`THIRD-PARTY: ${req.method()} ${urlStr}`);
        return;
      }
      if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method())) {
        badRequests.push(`MUTATING: ${req.method()} ${urlStr}`);
      }
    });

    const collectCsp = async () => {
      const list = await page.evaluate(
        () => (window as unknown as { __cspViolations?: string[] }).__cspViolations || []
      );
      violations.push(...list);
    };

    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Watermark & Screenshot Beautifier (/screenshot-beautifier)
    await page.goto('/screenshot-beautifier', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Portrait/i }).click();
    await expect(page.getByTestId('watermark-preview-canvas')).toBeVisible({ timeout: 15_000 });
    const [wmDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('watermark-export-btn').click(),
    ]);
    expect(wmDl.suggestedFilename()).toContain('-framed.png');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOTS_DIR, '01-screenshot-beautifier.png'), fullPage: true });
    await collectCsp();

    // 2. Privacy Blur & Auto Face Detection (/blur-faces)
    await page.goto('/blur-faces', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Portrait/i }).click();
    await expect(page.getByTestId('privacy-blur-canvas')).toBeVisible({ timeout: 15_000 });
    await page.getByTestId('auto-detect-faces-btn').click();
    const [blurDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('privacy-blur-download-btn').click(),
    ]);
    expect(blurDl.suggestedFilename()).toContain('-redacted.');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOTS_DIR, '02-blur-faces.png'), fullPage: true });
    await collectCsp();

    // 3. Image to Text Local OCR (/image-to-text)
    await page.goto('/image-to-text', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Document/i }).click();
    await expect(page.getByTestId('image-ocr-download-txt-btn')).toBeEnabled({ timeout: 45_000 });
    const ocrVal = await page.getByTestId('image-ocr-output').inputValue();
    expect(ocrVal.trim().length).toBeGreaterThan(20);
    const [ocrDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('image-ocr-download-txt-btn').click(),
    ]);
    expect(ocrDl.suggestedFilename()).toContain('-ocr.txt');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOTS_DIR, '03-image-to-text.png'), fullPage: true });
    await collectCsp();

    // 4. Image to SVG Vectorizer (/image-to-svg)
    await page.goto('/image-to-svg', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Product/i }).click();
    await expect(page.getByTestId('image-to-svg-download-btn')).toBeEnabled({ timeout: 25_000 });
    await expect(page.getByTestId('svg-path-stats')).toContainText('paths');
    const [svgDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('image-to-svg-download-btn').click(),
    ]);
    expect(svgDl.suggestedFilename()).toContain('.svg');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOTS_DIR, '04-image-to-svg.png'), fullPage: true });
    await collectCsp();

    // 5. Image Upscale 2x (/upscale-image)
    await page.goto('/upscale-image', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Product/i }).click();
    await expect(page.getByTestId('upscaled-dimensions')).toBeVisible({ timeout: 30_000 });
    const [upDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('image-upscale-download-btn').click(),
    ]);
    expect(upDl.suggestedFilename()).toContain('-2x.');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOTS_DIR, '05-upscale-image.png'), fullPage: true });
    await collectCsp();

    // 6. Magic Eraser — interactive brush paint + Telea FMM erase + download
    await page.goto('/remove-object-from-photo', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Product/i }).click();
    const eraserCanvas = page.getByTestId('magic-eraser-canvas');
    await expect(eraserCanvas).toBeVisible({ timeout: 15_000 });
    const box = await eraserCanvas.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.45);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.52, box.y + box.height * 0.52, { steps: 6 });
      await page.mouse.up();
    }
    await expect(page.getByTestId('magic-eraser-apply-btn')).toBeEnabled({ timeout: 5_000 });
    await page.getByTestId('magic-eraser-apply-btn').click();
    await expect(page.getByRole('button', { name: /Before \/ After Split/i })).toBeEnabled({ timeout: 20_000 });
    const [eraseDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('magic-eraser-download-btn').click(),
    ]);
    expect(eraseDl.suggestedFilename()).toContain('-cleaned.');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOTS_DIR, '06-magic-eraser.png'), fullPage: true });
    await collectCsp();

    // 7. Mobile 390px zero-overflow audit across all 6 routes
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ['/watermark-image', '/blur-faces', '/image-to-text', '/image-to-svg', '/upscale-image', '/remove-object-from-photo']) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `Mobile 390px overflow on ${route}`).toBeLessThanOrEqual(1);
    }
    await collectCsp();

    expect(badRequests).toEqual([]);
    expect(violations).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
