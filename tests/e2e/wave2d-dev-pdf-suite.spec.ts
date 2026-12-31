import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const ORIGIN = `http://127.0.0.1:${process.env.E2E_PORT || 4322}`;
const SHOTS_DIR = process.env.AMT_SHOTS_DIR || path.join(os.tmpdir(), 'amt-wave2d-shots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

test.describe('Wave 2D Developer, Crypto & PDF Imposition Suite — E2E & Zero-Egress QA', () => {
  test('all 7 Wave 2D studios and /dev-tools hub execute 100% locally with 0 uploads, 0 CSP violations & 0 mobile overflow', async ({
    page,
  }) => {
    test.setTimeout(150_000);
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

    // 1. /dev-tools Hub
    await page.goto('/dev-tools', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Developer');
    await page.screenshot({ path: path.join(SHOTS_DIR, '01-dev-hub.png'), fullPage: true });
    await collectCsp();

    // 2. JSON/YAML/TypeScript Workbench
    await page.goto('/json-formatter', { waitUntil: 'networkidle' });
    await page.getByTestId('json-mode-typescript').click();
    await expect(page.getByRole('textbox', { name: /Output \(TYPESCRIPT\)/i })).toHaveValue(/export interface Payload/);
    await page.getByTestId('json-mode-yaml').click();
    await expect(page.getByRole('textbox', { name: /Output \(YAML\)/i })).toHaveValue(/service: allmytools\.app/);
    await page.screenshot({ path: path.join(SHOTS_DIR, '02-json-workbench.png'), fullPage: true });
    await collectCsp();

    // 3. JWT Decoder & Web Crypto Signature Verifier
    await page.goto('/jwt-decoder', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('jwt-header-json')).toContainText('HS256', { timeout: 10_000 });
    await page.getByTestId('jwt-verify-btn').click();
    await expect(page.getByTestId('jwt-verify-status')).toContainText('VALID');
    await page.screenshot({ path: path.join(SHOTS_DIR, '03-jwt-inspector.png'), fullPage: true });
    await collectCsp();

    // 4. Semantic JSON Diff & .PATCH Export
    await page.goto('/json-diff', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('diff-output-view')).toContainText('zeroUploads');
    const [patchDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('diff-download-patch-btn').click(),
    ]);
    expect(patchDl.suggestedFilename()).toBe('changes.patch');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOTS_DIR, '04-text-diff.png'), fullPage: true });
    await collectCsp();

    // 5. Password Generator & SHA-256 Checksum
    await page.goto('/password-generator', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('generated-password')).toBeVisible();
    await page.getByTestId('vault-tab-hash').click();
    await expect(page.getByTestId('hash-sha-256')).toHaveText(/^[0-9a-f]{64}$/);
    await page.screenshot({ path: path.join(SHOTS_DIR, '05-crypto-vault.png'), fullPage: true });
    await collectCsp();

    // 6. Regex Tester & Cron Explainer
    await page.goto('/cron-expression-generator', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('cron-summary')).toContainText('UTC');
    await page.getByTestId('tab-regex').click();
    await expect(page.getByTestId('regex-match-table')).toContainText('ops@allmytools.app');
    await page.screenshot({ path: path.join(SHOTS_DIR, '06-regex-cron.png'), fullPage: true });
    await collectCsp();

    // 7. Cyber Transform & OKLCH/WCAG Color Studio
    await page.goto('/color-converter', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('color-oklch')).toContainText('oklch(');
    await expect(page.getByTestId('wcag-ratio')).toContainText(':1');
    await page.screenshot({ path: path.join(SHOTS_DIR, '07-color-oklch.png'), fullPage: true });
    await collectCsp();

    // 8. PDF N-Up, Booklet & Bates Numbering (/bates-numbering-pdf)
    await page.goto('/bates-numbering-pdf', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try Sample Document/i }).click();
    await expect(page.getByTestId('pdf-impose-export-btn')).toBeVisible({ timeout: 15_000 });
    const [batesDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('pdf-impose-export-btn').click(),
    ]);
    expect(batesDl.suggestedFilename()).toContain('-bates.pdf');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOTS_DIR, '08-pdf-bates.png'), fullPage: true });
    await collectCsp();

    // 9. Mobile 390px zero-overflow audit
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ['/dev-tools', '/json-formatter', '/jwt-decoder', '/diff-checker', '/password-generator', '/regex-tester', '/cyber-transform', '/nup-pdf']) {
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
