import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const SHOTS_DIR = process.env.AMT_SHOTS_DIR || path.join(os.tmpdir(), 'amt-e2e-screenshots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

test.describe('allmytools.app — Full End-to-End Enterprise Suite & Visual Capture', () => {
  test('homepage layout, light/dark persistence, ⌘K command palette & privacy audit drawer', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    // Light homepage screenshot
    await page.screenshot({ path: path.join(SHOTS_DIR, '01-home-light.png'), fullPage: true });

    // Verify CLS is essentially 0
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);

    // Toggle Dark Mode & confirm zero-flash persistence across reload
    await page.getByTestId('theme-toggle-btn').click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.screenshot({ path: path.join(SHOTS_DIR, '02-home-dark.png'), fullPage: true });

    // Open Privacy Audit Drawer
    await page.getByTestId('privacy-shield-btn').click();
    const drawer = page.getByTestId('privacy-audit-drawer');
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText('0 B');
    await expect(drawer).toContainText('ormbg-q8.onnx');
    await expect(drawer).toContainText('qpdf-core.wasm');
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SHOTS_DIR, '03-privacy-audit-dark.png') });
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    // Open ⌘K Command Palette and navigate to preset
    await page.keyboard.press('Control+k');
    const palette = page.getByTestId('command-palette');
    await expect(palette).toBeVisible();
    await palette.locator('input').fill('200kb');
    await expect(palette.locator('li').first()).toContainText('200KB');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/compress-pdf-to-200kb/);
    await expect(page.locator('body')).toContainText('TARGET: <= 200 KB');
    await expect(page.locator('body')).toContainText('200KB Visa & ATS Portal Standards');
  });

  test('BG Remover studio post-inference split slider, brush refine & OPFS chain to Image-to-PDF', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/remove-background', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('specimen-slider')).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, '03b-bg-remover-pre-drop.png'), fullPage: true });
    await page.getByRole('button', { name: /Try Sample Portrait/i }).click();
    await expect(page.getByTestId('split-slider')).toBeVisible({ timeout: 75_000 });

    // Regression guard: verify real foreground/background separation (subject preserved, background cleanly transparent)
    const alphaStats = await page.evaluate(async () => {
      const afterImg = document.querySelector('[data-testid="split-slider"] img');
      const src = afterImg?.getAttribute('src') || '';
      const blob = await (await fetch(src)).blob();
      const bmp = await createImageBitmap(blob);
      const c = document.createElement('canvas');
      c.width = bmp.width;
      c.height = bmp.height;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      const total = c.width * c.height;
      let fg = 0;
      let bg = 0;
      for (let i = 0; i < total; i++) {
        const a = d[i * 4 + 3];
        if (a >= 240) fg++;
        else if (a <= 15) bg++;
      }
      return { width: c.width, height: c.height, fgPct: (fg / total) * 100, bgPct: (bg / total) * 100 };
    });
    expect(alphaStats.fgPct).toBeGreaterThan(30);
    expect(alphaStats.fgPct).toBeLessThan(75);
    expect(alphaStats.bgPct).toBeGreaterThan(25);
    expect(alphaStats.bgPct).toBeLessThan(70);

    // Capture Studio Light screenshot
    await page.screenshot({ path: path.join(SHOTS_DIR, '04-bg-remover-studio.png'), fullPage: true });

    // Test keyboard brush refine toggles [E], [M]
    await page.keyboard.press('e');
    await expect(page.locator('canvas')).toBeVisible();
    await page.keyboard.press('m');
    await page.waitForTimeout(200);
    await page.keyboard.press('m');

    // Cross-route zero-copy OPFS handoff -> /jpg-to-pdf
    await page.getByTestId('chain-to-jpg-to-pdf').click();
    await expect(page).toHaveURL(/\/jpg-to-pdf\?handoff=/, { timeout: 15_000 });
    await expect(page.getByRole('button', { name: /Create & Download PDF/i })).toBeVisible({ timeout: 15_000 });
  });

  test('Merge PDF visual grid, Compress 200KB preset, Split, Organize, PDF-to-JPG & Watermark Unicode', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Merge PDF + bookmark detection screenshot
    await page.goto('/merge-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    await expect(page.getByTestId('merge-download-btn')).toBeVisible({ timeout: 25_000 });
    await expect(page.locator('body')).toContainText('6 bookmark(s) detected');
    await expect(page.locator('text=Rendering…')).toHaveCount(0, { timeout: 15_000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, '05-merge-pdf-grid.png'), fullPage: true });

    // Compress 200KB preset screenshot
    await page.goto('/compress-pdf-to-200kb', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    await expect(page.getByTestId('compressed-size')).not.toHaveText('…', { timeout: 45_000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, '06-compress-200kb.png'), fullPage: true });

    // Split PDF download
    await page.goto('/split-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    const splitBtn = page.getByRole('button', { name: /Split & Download/i });
    await expect(splitBtn).toBeVisible({ timeout: 20_000 });
    const [splitDl] = await Promise.all([page.waitForEvent('download'), splitBtn.click()]);
    expect(splitDl.suggestedFilename()).toMatch(/\.(zip|pdf)$/);

    // Organize PDF download
    await page.goto('/organize-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    const saveOrg = page.getByRole('button', { name: /Save PDF/i });
    await expect(saveOrg).toBeVisible({ timeout: 20_000 });
    const [orgDl] = await Promise.all([page.waitForEvent('download'), saveOrg.click()]);
    expect(orgDl.suggestedFilename()).toContain('organized.pdf');

    // PDF to JPG download
    await page.goto('/pdf-to-jpg', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    const expBtn = page.getByRole('button', { name: /Export .* Images/i });
    await expect(expBtn).toBeVisible({ timeout: 20_000 });
    const [imgDl] = await Promise.all([page.waitForEvent('download'), expBtn.click()]);
    expect(imgDl.suggestedFilename()).toContain('.zip');

    // Watermark PDF with Unicode (Hindi + Japanese)
    await page.goto('/watermark-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    const wmInput = page.locator('input[placeholder*="CONFIDENTIAL"]');
    await expect(wmInput).toBeVisible({ timeout: 20_000 });
    await wmInput.fill('गोपनीय · 社外秘');
    const [wmDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Apply & Download PDF/i }).click(),
    ]);
    expect(wmDl.suggestedFilename()).toContain('annotated.pdf');
  });

  test('localized routes, hreflang tags & Mobile 390px zero-overflow audit', async ({ page }) => {
    for (const [route, expectedText] of [
      ['/es/quitar-fondo', 'Quitar Fondo'],
      ['/de/hintergrund-entfernen', 'Hintergrund'],
      ['/ja/background-remove', '背景'],
    ]) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('h1')).toContainText(expectedText);
      const hreflangs = await page.locator('link[rel="alternate"][hreflang]').count();
      expect(hreflangs).toBeGreaterThanOrEqual(7);
    }

    // Mobile 390x844 viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: path.join(SHOTS_DIR, '07-mobile-390-home.png'), fullPage: true });

    await page.goto('/remove-background-amazon', { waitUntil: 'networkidle' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await expect(page.locator('body')).toContainText('2000 × 2000 px');
    await page.screenshot({ path: path.join(SHOTS_DIR, '08-mobile-390-amazon-preset.png'), fullPage: true });
  });
});
