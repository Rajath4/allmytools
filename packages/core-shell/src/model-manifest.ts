export interface ModelManifestEntry {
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
export const MODEL_MANIFEST: Record<string, ModelManifestEntry> = {
  "birefnet-lite-fp16": {
    "id": "birefnet-lite-fp16",
    "fileName": "birefnet-lite-fp16.onnx",
    "localUrl": "/models/birefnet-lite-fp16.onnx",
    "r2Url": "https://models.allmytools.app/models/birefnet-lite-fp16.onnx",
    "sha256": "2290313b335cfdb867eefac47b46aa2b225793fc3deb4da8dbc86e71e9cff2d7",
    "sizeBytes": 123210389,
    "quantization": "FP16 (WebGPU HD)",
    "license": "MIT",
    "inputShape": [
      1,
      3,
      1024,
      1024
    ],
    "normalization": {
      "mean": [
        0.485,
        0.456,
        0.406
      ],
      "std": [
        0.229,
        0.224,
        0.225
      ],
      "applySigmoid": true
    }
  },
  "ormbg-q8": {
    "id": "ormbg-q8",
    "fileName": "ormbg-q8.onnx",
    "localUrl": "/models/ormbg-q8.onnx",
    "r2Url": "https://models.allmytools.app/models/ormbg-q8.onnx",
    "sha256": "905f6c0d4e10d64e9ee54216ab2ae0f6ee01f5ee017dadedaba120c4eb854714",
    "sizeBytes": 44315136,
    "quantization": "INT8 (WASM Fast)",
    "license": "Apache-2.0",
    "inputShape": [
      1,
      3,
      1024,
      1024
    ],
    "normalization": {
      "mean": [
        0,
        0,
        0
      ],
      "std": [
        1,
        1,
        1
      ],
      "applySigmoid": false
    }
  }
};
