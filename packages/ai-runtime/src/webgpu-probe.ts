/**
 * Shared local AI hardware capability probe for ONNX Runtime Web & WebGPU studios.
 * Rejects slow software WebGPU adapters (SwiftShader, llvmpipe, Basic Render Driver)
 * and enforces Gotcha #2: single-threaded WASM when !crossOriginIsolated.
 */

export interface ComputeHardwareProfile {
  hasHardwareWebGpu: boolean;
  supportsFp16: boolean;
  adapterDescription: string;
  maxBufferSize: number;
  maxStorageBufferBindingSize: number;
  crossOriginIsolated: boolean;
  recommendedWasmThreads: number;
  recommendedTileSize: number;
}

const SOFTWARE_ADAPTER_RE = /(swiftshader|llvmpipe|softpipe|microsoft basic render|lavapipe|warp|cpu)/i;

let cachedProbe: Promise<ComputeHardwareProfile> | null = null;

function defaultWasmThreads(coi: boolean): number {
  if (!coi) return 1;
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 2 : 2;
  return Math.max(1, Math.min(4, cores));
}

export async function probeComputeHardware(forceRefresh = false): Promise<ComputeHardwareProfile> {
  if (cachedProbe && !forceRefresh) return cachedProbe;
  cachedProbe = (async (): Promise<ComputeHardwareProfile> => {
    const coi = typeof globalThis !== 'undefined' && Boolean((globalThis as { crossOriginIsolated?: boolean }).crossOriginIsolated);
    const recommendedWasmThreads = defaultWasmThreads(coi);
    const fallback: ComputeHardwareProfile = {
      hasHardwareWebGpu: false,
      supportsFp16: false,
      adapterDescription: 'WASM SIMD CPU',
      maxBufferSize: 0,
      maxStorageBufferBindingSize: 0,
      crossOriginIsolated: coi,
      recommendedWasmThreads,
      recommendedTileSize: 256,
    };

    try {
      const gpu = typeof navigator !== 'undefined' ? (navigator as unknown as { gpu?: { requestAdapter: (opts?: Record<string, unknown>) => Promise<unknown> } }).gpu : undefined;
      if (!gpu || typeof gpu.requestAdapter !== 'function') return fallback;

      const adapter = (await gpu.requestAdapter({ powerPreference: 'high-performance' })) as {
        info?: { vendor?: string; architecture?: string; device?: string; description?: string };
        features?: Set<string>;
        limits?: { maxBufferSize?: number; maxStorageBufferBindingSize?: number };
        isFallbackAdapter?: boolean;
      } | null;

      if (!adapter || adapter.isFallbackAdapter) return fallback;

      const info = adapter.info || {};
      const desc = [info.vendor, info.architecture, info.device, info.description].filter(Boolean).join(' ').trim();
      if (desc && SOFTWARE_ADAPTER_RE.test(desc)) {
        return { ...fallback, adapterDescription: `Skipped software adapter (${desc})` };
      }

      const maxBufferSize = Number(adapter.limits?.maxBufferSize || 256 * 1024 * 1024);
      const maxStorageBufferBindingSize = Number(adapter.limits?.maxStorageBufferBindingSize || 128 * 1024 * 1024);
      const supportsFp16 = Boolean(adapter.features?.has('shader-f16'));
      const recommendedTileSize = maxBufferSize >= 512 * 1024 * 1024 ? 512 : 256;

      return {
        hasHardwareWebGpu: true,
        supportsFp16,
        adapterDescription: desc || 'Hardware WebGPU',
        maxBufferSize,
        maxStorageBufferBindingSize,
        crossOriginIsolated: coi,
        recommendedWasmThreads,
        recommendedTileSize,
      };
    } catch {
      return fallback;
    }
  })();
  return cachedProbe;
}

/**
 * Synchronous lightweight readiness guess for instant SSR-matched telemetry pills
 * (zero "Detecting..." flicker before worker spins up).
 */
export function getSyncComputeLabel(): string {
  if (typeof navigator === 'undefined') return 'Local · Ready';
  return 'gpu' in navigator ? 'Local · WebGPU Ready' : 'Local · WASM SIMD';
}
