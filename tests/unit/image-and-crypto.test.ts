import { describe, expect, it } from 'vitest';
import { computeSafeDimensions, SAFARI_MAX_CANVAS_PIXELS, formatBytes } from '@allmytools/core-shell';
import { computeSha256Hex, verifySha256 } from '@allmytools/storage-opfs';
import {
  blendDecontaminatedRgba,
  cleanAlphaNoise,
  decontaminateForeground,
  generateOutlineMask,
  guidedEdgeRefine,
  refineAlphaMatte,
} from '@allmytools/bg-remover/decontamination';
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

  it('decontaminates dual-colored backgrounds locally, cleans noise, guided-refines edges, and builds round EDT outlines', () => {
    // 1. Noise cleanup snaps <=3 -> 0 and >=253 -> 255 while keeping continuous mid-alpha
    const noisy = new Uint8ClampedArray([0, 2, 3, 4, 128, 252, 253, 255]);
    expect([...cleanAlphaNoise(noisy)]).toEqual([0, 0, 0, 4, 128, 252, 255, 255]);

    // 2. Dual-colored background (left green, right blue) around a pure red subject
    const w = 24;
    const h = 16;
    const rgba = new Uint8ClampedArray(w * h * 4);
    const alpha = new Uint8ClampedArray(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const p = i * 4;
        rgba[p + 3] = 255;
        if (x >= 9 && x <= 14 && y >= 4 && y <= 11) {
          // Solid red foreground
          rgba[p] = 240; rgba[p + 1] = 20; rgba[p + 2] = 20;
          alpha[i] = 255;
        } else if (x === 8 && y >= 4 && y <= 11) {
          // Left transition edge mixed 50% red + 50% green
          rgba[p] = 120; rgba[p + 1] = 135; rgba[p + 2] = 10;
          alpha[i] = 128;
        } else if (x === 15 && y >= 4 && y <= 11) {
          // Right transition edge mixed 50% red + 50% blue
          rgba[p] = 120; rgba[p + 1] = 10; rgba[p + 2] = 135;
          alpha[i] = 128;
        } else if (x < 12) {
          // Left background: bright green
          rgba[p] = 0; rgba[p + 1] = 250; rgba[p + 2] = 0;
          alpha[i] = 0;
        } else {
          // Right background: bright blue
          rgba[p] = 0; rgba[p + 1] = 0; rgba[p + 2] = 250;
          alpha[i] = 0;
        }
      }
    }

    const clean = decontaminateForeground(rgba, alpha, w, h, 1.0);
    const leftEdge = (8 * w + 8) * 4;
    const rightEdge = (8 * w + 15) * 4;
    // Left green spill removed, right blue spill removed — BOTH locally unmixed to red!
    expect(clean[leftEdge]).toBeGreaterThan(200);
    expect(clean[leftEdge + 1]).toBeLessThan(50);
    expect(clean[rightEdge]).toBeGreaterThan(200);
    expect(clean[rightEdge + 2]).toBeLessThan(50);

    // Guided edge refine preserves solid interior & background while refining boundary band
    const guided = guidedEdgeRefine(rgba, alpha, w, h, 2);
    expect(guided[8 * w + 11]).toBe(255);
    expect(guided[0]).toBe(0);

    // Blend helper supports 0% and 100% smoothly
    const rawMix = blendDecontaminatedRgba(rgba, clean, alpha, 0);
    expect(rawMix[leftEdge + 1]).toBe(135);
    const fullMix = blendDecontaminatedRgba(rgba, clean, alpha, 1);
    expect(fullMix[leftEdge + 1]).toBe(clean[leftEdge + 1]);

    // Round EDT outline expands cleanly by thicknessPx (including at HD 800x800 resolution where float32 would lose precision!)
    const outline = generateOutlineMask(alpha, w, h, 3);
    expect(outline[8 * w + 11]).toBe(255); // inside subject
    expect(outline[8 * w + 6]).toBe(255);  // 3px outside subject
    expect(outline[0]).toBe(0);            // far outside

    const hdW = 800;
    const hdH = 800;
    const hdAlpha = new Uint8ClampedArray(hdW * hdH);
    for (let y = 300; y < 500; y++) {
      for (let x = 300; x < 500; x++) hdAlpha[y * hdW + x] = 255;
    }
    const hdOutline = generateOutlineMask(hdAlpha, hdW, hdH, 12);
    expect(hdOutline[400 * hdW + 400]).toBe(255); // center inside subject
    expect(hdOutline[400 * hdW + 290]).toBe(255); // 10px outside subject (< 12px)
    expect(hdOutline[400 * hdW + 250]).toBe(0);   // 50px outside subject (> 12px)

    // Auto-trim preset crops tightly to subject bounds
    const autoTrim = CROP_PRESETS.find((p) => p.id === 'auto-trim')!;
    const bounds = detectSubjectBounds(alpha, w, h);
    const placed = computePresetPlacement(w, h, bounds, autoTrim, 0);
    expect(placed.canvasW).toBe(bounds.width);
    expect(placed.canvasH).toBe(bounds.height);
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
