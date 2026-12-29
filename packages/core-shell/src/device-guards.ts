import type { ToolManifest } from './manifest';

/** Safari hard-fails canvases exceeding 16,777,216 pixels (4096 x 4096). */
export const SAFARI_MAX_CANVAS_PIXELS = 16_777_216;
export const SAFARI_MAX_CANVAS_SIDE = 4096;

export interface DeviceProfile {
  isMobile: boolean;
  isSafari: boolean;
  isIOS: boolean;
  deviceMemoryGB: number | null;
  hardwareConcurrency: number;
  supportsWebGPU: boolean;
  crossOriginIsolated: boolean;
  maxImagePixels: number;
}

export function detectDeviceProfile(): DeviceProfile {
  if (typeof navigator === 'undefined') {
    return {
      isMobile: false,
      isSafari: false,
      isIOS: false,
      deviceMemoryGB: null,
      hardwareConcurrency: 4,
      supportsWebGPU: false,
      crossOriginIsolated: false,
      maxImagePixels: 64_000_000,
    };
  }

  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
  const isSafari = /^((?!chrome|android|crios|fxios|edgios).)*safari/i.test(ua) || isIOS;
  const isMobile =
    isIOS ||
    /Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    (typeof window !== 'undefined' && window.innerWidth < 768);

  const navAny = navigator as Navigator & { deviceMemory?: number; gpu?: unknown };
  const deviceMemoryGB = typeof navAny.deviceMemory === 'number' ? navAny.deviceMemory : null;
  const supportsWebGPU = Boolean(navAny.gpu);
  const coi = typeof crossOriginIsolated !== 'undefined' ? crossOriginIsolated : false;

  return {
    isMobile,
    isSafari,
    isIOS,
    deviceMemoryGB,
    hardwareConcurrency: navigator.hardwareConcurrency || 4,
    supportsWebGPU,
    crossOriginIsolated: coi,
    maxImagePixels: isSafari ? SAFARI_MAX_CANVAS_PIXELS : 64_000_000,
  };
}

export function getAdaptiveMaxFileSizeMB(manifest: Pick<ToolManifest, 'maxFileSizeMB' | 'mobileMaxFileSizeMB'>): number {
  const profile = detectDeviceProfile();
  if (profile.isMobile || (profile.deviceMemoryGB !== null && profile.deviceMemoryGB <= 4)) {
    return manifest.mobileMaxFileSizeMB;
  }
  return manifest.maxFileSizeMB;
}

export function getAdaptiveMaxBatchCount(desktopCap: number, mobileCap = Math.min(20, desktopCap)): number {
  const profile = detectDeviceProfile();
  if (profile.isMobile || (profile.deviceMemoryGB !== null && profile.deviceMemoryGB <= 4)) {
    return mobileCap;
  }
  return desktopCap;
}

export function computeSafeDimensions(
  width: number,
  height: number,
  isSafari: boolean
): { width: number; height: number; scaled: boolean } {
  if (!isSafari) {
    return { width, height, scaled: false };
  }
  const pixels = width * height;
  if (pixels <= SAFARI_MAX_CANVAS_PIXELS && width <= SAFARI_MAX_CANVAS_SIDE && height <= SAFARI_MAX_CANVAS_SIDE) {
    return { width, height, scaled: false };
  }
  const pixelRatio = Math.sqrt((SAFARI_MAX_CANVAS_PIXELS * 0.96) / pixels);
  const sideRatio = SAFARI_MAX_CANVAS_SIDE / Math.max(width, height);
  const scale = Math.min(pixelRatio, sideRatio);
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
    scaled: true,
  };
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb >= 100 ? Math.round(kb) : kb.toFixed(decimals)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(decimals)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}
