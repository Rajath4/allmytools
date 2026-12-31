import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const ORIGIN = `http://127.0.0.1:${process.env.E2E_PORT || 4322}`;
const SHOTS_DIR = process.env.AMT_SHOTS_DIR || path.join(os.tmpdir(), 'amt-wave2a-shots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

test.describe('Wave 2A Flagship Image Suite — E2E, Zero-Egress & Visual QA', () => {
  test('all 6 new image studios execute locally with 0 uploads, 0 CSP violations, valid exports & clean desktop/mobile layouts', async ({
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

    // 1. Image Hub showcase + multi-tool smart dropzone check
    await page.goto('/image-tools', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Image');
    await page.screenshot({ path: path.join(SHOTS_DIR, '01-image-hub-light.png'), fullPage: true });
    await collectCsp();

    // 2. Compress Image — Exact Target-50KB preset + SSIM + Download
    await page.goto('/compress-image-to-50kb', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Portrait/i }).click();
    await expect(page.getByTestId('compressed-img-size')).toBeVisible({ timeout: 25_000 });
    await expect(page.locator('body')).toContainText('SSIM');
    const [compDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('image-compress-download-btn').click(),
    ]);
    const compStream = await compDl.createReadStream();
    let compBytes = 0;
    for await (const chunk of compStream!) compBytes += chunk.length;
    expect(compBytes).toBeGreaterThan(2_000);
    expect(compBytes).toBeLessThanOrEqual(55 * 1024);
    await page.screenshot({ path: path.join(SHOTS_DIR, '02-compress-image-studio.png'), fullPage: true });
    await collectCsp();

    // 3. Convert Image — WebP + PNG-8 + ICO
    await page.goto('/convert-image', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Product/i }).click();
    await expect(page.getByTestId('image-convert-download-btn')).toBeEnabled({ timeout: 20_000 });
    const [convDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('image-convert-download-btn').click(),
    ]);
    expect(convDl.suggestedFilename()).toContain('.webp');
    await page.screenshot({ path: path.join(SHOTS_DIR, '03-convert-image-studio.png'), fullPage: true });
    await collectCsp();

    // 4. Resize Image (Lanczos-3 + Instagram 1080px preset)
    await page.goto('/resize-image-for-instagram', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Portrait/i }).click();
    await expect(page.getByTestId('resized-dimensions')).toContainText('1080 × 1080', { timeout: 25_000 });
    const [resizeDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('image-resize-download-btn').click(),
    ]);
    expect(resizeDl.suggestedFilename()).toContain('1080x1080');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOTS_DIR, '04-resize-image-studio.png'), fullPage: true });
    await collectCsp();

    // 5. Crop Image (Circle transparent PNG preset)
    await page.goto('/crop-image-circle', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Portrait/i }).click();
    await expect(page.getByTestId('image-crop-download-btn')).toBeVisible({ timeout: 15_000 });
    const [cropDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('image-crop-download-btn').click(),
    ]);
    expect(cropDl.suggestedFilename()).toContain('-cropped.png');
    await page.screenshot({ path: path.join(SHOTS_DIR, '05-crop-image-circle.png'), fullPage: true });
    await collectCsp();

    // 6. EXIF Viewer & Lossless Stripper
    await page.goto('/exif-viewer', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Portrait/i }).click();
    await expect(page.getByTestId('image-exif-download-btn')).toBeVisible({ timeout: 15_000 });
    const [exifDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('image-exif-download-btn').click(),
    ]);
    expect(exifDl.suggestedFilename()).toContain('-clean.');
    await page.screenshot({ path: path.join(SHOTS_DIR, '06-exif-studio.png'), fullPage: true });
    await collectCsp();

    // 7. Favicon & PWA Icon Generator (Multi-Size ICO + Full Pack ZIP)
    await page.goto('/favicon-generator', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Product/i }).click();
    await expect(page.getByTestId('favicon-download-pack-btn')).toBeVisible({ timeout: 15_000 });
    const [icoDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('favicon-download-ico-btn').click(),
    ]);
    expect(icoDl.suggestedFilename()).toBe('favicon.ico');
    const [packDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('favicon-download-pack-btn').click(),
    ]);
    expect(packDl.suggestedFilename()).toBe('favicon-pwa-pack.zip');
    await page.screenshot({ path: path.join(SHOTS_DIR, '07-favicon-studio.png'), fullPage: true });
    await collectCsp();

    // 8. Dark Mode & Mobile 390px overflow verification across new studios
    await page.getByTestId('theme-toggle-btn').click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.goto('/compress-image', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Portrait/i }).click();
    await expect(page.getByTestId('compressed-img-size')).toBeVisible({ timeout: 25_000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, '08-compress-dark-desktop.png'), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ['/image-tools', '/compress-image', '/convert-image', '/resize-image', '/crop-image', '/exif-viewer', '/favicon-generator']) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `Mobile 390px overflow on ${route}`).toBeLessThanOrEqual(1);
    }
    await page.goto('/compress-image', { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(SHOTS_DIR, '09-compress-mobile-390.png'), fullPage: true });
    await collectCsp();

    expect(badRequests).toEqual([]);
    expect(violations).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
