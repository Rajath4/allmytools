import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';

const ROOT = path.resolve(import.meta.dirname, '..');
const MODELS_DIR = path.join(ROOT, 'apps/web/public/models');
const MANIFEST_JSON = path.join(MODELS_DIR, 'manifest.json');
const MODEL_MANIFEST_TS = path.join(ROOT, 'packages/core-shell/src/model-manifest.ts');

const MODELS = [
  {
    id: 'birefnet-lite-fp16',
    fileName: 'birefnet-lite-fp16.onnx',
    // MIT-licensed BiRefNet_lite rebuilt specifically for WebGPU (<= 7 storage buffers, zero int64, FP16 weights + FP32 IO)
    sourceUrl: 'https://huggingface.co/wonfy/BiRefNet_lite-ONNX-webgpu/resolve/main/onnx/model_fp16.onnx',
    fallbackUrl: 'https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/main/onnx/model_fp16.onnx',
    quantization: 'FP16 (WebGPU HD)',
    license: 'MIT',
    inputShape: [1, 3, 1024, 1024],
    // Matches BiRefNet_lite preprocessor_config.json (ImageNet mean/std + logit sigmoid)
    normalization: { mean: [0.485, 0.456, 0.406], std: [0.229, 0.224, 0.225], applySigmoid: true },
  },
  {
    id: 'ormbg-q8',
    fileName: 'ormbg-q8.onnx',
    sourceUrl: 'https://huggingface.co/onnx-community/ormbg-ONNX/resolve/main/onnx/model_int8.onnx',
    fallbackUrl:
      'https://huggingface.co/onnx-community/ormbg-ONNX/resolve/33d7cc32d4a8c7a9f9e7654bfc775cf015ae61de/onnx/model_int8.onnx',
    quantization: 'INT8 (WASM Fast)',
    license: 'Apache-2.0',
    inputShape: [1, 3, 1024, 1024],
    // CRITICAL: Matches onnx-community/ormbg-ONNX preprocessor_config.json:
    // do_normalize: false, do_rescale: true (pixels scaled to [0, 1] with NO mean/std shift!)
    normalization: { mean: [0, 0, 0], std: [1, 1, 1], applySigmoid: false },
  },
];

fs.mkdirSync(MODELS_DIR, { recursive: true });

async function downloadFile(url, dest) {
  console.log(`[fetch-models] Downloading ${url} ...`);
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${res.status} downloading ${url}`);
  }
  const tmp = `${dest}.tmp`;
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tmp));
  fs.renameSync(tmp, dest);
}

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  const data = fs.readFileSync(filePath);
  hash.update(data);
  return { sha256: hash.digest('hex'), sizeBytes: data.byteLength };
}

const entries = {};

for (const model of MODELS) {
  const dest = path.join(MODELS_DIR, model.fileName);
  if (!fs.existsSync(dest) || fs.statSync(dest).size < 1_000_000) {
    try {
      await downloadFile(model.sourceUrl, dest);
    } catch (err) {
      console.warn(`[fetch-models] Primary URL failed (${err.message}), trying fallback...`);
      await downloadFile(model.fallbackUrl, dest);
    }
  } else {
    console.log(`[fetch-models] Reusing existing ${model.fileName}`);
  }

  const { sha256, sizeBytes } = sha256File(dest);
  if (sizeBytes < 1_000_000) {
    throw new Error(`Downloaded model ${model.fileName} is unexpectedly small (${sizeBytes} bytes)`);
  }

  entries[model.id] = {
    id: model.id,
    fileName: model.fileName,
    localUrl: `/models/${model.fileName}`,
    r2Url: `https://models.allmytools.app/models/${model.fileName}`,
    sha256,
    sizeBytes,
    quantization: model.quantization,
    license: model.license,
    inputShape: model.inputShape,
    normalization: model.normalization,
  };
  console.log(`[fetch-models] Verified ${model.id}: ${(sizeBytes / 1024 / 1024).toFixed(2)} MB | sha256=${sha256}`);
}

fs.writeFileSync(MANIFEST_JSON, JSON.stringify({ updatedAt: new Date().toISOString(), models: entries }, null, 2));

const ts = `export interface ModelManifestEntry {
  id: string;
  fileName: string;
  localUrl: string;
  r2Url: string;
  sha256: string;
  sizeBytes: number;
  quantization: string;
  license: string;
  inputShape: [number, number, number, number];
  normalization: {
    mean: [number, number, number];
    std: [number, number, number];
    applySigmoid: boolean;
  };
}

/**
 * Updated automatically by scripts/fetch-models.mjs and scripts/sync-r2-models.mjs
 * with the exact verified SHA-256 digest and byte size of each ONNX artifact.
 */
export const MODEL_MANIFEST: Record<string, ModelManifestEntry> = ${JSON.stringify(entries, null, 2)};
`;

fs.writeFileSync(MODEL_MANIFEST_TS, ts);
console.log('[fetch-models] Wrote manifest.json and packages/core-shell/src/model-manifest.ts');
