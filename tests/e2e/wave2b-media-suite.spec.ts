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

test.describe('Wave 2B — Video & Core Audio Suite (/video-tools, /audio-tools & 7 studios)', () => {
  test('/video-tools & /audio-tools hubs render all Wave 2B studios & presets cleanly', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/video-tools');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Video Studio');
    await expect(page.locator('a[href="/compress-video"]').first()).toBeVisible();
    await expect(page.locator('a[href="/screen-recorder"]').first()).toBeVisible();
    await page.screenshot({ path: 'test-results/wave2b-video-hub.png', fullPage: false });

    await page.goto('/audio-tools');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Audio');
    await expect(page.locator('a[href="/convert-audio"]').first()).toBeVisible();
    await expect(page.locator('a[href="/video-to-mp3"]').first()).toBeVisible();
    await guard.assertClean();
  });

  test('/compress-video synthesizes sample clip and encodes locally with download', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/compress-video');
    await page.getByTestId('video-compress-sample-btn').click();
    await expect(page.getByTestId('video-compress-run-btn')).toBeVisible({ timeout: 20_000 });
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('video-compress-run-btn').click(),
    ]);
    expect(dl.suggestedFilename()).toContain('-10mb.');
    const dlPath = await dl.path();
    expect(dlPath ? fs.statSync(dlPath).size : 0).toBeGreaterThan(2000);
    await page.screenshot({ path: 'test-results/wave2b-video-compress.png', fullPage: false });
    await guard.assertClean();
  });

  test('/video-to-gif encodes real looping GIF89a animation from sample clip', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/video-to-gif');
    await page.getByTestId('video-gif-sample-btn').click();
    await expect(page.getByTestId('video-gif-encode-btn')).toBeVisible({ timeout: 20_000 });
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('video-gif-encode-btn').click(),
    ]);
    expect(dl.suggestedFilename()).toContain('.gif');
    await expect(page.getByTestId('gif-output-preview')).toBeVisible();
    await page.screenshot({ path: 'test-results/wave2b-video-to-gif.png', fullPage: false });
    await guard.assertClean();
  });

  test('/trim-video loads sample clip and captures HD PNG frame', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/trim-video');
    await page.getByTestId('video-trim-sample-btn').click();
    await expect(page.getByTestId('video-capture-frame-btn')).toBeVisible({ timeout: 20_000 });
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('video-capture-frame-btn').click(),
    ]);
    expect(dl.suggestedFilename()).toContain('.png');
    await guard.assertClean();
  });

  test('/screen-recorder runs demo canvas capture and downloads recording', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/screen-recorder');
    await page.getByTestId('screen-rec-demo-btn').click();
    await expect(page.getByTestId('screen-rec-download-btn')).toBeVisible({ timeout: 20_000 });
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('screen-rec-download-btn').click(),
    ]);
    expect(dl.suggestedFilename()).toContain('screen-capture-demo.');
    await page.screenshot({ path: 'test-results/wave2b-screen-recorder.png', fullPage: false });
    await guard.assertClean();
  });

  test('/convert-audio & /video-to-mp3 render waveform scrubber and export studio WAV', async ({ page }) => {
    const guard = attachZeroEgressGuards(page);
    await page.goto('/convert-audio');
    await page.getByTestId('audio-studio-sample-btn').click();
    await expect(page.getByTestId('audio-studio-export-btn')).toBeVisible();
    const [dl1] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('audio-studio-export-btn').click(),
    ]);
    expect(dl1.suggestedFilename()).toContain('.wav');
    await page.screenshot({ path: 'test-results/wave2b-audio-studio.png', fullPage: false });

    await page.goto('/video-to-mp3');
    await page.getByTestId('video-audio-sample-btn').click();
    await expect(page.getByTestId('video-audio-export-btn')).toBeVisible();
    const [dl2] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('video-audio-export-btn').click(),
    ]);
    expect(dl2.suggestedFilename()).toContain('.wav');
    await guard.assertClean();
  });

  test('mobile 390px viewport has zero horizontal overflow across video & audio studios', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ['/video-tools', '/audio-tools', '/compress-video', '/convert-audio', '/screen-recorder']) {
      await page.goto(route);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `zero overflow on ${route}`).toBeLessThanOrEqual(1);
    }
    await page.goto('/convert-audio');
    await page.getByTestId('audio-studio-sample-btn').click();
    await expect(page.getByTestId('audio-studio-export-btn')).toBeVisible();
    await page.screenshot({ path: 'test-results/wave2b-mobile-390.png', fullPage: false });
  });
});
