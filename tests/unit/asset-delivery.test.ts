import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODEL_MANIFEST, RUNTIME_CHECKSUMS } from '@allmytools/core-shell/client';
import { orderAssetCandidates, prefersCdn } from '@allmytools/storage-opfs';

const WORKERS_ASSET_LIMIT_BYTES = 25 * 1024 * 1024;
const CDN_ORIGIN = 'https://models.allmytools.app/';
const ROOT = path.resolve(import.meta.dirname, '../..');
const SYNC_WORKFLOW_PATH = path.join(ROOT, '.github/workflows/sync-r2-models.yml');

describe('Asset delivery ordering and >25 MiB R2 guards', () => {
  it('prefers CDN on deployed hosts and local origin elsewhere', () => {
    expect(prefersCdn('allmytools.app')).toBe(true);
    expect(prefersCdn('www.allmytools.app')).toBe(true);
    expect(prefersCdn('allmytools-app.ykrajath4.workers.dev')).toBe(true);

    expect(prefersCdn('127.0.0.1')).toBe(false);
    expect(prefersCdn('localhost')).toBe(false);
    expect(prefersCdn('example.com')).toBe(false);
  });

  it('orders CDN vs local asset candidates by host', () => {
    const localUrl = '/models/a.onnx';
    const cdnUrl = 'https://models.allmytools.app/models/a.onnx';

    expect(orderAssetCandidates(localUrl, cdnUrl, 'allmytools.app')).toEqual([cdnUrl, localUrl]);
    expect(orderAssetCandidates(localUrl, cdnUrl, '127.0.0.1')).toEqual([localUrl, cdnUrl]);
    expect(orderAssetCandidates(localUrl, undefined, 'allmytools.app')).toEqual([localUrl]);
  });

  it('ensures every >25 MiB model and runtime asset has an R2 CDN URL and upload entry', () => {
    const workflowText = fs.readFileSync(SYNC_WORKFLOW_PATH, 'utf8');

    const largeAssets: Array<{ id: string; sizeBytes: number; cdnUrl?: string }> = [
      ...Object.values(MODEL_MANIFEST).map((m) => ({
        id: m.id,
        sizeBytes: m.sizeBytes,
        cdnUrl: m.r2Url,
      })),
      ...Object.values(RUNTIME_CHECKSUMS).map((r) => ({
        id: r.name,
        sizeBytes: r.sizeBytes,
        cdnUrl: r.cdnUrl,
      })),
    ].filter((asset) => asset.sizeBytes > WORKERS_ASSET_LIMIT_BYTES);

    expect(largeAssets.length).toBeGreaterThan(0);

    for (const asset of largeAssets) {
      expect(asset.cdnUrl, `${asset.id} is >25 MiB and must define a CDN URL`).toBeDefined();
      expect(
        asset.cdnUrl!.startsWith(CDN_ORIGIN),
        `${asset.id} CDN URL must start with ${CDN_ORIGIN}`,
      ).toBe(true);

      const key = new URL(asset.cdnUrl!).pathname.replace(/^\/+/, '');
      expect(
        workflowText,
        `sync-r2-models.yml must upload allmytools-models/${key}`,
      ).toContain(`allmytools-models/${key}`);
    }
  });
});
