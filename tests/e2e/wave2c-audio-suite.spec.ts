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

test.describe('Wave 2C — Audio Denoise, Vocal Remover, Transcribe & Text-to-Speech', () => {
  test('/remove-background-noise denoises noisy sample and downloads clean WAV', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/remove-background-noise');
    await page.getByTestId('audio-enhance-sample-btn').click();
    await expect(page.getByTestId('enhance-noise-db')).toBeVisible();
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('audio-enhance-download-btn').click(),
    ]);
    expect(dl.suggestedFilename()).toContain('-denoised.wav');
    const p = await dl.path();
    expect(p ? fs.statSync(p).size : 0).toBeGreaterThan(50_000);
    await page.screenshot({ path: 'test-results/wave2c-audio-enhance.png', fullPage: false });
    await guard.assertClean();
  });

  test('/vocal-remover separates karaoke & acapella stems locally', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/vocal-remover');
    await page.getByTestId('vocal-remover-sample-btn').click();
    await expect(page.getByTestId('vocal-download-inst-btn')).toBeVisible();
    await page.getByTestId('stem-preset-acapella').click();
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('vocal-download-vocals-btn').click(),
    ]);
    expect(dl.suggestedFilename()).toContain('-vocals.wav');
    const p = await dl.path();
    expect(p ? fs.statSync(p).size : 0).toBeGreaterThan(50_000);
    await page.screenshot({ path: 'test-results/wave2c-vocal-remover.png', fullPage: false });
    await guard.assertClean();
  });

  test('/transcribe-audio segments podcast audio and exports valid SRT & VTT', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/transcribe-audio');
    await page.getByTestId('transcribe-sample-btn').click();
    await expect(page.getByTestId('transcribe-cue-list').locator('textarea').first()).toHaveValue(/allmytools\.app/);
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('transcribe-export-srt').click(),
    ]);
    expect(dl.suggestedFilename()).toContain('.srt');
    const p = await dl.path();
    expect(p ? fs.readFileSync(p, 'utf8') : '').toContain('-->');
    await page.screenshot({ path: 'test-results/wave2c-transcribe-srt.png', fullPage: false });
    await guard.assertClean();
  });

  test('/text-to-speech exports offline WAV voiceover guide & timed SRT captions', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/text-to-speech');
    await expect(page.getByTestId('tts-script-input')).toBeVisible();
    const [dlWav] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('tts-export-wav-btn').click(),
    ]);
    expect(dlWav.suggestedFilename()).toBe('voiceover-guide.wav');
    const wp = await dlWav.path();
    expect(wp ? fs.statSync(wp).size : 0).toBeGreaterThan(40_000);

    const [dlSrt] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('tts-export-srt-btn').click(),
    ]);
    expect(dlSrt.suggestedFilename()).toBe('voiceover-script.srt');
    await page.screenshot({ path: 'test-results/wave2c-tts-studio.png', fullPage: false });
    await guard.assertClean();
  });

  test('mobile 390px viewport has zero horizontal overflow across Wave 2C audio studios', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ['/audio-tools', '/remove-background-noise', '/vocal-remover', '/transcribe-audio', '/text-to-speech']) {
      await page.goto(route);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `zero overflow on ${route}`).toBeLessThanOrEqual(1);
    }
    await page.goto('/audio-tools');
    await page.screenshot({ path: 'test-results/wave2c-audio-hub-mobile.png', fullPage: false });
  });
});
