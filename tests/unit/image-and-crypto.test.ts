import { describe, expect, it } from 'vitest';
import { computeSafeDimensions, SAFARI_MAX_CANVAS_PIXELS, formatBytes } from '@allmytools/core-shell';
import { computeSha256Hex, verifySha256 } from '@allmytools/storage-opfs';
import { decontaminateForeground, refineAlphaMatte } from '@allmytools/bg-remover/decontamination';
import { CROP_PRESETS, computePresetPlacement, detectSubjectBounds } from '@allmytools/bg-remover/preset-crop';

describe('Image Edge Decontamination, Smart Crop Presets & Crypto Integrity', () => {
  it('detects subject bounding box and computes Amazon 2000x2000 / Passport / LinkedIn placements', () => {
    const w = 100;
    const h = 100;
    const alpha = new Uint8ClampedArray(w * h);
    for (let y = 20; y < 80; y++) {
      for (let x = 30; x < 70; x++) {
        alpha[y * w + x] = 255;
      }
    }
    const bounds = detectSubjectBounds(alpha, w, h);
    expect(bounds).toEqual({ x: 30, y: 20, width: 40, height: 60 });

    const amazon = CROP_PRESETS.find((p) => p.id === 'amazon')!;
    const placement = computePresetPlacement(w, h, bounds, amazon, 15);
    expect(placement.canvasW).toBe(2000);
    expect(placement.canvasH).toBe(2000);
    expect(placement.dw).toBeGreaterThan(2000);

    const usPass = CROP_PRESETS.find((p) => p.id === 'passport-us')!;
    expect(computePresetPlacement(w, h, bounds, usPass, 18).canvasW).toBe(600);

    const euPass = CROP_PRESETS.find((p) => p.id === 'passport-eu')!;
    const euP = computePresetPlacement(w, h, bounds, euPass, 16);
    expect([euP.canvasW, euP.canvasH]).toEqual([413, 531]);

    const linkedin = CROP_PRESETS.find((p) => p.id === 'linkedin')!;
    expect(computePresetPlacement(w, h, bounds, linkedin, 14).canvasW).toBe(800);
  });

  it('decontaminates green background spill on semi-transparent boundary pixels', () => {
    const w = 8;
    const h = 8;
    const rgba = new Uint8ClampedArray(w * h * 4);
    const alpha = new Uint8ClampedArray(w * h);
    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      // Background is pure green (0, 255, 0)
      rgba[p] = 0;
      rgba[p + 1] = 255;
      rgba[p + 2] = 0;
      rgba[p + 3] = 255;
      alpha[i] = 0;
    }
    // Center opaque foreground is pure red (255, 0, 0)
    const centerIdx = 4 * w + 4;
    rgba[centerIdx * 4] = 255;
    rgba[centerIdx * 4 + 1] = 0;
    rgba[centerIdx * 4 + 2] = 0;
    alpha[centerIdx] = 255;

    // Boundary semi-transparent pixel mixed 50% red + 50% green
    const edgeIdx = 4 * w + 3;
    rgba[edgeIdx * 4] = 128;
    rgba[edgeIdx * 4 + 1] = 128;
    rgba[edgeIdx * 4 + 2] = 0;
    alpha[edgeIdx] = 128;

    const clean = decontaminateForeground(rgba, alpha, w, h);
    // Green spill should drop sharply and red should dominate!
    expect(clean[edgeIdx * 4]).toBeGreaterThan(200);
    expect(clean[edgeIdx * 4 + 1]).toBeLessThan(35);
    expect(clean[edgeIdx * 4 + 3]).toBe(128);
  });

  it('smooths and chokes alpha matte cleanly', () => {
    const w = 10;
    const h = 10;
    const alpha = new Uint8ClampedArray(w * h);
    alpha[5 * w + 5] = 255;
    const feathered = refineAlphaMatte(alpha, w, h, 0, 2);
    expect(feathered[5 * w + 5]).toBeLessThan(255);
    expect(feathered[5 * w + 4]).toBeGreaterThan(0);
  });

  it('enforces Safari 16 MP canvas ceiling without affecting desktop Chrome', () => {
    const huge = computeSafeDimensions(6000, 4000, true); // 24 MP
    expect(huge.scaled).toBe(true);
    expect(huge.width * huge.height).toBeLessThanOrEqual(SAFARI_MAX_CANVAS_PIXELS);
    expect(huge.width).toBeLessThanOrEqual(4096);

    const desktop = computeSafeDimensions(6000, 4000, false);
    expect(desktop.scaled).toBe(false);
    expect(desktop.width).toBe(6000);
    expect(formatBytes(1024 * 200)).toBe('200 KB');
  });

  it('verifies SHA-256 checksums and throws INTEGRITY_MISMATCH on tamper', async () => {
    const data = new TextEncoder().encode('allmytools-sha256-test');
    const hex = await computeSha256Hex(data);
    expect(hex).toMatch(/^[a-f0-9]{64}$/);
    const ok = await verifySha256(data, hex, 'test.wasm');
    expect(ok.verified).toBe(true);
    const bad = '0'.repeat(64);
    await expect(verifySha256(data, bad, 'test.wasm')).rejects.toThrow(/INTEGRITY_MISMATCH/);
  });
});
