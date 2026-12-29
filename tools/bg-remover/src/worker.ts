import * as ort from 'onnxruntime-web';
import { MODEL_MANIFEST, computeSafeDimensions } from '@allmytools/core-shell';
import { loadVerifiedBinary } from '@allmytools/storage-opfs';
import { exposeWorkerHandlers } from '@allmytools/worker-bridge';

// Configure self-hosted ORT WASM binaries strictly from same-origin /ort/
ort.env.wasm.wasmPaths = '/ort/';
ort.env.wasm.numThreads =
  typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated
    ? Math.min(4, navigator.hardwareConcurrency || 2)
    : 1;
ort.env.wasm.simd = true;

interface CachedSession {
  modelId: string;
  session: ort.InferenceSession;
  provider: 'webgpu' | 'wasm';
}

let activeSession: CachedSession | null = null;
let forceWasmFallback = false;

async function ensureSession(
  modelId: 'ormbg-q8' | 'birefnet-lite-fp16',
  onProgress: (ev: { phase: string; percent: number; message: string; telemetry?: string }) => void
): Promise<CachedSession> {
  if (activeSession && activeSession.modelId === modelId) {
    return activeSession;
  }

  // Release previous session before loading another to protect VRAM
  if (activeSession) {
    try {
      await activeSession.session.release();
    } catch {
      // ignore
    }
    activeSession = null;
  }

  const entry = MODEL_MANIFEST[modelId] || MODEL_MANIFEST['ormbg-q8'];
  onProgress({
    phase: 'model-load',
    percent: 10,
    message: `Checking local OPFS cache for ${entry.id}…`,
  });

  const { bytes, source } = await loadVerifiedBinary({
    id: entry.id,
    fileName: entry.fileName,
    url: entry.localUrl,
    fallbackUrl: entry.r2Url,
    expectedSha256: entry.sha256,
    expectedSizeBytes: entry.sizeBytes,
    onProgress(loaded, total, stage) {
      if (stage === 'download') {
        const pct = total > 0 ? Math.min(55, 10 + Math.round((loaded / total) * 45)) : 30;
        const mb = (loaded / 1024 / 1024).toFixed(1);
        const totMb = total > 0 ? ` / ${(total / 1024 / 1024).toFixed(1)} MB` : ' MB';
        onProgress({
          phase: 'download',
          percent: pct,
          message: `Downloading ${entry.fileName} once (${mb}${totMb})…`,
        });
      } else if (stage === 'verify') {
        onProgress({
          phase: 'verify',
          percent: 60,
          message: `Verifying SHA-256 integrity of ${entry.fileName}…`,
        });
      }
    },
  });

  // ORMBG q8 uses MaxPool ceil_mode=1 which onnxruntime-web@1.31.1 WebGPU EP does not yet implement;
  // route ORMBG directly to fast WASM SIMD for zero-error inference, and keep WebGPU primary for BiRefNet 2K.
  const modelSupportsWebGpu = modelId !== 'ormbg-q8';
  const hasWebGpu = !forceWasmFallback && modelSupportsWebGpu && typeof navigator !== 'undefined' && 'gpu' in navigator;
  let provider: 'webgpu' | 'wasm' = hasWebGpu ? 'webgpu' : 'wasm';

  // Listen to WebGPU device loss to fall back seamlessly to WASM SIMD
  if (hasWebGpu) {
    try {
      const adapter = await (navigator as Navigator & { gpu: { requestAdapter: () => Promise<{ requestDevice: () => Promise<{ lost: Promise<{ reason?: string }> }> } | null> } }).gpu.requestAdapter();
      if (!adapter) {
        provider = 'wasm';
      } else {
        const probeDevice = await adapter.requestDevice();
        probeDevice.lost.then(() => {
          forceWasmFallback = true;
          activeSession = null;
        });
      }
    } catch {
      provider = 'wasm';
    }
  }

  onProgress({
    phase: 'init-session',
    percent: 68,
    message: `Initializing ${entry.id} (${provider === 'webgpu' ? 'WebGPU' : 'WASM SIMD'})…`,
    telemetry: `${provider.toUpperCase()} · ${source === 'opfs-cache' ? 'OPFS Cached' : 'Verified'}`,
  });

  let session: ort.InferenceSession;
  try {
    session = await ort.InferenceSession.create(bytes, {
      executionProviders: provider === 'webgpu' ? ['webgpu', 'wasm'] : ['wasm'],
      graphOptimizationLevel: 'all',
    });
  } catch {
    provider = 'wasm';
    forceWasmFallback = true;
    session = await ort.InferenceSession.create(bytes, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
    });
  }

  activeSession = { modelId, session, provider };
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
  modelId: 'ormbg-q8' | 'birefnet-lite-fp16';
  isSafari: boolean;
}

export interface RemoveBgResult {
  width: number;
  height: number;
  originalRgba: Uint8ClampedArray;
  alpha: Uint8ClampedArray;
  provider: 'webgpu' | 'wasm';
  modelId: string;
  elapsedMs: number;
  safariScaled: boolean;
}

exposeWorkerHandlers({
  async removeBackground(payload: RemoveBgPayload, ctx): Promise<RemoveBgResult> {
    const t0 = performance.now();
    const { modelId, isSafari } = payload;
    const entry = MODEL_MANIFEST[modelId] || MODEL_MANIFEST['ormbg-q8'];
    const targetSide = entry.inputShape[2] || 1024;

    const cached = await ensureSession(modelId, ctx.report);

    ctx.report({
      phase: 'decode',
      percent: 74,
      message: 'Decoding image with EXIF upright orientation…',
    });

    const blob = new Blob([payload.imageBytes], { type: payload.mimeType || 'image/jpeg' });
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    const safeDims = computeSafeDimensions(bitmap.width, bitmap.height, isSafari);
    const nativeW = safeDims.width;
    const nativeH = safeDims.height;

    // Extract native-resolution RGBA pixels
    const nativeCanvas = new OffscreenCanvas(nativeW, nativeH);
    const nativeCtx = nativeCanvas.getContext('2d');
    if (!nativeCtx) {
      bitmap.close();
      throw new Error('OffscreenCanvas 2D unavailable.');
    }
    nativeCtx.drawImage(bitmap, 0, 0, nativeW, nativeH);
    bitmap.close();
    const originalRgba = nativeCtx.getImageData(0, 0, nativeW, nativeH).data;

    // Aspect-ratio-safe letterboxing onto targetSide x targetSide
    const fitScale = Math.min(targetSide / nativeW, targetSide / nativeH);
    const fitW = Math.max(1, Math.round(nativeW * fitScale));
    const fitH = Math.max(1, Math.round(nativeH * fitScale));
    const padX = Math.floor((targetSide - fitW) / 2);
    const padY = Math.floor((targetSide - fitH) / 2);

    const modelCanvas = new OffscreenCanvas(targetSide, targetSide);
    const modelCtx = modelCanvas.getContext('2d');
    if (!modelCtx) throw new Error('OffscreenCanvas 2D unavailable for letterbox.');
    modelCtx.fillStyle = '#000000';
    modelCtx.fillRect(0, 0, targetSide, targetSide);
    modelCtx.imageSmoothingEnabled = true;
    modelCtx.imageSmoothingQuality = 'high';
    modelCtx.drawImage(nativeCanvas, padX, padY, fitW, fitH);

    const modelImg = modelCtx.getImageData(0, 0, targetSide, targetSide).data;
    const plane = targetSide * targetSide;
    const inputData = new Float32Array(3 * plane);
    const [m0, m1, m2] = entry.normalization.mean;
    const [s0, s1, s2] = entry.normalization.std;

    for (let i = 0; i < plane; i++) {
      const p = i * 4;
      inputData[i] = (modelImg[p] / 255 - m0) / s0;
      inputData[plane + i] = (modelImg[p + 1] / 255 - m1) / s1;
      inputData[2 * plane + i] = (modelImg[p + 2] / 255 - m2) / s2;
    }

    ctx.report({
      phase: 'infer',
      percent: 82,
      message: `Running ${entry.id} inference on ${cached.provider === 'webgpu' ? 'WebGPU' : 'WASM SIMD'}…`,
      telemetry: `${cached.provider.toUpperCase()} · ${targetSide}×${targetSide}`,
    });

    const inputName = cached.session.inputNames[0];
    let activeProvider = cached.provider;
    let results: ort.InferenceSession.OnnxValueMapType | null = null;

    const runWithSession = async (sess: ort.InferenceSession) => {
      const inputTensor = new ort.Tensor('float32', inputData, [1, 3, targetSide, targetSide]);
      try {
        return await sess.run({ [sess.inputNames[0] || inputName]: inputTensor });
      } finally {
        inputTensor.dispose();
      }
    };

    try {
      results = await runWithSession(cached.session);
    } catch (runErr) {
      // Automatic seamless fallback to WASM SIMD if WebGPU kernel fails
      // (e.g. ORMBG MaxPool ceil_mode not yet supported on WebGPU EP or device lost)
      if (activeProvider === 'webgpu') {
        ctx.report({
          phase: 'fallback',
          percent: 78,
          message: `Switching ${entry.id} seamlessly to WASM SIMD fallback…`,
          telemetry: 'WASM SIMD · Fallback',
        });
        try {
          await cached.session.release();
        } catch {
          // ignore
        }
        forceWasmFallback = true;
        activeSession = null;
        const wasmCached = await ensureSession(modelId, ctx.report);
        activeProvider = wasmCached.provider;
        results = await runWithSession(wasmCached.session);
        // Update outputName lookup below via wasmCached
        cached.session = wasmCached.session;
        cached.provider = wasmCached.provider;
      } else {
        throw runErr;
      }
    }

    ctx.report({
      phase: 'upsample',
      percent: 94,
      message: 'Upsampling alpha matte to native resolution…',
    });

    const outputName = cached.session.outputNames[0];
    const outTensor = results[outputName];
    const rawOut = outTensor.data as Float32Array | Uint8Array;
    const applySig = entry.normalization.applySigmoid;

    // Detect if output already lives in [0, 1] or logits outside [0, 1]
    let minV = Infinity;
    let maxV = -Infinity;
    for (let i = 0; i < plane; i += 64) {
      const v = Number(rawOut[i]);
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const needsSigmoid = applySig || minV < -0.05 || maxV > 1.05;
    const normalizeRange = !needsSigmoid && maxV > minV + 0.01 && maxV > 1.05 ? 255 : 1;

    // Paint predicted mask onto targetSide canvas, then un-letterbox & upsample smoothly to nativeW x nativeH
    const maskCanvas = new OffscreenCanvas(targetSide, targetSide);
    const maskCtx = maskCanvas.getContext('2d')!;
    const maskImg = maskCtx.createImageData(targetSide, targetSide);

    for (let i = 0; i < plane; i++) {
      let val = Number(rawOut[i]);
      if (needsSigmoid) val = sigmoid(val);
      else if (normalizeRange === 1 && maxV > minV + 0.01) {
        val = Math.max(0, Math.min(1, val));
      } else {
        val = Math.max(0, Math.min(1, val / 255));
      }
      const byte = Math.round(val * 255);
      const p = i * 4;
      maskImg.data[p] = byte;
      maskImg.data[p + 1] = byte;
      maskImg.data[p + 2] = byte;
      maskImg.data[p + 3] = 255;
    }
    maskCtx.putImageData(maskImg, 0, 0);

    // Deterministic tensor disposal to avoid VRAM spikes on 20-image batches
    for (const tensor of Object.values(results)) {
      try {
        tensor.dispose();
      } catch {
        // ignore
      }
    }

    const alphaCanvas = new OffscreenCanvas(nativeW, nativeH);
    const alphaCtx = alphaCanvas.getContext('2d')!;
    alphaCtx.imageSmoothingEnabled = true;
    alphaCtx.imageSmoothingQuality = 'high';
    alphaCtx.drawImage(maskCanvas, padX, padY, fitW, fitH, 0, 0, nativeW, nativeH);
    const upImg = alphaCtx.getImageData(0, 0, nativeW, nativeH).data;

    const alpha = new Uint8ClampedArray(nativeW * nativeH);
    for (let i = 0; i < alpha.length; i++) {
      alpha[i] = upImg[i * 4];
    }

    const elapsedMs = Math.round(performance.now() - t0);
    ctx.report({
      phase: 'done',
      percent: 100,
      message: `Complete in ${(elapsedMs / 1000).toFixed(2)}s`,
      telemetry: `${cached.provider.toUpperCase()} · ${(elapsedMs / 1000).toFixed(2)}s`,
    });

    return {
      width: nativeW,
      height: nativeH,
      originalRgba: new Uint8ClampedArray(originalRgba),
      alpha,
      provider: cached.provider,
      modelId: cached.modelId,
      elapsedMs,
      safariScaled: safeDims.scaled,
    };
  },
});
