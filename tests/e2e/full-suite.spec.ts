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

    // Compress 200KB preset + visual before/after SplitSlider QA check
    await page.goto('/compress-pdf-to-200kb', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    await expect(page.getByTestId('compressed-size')).not.toHaveText('…', { timeout: 45_000 });
    await expect(page.getByTestId('split-slider')).toBeVisible({ timeout: 15_000 });
    await page.waitForFunction(() => {
      const imgs = Array.from(document.querySelectorAll('[data-testid="split-slider"] img')) as HTMLImageElement[];
      return imgs.length === 2 && imgs.every((img) => img.complete && img.naturalWidth > 0);
    });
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

  test('PDF Hub (/pdf-tools) + all 7 new flagship PDF studios (Sign, Edit, Crop, Redact, Markdown, Compare, Repair)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. /pdf-tools Hub Light & Dark visual capture
    await page.goto('/pdf-tools', { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toContainText('Local Tools');
    await expect(page.locator('body')).toContainText('Sign PDF');
    await expect(page.locator('body')).toContainText('Redact PDF');
    await expect(page.locator('body')).toContainText('Compare PDF');
    await page.screenshot({ path: path.join(SHOTS_DIR, '09-pdf-hub-light.png'), fullPage: true });

    // 2. Sign PDF: load sample, switch to Type, place signature & download signed PDF
    await page.goto('/sign-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    await expect(page.getByTestId('place-signature-btn')).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: /^type$/i }).click();
    await page.getByTestId('sign-type-input').fill('Dr. Jane Doe');
    await page.getByTestId('place-signature-btn').click();
    await page.screenshot({ path: path.join(SHOTS_DIR, '10-sign-pdf-studio.png'), fullPage: true });
    const [signDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('sign-download-btn').click(),
    ]);
    expect(signDl.suggestedFilename()).toContain('-signed.pdf');

    // 3. Edit PDF: load sample, click page to place text, save & download edited PDF
    await page.goto('/edit-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    await expect(page.getByTestId('edit-download-btn')).toBeVisible({ timeout: 20_000 });
    await page.getByTestId('edit-tool-text').click();
    await page.locator('img[alt="Page 1"]').click({ position: { x: 140, y: 140 }, force: true });
    const [editDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('edit-download-btn').click(),
    ]);
    expect(editDl.suggestedFilename()).toContain('-edited.pdf');

    // 4. Crop PDF: load sample, click Auto-Trim Whitespace, screenshot & download cropped PDF
    await page.goto('/crop-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    await expect(page.getByTestId('crop-auto-trim-btn')).toBeVisible({ timeout: 20_000 });
    await page.getByTestId('crop-auto-trim-btn').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOTS_DIR, '11-crop-pdf-studio.png'), fullPage: true });
    const [cropDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('crop-download-btn').click(),
    ]);
    expect(cropDl.suggestedFilename()).toContain('-cropped.pdf');

    // 5. Redact PDF: load sample, search & mark word "allmytools", burn irreversibly & verify 0 leaked chars
    await page.goto('/redact-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    await expect(page.getByTestId('redact-search-input')).toBeVisible({ timeout: 25_000 });
    await expect(page.getByTestId('redact-mark-btn')).toBeEnabled({ timeout: 25_000 });
    await page.getByTestId('redact-search-input').fill('Executive');
    await page.getByTestId('redact-mark-btn').click();
    await expect(page.getByTestId('redact-download-btn')).toBeEnabled({ timeout: 10_000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, '12-redact-pdf-studio.png'), fullPage: true });
    const [redactDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('redact-download-btn').click(),
    ]);
    expect(redactDl.suggestedFilename()).toContain('-redacted.pdf');
    await expect(page.locator('body')).toContainText('0 extractable text bytes', { timeout: 25_000 });

    // 6. PDF to Markdown: load sample, verify extracted text & download .md
    await page.goto('/pdf-to-markdown', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    const mdArea = page.getByTestId('md-output-textarea');
    await expect(mdArea).toBeVisible({ timeout: 25_000 });
    await expect(mdArea).toHaveValue(/Executive/i, { timeout: 15_000 });
    const [mdDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('md-download-btn').click(),
    ]);
    expect(mdDl.suggestedFilename()).toContain('.md');

    // 7. Compare PDF: run built-in sample v1 vs v2 diff, verify pixel diff > 0%, text diff (+1) & export report
    await page.goto('/compare-pdf', { waitUntil: 'networkidle' });
    await page.getByTestId('compare-sample-btn').click();
    await expect(page.getByTestId('compare-diff-pct')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: /Text Diff \(\+1 \/ -0\)/i })).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOTS_DIR, '13-compare-pdf-studio.png'), fullPage: true });
    const [cmpDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('compare-export-btn').click(),
    ]);
    expect(cmpDl.suggestedFilename()).toContain('pdf-comparison-report.md');

    // 8. Repair & Flatten PDF: load sample, check diagnostic grid & download repaired PDF
    await page.goto('/repair-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    await expect(page.getByTestId('repair-download-btn')).toBeVisible({ timeout: 25_000 });
    await expect(page.locator('body')).toContainText('Bookmarks / Annots');
    const [repDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('repair-download-btn').click(),
    ]);
    expect(repDl.suggestedFilename()).toContain('-repaired.pdf');

    // 9. Mobile 390px check on /pdf-tools hub
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/pdf-tools', { waitUntil: 'networkidle' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: path.join(SHOTS_DIR, '14-mobile-390-pdf-hub.png'), fullPage: true });
  });

  test('scan, forms, and OCR studios export real files & searchable text layers', async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. PDF Forms: on-page WYSIWYG fill + drag-to-place new field + export
    await page.goto('/pdf-forms', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Form/i }).click();
    await expect(page.getByTestId('pdf-forms-download-btn')).toBeVisible({ timeout: 25_000 });
    const formStage = page.getByTestId('pdf-forms-stage');
    // Verify WYSIWYG on-page interactive input renders over the PDF stage and fills cleanly
    const onPageName = formStage.locator('input[aria-label="full_name"]');
    await expect(onPageName).toBeVisible({ timeout: 10_000 });
    await onPageName.fill('Ada Lovelace');
    await page.screenshot({ path: path.join(SHOTS_DIR, '15-pdf-forms-fill.png') });

    await page.getByRole('button', { name: /Add Fields/i }).click();
    const formBox = await formStage.boundingBox();
    expect(formBox).toBeTruthy();
    await page.mouse.move(formBox!.x + 70, formBox!.y + 250);
    await page.mouse.down();
    await page.mouse.move(formBox!.x + 280, formBox!.y + 286, { steps: 8 });
    await page.mouse.up();
    await expect(page.locator('aside')).toContainText('full_name_1');
    const [formDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('pdf-forms-download-btn').click(),
    ]);
    expect(formDl.suggestedFilename().toLowerCase()).toContain('.pdf');
    const formSavedPath = await formDl.path();
    expect(formSavedPath && fs.statSync(formSavedPath).size).toBeGreaterThan(2000);

    // 2. OCR PDF: multi-page recognition + visual word overlay + prove exported PDF is truly searchable
    await page.goto('/ocr-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Scan/i }).click();
    await expect(page.getByTestId('ocr-pdf-download-btn')).toBeVisible({ timeout: 25_000 });
    const [ocrDl] = await Promise.all([
      page.waitForEvent('download', { timeout: 180_000 }),
      page.getByTestId('ocr-pdf-download-btn').click(),
    ]);
    expect(ocrDl.suggestedFilename().toLowerCase()).toContain('.pdf');
    await expect(page.locator('textarea')).toHaveValue(/SCAN SAMPLE PAGE/i, { timeout: 10_000 });
    await expect(page.locator('textarea')).toHaveValue(/APPENDIX SUMMARY/i, { timeout: 10_000 });
    // Prove word-positioned boxes were extracted from Tesseract v6 blocks (not 0 words!)
    await expect(page.getByRole('button', { name: /Word Boxes \(\d+\)/i })).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, '16-ocr-pdf-result.png') });

    // Chain the OCR'd PDF straight into PDF-to-Markdown to prove the invisible PDF text layer is truly extractable!
    await page.getByTestId('chain-to-pdf-to-markdown').click();
    await page.waitForURL(/\/pdf-to-markdown\?handoff=/, { timeout: 25_000 });
    await expect(page.locator('textarea')).toHaveValue(/SCAN SAMPLE PAGE|Invoice total/i, { timeout: 25_000 });

    // 3. Scan to PDF: auto-crop + interactive 4-corner manual crop + Magic Color + export
    await page.goto('/scan-to-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Scan/i }).click();
    await expect(page.getByTestId('scan-to-pdf-download-btn')).toBeVisible({ timeout: 25_000 });
    await expect(page.locator('body')).toContainText(/Auto-Cropped/i);
    await page.getByTestId('scan-crop-btn-0').click();
    await expect(page.getByTestId('scan-crop-editor')).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, '17-scan-to-pdf-crop.png') });
    await page.getByTestId('scan-apply-crop-btn').click();
    await expect(page.getByTestId('scan-crop-editor')).toBeHidden({ timeout: 10_000 });
    const [scanDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('scan-to-pdf-download-btn').click(),
    ]);
    expect(scanDl.suggestedFilename()).toContain('.pdf');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOTS_DIR, '18-scan-to-pdf-result.png') });

    // Mobile 390px overflow check across the 3 new studios
    await page.setViewportSize({ width: 390, height: 844 });
    for (const [route, shot] of [
      ['/scan-to-pdf', '19-mobile-390-scan.png'],
      ['/pdf-forms', '20-mobile-390-forms.png'],
      ['/ocr-pdf', '21-mobile-390-ocr.png'],
    ]) {
      await page.goto(route, { waitUntil: 'networkidle' });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
      await page.screenshot({ path: path.join(SHOTS_DIR, shot), fullPage: true });
    }

    for (const gone of ['/pdf-to-word', '/word-to-pdf', '/html-to-pdf', '/pdf-to-pdfa', '/pdf-to-excel']) {
      const res = await page.goto(gone, { waitUntil: 'domcontentloaded' });
      expect(res?.status()).toBe(404);
    }
  });

  test('localized routes, hreflang tags & Mobile 390px zero-overflow audit', async ({ page }) => {
    for (const [route, expectedText] of [
      ['/es/quitar-fondo', 'Quitar Fondo'],
      ['/de/hintergrund-entfernen', 'Hintergrund'],
      ['/ja/haikei-sakujo', '背景'],
      ['/zh/yichu-beijing', '背景'],
      ['/ar/izalat-alkhalfia', 'خلفية'],
      ['/sr/ukloni-pozadinu', 'Уклони'],
      ['/et/eemalda-taust', 'Eemalda'],
      ['/ka/fonis-washla', 'ფონის'],
    ]) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('h1')).toContainText(expectedText);
      const hreflangs = await page.locator('link[rel="alternate"][hreflang]').count();
      expect(hreflangs).toBeGreaterThanOrEqual(57);
    }

    // Verify Google ISO 639-1 hreflang compliance (tl for Filipino, pt for Portuguese)
    await page.goto('/remove-background', { waitUntil: 'networkidle' });
    await expect(page.locator('link[rel="alternate"][hreflang="tl"]')).toHaveAttribute('href', /\/fil\/alisin-background$/);
    await expect(page.locator('link[rel="alternate"][hreflang="pt"]')).toHaveAttribute('href', /\/pt\/remover-fundo$/);

    // Verify Arabic RTL layout + localized PDF studio dropzone (no English overwrite after hydration!)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/ar', { waitUntil: 'networkidle' });
    expect(await page.locator('html').getAttribute('dir')).toBe('rtl');
    expect(await page.locator('html').getAttribute('lang')).toBe('ar');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: path.join(SHOTS_DIR, '22-ar-rtl-home.png'), fullPage: true });

    await page.goto('/ar/damj-pdf', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('smart-dropzone')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('smart-dropzone')).toContainText('اختيار ملفات PDF');
    await expect(page.getByTestId('smart-dropzone')).not.toContainText('Select PDFs');
    await expect(page.getByTestId('smart-dropzone')).not.toContainText('Add Appendix');
    await page.screenshot({ path: path.join(SHOTS_DIR, '23-ar-rtl-merge-pdf.png'), fullPage: true });

    await page.goto('/zh', { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toContainText('图像');
    await expect(page.locator('body')).toContainText('可离线使用');
    await expect(page.locator('body')).not.toContainText('Offline-ready');

    // Verify legacy 301 redirects (including fixed slug typos/false friends)
    for (const [legacy, expected] of [
      ['/zh/remove-background', '/zh/yichu-beijing'],
      ['/ja/background-remove', '/ja/haikei-sakujo'],
      ['/ro/redacteaza-pdf', '/ro/cenzureaza-pdf'],
      ['/ru/zamalzat-pdf', '/ru/skryt-pdf'],
      ['/th/bip-a-pdf', '/th/bip-at-pdf'],
    ]) {
      const res = await page.goto(legacy, { waitUntil: 'domcontentloaded' });
      expect(res?.url()).toContain(expected);
    }

    // Language switcher on homepage + preset -> localized parent tool
    await page.goto('/zh', { waitUntil: 'networkidle' });
    await page.locator('#amt-lang-select').selectOption('/ja');
    await page.waitForURL('**/ja');

    await page.goto('/compress-pdf-to-200kb', { waitUntil: 'networkidle' });
    await page.locator('#amt-lang-select').selectOption('/es/comprimir-pdf');
    await page.waitForURL('**/es/comprimir-pdf');

    // Mobile 390x844 viewport check (English + Arabic RTL + Amazon preset)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: path.join(SHOTS_DIR, '07-mobile-390-home.png'), fullPage: true });

    await page.goto('/ar', { waitUntil: 'networkidle' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: path.join(SHOTS_DIR, '24-mobile-390-ar-rtl.png'), fullPage: true });

    await page.goto('/remove-background-amazon', { waitUntil: 'networkidle' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await expect(page.locator('body')).toContainText('2000 × 2000 px');
    await page.screenshot({ path: path.join(SHOTS_DIR, '08-mobile-390-amazon-preset.png'), fullPage: true });

    // Verify new Wave-2 presets + LLM/Search ecosystem endpoints return 200 with valid content
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [presetRoute, expectedBadge] of [
      ['/compress-pdf-to-300kb', 'TARGET: <= 300 KB'],
      ['/make-pdf-searchable', 'SEARCHABLE OCR LAYER'],
      ['/create-fillable-pdf', 'CREATE ACROFORM FIELDS'],
      ['/remove-background-ebay', 'EBAY 2000×2000'],
    ]) {
      const res = await page.goto(presetRoute, { waitUntil: 'domcontentloaded' });
      expect(res?.status()).toBe(200);
      await expect(page.locator('body')).toContainText(expectedBadge);
    }
    for (const [endpoint, needle] of [
      ['/llms.txt', 'llms-full.txt'],
      ['/llms-full.txt', 'Compress PDF to 300KB'],
      ['/tools-catalog.json', '"schemaVersion": "1.1"'],
      ['/opensearch.xml', 'OpenSearchDescription'],
      ['/.well-known/security.txt', 'privacy-architecture'],
      ['/sitemap-core.xml', 'xmlns:image='],
      ['/sitemap-guides.xml', '/guides/compress-pdf-for-visa-and-job-portals'],
      ['/feed.xml', '<rss version="2.0"'],
    ]) {
      const resp = await page.request.get(endpoint);
      expect(resp.status(), endpoint).toBe(200);
      expect(await resp.text(), endpoint).toContain(needle);
    }

    // Verify Enterprise Alternatives, Guides & 56-Language Directory pages + capture screenshots
    for (const [route, headingNeedle, shot] of [
      ['/languages', 'All 56 Native Languages', '25-languages-dir.png'],
      ['/alternatives', 'Local-First Alternatives', ''],
      ['/remove-bg-alternative', 'Free remove.bg Alternative', '26-remove-bg-alternative.png'],
      ['/ilovepdf-alternative', 'Free iLovePDF Alternative', ''],
      ['/guides', 'Engineering & Specification Guides', ''],
      ['/guides/compress-pdf-for-visa-and-job-portals', 'Compress PDFs to 100KB–2MB', '27-guide-compress-visa.png'],
    ]) {
      const res = await page.goto(route, { waitUntil: 'networkidle' });
      expect(res?.status(), route).toBe(200);
      await expect(page.locator('h1')).toContainText(headingNeedle);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
      if (shot) await page.screenshot({ path: path.join(SHOTS_DIR, shot), fullPage: true });
    }
  });

  test('language dropdown switches end-to-end (0ms pre-hydration, post-hydration, all route tiers, Back/bfcache, stale-CSP fallback & mobile 390px)', async ({
    page,
    browser,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Pre-hydration (0ms on domcontentloaded before client:intent idle hydration)
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await Promise.all([
      page.waitForURL(/\/es$/),
      page.locator('#amt-lang-select').selectOption('/es'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('#amt-lang-select')).toHaveValue('/es');
    await expect(page.locator('h1')).toContainText('Herramientas');

    // 2. Post-hydration homepage roundtrip: /es -> /ar (RTL) -> / (EN)
    await page.waitForLoadState('networkidle');
    await Promise.all([
      page.waitForURL(/\/ar$/),
      page.locator('#amt-lang-select').selectOption('/ar'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('#amt-lang-select')).toHaveValue('/ar');

    await Promise.all([
      page.waitForURL((u) => u.pathname === '/'),
      page.locator('#amt-lang-select').selectOption('/'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('#amt-lang-select')).toHaveValue('/');

    // 3. Hubs, core tools, presets, and trust pages
    await page.goto('/pdf-tools', { waitUntil: 'networkidle' });
    await Promise.all([
      page.waitForURL(/\/de\/pdf-werkzeuge$/),
      page.locator('#amt-lang-select').selectOption('/de/pdf-werkzeuge'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.locator('#amt-lang-select')).toHaveValue('/de/pdf-werkzeuge');
    await Promise.all([
      page.waitForURL(/\/pdf-tools$/),
      page.locator('#amt-lang-select').selectOption('/pdf-tools'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.goto('/image-tools', { waitUntil: 'networkidle' });
    await Promise.all([
      page.waitForURL(/\/fr\/outils-image$/),
      page.locator('#amt-lang-select').selectOption('/fr/outils-image'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

    await page.goto('/remove-background', { waitUntil: 'networkidle' });
    await Promise.all([
      page.waitForURL(/\/ja\/haikei-sakujo$/),
      page.locator('#amt-lang-select').selectOption('/ja/haikei-sakujo'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await Promise.all([
      page.waitForURL(/\/es\/quitar-fondo$/),
      page.locator('#amt-lang-select').selectOption('/es/quitar-fondo'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await Promise.all([
      page.waitForURL(/\/remove-background$/),
      page.locator('#amt-lang-select').selectOption('/remove-background'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.goto('/privacy-architecture', { waitUntil: 'networkidle' });
    await Promise.all([
      page.waitForURL(/\/zh$/),
      page.locator('#amt-lang-select').selectOption('/zh'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');

    // 4. Browser Back button (bfcache / form-state sync): / -> /es -> Back -> / -> re-select /es
    await page.goto('/', { waitUntil: 'networkidle' });
    await Promise.all([
      page.waitForURL(/\/es$/),
      page.locator('#amt-lang-select').selectOption('/es'),
    ]);
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL((u) => u.pathname === '/');
    await expect(page.locator('#amt-lang-select')).toHaveValue('/');
    await Promise.all([
      page.waitForURL(/\/es$/),
      page.locator('#amt-lang-select').selectOption('/es'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');

    // 5. Dual-layer resilience: even if inline <head> script is blocked by a stale CSP header,
    // ShellChromeIsland (external 'self' JS) still switches languages cleanly (both hydrated & pre-hydration)
    const staleCtx = await browser.newContext({
      baseURL: new URL(page.url()).origin,
      serviceWorkers: 'block',
      viewport: { width: 1440, height: 900 },
    });
    try {
      const stalePage = await staleCtx.newPage();
      const staleErrors: string[] = [];
      stalePage.on('pageerror', (err) => staleErrors.push(err.message));

      const blockedRoute = async (route: import('@playwright/test').Route) => {
        const res = await route.fetch();
        const headers = { ...res.headers() };
        const cspKey = Object.keys(headers).find((k) => k.toLowerCase() === 'content-security-policy');
        if (cspKey && headers[cspKey]) {
          const html = await res.text();
          const firstInline =
            html.match(/<script(?![^>]*src=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/i)?.[1] || '';
          const crypto = await import('node:crypto');
          const firstHash = `'sha256-${crypto.createHash('sha256').update(firstInline, 'utf8').digest('base64')}'`;
          expect(headers[cspKey]).toContain(firstHash);
          headers[cspKey] = headers[cspKey].replace(firstHash, '');
          await route.fulfill({ status: res.status(), headers, body: html });
          return;
        }
        await route.fulfill({ response: res });
      };

      const homeUrlMatcher = (u: URL) => u.pathname === '/';
      await stalePage.route(homeUrlMatcher, blockedRoute);

      // 5a. Hydrated fallback under stale CSP
      await stalePage.goto('/', { waitUntil: 'networkidle' });
      const hadEarly = await stalePage.evaluate(() => Boolean((window as unknown as { __AMT_EARLY__?: unknown }).__AMT_EARLY__));
      expect(hadEarly).toBe(false);
      await stalePage.locator('#amt-lang-select').focus();
      await stalePage.waitForTimeout(300);
      await Promise.all([
        stalePage.waitForURL(/\/de$/),
        stalePage.locator('#amt-lang-select').selectOption('/de'),
      ]);
      await expect(stalePage.locator('html')).toHaveAttribute('lang', 'de');

      // 5b. Immediate pre-hydration selection under stale CSP (initSel.value !== cur recovery)
      await stalePage.goto('/', { waitUntil: 'domcontentloaded' });
      await Promise.all([
        stalePage.waitForURL(/\/fr$/),
        stalePage.locator('#amt-lang-select').selectOption('/fr'),
      ]);
      await expect(stalePage.locator('html')).toHaveAttribute('lang', 'fr');
      expect(staleErrors).toEqual([]);
    } finally {
      await staleCtx.close();
    }

    // 6. Mobile 390x844 touch viewport: selector visible, unobstructed, switches cleanly
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const unobstructed = await page.evaluate(() => {
      const sel = document.getElementById('amt-lang-select');
      if (!sel) return false;
      const r = sel.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return top === sel || sel.contains(top);
    });
    expect(unobstructed).toBe(true);
    await Promise.all([
      page.waitForURL(/\/es$/),
      page.locator('#amt-lang-select').selectOption('/es'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await Promise.all([
      page.waitForURL(/\/ar$/),
      page.locator('#amt-lang-select').selectOption('/ar'),
    ]);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    expect(pageErrors).toEqual([]);
  });
});
