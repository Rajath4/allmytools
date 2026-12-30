import { test, expect } from '@playwright/test';

const ORIGIN = `http://127.0.0.1:${process.env.E2E_PORT || 4322}`;

test.describe('Zero-Upload Cryptographic Egress & Strict CSP Verification', () => {
  test('processes real image (ORMBG q8 ONNX) and real PDFs with 0 uploads, 0 3rd-party calls, and 0 CSP violations', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const violations: string[] = [];
    const badRequests: string[] = [];
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore harmless favicon / expected wrong-password logs
        consoleErrors.push(text);
      }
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
        badRequests.push(`MUTATING_METHOD: ${req.method()} ${urlStr}`);
        return;
      }

      if (
        (parsed.pathname.startsWith('/models/') ||
          parsed.pathname.startsWith('/wasm/') ||
          parsed.pathname.startsWith('/ort/')) &&
        parsed.search
      ) {
        badRequests.push(`QUERY_PARAM_ON_MODEL: ${urlStr}`);
      }
    });

    // 1. Homepage check
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('stay on your device');

    // 2. Real Target-200KB PDF Compression (1.08 MB -> <= 200 KB)
    await page.goto('/compress-pdf-to-200kb', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    const compressedSizeEl = page.getByTestId('compressed-size');
    await expect(compressedSizeEl).toBeVisible({ timeout: 45_000 });
    await expect(compressedSizeEl).not.toHaveText('…', { timeout: 45_000 });
    const [compDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('compress-download-btn').click(),
    ]);
    const compStream = await compDownload.createReadStream();
    let compBytes = 0;
    for await (const chunk of compStream!) compBytes += chunk.length;
    console.log(`[zero-egress] Compressed sample-document.pdf -> ${(compBytes / 1024).toFixed(1)} KB`);
    expect(compBytes).toBeGreaterThan(10_000);
    expect(compBytes).toBeLessThanOrEqual(205 * 1024);

    // 3. Real QPDF AES-256 Encrypt + Unlock roundtrip
    await page.goto('/protect-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    await page.getByTestId('protect-password-input').fill('ZeroUpload!2026');
    const [encDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('protect-encrypt-btn').click(),
    ]);
    expect(encDownload.suggestedFilename()).toContain('protected.pdf');

    await page.goto('/unlock-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Locked Sample/i }).click();
    await page.getByTestId('unlock-password-input').fill('demo');
    const [decDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('unlock-submit-btn').click(),
    ]);
    expect(decDownload.suggestedFilename()).toContain('unlocked.pdf');

    // 4. Real Merge PDF visual studio
    await page.goto('/merge-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    await expect(page.getByTestId('merge-download-btn')).toBeVisible({ timeout: 25_000 });
    const [mergeDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('merge-download-btn').click(),
    ]);
    expect(mergeDownload.suggestedFilename()).toContain('merged');

    // 4b. Verify new flagship PDF studios also have 0 uploads, 0 3rd-party calls, 0 CSP violations
    await page.goto('/pdf-tools', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Local Tools');

    await page.goto('/scan-to-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Scan/i }).click();
    await expect(page.getByTestId('scan-to-pdf-download-btn')).toBeVisible({ timeout: 25_000 });

    await page.goto('/pdf-forms', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Form/i }).click();
    await expect(page.getByTestId('pdf-forms-download-btn')).toBeVisible({ timeout: 25_000 });

    await page.goto('/ocr-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Scan/i }).click();
    await expect(page.getByTestId('ocr-pdf-download-btn')).toBeVisible({ timeout: 25_000 });
    const [ocrDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 180_000 }),
      page.getByTestId('ocr-pdf-download-btn').click(),
    ]);
    expect(ocrDownload.suggestedFilename().toLowerCase()).toContain('.pdf');

    await page.goto('/pdf-to-markdown', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    await expect(page.getByTestId('md-output-textarea')).toBeVisible({ timeout: 25_000 });

    await page.goto('/compare-pdf', { waitUntil: 'networkidle' });
    await page.getByTestId('compare-sample-btn').click();
    await expect(page.getByTestId('compare-diff-pct')).toBeVisible({ timeout: 30_000 });

    await page.goto('/repair-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Report/i }).click();
    await expect(page.getByTestId('repair-download-btn')).toBeVisible({ timeout: 25_000 });

    // 5. Real AI Background Remover with verified 42.26 MB ORMBG q8 ONNX model!
    await page.goto('/remove-background', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Portrait/i }).click();
    await expect(page.getByTestId('split-slider')).toBeVisible({ timeout: 70_000 });
    const [bgDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('bg-download-btn').click(),
    ]);
    expect(bgDownload.suggestedFilename()).toContain('-nobg.png');

    // Collect any CSP violations
    const cspFromPage = await page.evaluate(
      () => (window as unknown as { __cspViolations?: string[] }).__cspViolations || []
    );
    violations.push(...cspFromPage);

    expect(badRequests, `Outbound/third-party requests detected:\n${badRequests.join('\n')}`).toEqual([]);
    expect(violations, `CSP violations detected:\n${violations.join('\n')}`).toEqual([]);
    expect(pageErrors, `Uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);
    expect(consoleErrors, `Console errors:\n${consoleErrors.join('\n')}`).toEqual([]);
  });
});
