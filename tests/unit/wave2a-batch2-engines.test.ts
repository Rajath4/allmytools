import { describe, it, expect } from 'vitest';
import { optimizeSvgMarkup, svgToReactTsx, vectorizeRgbaToSvg } from '@allmytools/image-to-svg/vectorizer';
import { upscaleImageTiled } from '@allmytools/image-upscale/engine';
import { inpaintTeleaRgba } from '@allmytools/magic-eraser/engine';
import { extractStructuredEntities } from '@allmytools/image-to-text/engine';

describe('Wave 2A Batch 2 Pure Local Engines', () => {
  it('vectorizes a two-color geometric graphic into valid SVG paths and compiles React TSX', () => {
    const w = 48;
    const h = 48;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const inBox = x >= 10 && x < 38 && y >= 10 && y < 38;
        rgba[i] = inBox ? 226 : 246;
        rgba[i + 1] = inBox ? 74 : 246;
        rgba[i + 2] = inBox ? 43 : 243;
        rgba[i + 3] = 255;
      }
    }

    const res = vectorizeRgbaToSvg(rgba, w, h, { maxColors: 4, smoothCurves: true });
    expect(res.svg).toContain('<svg ');
    expect(res.svg).toContain('<path ');
    expect(res.pathCount).toBeGreaterThanOrEqual(1);
    expect(res.width).toBe(48);

    const opt = optimizeSvgMarkup(
      `<?xml version="1.0"?><!-- Figma export --><svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://x"><g></g><path fill="#111" fill-rule="evenodd" d="M 1.123456 2.987654 L 10.55555 20.44444 Z"/></svg>`,
      { precision: 1, useCurrentColor: true }
    );
    expect(opt.optimizedBytes).toBeLessThan(opt.originalBytes);
    expect(opt.svg).toContain('fill="currentColor"');
    expect(opt.svg).not.toContain('<!--');

    const tsx = svgToReactTsx(opt.svg, 'LogoMark');
    expect(tsx).toContain('export function LogoMark');
    expect(tsx).toContain('fillRule="evenodd"');
    expect(tsx).toContain('{...props}');
  });

  it('upscales RGBA buffers cleanly 2x and 4x via overlap-tiled super-resolution', () => {
    const w = 32;
    const h = 24;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        rgba[i] = x < 16 ? 20 : 230;
        rgba[i + 1] = y < 12 ? 40 : 200;
        rgba[i + 2] = 120;
        rgba[i + 3] = 255;
      }
    }

    const up2 = upscaleImageTiled(rgba, w, h, { scale: 2, profile: 'photo', denoise: 25, clarity: 50 });
    expect(up2.width).toBe(64);
    expect(up2.height).toBe(48);
    expect(up2.rgba.length).toBe(64 * 48 * 4);
    expect(up2.rgba[3]).toBe(255);

    const up4 = upscaleImageTiled(rgba, w, h, { scale: 4, profile: 'text', denoise: 15, clarity: 70 });
    expect(up4.width).toBe(128);
    expect(up4.height).toBe(96);
    expect(up4.scaleApplied).toBe(4);
  });

  it('inpaints a contrasting red blemish inside a pure blue surface via Telea FMM', () => {
    const w = 40;
    const h = 40;
    const rgba = new Uint8ClampedArray(w * h * 4);
    const mask = new Uint8Array(w * h);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const isDefect = x >= 16 && x <= 23 && y >= 16 && y <= 23;
        rgba[i] = isDefect ? 250 : 30;
        rgba[i + 1] = isDefect ? 10 : 90;
        rgba[i + 2] = isDefect ? 10 : 210;
        rgba[i + 3] = 255;
        if (isDefect) mask[y * w + x] = 1;
      }
    }

    const res = inpaintTeleaRgba(rgba, w, h, mask, 5);
    expect(res.maskedPixels).toBe(64);
    // Center of erased hole should now match surrounding blue background (~30, 90, 210)
    const center = (20 * w + 20) * 4;
    expect(res.rgba[center]).toBeLessThan(60);
    expect(res.rgba[center + 1]).toBeGreaterThan(70);
    expect(res.rgba[center + 2]).toBeGreaterThan(180);
  });

  it('extracts structured receipt totals, dates, emails, and URLs locally', () => {
    const sample = `
      ACME COFFEE ROASTERS
      Date: 2026-04-12
      Receipt support@acmecoffee.example
      https://acmecoffee.example/receipts/42
      Subtotal $18.50
      Total $20.17
      Phone: 415-555-0199
    `;
    const entities = extractStructuredEntities(sample);
    expect(entities.emails).toContain('support@acmecoffee.example');
    expect(entities.urls).toContain('https://acmecoffee.example/receipts/42');
    expect(entities.dates).toContain('2026-04-12');
    expect(entities.amounts).toEqual(expect.arrayContaining(['$18.50', '$20.17']));
    expect(entities.phones).toContain('415-555-0199');
  });
});
