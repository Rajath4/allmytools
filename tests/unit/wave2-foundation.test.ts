import { describe, expect, it } from 'vitest';
import {
  PRESET_DEFINITIONS,
  TOOL_REGISTRY,
  getActiveCategoryHubs,
  getHubForCategory,
} from '@allmytools/core-shell';
import {
  ACTIVE_HUB_LITE_LIST,
  PRESET_LITE_LIST,
  TOOL_LITE_LIST,
} from '@allmytools/core-shell/client';
import {
  TiledRgbaAccumulator,
  computeOverlapTiles,
  probeComputeHardware,
} from '@allmytools/ai-runtime';
import { evictCachedModel, isFolderAccessSupported } from '@allmytools/storage-opfs';

describe('Wave 2.0 Multi-Vertical Foundation & Shared AI Runtime', () => {
  it('keeps generated client-lite metadata in exact 1:1 parity with TOOL_REGISTRY and PRESET_DEFINITIONS', () => {
    expect(TOOL_LITE_LIST.map((t) => t.id)).toEqual(TOOL_REGISTRY.map((t) => t.id));
    expect(PRESET_LITE_LIST.map((p) => p.slug)).toEqual(PRESET_DEFINITIONS.map((p) => p.slug));
    expect(ACTIVE_HUB_LITE_LIST.map((h) => h.id)).toEqual(getActiveCategoryHubs().map((h) => h.id));
  });

  it('resolves category hubs dynamically with safe fallbacks for future Phase 2 verticals', () => {
    expect(getHubForCategory('image').slug).toBe('image-tools');
    expect(getHubForCategory('pdf').slug).toBe('pdf-tools');
    // Unpopulated future hubs safely fall back to pdf-tools until populated
    expect(getHubForCategory('video').slug).toBeTruthy();
  });

  it('computes overlap tiles covering 100% of image dimensions and blends constant color seamlessly at 2x scale', () => {
    const srcW = 400;
    const srcH = 300;
    const scale = 2;
    const tiles = computeOverlapTiles(srcW, srcH, 256, 24);
    expect(tiles.length).toBeGreaterThanOrEqual(4);

    const acc = new TiledRgbaAccumulator(srcW, srcH, scale);
    for (const tile of tiles) {
      const outW = tile.srcW * scale;
      const outH = tile.srcH * scale;
      const rgba = new Uint8ClampedArray(outW * outH * 4);
      for (let i = 0; i < rgba.length; i += 4) {
        rgba[i] = 180;
        rgba[i + 1] = 90;
        rgba[i + 2] = 45;
        rgba[i + 3] = 255;
      }
      acc.addTile(tile, rgba);
    }

    const out = acc.finalize();
    expect(out.length).toBe(srcW * scale * srcH * scale * 4);
    let mismatches = 0;
    for (let i = 0; i < out.length; i += 4) {
      if (out[i] !== 180 || out[i + 1] !== 90 || out[i + 2] !== 45 || out[i + 3] !== 255) {
        mismatches++;
      }
    }
    expect(mismatches).toBe(0);
  });

  it('probes compute hardware safely in Node/CPU environments and enforces single-threaded WASM without COI', async () => {
    const profile = await probeComputeHardware(true);
    expect(profile.hasHardwareWebGpu).toBe(false);
    expect(profile.crossOriginIsolated).toBe(false);
    expect(profile.recommendedWasmThreads).toBe(1);
    expect(profile.recommendedTileSize).toBeGreaterThanOrEqual(256);
  });

  it('exports OPFS eviction and progressive folder batch guards cleanly', async () => {
    expect(typeof isFolderAccessSupported()).toBe('boolean');
    expect(await evictCachedModel('nonexistent.onnx')).toBe(false);
  });
});
