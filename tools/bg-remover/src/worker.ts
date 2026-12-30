import * as ort from 'onnxruntime-web';
import { MODEL_MANIFEST, RUNTIME_CHECKSUMS, computeSafeDimensions } from '@allmytools/core-shell/client';
import { loadVerifiedBinary, type VerifiedEngineRecord } from '@allmytools/storage-opfs';
import { exposeWorkerHandlers } from '@allmytools/worker-bridge';
import { cleanAlphaNoise, decontaminateForeground, guidedEdgeRefine } from './decontamination';

// Configure self-hosted ORT WASM binaries strictly from same-origin /ort/
ort.env.wasm.wasmPaths = '/ort/';
ort.env.wasm.numThreads =
  typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated
    ? Math.min(4, navigator.hardwareConcurrency || 2)
    : 1;
ort.env.wasm.simd = true;
ort.env.logLevel = 'error';

const ORT_RUNTIME = RUNTIME_CHECKSUMS['ort-wasm-simd-threaded.jsep'];
let ortRuntimeReady: Promise<void> | null = null;

/** ORT's jsep wasm (29.5 MB) exceeds the Workers 25 MiB asset limit, so it ships via R2 on production.
 *  Load it SHA-256 verified + OPFS cached and hand bytes to ORT so it never fetches /ort/*.jsep.wasm itself. */
function ensureOrtRuntime(): Promise<void> {
  if (!ortRuntimeReady) {
    ortRuntimeReady = loadVerifiedBinary({
      id: 'ort-wasm-jsep',
      fileName: ORT_RUNTIME.name,
      url: ORT_RUNTIME.url,
      cdnUrl: ORT_RUNTIME.cdnUrl,
      expectedSha256: ORT_RUNTIME.sha256,
      expectedSizeBytes: ORT_RUNTIME.sizeBytes,
    })
      .then(({ bytes }) => {
        ort.env.wasm.wasmBinary = bytes;
      })
      .catch((err) => {
        ortRuntimeReady = null;
        throw err;
      });
  }
  return ortRuntimeReady;
}

export type BgModelPreference = 'auto' | 'birefnet-lite-fp16' | 'ormbg-q8';
export type ResolvedModelId = 'birefnet-lite-fp16' | 'ormbg-q8';

interface CachedSession {
  modelId: ResolvedModelId;
  session: ort.InferenceSession;
  provider: 'webgpu' | 'wasm';
  verifiedEngine: VerifiedEngineRecord;
}

interface GpuCapability {
  supported: boolean;
  label: string;
}

let activeSession: CachedSession | null = null;
let forceWasmFallback = false;
let cachedGpuCap: GpuCapability | null = null;

/**
 * Probes for a REAL hardware WebGPU adapter (rejecting software fallback adapters
 * like SwiftShader / llvmpipe / CPU which are 10x slower than WASM SIMD).
 */
async function probeHardwareWebGpu(): Promise<GpuCapability> {
  if (forceWasmFallback) {
    return { supported: false, label: 'WASM SIMD' };
  }
  if (cachedGpuCap) return cachedGpuCap;

  if (typeof navigator === 'undefined' || !('gpu' in navigator)) {
    cachedGpuCap = { supported: false, label: 'WASM SIMD' };
    return cachedGpuCap;
  }

  try {
    const gpu = (
      navigator as Navigator & {
        gpu: {
          requestAdapter: (opts?: { powerPreference?: string }) => Promise<{
            isFallbackAdapter?: boolean;
            info?: { vendor?: string; architecture?: string; description?: string };
            requestDevice: () => Promise<{ lost: Promise<{ reason?: string }> }>;
          } | null>;
        };
      }
    ).gpu;

    const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T | null> =>
      Promise.race([p, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);

    const adapter = await withTimeout(gpu.requestAdapter({ powerPreference: 'high-performance' }), 2000);
    if (!adapter) {
      cachedGpuCap = { supported: false, label: 'WASM SIMD' };
      return cachedGpuCap;
    }

    const info = adapter.info || {};
    const combined = `${info.vendor || ''} ${info.architecture || ''} ${info.description || ''}`.toLowerCase();
    const isSoftware =
      Boolean(adapter.isFallbackAdapter) ||
      combined.includes('swiftshader') ||
      combined.includes('llvmpipe') ||
      combined.includes('software') ||
      combined.includes('microsoft basic render') ||
      combined.includes('subzero');

    if (isSoftware) {
      cachedGpuCap = { supported: false, label: 'WASM SIMD' };
      return cachedGpuCap;
    }

    // Listen to GPU device resets so we recover seamlessly to ORMBG WASM
    try {
      const device = await withTimeout(adapter.requestDevice(), 2000);
      if (!device) {
        cachedGpuCap = { supported: false, label: 'WASM SIMD' };
        return cachedGpuCap;
      }
      device.lost.then(() => {
        forceWasmFallback = true;
        cachedGpuCap = { supported: false, label: 'WASM SIMD (Recovered)' };
        activeSession = null;
      });
    } catch {
      cachedGpuCap = { supported: false, label: 'WASM SIMD' };
      return cachedGpuCap;
    }

    const vendor = info.vendor ? info.vendor.charAt(0).toUpperCase() + info.vendor.slice(1) : '';
    const label = vendor ? `WebGPU (${vendor})` : 'WebGPU';
    cachedGpuCap = { supported: true, label };
    return cachedGpuCap;
  } catch {
    cachedGpuCap = { supported: false, label: 'WASM SIMD' };
    return cachedGpuCap;
  }
}

async function resolveTargetModel(
  requested: BgModelPreference
): Promise<{ modelId: ResolvedModelId; provider: 'webgpu' | 'wasm'; gpuLabel: string; fallbackNote?: string }> {
  if (requested === 'ormbg-q8') {
    // ORMBG q8 uses MaxPool ceil_mode=1 not yet supported by ORT WebGPU EP -> route straight to WASM SIMD
    return { modelId: 'ormbg-q8', provider: 'wasm', gpuLabel: 'WASM SIMD' };
  }

  const gpu = await probeHardwareWebGpu();

  if (gpu.supported) {
    // Hardware WebGPU available -> run SOTA MIT BiRefNet Lite FP16 (2.2s, razor-sharp hair/fur/spokes!)
    return { modelId: 'birefnet-lite-fp16', provider: 'webgpu', gpuLabel: gpu.label };
  }

  // No hardware WebGPU -> BiRefNet 1024x1024 FP16 can exceed 32-bit WASM memory limits;
  // route cleanly to Apache-2.0 ORMBG q8 (42 MB) on WASM SIMD for guaranteed zero-OOM cutouts.
  return {
    modelId: 'ormbg-q8',
    provider: 'wasm',
    gpuLabel: 'WASM SIMD',
    fallbackNote:
      requested === 'birefnet-lite-fp16'
        ? 'Hardware WebGPU unavailable in this browser — automatically using ORMBG q8 on WASM SIMD.'
        : undefined,
  };
}

async function ensureSession(
  modelId: ResolvedModelId,
  provider: 'webgpu' | 'wasm',
  onProgress: (ev: { phase: string; percent: number; message: string; telemetry?: string }) => void
): Promise<CachedSession> {
  if (activeSession && activeSession.modelId === modelId && activeSession.provider === provider) {
    return activeSession;
  }

  if (activeSession) {
    try {
      await activeSession.session.release();
    } catch {
      // ignore
    }
    activeSession = null;
  }

  const entry = MODEL_MANIFEST[modelId] || MODEL_MANIFEST['ormbg-q8'];
  const friendlyName = modelId === 'birefnet-lite-fp16' ? 'BiRefNet Lite HD' : 'ORMBG Fast';

  onProgress({
    phase: 'model-load',
    percent: 8,
    message: `Checking local OPFS cache for ${friendlyName}…`,
  });

  const [{ bytes, sha256, source }] = await Promise.all([
    loadVerifiedBinary({
      id: entry.id,
      fileName: entry.fileName,
      url: entry.localUrl,
      cdnUrl: entry.r2Url,
      expectedSha256: entry.sha256,
      expectedSizeBytes: entry.sizeBytes,
      onProgress(loaded, total, stage) {
        if (stage === 'download') {
          const pct = total > 0 ? Math.min(54, 10 + Math.round((loaded / total) * 44)) : 30;
          const mb = (loaded / 1024 / 1024).toFixed(1);
          const totMb = total > 0 ? ` / ${(total / 1024 / 1024).toFixed(1)} MB` : ' MB';
          onProgress({
            phase: 'download',
            percent: pct,
            message: `Caching ${friendlyName} locally once (${mb}${totMb})…`,
          });
        } else if (stage === 'verify') {
          onProgress({
            phase: 'verify',
            percent: 58,
            message: `Verifying SHA-256 checksum of ${entry.fileName}…`,
          });
        }
      },
    }),
    ensureOrtRuntime(),
  ]);

  onProgress({
    phase: 'init-session',
    percent: 64,
    message: `Compiling ${friendlyName} (${provider === 'webgpu' ? 'WebGPU' : 'WASM SIMD'})…`,
    telemetry: `${provider === 'webgpu' ? 'WebGPU' : 'WASM SIMD'} · ${source === 'opfs-cache' ? 'OPFS Cached' : 'SHA-256 Verified'}`,
  });

  const session = await ort.InferenceSession.create(bytes, {
    executionProviders: provider === 'webgpu' ? ['webgpu'] : ['wasm'],
    graphOptimizationLevel: 'all',
    logSeverityLevel: 3,
  });

  const verifiedEngine: VerifiedEngineRecord = {
    id: entry.id,
    name: entry.fileName,
    url: entry.localUrl,
    sha256,
    sizeBytes: bytes.byteLength,
    source,
    verifiedAt: Date.now(),
  };

  activeSession = { modelId, session, provider, verifiedEngine };
  return activeSession;
}

function sigmoid(x: number): number {
  if (x > 16) return 1;
  if (x < -16) return 0;
  return 1 / (1 + Math.exp(-x));
}

export interface RemoveBgPayload {
  imageBytes: ArrayBuffer;
  mimeType: string;
  modelId: BgModelPreference;
  isSafari: boolean;
  edgeSnap?: boolean;
}

export interface RemoveBgResult {
  width: number;
  height: number;
  originalRgba: Uint8ClampedArray;
  decontaminatedRgba: Uint8ClampedArray;
  rawAlpha: Uint8ClampedArray;
  alpha: Uint8ClampedArray;
  provider: 'webgpu' | 'wasm';
  gpuLabel: string;
  modelId: ResolvedModelId;
  elapsedMs: number;
  safariScaled: boolean;
  fallbackNote?: string;
  verifiedEngine: VerifiedEngineRecord;
}

async function runInferencePass(
  modelId: ResolvedModelId,
  provider: 'webgpu' | 'wasm',
  nativeCanvas: OffscreenCanvas,
  nativeW: number,
  nativeH: number,
  onProgress: (ev: { phase: string; percent: number; message: string; telemetry?: string }) => void
): Promise<{ alpha: Uint8ClampedArray; session: CachedSession }> {
  const entry = MODEL_MANIFEST[modelId] || MODEL_MANIFEST['ormbg-q8'];
  const targetSide = entry.inputShape[2] || 1024;
  const cached = await ensureSession(modelId, provider, onProgress);

  // Direct high-quality resize to targetSide x targetSide matching official preprocessor_config.json
  // (avoids black-bar letterboxing which previously fooled models into erasing black hair & dark clothing!)
  const modelCanvas = new OffscreenCanvas(targetSide, targetSide);
  const modelCtx = modelCanvas.getContext('2d');
  if (!modelCtx) throw new Error('OffscreenCanvas 2D unavailable.');
  modelCtx.imageSmoothingEnabled = true;
  modelCtx.imageSmoothingQuality = 'high';
  modelCtx.drawImage(nativeCanvas, 0, 0, targetSide, targetSide);

  const modelImg = modelCtx.getImageData(0, 0, targetSide, targetSide).data;
  const plane = targetSide * targetSide;
  const inputData = new Float32Array(3 * plane);
  const [m0, m1, m2] = entry.normalization.mean;
  const [s0, s1, s2] = entry.normalization.std;
  const invS0 = 1 / (255 * s0);
  const invS1 = 1 / (255 * s1);
  const invS2 = 1 / (255 * s2);
  const shift0 = m0 / s0;
  const shift1 = m1 / s1;
  const shift2 = m2 / s2;

  for (let i = 0; i < plane; i++) {
    const p = i * 4;
    inputData[i] = modelImg[p] * invS0 - shift0;
    inputData[plane + i] = modelImg[p + 1] * invS1 - shift1;
    inputData[2 * plane + i] = modelImg[p + 2] * invS2 - shift2;
  }

  const friendlyName = modelId === 'birefnet-lite-fp16' ? 'BiRefNet Lite HD' : 'ORMBG Fast';
  onProgress({
    phase: 'infer',
    percent: 76,
    message: `Segmenting subject with ${friendlyName} (${provider === 'webgpu' ? 'WebGPU' : 'WASM SIMD'})…`,
    telemetry: `${provider === 'webgpu' ? 'WebGPU' : 'WASM SIMD'} · ${targetSide}×${targetSide}`,
  });

  const inputName = cached.session.inputNames[0];
  const inputTensor = new ort.Tensor('float32', inputData, [1, 3, targetSide, targetSide]);
  let results: ort.InferenceSession.OnnxValueMapType;
  try {
    results = await cached.session.run({ [inputName]: inputTensor });
  } finally {
    inputTensor.dispose();
  }

  const outputName = cached.session.outputNames[0];
  const outTensor = results[outputName];
  const rawOut = outTensor.data as Float32Array | Uint8Array;
  const applySig = entry.normalization.applySigmoid;

  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < plane; i += 32) {
    const v = Number(rawOut[i]);
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  const needsSigmoid = applySig || minV < -0.05 || maxV > 1.05;

  const maskCanvas = new OffscreenCanvas(targetSide, targetSide);
  const maskCtx = maskCanvas.getContext('2d')!;
  const maskImg = maskCtx.createImageData(targetSide, targetSide);

  for (let i = 0; i < plane; i++) {
    let val = Number(rawOut[i]);
    if (needsSigmoid) val = sigmoid(val);
    val = val < 0 ? 0 : val > 1 ? 1 : val;
    const byte = Math.round(val * 255);
    const p = i * 4;
    maskImg.data[p] = byte;
    maskImg.data[p + 1] = byte;
    maskImg.data[p + 2] = byte;
    maskImg.data[p + 3] = 255;
  }
  maskCtx.putImageData(maskImg, 0, 0);

  for (const tensor of Object.values(results)) {
    try {
      tensor.dispose();
    } catch {
      // ignore
    }
  }

  onProgress({
    phase: 'upsample',
    percent: 88,
    message: 'Upsampling alpha matte to full native resolution…',
  });

  const alphaCanvas = new OffscreenCanvas(nativeW, nativeH);
  const alphaCtx = alphaCanvas.getContext('2d')!;
  alphaCtx.imageSmoothingEnabled = true;
  alphaCtx.imageSmoothingQuality = 'high';
  alphaCtx.drawImage(maskCanvas, 0, 0, nativeW, nativeH);
  const upImg = alphaCtx.getImageData(0, 0, nativeW, nativeH).data;

  const rawAlpha = new Uint8ClampedArray(nativeW * nativeH);
  for (let i = 0; i < rawAlpha.length; i++) {
    rawAlpha[i] = upImg[i * 4];
  }

  return { alpha: cleanAlphaNoise(rawAlpha), session: cached };
}

exposeWorkerHandlers({
  async probeCapabilities() {
    const gpu = await probeHardwareWebGpu();
    return {
      webgpu: gpu.supported,
      gpuLabel: gpu.label,
      recommendedModel: gpu.supported ? ('birefnet-lite-fp16' as const) : ('ormbg-q8' as const),
    };
  },

  /**
   * Zero-network silent pre-warm: ONLY compiles the ONNX WebGPU/WASM session if
   * the model is ALREADY cached in local OPFS. Never triggers a network download.
   */
  async warmIfCached() {
    if (activeSession) {
      return { warmed: true, modelId: activeSession.modelId, verifiedEngine: activeSession.verifiedEngine };
    }
    try {
      if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return { warmed: false };
      const target = await resolveTargetModel('auto');
      const entry = MODEL_MANIFEST[target.modelId];
      if (!entry) return { warmed: false };

      const root = await navigator.storage.getDirectory();
      const dir = await root.getDirectoryHandle('amt-models', { create: false }).catch(() => null);
      if (!dir) return { warmed: false };
      const fh = await dir.getFileHandle(entry.fileName, { create: false }).catch(() => null);
      if (!fh) return { warmed: false };
      const file = await fh.getFile();
      if (file.size < 1_000_000) return { warmed: false };
      const rt = await dir.getFileHandle(ORT_RUNTIME.name, { create: false }).catch(() => null);
      if (!rt) return { warmed: false };

      const session = await ensureSession(target.modelId, target.provider, () => {});
      return { warmed: true, modelId: session.modelId, verifiedEngine: session.verifiedEngine };
    } catch {
      return { warmed: false };
    }
  },

  async removeBackground(payload: RemoveBgPayload, ctx): Promise<RemoveBgResult> {
    const t0 = performance.now();
    const { isSafari } = payload;

    ctx.report({
      phase: 'decode',
      percent: 4,
      message: 'Decoding full-resolution image with EXIF orientation…',
    });

    const blob = new Blob([payload.imageBytes], { type: payload.mimeType || 'image/jpeg' });
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    const safeDims = computeSafeDimensions(bitmap.width, bitmap.height, isSafari);
    const nativeW = safeDims.width;
    const nativeH = safeDims.height;

    const nativeCanvas = new OffscreenCanvas(nativeW, nativeH);
    const nativeCtx = nativeCanvas.getContext('2d');
    if (!nativeCtx) {
      bitmap.close();
      throw new Error('OffscreenCanvas 2D unavailable.');
    }
    nativeCtx.drawImage(bitmap, 0, 0, nativeW, nativeH);
    bitmap.close();
    const originalRgba = new Uint8ClampedArray(nativeCtx.getImageData(0, 0, nativeW, nativeH).data);

    let target = await resolveTargetModel(payload.modelId || 'auto');
    let rawAlpha: Uint8ClampedArray;
    let usedSession: CachedSession;

    try {
      const pass = await runInferencePass(target.modelId, target.provider, nativeCanvas, nativeW, nativeH, ctx.report);
      rawAlpha = pass.alpha;
      usedSession = pass.session;
    } catch (err) {
      // Seamless WebGPU -> ORMBG WASM recovery if GPU driver fails or runs out of VRAM
      if (target.provider === 'webgpu') {
        forceWasmFallback = true;
        cachedGpuCap = { supported: false, label: 'WASM SIMD (Fallback)' };
        if (activeSession) {
          try {
            await activeSession.session.release();
          } catch {
            // ignore
          }
          activeSession = null;
        }
        ctx.report({
          phase: 'fallback',
          percent: 62,
          message: 'WebGPU unavailable on this image — switching cleanly to ORMBG WASM SIMD…',
          telemetry: 'WASM SIMD · Fallback',
        });
        target = {
          modelId: 'ormbg-q8',
          provider: 'wasm',
          gpuLabel: 'WASM SIMD',
          fallbackNote: 'Switched automatically to ORMBG WASM SIMD after GPU execution fallback.',
        };
        const pass = await runInferencePass('ormbg-q8', 'wasm', nativeCanvas, nativeW, nativeH, ctx.report);
        rawAlpha = pass.alpha;
        usedSession = pass.session;
      } else {
        throw err;
      }
    }

    // Native-resolution Guided Edge Snap (He, Sun, Tang 2013)
    ctx.report({
      phase: 'refine',
      percent: 93,
      message: 'Snapping hair & fur edges to native resolution…',
    });
    const guidedAlpha = guidedEdgeRefine(originalRgba, rawAlpha, nativeW, nativeH);
    const activeAlpha = payload.edgeSnap === false ? rawAlpha : guidedAlpha;

    // Fast Multi-Level Foreground Color Decontamination (Germer et al. 2020) off-thread!
    ctx.report({
      phase: 'decontaminate',
      percent: 97,
      message: 'Unmixing background color spill along edges…',
    });
    const decontaminatedRgba = decontaminateForeground(originalRgba, activeAlpha, nativeW, nativeH, 1.0);

    const elapsedMs = Math.round(performance.now() - t0);
    const modelShort = usedSession.modelId === 'birefnet-lite-fp16' ? 'BiRefNet HD' : 'ORMBG q8';
    ctx.report({
      phase: 'done',
      percent: 100,
      message: `Complete in ${(elapsedMs / 1000).toFixed(2)}s`,
      telemetry: `${target.gpuLabel} · ${modelShort} · ${(elapsedMs / 1000).toFixed(2)}s`,
    });

    return {
      width: nativeW,
      height: nativeH,
      originalRgba,
      decontaminatedRgba,
      rawAlpha,
      alpha: new Uint8ClampedArray(activeAlpha),
      provider: usedSession.provider,
      gpuLabel: target.gpuLabel,
      modelId: usedSession.modelId,
      elapsedMs,
      safariScaled: safeDims.scaled,
      fallbackNote: target.fallbackNote,
      verifiedEngine: usedSession.verifiedEngine,
    };
  },

  async recomputeDecontamination(payload: {
    originalRgba: Uint8ClampedArray;
    alpha: Uint8ClampedArray;
    width: number;
    height: number;
  }) {
    const decontaminatedRgba = decontaminateForeground(
      payload.originalRgba,
      payload.alpha,
      payload.width,
      payload.height,
      1.0
    );
    return { decontaminatedRgba };
  },
});
