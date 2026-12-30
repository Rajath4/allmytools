import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, detectDeviceProfile, getAdaptiveMaxFileSizeMB, getAdaptiveMaxBatchCount, getToolLiteById } from '@allmytools/core-shell/client';
import { readAndPurgeHandoff, recordVerifiedEngine } from '@allmytools/storage-opfs';
import { WorkerRpcClient } from '@allmytools/worker-bridge';
import {
  Dropzone,
  SplitSlider,
  CollapsibleSection,
  StudioHeader,
  TelemetryPill,
  AlertBanner,
  ExportNotice,
  WindowDropOverlay,
  ProgressBanner,
  ChainBar,
  triggerBlobDownload,
  stripExt,
  getEarlyDroppedFiles,
  IconDownload,
  IconRotate,
  IconUndo,
  IconRedo,
} from '@allmytools/ui-primitives';
import {
  blendDecontaminatedRgba,
  generateOutlineMask,
  guidedEdgeRefine,
  refineAlphaMatte,
} from './decontamination';

const bgRemoverLite = getToolLiteById('bg-remover')!;
import { CROP_PRESETS, detectSubjectBounds, computePresetPlacement, type CropPresetId } from './preset-crop';
import { BrushCanvas, type BrushMode } from './BrushCanvas';
import type { BgModelPreference, RemoveBgResult, ResolvedModelId } from './worker';

export interface BgRemoverStudioProps {
  initialConfig?: Record<string, unknown>;
  captions?: {
    dropImages: string;
    imageFormats: string;
    selectImages: string;
    trySample: string;
    samplePortrait: string;
    sampleProduct: string;
    samplePet: string;
    trySamplePortrait: string;
    trySampleProduct: string;
    trySamplePet: string;
    realLocalOutput: string;
    portrait: string;
    product: string;
    original: string;
    cutout: string;
    preview: string;
    bgLabel: string;
    checkerboard: string;
    pureWhite: string;
    carbonDark: string;
    studioGray: string;
    birefnetReady: string;
    ormbgReady: string;
    localEngine: string;
  };
}

interface ProcessedItem {
  id: string;
  file: File;
  originalUrl: string;
  width: number;
  height: number;
  originalRgba: Uint8ClampedArray;
  decontaminatedRgba: Uint8ClampedArray;
  rawAlpha: Uint8ClampedArray;
  guidedAlpha: Uint8ClampedArray;
  alpha: Uint8ClampedArray;
  history: Uint8ClampedArray[];
  historyIdx: number;
  provider: 'webgpu' | 'wasm';
  gpuLabel: string;
  modelId: ResolvedModelId;
  elapsedMs: number;
  safariScaled: boolean;
  fallbackNote?: string;
}

type BgTab = 'transparent' | 'color' | 'gradient' | 'blur' | 'custom';
type ShadowPreset = 'none' | 'soft' | 'elevated' | 'contact';
type QaBackdrop = 'checker-light' | 'checker-dark' | 'black' | 'white' | 'green';

interface GradientSpec {
  id: string;
  label: string;
  stops: [string, string];
  css: string;
}

const STUDIO_GRADIENTS: GradientSpec[] = [
  { id: 'sky', label: 'Soft Sky', stops: ['#e0f2fe', '#c7d2fe'], css: 'linear-gradient(135deg, #e0f2fe, #c7d2fe)' },
  { id: 'mint', label: 'Mint Studio', stops: ['#ccfbf1', '#e0e7ff'], css: 'linear-gradient(135deg, #ccfbf1, #e0e7ff)' },
  { id: 'sunset', label: 'Warm Peach', stops: ['#ffedd5', '#fecdd3'], css: 'linear-gradient(135deg, #ffedd5, #fecdd3)' },
  { id: 'indigo', label: 'Midnight', stops: ['#0f172a', '#312e81'], css: 'linear-gradient(135deg, #0f172a, #312e81)' },
  { id: 'pearl', label: 'Studio Pearl', stops: ['#f8fafc', '#cbd5e1'], css: 'linear-gradient(135deg, #f8fafc, #cbd5e1)' },
  { id: 'carbon', label: 'Obsidian', stops: ['#111827', '#1e293b'], css: 'linear-gradient(135deg, #111827, #1e293b)' },
];

const SOLID_SWATCHES = [
  { hex: '#ffffff', label: 'White' },
  { hex: '#141413', label: 'Carbon' },
  { hex: '#e8e8e3', label: 'Studio Gray' },
  { hex: '#f5efe6', label: 'Warm Paper' },
  { hex: '#c83e14', label: 'Vermilion' },
];

const EXTRA_SAMPLES = [
  { id: 'portrait', label: 'Portrait', ariaLabel: 'Try Sample Portrait', url: '/samples/sample-portrait.jpg', thumbUrl: '/samples/sample-portrait-thumb.webp', name: 'sample-portrait.jpg' },
  { id: 'product', label: 'Product', ariaLabel: 'Try Sample Product', url: '/samples/sample-product.jpg', thumbUrl: '/samples/sample-product-thumb.webp', name: 'sample-product.jpg' },
  { id: 'pet', label: 'Pet', ariaLabel: 'Try Sample Pet', url: '/samples/sample-pet.jpg', thumbUrl: '/samples/sample-pet-thumb.webp', name: 'sample-pet.jpg' },
] as const;

/** Lightweight main-thread hardware WebGPU check (zero worker download on idle landing visits). */
async function probeHardwareWebGpuLite(): Promise<{ webgpu: boolean; gpuLabel: string }> {
  if (typeof navigator === 'undefined' || !('gpu' in navigator)) {
    return { webgpu: false, gpuLabel: 'WASM SIMD' };
  }
  try {
    const gpu = (
      navigator as Navigator & {
        gpu: {
          requestAdapter: (opts?: { powerPreference?: string }) => Promise<{
            isFallbackAdapter?: boolean;
            info?: { vendor?: string; architecture?: string; description?: string };
          } | null>;
        };
      }
    ).gpu;
    const adapter = await Promise.race([
      gpu.requestAdapter({ powerPreference: 'high-performance' }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
    ]);
    if (!adapter) return { webgpu: false, gpuLabel: 'WASM SIMD' };
    const info = adapter.info || {};
    const combined = `${info.vendor || ''} ${info.architecture || ''} ${info.description || ''}`.toLowerCase();
    const isSoftware =
      Boolean(adapter.isFallbackAdapter) ||
      combined.includes('swiftshader') ||
      combined.includes('llvmpipe') ||
      combined.includes('software') ||
      combined.includes('microsoft basic render') ||
      combined.includes('subzero');
    if (isSoftware) return { webgpu: false, gpuLabel: 'WASM SIMD' };
    const vendor = info.vendor ? info.vendor.charAt(0).toUpperCase() + info.vendor.slice(1) : '';
    return { webgpu: true, gpuLabel: vendor ? `WebGPU (${vendor})` : 'WebGPU' };
  } catch {
    return { webgpu: false, gpuLabel: 'WASM SIMD' };
  }
}

async function hasCachedBgModelInOpfs(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return false;
  try {
    const root = await navigator.storage.getDirectory();
    const modelsDir = await root.getDirectoryHandle('amt-models', { create: false });
    for (const fileName of ['birefnet-lite-fp16.onnx', 'ormbg-q8.onnx']) {
      try {
        await modelsDir.getFileHandle(fileName, { create: false });
        return true;
      } catch {
        // not cached yet
      }
    }
  } catch {
    // no OPFS models dir yet
  }
  return false;
}

const SPECIMEN_BACKDROPS = [
  { id: 'alpha', label: 'Transparent checkerboard', cls: 'bg-checkerboard', bg: undefined },
  { id: 'white', label: 'Pure white (#FFFFFF)', cls: 'bg-white', bg: '#ffffff' },
  { id: 'carbon', label: 'Carbon dark (#141413)', cls: 'bg-[#141413]', bg: '#141413' },
  { id: 'studio', label: 'Studio gray (#E8E8E3)', cls: 'bg-[#e8e8e3]', bg: '#e8e8e3' },
] as const;

type SpecimenBackdropId = (typeof SPECIMEN_BACKDROPS)[number]['id'];
type QuickStyleId = 'cutout' | 'white' | 'ecommerce' | 'headshot' | 'sticker';
const SPECIMENS = {
  portrait: {
    label: 'Portrait',
    beforeUrl: '/samples/specimen-portrait-before.webp',
    afterUrl: '/samples/specimen-portrait-after.webp',
    sampleUrl: '/samples/sample-portrait.jpg',
    sampleName: 'sample-portrait.jpg',
    caption: 'Hair strands & edge decontamination',
  },
  product: {
    label: 'Product',
    beforeUrl: '/samples/specimen-product-before.webp',
    afterUrl: '/samples/specimen-product-after.webp',
    sampleUrl: '/samples/sample-product.jpg',
    sampleName: 'sample-product.jpg',
    caption: 'Studio contour isolation',
  },
} as const;

interface ComposeOptions {
  decontamStrength: number;
  choke: number;
  feather: number;
  bgTab: BgTab;
  solidColor: string;
  gradientId: string;
  gradientAngle: number;
  blurAmount: number;
  customBgImg: HTMLImageElement | null;
  customBgBlur: number;
  shadowPreset: ShadowPreset;
  shadowOpacity: number;
  shadowBlur: number;
  outlineEnabled: boolean;
  outlineSize: number;
  outlineColor: string;
  cropPreset: CropPresetId;
  paddingPct: number;
  ignoreCrop?: boolean;
  previewMaxSide?: number;
  outlineCache?: { key: string; mask: Uint8ClampedArray } | null;
  onOutlineComputed?: (key: string, mask: Uint8ClampedArray) => void;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [255, 255, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function composeOutputCanvas(item: ProcessedItem, opts: ComposeOptions): HTMLCanvasElement {
  const { width, height, originalRgba, decontaminatedRgba, alpha } = item;
  const refinedAlpha =
    opts.choke !== 0 || opts.feather > 0 ? refineAlphaMatte(alpha, width, height, opts.choke, opts.feather) : alpha;

  const fgPixels = blendDecontaminatedRgba(originalRgba, decontaminatedRgba, refinedAlpha, opts.decontamStrength);

  const fgCanvas = document.createElement('canvas');
  fgCanvas.width = width;
  fgCanvas.height = height;
  fgCanvas
    .getContext('2d')!
    .putImageData(new ImageData(fgPixels as unknown as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0);

  const spec = opts.ignoreCrop
    ? CROP_PRESETS[0]
    : CROP_PRESETS.find((c) => c.id === opts.cropPreset) || CROP_PRESETS[0];
  const bounds =
    spec.id === 'original' ? { x: 0, y: 0, width, height } : detectSubjectBounds(refinedAlpha, width, height);
  const fullPlacement = computePresetPlacement(width, height, bounds, spec, opts.paddingPct);
  const previewScale =
    opts.previewMaxSide && Math.max(fullPlacement.canvasW, fullPlacement.canvasH) > opts.previewMaxSide
      ? opts.previewMaxSide / Math.max(fullPlacement.canvasW, fullPlacement.canvasH)
      : 1;
  const placement =
    previewScale < 1
      ? {
          canvasW: Math.max(1, Math.round(fullPlacement.canvasW * previewScale)),
          canvasH: Math.max(1, Math.round(fullPlacement.canvasH * previewScale)),
          dx: fullPlacement.dx * previewScale,
          dy: fullPlacement.dy * previewScale,
          dw: fullPlacement.dw * previewScale,
          dh: fullPlacement.dh * previewScale,
        }
      : fullPlacement;

  const out = document.createElement('canvas');
  out.width = placement.canvasW;
  out.height = placement.canvasH;
  const ctx = out.getContext('2d')!;

  // 1. Background layer
  if (opts.bgTab === 'color') {
    ctx.fillStyle = opts.solidColor;
    ctx.fillRect(0, 0, out.width, out.height);
  } else if (opts.bgTab === 'gradient') {
    const gradSpec = STUDIO_GRADIENTS.find((g) => g.id === opts.gradientId) || STUDIO_GRADIENTS[0];
    const rad = ((opts.gradientAngle - 90) * Math.PI) / 180;
    const cx = out.width / 2;
    const cy = out.height / 2;
    const halfLen = Math.hypot(out.width, out.height) / 2;
    const dx = Math.cos(rad) * halfLen;
    const dy = Math.sin(rad) * halfLen;
    const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    g.addColorStop(0, gradSpec.stops[0]);
    g.addColorStop(1, gradSpec.stops[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, out.width, out.height);
  } else if (opts.bgTab === 'blur') {
    const origCanvas = document.createElement('canvas');
    origCanvas.width = width;
    origCanvas.height = height;
    origCanvas
      .getContext('2d')!
      .putImageData(new ImageData(originalRgba as unknown as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0);
    const scaledBlur = Math.max(1, opts.blurAmount * previewScale);
    const pad = Math.ceil(scaledBlur * 1.5);
    ctx.save();
    ctx.filter = `blur(${scaledBlur}px)`;
    ctx.drawImage(origCanvas, placement.dx - pad, placement.dy - pad, placement.dw + pad * 2, placement.dh + pad * 2);
    ctx.restore();
  } else if (opts.bgTab === 'custom' && opts.customBgImg) {
    const imgRatio = opts.customBgImg.width / Math.max(1, opts.customBgImg.height);
    const outRatio = out.width / Math.max(1, out.height);
    let bw = out.width;
    let bh = out.height;
    let bx = 0;
    let by = 0;
    if (imgRatio > outRatio) {
      bw = out.height * imgRatio;
      bx = (out.width - bw) / 2;
    } else {
      bh = out.width / imgRatio;
      by = (out.height - bh) / 2;
    }
    ctx.save();
    const scaledBgBlur = opts.customBgBlur * previewScale;
    if (scaledBgBlur > 0) ctx.filter = `blur(${scaledBgBlur}px)`;
    const pad = scaledBgBlur > 0 ? Math.ceil(scaledBgBlur * 1.5) : 0;
    ctx.drawImage(opts.customBgImg, bx - pad, by - pad, bw + pad * 2, bh + pad * 2);
    ctx.restore();
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 2. Ground Contact Shadow (product & studio portrait realism)
  if (opts.shadowPreset === 'contact') {
    const subBounds = detectSubjectBounds(refinedAlpha, width, height, 40);
    const scaleX = placement.dw / Math.max(1, width);
    const scaleY = placement.dh / Math.max(1, height);
    const footCx = placement.dx + (subBounds.x + subBounds.width * 0.5) * scaleX;
    const footCy = placement.dy + (subBounds.y + subBounds.height) * scaleY;
    const rx = Math.max(12, subBounds.width * scaleX * 0.44);
    const ry = Math.max(6, Math.min(subBounds.height * scaleY * 0.08, out.height * 0.06));
    ctx.save();
    ctx.filter = `blur(${Math.max(4, Math.round((opts.shadowBlur * Math.max(out.width, out.height)) / 900))}px)`;
    ctx.fillStyle = `rgba(15, 23, 42, ${opts.shadowOpacity})`;
    ctx.beginPath();
    ctx.ellipse(footCx, footCy - ry * 0.15, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Die-Cut Sticker Outline (Exact O(N) Euclidean Distance Transform, memo-cached by alpha + thickness)
  if (opts.outlineEnabled && opts.outlineSize > 0) {
    const scaledThickness = Math.max(1.5, (opts.outlineSize * Math.max(width, height)) / 900);
    const cacheKey = `${item.id}:${item.historyIdx}:${opts.choke}:${opts.feather}:${opts.outlineSize}`;
    let outlineMask: Uint8ClampedArray;
    if (opts.outlineCache && opts.outlineCache.key === cacheKey) {
      outlineMask = opts.outlineCache.mask;
    } else {
      outlineMask = generateOutlineMask(refinedAlpha, width, height, scaledThickness);
      opts.onOutlineComputed?.(cacheKey, outlineMask);
    }
    const [or, og, ob] = hexToRgb(opts.outlineColor);
    const outlineRgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < outlineMask.length; i++) {
      const a = outlineMask[i];
      if (a === 0) continue;
      const p = i * 4;
      outlineRgba[p] = or;
      outlineRgba[p + 1] = og;
      outlineRgba[p + 2] = ob;
      outlineRgba[p + 3] = a;
    }
    const outlineCanvas = document.createElement('canvas');
    outlineCanvas.width = width;
    outlineCanvas.height = height;
    outlineCanvas
      .getContext('2d')!
      .putImageData(new ImageData(outlineRgba as unknown as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0);

    ctx.save();
    if (opts.shadowPreset === 'soft' || opts.shadowPreset === 'elevated') {
      const k = Math.max(out.width, out.height) / 1000;
      ctx.shadowColor = `rgba(15, 23, 42, ${opts.shadowOpacity})`;
      ctx.shadowBlur = Math.round(opts.shadowBlur * k);
      ctx.shadowOffsetX = opts.shadowPreset === 'elevated' ? Math.round(10 * k) : 0;
      ctx.shadowOffsetY = Math.round((opts.shadowPreset === 'elevated' ? 24 : 12) * k);
    }
    ctx.drawImage(outlineCanvas, placement.dx, placement.dy, placement.dw, placement.dh);
    ctx.restore();
  }

  // 4. Foreground Subject Layer (with optional Soft / Elevated Drop Shadow when outline is off)
  ctx.save();
  if (!opts.outlineEnabled && (opts.shadowPreset === 'soft' || opts.shadowPreset === 'elevated')) {
    const k = Math.max(out.width, out.height) / 1000;
    ctx.shadowColor = `rgba(15, 23, 42, ${opts.shadowOpacity})`;
    ctx.shadowBlur = Math.round(opts.shadowBlur * k);
    ctx.shadowOffsetX = opts.shadowPreset === 'elevated' ? Math.round(10 * k) : 0;
    ctx.shadowOffsetY = Math.round((opts.shadowPreset === 'elevated' ? 24 : 12) * k);
  }
  ctx.drawImage(fgCanvas, placement.dx, placement.dy, placement.dw, placement.dh);
  ctx.restore();

  return out;
}

export default function BgRemoverStudio({ initialConfig, captions }: BgRemoverStudioProps) {
  const rpcRef = useRef<WorkerRpcClient | null>(null);
  const probedWebGpuRef = useRef<boolean | null>(null);
  const customBgInputRef = useRef<HTMLInputElement>(null);
  const outlineCacheRef = useRef<{ key: string; mask: Uint8ClampedArray } | null>(null);
  const prevSplitUrlRef = useRef<string | null>(null);
  const prevCutoutUrlRef = useRef<string | null>(null);

  const initBgRaw = (initialConfig?.background as string) || 'transparent';
  const initBgTabCfg = initialConfig?.bgTab as BgTab | undefined;
  const initBgTab: BgTab =
    initBgTabCfg && ['transparent', 'color', 'gradient', 'blur', 'custom'].includes(initBgTabCfg)
      ? initBgTabCfg
      : initBgRaw.startsWith('#')
        ? 'color'
        : 'transparent';
  const initSolid = initBgRaw.startsWith('#') ? initBgRaw : '#ffffff';
  const initGradientId = (initialConfig?.gradientId as string) || 'sky';
  const initGradientAngle = typeof initialConfig?.gradientAngle === 'number' ? initialConfig.gradientAngle : 135;
  const initBlurAmount = typeof initialConfig?.blurAmount === 'number' ? initialConfig.blurAmount : 14;
  const initShadowPreset = ((initialConfig?.shadowPreset as ShadowPreset) || 'none') as ShadowPreset;
  const initShadowOpacity = typeof initialConfig?.shadowOpacity === 'number' ? initialConfig.shadowOpacity : 0.32;
  const initShadowBlur = typeof initialConfig?.shadowBlur === 'number' ? initialConfig.shadowBlur : 22;
  const initOutlineEnabled = Boolean(initialConfig?.outlineEnabled);
  const initOutlineSize = typeof initialConfig?.outlineSize === 'number' ? initialConfig.outlineSize : 10;
  const initOutlineColor = (initialConfig?.outlineColor as string) || '#ffffff';
  const initCrop = (initialConfig?.cropPreset as CropPresetId) || 'original';
  const initPaddingPct = typeof initialConfig?.paddingPct === 'number' ? initialConfig.paddingPct : 15;
  const initFmt = ((initialConfig?.format as string) || 'png') as 'png' | 'webp' | 'jpg';

  const [items, setItems] = useState<ProcessedItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ percent: number; message: string; telemetry?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number; detail?: string } | null>(null);
  const [specimenKey, setSpecimenKey] = useState<'portrait' | 'product'>(
    initCrop === 'amazon' ? 'product' : 'portrait'
  );
  const [specimenBackdrop, setSpecimenBackdrop] = useState<SpecimenBackdropId>(
    initSolid === '#ffffff' && initBgTab === 'color' ? 'white' : 'alpha'
  );
  const [telemetryLabel, setTelemetryLabel] = useState(() =>
    detectDeviceProfile().supportsWebGPU ? 'WebGPU Ready' : 'Local Engine Ready'
  );

  // AI Engine & Refinement controls
  const [modelPref, setModelPref] = useState<BgModelPreference>('auto');
  const [edgeSnap, setEdgeSnap] = useState(true);
  const [decontamStrength, setDecontamStrength] = useState<number>(initialConfig?.decontamination === false ? 0 : 1);
  const [choke, setChoke] = useState(0);
  const [feather, setFeather] = useState(0);

  // Background Studio controls
  const [bgTab, setBgTab] = useState<BgTab>(initBgTab);
  const [solidColor, setSolidColor] = useState(initSolid);
  const [gradientId, setGradientId] = useState(initGradientId);
  const [gradientAngle, setGradientAngle] = useState(initGradientAngle);
  const [blurAmount, setBlurAmount] = useState(initBlurAmount);
  const [customBgImg, setCustomBgImg] = useState<HTMLImageElement | null>(null);
  const [customBgBlur, setCustomBgBlur] = useState(0);

  // Creative Effects controls (Shadows & Sticker Outline)
  const [shadowPreset, setShadowPreset] = useState<ShadowPreset>(initShadowPreset);
  const [shadowOpacity, setShadowOpacity] = useState(initShadowOpacity);
  const [shadowBlur, setShadowBlur] = useState(initShadowBlur);
  const [outlineEnabled, setOutlineEnabled] = useState(initOutlineEnabled);
  const [outlineSize, setOutlineSize] = useState(initOutlineSize);
  const [outlineColor, setOutlineColor] = useState(initOutlineColor);

  // Crop & Export controls
  const [cropPreset, setCropPreset] = useState<CropPresetId>(initCrop);
  const [paddingPct, setPaddingPct] = useState(initPaddingPct);
  const [format, setFormat] = useState<'png' | 'webp' | 'jpg'>(initFmt);
  const [exportQuality, setExportQuality] = useState(94);
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  // Viewport & Brush Studio controls
  const [viewMode, setViewMode] = useState<'split' | 'cutout' | 'brush'>(
    initCrop !== 'original' || initOutlineEnabled || initShadowPreset !== 'none' ? 'cutout' : 'split'
  );
  const [holdingOriginal, setHoldingOriginal] = useState(false);
  const [qaBackdrop, setQaBackdrop] = useState<QaBackdrop>('checker-light');
  const [brushMode, setBrushMode] = useState<BrushMode>('erase');
  const [brushSize, setBrushSize] = useState(28);
  const [brushFeather, setBrushFeather] = useState(0.45);
  const [smartEdgeBrush, setSmartEdgeBrush] = useState(false);
  const [showOriginalGhost, setShowOriginalGhost] = useState(false);
  const [showMaskOverlay, setShowMaskOverlay] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [zipping, setZipping] = useState(false);

  // Live rendered previews
  const [splitAfterUrl, setSplitAfterUrl] = useState<string | null>(null);
  const [cutoutPreviewUrl, setCutoutPreviewUrl] = useState<string | null>(null);
  const [outputDims, setOutputDims] = useState<{ w: number; h: number } | null>(null);

  const activeItem = useMemo(() => items.find((i) => i.id === activeId) || items[0] || null, [items, activeId]);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(bgRemoverLite as never), []);
  const maxBatchCount = useMemo(() => getAdaptiveMaxBatchCount(bgRemoverLite.maxBatchCount, 20), []);

  const ensureRpc = () => {
    if (!rpcRef.current) {
      rpcRef.current = new WorkerRpcClient(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
    }
    return rpcRef.current;
  };

  useEffect(() => {
    let cancelled = false;
    // Zero-download main-thread WebGPU probe; spawn the 421 KB ONNX worker strictly on demand
    // (or silently pre-warm only for returning visitors who already have an ONNX model cached in OPFS).
    probeHardwareWebGpuLite()
      .then(async (cap) => {
        if (cancelled) return;
        probedWebGpuRef.current = cap.webgpu;
        setTelemetryLabel(
          cap.webgpu
            ? `${cap.gpuLabel} · ${captions?.birefnetReady || 'BiRefNet Ready'}`
            : `${captions?.localEngine || 'Local Engine'} · ${captions?.ormbgReady || 'ORMBG Ready'}`
        );
        const cached = await hasCachedBgModelInOpfs();
        if (cancelled || !cached) return;
        window.setTimeout(() => {
          if (cancelled) return;
          ensureRpc()
            .call<{ warmed: boolean; modelId?: ResolvedModelId; verifiedEngine?: RemoveBgResult['verifiedEngine'] }>('warmIfCached', {})
            .then((warm) => {
              if (!cancelled && warm.warmed && warm.verifiedEngine) {
                recordVerifiedEngine(warm.verifiedEngine);
                const label = warm.modelId === 'birefnet-lite-fp16' ? 'BiRefNet Warm' : 'ORMBG Warm';
                setTelemetryLabel(`${cap.webgpu ? cap.gpuLabel : 'Local Engine'} · ${label}`);
              }
            })
            .catch(() => {});
        }, 600);
      })
      .catch(() => {
        if (cancelled) return;
        const profile = detectDeviceProfile();
        setTelemetryLabel(profile.supportsWebGPU ? 'WebGPU Ready' : 'Local Engine Ready');
      });

    // Handle early dropped files before hydration finished
    const early = getEarlyDroppedFiles();
    if (early.length > 0) processFiles(early);

    // Handle cross-route OPFS handoff
    const params = new URLSearchParams(window.location.search);
    const handoffId = params.get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.length) processFiles(res.files);
      });
    }

    return () => {
      cancelled = true;
      if (prevSplitUrlRef.current) URL.revokeObjectURL(prevSplitUrlRef.current);
      if (prevCutoutUrlRef.current && prevCutoutUrlRef.current !== prevSplitUrlRef.current) {
        URL.revokeObjectURL(prevCutoutUrlRef.current);
      }
      rpcRef.current?.terminate();
    };
  }, []);

  // Active-studio clipboard paste (⌘V -> instant cutout -> ⌘C copy PNG without touching Finder)
  useEffect(() => {
    if (!activeItem) return;
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const files = Array.from(e.clipboardData?.files || []).filter(
        (f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|bmp)$/i.test(f.name)
      );
      if (files.length > 0) {
        e.preventDefault();
        processFiles(files);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [activeItem, items.length, maxBatchCount, modelPref]);

  // Power-user keyboard shortcuts (E, R, M, G, [, ], Cmd+Z, Cmd+Shift+Z, Cmd+C)
  useEffect(() => {
    if (!activeItem) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c' && !window.getSelection()?.toString()) {
        e.preventDefault();
        handleCopyPng();
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'e') {
        setViewMode('brush');
        setBrushMode('erase');
      } else if (k === 'r') {
        setViewMode('brush');
        setBrushMode('restore');
      } else if (k === 'm') {
        setViewMode('brush');
        setShowMaskOverlay((v) => !v);
      } else if (k === 'g') {
        setViewMode('brush');
        setShowOriginalGhost((v) => !v);
      } else if (k === '[') {
        setBrushSize((s) => Math.max(4, s - 6));
      } else if (k === ']') {
        setBrushSize((s) => Math.min(120, s + 6));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeItem, items, bgTab, solidColor, gradientId, gradientAngle, blurAmount, customBgImg, customBgBlur, shadowPreset, shadowOpacity, shadowBlur, outlineEnabled, outlineSize, outlineColor, cropPreset, paddingPct, decontamStrength, choke, feather]);

  const composeOpts: ComposeOptions = {
    decontamStrength,
    choke,
    feather,
    bgTab,
    solidColor,
    gradientId,
    gradientAngle,
    blurAmount,
    customBgImg,
    customBgBlur,
    shadowPreset,
    shadowOpacity,
    shadowBlur,
    outlineEnabled,
    outlineSize,
    outlineColor,
    cropPreset,
    paddingPct,
    outlineCache: outlineCacheRef.current,
    onOutlineComputed: (key, mask) => {
      outlineCacheRef.current = { key, mask };
    },
  };

  // Re-compose 60fps preview ObjectURLs cleanly with zero flicker (old URL revoked only after swap)
  useEffect(() => {
    if (!activeItem) {
      setSplitAfterUrl(null);
      setCutoutPreviewUrl(null);
      setOutputDims(null);
      return;
    }

    let cancelled = false;

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      // Compute true full-resolution output dimensions accurately for the Download CTA label
      const spec = CROP_PRESETS.find((c) => c.id === cropPreset) || CROP_PRESETS[0];
      const refinedForDims =
        choke !== 0 || feather > 0 ? refineAlphaMatte(activeItem.alpha, activeItem.width, activeItem.height, choke, feather) : activeItem.alpha;
      const boundsForDims =
        spec.id === 'original'
          ? { x: 0, y: 0, width: activeItem.width, height: activeItem.height }
          : detectSubjectBounds(refinedForDims, activeItem.width, activeItem.height);
      const exactPlacement = computePresetPlacement(activeItem.width, activeItem.height, boundsForDims, spec, paddingPct);
      setOutputDims({ w: exactPlacement.canvasW, h: exactPlacement.canvasH });

      // Interactive Retina preview capped at 1100px for 60fps slider responsiveness;
      // Download / Copy / ZIP always compose at 100% full native resolution!
      const cutoutCanvas = composeOutputCanvas(activeItem, { ...composeOpts, previewMaxSide: 1100 });

      cutoutCanvas.toBlob((blob) => {
        if (!blob || cancelled) return;
        const u = URL.createObjectURL(blob);
        const oldCutout = prevCutoutUrlRef.current;
        const oldSplit = prevSplitUrlRef.current;
        prevCutoutUrlRef.current = u;
        setCutoutPreviewUrl(u);
        if (cropPreset === 'original') {
          prevSplitUrlRef.current = u;
          setSplitAfterUrl(u);
          if (oldSplit && oldSplit !== oldCutout) URL.revokeObjectURL(oldSplit);
        }
        if (oldCutout && oldCutout !== u && (cropPreset === 'original' || oldCutout !== prevSplitUrlRef.current)) {
          URL.revokeObjectURL(oldCutout);
        }
      }, 'image/png');

      // When a crop preset is active, keep Split Slider 100% pixel-aligned with original!
      if (cropPreset !== 'original') {
        const alignedCanvas = composeOutputCanvas(activeItem, { ...composeOpts, ignoreCrop: true, previewMaxSide: 1100 });
        alignedCanvas.toBlob((blob) => {
          if (!blob || cancelled) return;
          const u = URL.createObjectURL(blob);
          const oldSplit = prevSplitUrlRef.current;
          prevSplitUrlRef.current = u;
          setSplitAfterUrl(u);
          if (oldSplit && oldSplit !== u && oldSplit !== prevCutoutUrlRef.current) {
            URL.revokeObjectURL(oldSplit);
          }
        }, 'image/png');
      }
    }, 16);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    activeItem,
    decontamStrength,
    choke,
    feather,
    bgTab,
    solidColor,
    gradientId,
    gradientAngle,
    blurAmount,
    customBgImg,
    customBgBlur,
    shadowPreset,
    shadowOpacity,
    shadowBlur,
    outlineEnabled,
    outlineSize,
    outlineColor,
    cropPreset,
    paddingPct,
  ]);

  const runSingleFile = async (
    file: File,
    chosenModel: BgModelPreference,
    idx: number,
    totalCount: number,
    replaceItemId?: string
  ) => {
    const isSafari = detectDeviceProfile().isSafari;
    const rpc = ensureRpc();
    const effectiveModel: BgModelPreference =
      chosenModel === 'auto' && probedWebGpuRef.current === false ? 'ormbg-q8' : chosenModel;
    const buffer = await file.arrayBuffer();
    const res = await rpc.call<RemoveBgResult>(
      'removeBackground',
      {
        imageBytes: buffer,
        mimeType: file.type || 'image/jpeg',
        modelId: effectiveModel,
        isSafari,
        edgeSnap,
      },
      {
        onProgress: (ev) => {
          const basePct = (idx / totalCount) * 100;
          const slicePct = (ev.percent / 100) * (100 / totalCount);
          setProgress({
            percent: Math.round(basePct + slicePct),
            message: totalCount > 1 ? `[${idx + 1}/${totalCount}] ${ev.message}` : ev.message,
            telemetry: ev.telemetry,
          });
        },
      }
    );

    // Mirror verified engine checksum into main-thread Privacy Audit ledger
    if (res.verifiedEngine) {
      recordVerifiedEngine(res.verifiedEngine);
    }

    const guided = edgeSnap ? new Uint8ClampedArray(res.alpha) : guidedEdgeRefine(res.originalRgba, res.rawAlpha, res.width, res.height);
    const chosenAlpha = edgeSnap ? guided : new Uint8ClampedArray(res.rawAlpha);

    const id = replaceItemId || `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
    const origUrl = replaceItemId
      ? items.find((it) => it.id === replaceItemId)?.originalUrl || URL.createObjectURL(file)
      : URL.createObjectURL(file);

    const item: ProcessedItem = {
      id,
      file,
      originalUrl: origUrl,
      width: res.width,
      height: res.height,
      originalRgba: res.originalRgba,
      decontaminatedRgba: res.decontaminatedRgba,
      rawAlpha: res.rawAlpha,
      guidedAlpha: guided,
      alpha: chosenAlpha,
      history: [new Uint8ClampedArray(chosenAlpha)],
      historyIdx: 0,
      provider: res.provider,
      gpuLabel: res.gpuLabel,
      modelId: res.modelId,
      elapsedMs: res.elapsedMs,
      safariScaled: res.safariScaled,
      fallbackNote: res.fallbackNote,
    };

    setItems((prev) => (replaceItemId ? prev.map((it) => (it.id === replaceItemId ? item : it)) : [...prev, item]));
    if (idx === 0 || replaceItemId) setActiveId(id);
    const modelShort = res.modelId === 'birefnet-lite-fp16' ? 'BiRefNet HD' : 'ORMBG q8';
    setTelemetryLabel(`${res.gpuLabel} · ${modelShort} (${(res.elapsedMs / 1000).toFixed(2)}s)`);
  };

  const processFiles = async (incoming: File[], overrideModel?: BgModelPreference) => {
    setError(null);
    setLastExport(null);
    const chosenModel = overrideModel || modelPref;
    const remaining = Math.max(0, maxBatchCount - items.length);
    const batch = incoming.slice(0, remaining || maxBatchCount);

    for (let i = 0; i < batch.length; i++) {
      try {
        await runSingleFile(batch[i], chosenModel, i, batch.length);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Background removal failed.');
      }
    }
    setProgress(null);
  };

  const handleLoadSampleUrl = async (url: string, name: string) => {
    setError(null);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to fetch sample (${res.status})`);
      const blob = await res.blob();
      const file = new File([blob], name, { type: blob.type || 'image/jpeg' });
      await processFiles([file]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load sample image.');
    }
  };

  const handleRerunActiveModel = async (nextPref: BgModelPreference) => {
    setModelPref(nextPref);
    if (!activeItem) return;
    setError(null);
    try {
      await runSingleFile(activeItem.file, nextPref, 0, 1, activeItem.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Model re-segmentation failed.');
    } finally {
      setProgress(null);
    }
  };

  const recomputeDecontamOffThread = (itemId: string, originalRgba: Uint8ClampedArray, nextAlpha: Uint8ClampedArray, w: number, h: number) => {
    const rpc = ensureRpc();
    rpc
      .call<{ decontaminatedRgba: Uint8ClampedArray }>(
        'recomputeDecontamination',
        { originalRgba, alpha: nextAlpha, width: w, height: h },
        { transfer: [] }
      )
      .then((res) => {
        setItems((prev) =>
          prev.map((it) => (it.id === itemId ? { ...it, decontaminatedRgba: res.decontaminatedRgba } : it))
        );
      })
      .catch(() => {
        // Non-fatal: existing decontaminatedRgba stays intact
      });
  };

  const updateActiveAlpha = (next: Uint8ClampedArray) => {
    if (!activeItem) return;
    const targetId = activeItem.id;
    const origRef = activeItem.originalRgba;
    const w = activeItem.width;
    const h = activeItem.height;
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== targetId) return it;
        const truncated = it.history.slice(0, it.historyIdx + 1);
        truncated.push(new Uint8ClampedArray(next));
        if (truncated.length > 30) truncated.shift();
        return { ...it, alpha: next, history: truncated, historyIdx: truncated.length - 1 };
      })
    );
    recomputeDecontamOffThread(targetId, origRef, next, w, h);
  };

  const handleToggleEdgeSnap = (enabled: boolean) => {
    setEdgeSnap(enabled);
    if (!activeItem) return;
    const nextAlpha = new Uint8ClampedArray(enabled ? activeItem.guidedAlpha : activeItem.rawAlpha);
    updateActiveAlpha(nextAlpha);
  };

  const handleUndo = () => {
    if (!activeItem || activeItem.historyIdx <= 0) return;
    const nextIdx = activeItem.historyIdx - 1;
    const nextAlpha = new Uint8ClampedArray(activeItem.history[nextIdx]);
    setItems((prev) =>
      prev.map((it) => (it.id === activeItem.id ? { ...it, historyIdx: nextIdx, alpha: nextAlpha } : it))
    );
  };

  const handleRedo = () => {
    if (!activeItem || activeItem.historyIdx >= activeItem.history.length - 1) return;
    const nextIdx = activeItem.historyIdx + 1;
    const nextAlpha = new Uint8ClampedArray(activeItem.history[nextIdx]);
    setItems((prev) =>
      prev.map((it) => (it.id === activeItem.id ? { ...it, historyIdx: nextIdx, alpha: nextAlpha } : it))
    );
  };

  const handleResetMask = () => {
    if (!activeItem) return;
    const base = new Uint8ClampedArray(edgeSnap ? activeItem.guidedAlpha : activeItem.rawAlpha);
    updateActiveAlpha(base);
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const next = prev.filter((it) => it.id !== id);
      if (activeId === id) setActiveId(next[0]?.id || null);
      return next;
    });
  };

  const renderItemBlob = async (
    item: ProcessedItem,
    forcedFormat?: 'png' | 'webp' | 'jpg'
  ): Promise<{ blob: Blob; ext: string }> => {
    const outFmt = forcedFormat || format;
    const effectiveBgTab: BgTab = outFmt === 'jpg' && bgTab === 'transparent' ? 'color' : bgTab;
    const effectiveSolid = outFmt === 'jpg' && bgTab === 'transparent' ? '#ffffff' : solidColor;
    const outCanvas = composeOutputCanvas(item, {
      ...composeOpts,
      bgTab: effectiveBgTab,
      solidColor: effectiveSolid,
    });
    const mime = outFmt === 'webp' ? 'image/webp' : outFmt === 'jpg' ? 'image/jpeg' : 'image/png';
    const q = outFmt === 'png' ? undefined : Math.max(0.5, Math.min(1, exportQuality / 100));
    const blob = await new Promise<Blob>((resolve, reject) =>
      outCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), mime, q)
    );
    return { blob, ext: outFmt };
  };

  const handleDownloadActive = async () => {
    if (!activeItem) return;
    const { blob, ext } = await renderItemBlob(activeItem);
    const fileName = `${stripExt(activeItem.file.name)}-nobg.${ext}`;
    triggerBlobDownload(blob, fileName, blob.type);
    setLastExport({
      fileName,
      sizeBytes: blob.size,
      detail: outputDims ? `${outputDims.w}×${outputDims.h}px` : undefined,
    });
  };

  const handleCopyPng = async () => {
    if (!activeItem) return;
    try {
      const { blob } = await renderItemBlob(activeItem, 'png');
      if (navigator.clipboard && 'ClipboardItem' in window) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedFeedback(true);
        window.setTimeout(() => setCopiedFeedback(false), 1800);
      } else {
        setError('Clipboard image copy is not supported in this browser — use Download PNG instead.');
      }
    } catch {
      setError('Could not copy PNG to clipboard (requires user permission or HTTPS/localhost).');
    }
  };

  const handleDownloadZip = async () => {
    if (!items.length) return;
    setZipping(true);
    try {
      const { zipSync } = await import('fflate');
      const entries: Record<string, Uint8Array> = {};
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const { blob, ext } = await renderItemBlob(it);
        entries[`${String(i + 1).padStart(2, '0')}-${stripExt(it.file.name)}-nobg.${ext}`] = new Uint8Array(
          await blob.arrayBuffer()
        );
      }
      const zipped = zipSync(entries, { level: 0 });
      const zipName = `allmytools-cutouts-${items.length}.zip`;
      triggerBlobDownload(zipped, zipName, 'application/zip');
      setLastExport({ fileName: zipName, sizeBytes: zipped.byteLength, detail: `${items.length} images` });
    } finally {
      setZipping(false);
    }
  };

  const getExportFilesForChain = async (): Promise<File[]> => {
    const out: File[] = [];
    for (const it of items) {
      const { blob, ext } = await renderItemBlob(it);
      out.push(new File([blob], `${stripExt(it.file.name)}-nobg.${ext}`, { type: blob.type }));
    }
    return out;
  };

  // Compute QA preview backdrop (only affects viewport when Background = Transparent)
  const qaPreviewProps = useMemo(() => {
    if (bgTab === 'color') return { backgroundStyle: solidColor, backdropClass: '' };
    if (bgTab === 'gradient') {
      const g = STUDIO_GRADIENTS.find((s) => s.id === gradientId) || STUDIO_GRADIENTS[0];
      return { backgroundStyle: `linear-gradient(${gradientAngle}deg, ${g.stops[0]}, ${g.stops[1]})`, backdropClass: '' };
    }
    if (bgTab === 'blur' || bgTab === 'custom') return { backgroundStyle: undefined, backdropClass: 'bg-surface-subtle' };

    switch (qaBackdrop) {
      case 'checker-dark':
        return { backgroundStyle: undefined, backdropClass: 'bg-checkerboard-dark' };
      case 'black':
        return { backgroundStyle: '#000000', backdropClass: '' };
      case 'white':
        return { backgroundStyle: '#ffffff', backdropClass: '' };
      case 'green':
        return { backgroundStyle: '#22c55e', backdropClass: '' };
      default:
        return { backgroundStyle: undefined, backdropClass: 'bg-checkerboard' };
    }
  }, [bgTab, solidColor, gradientId, gradientAngle, qaBackdrop]);

  const handleResetWorkspace = () => {
    for (const it of items) URL.revokeObjectURL(it.originalUrl);
    setItems([]);
    setActiveId(null);
    setLastExport(null);
    setError(null);
  };

  const applyQuickStyle = (style: QuickStyleId) => {
    if (style === 'cutout') {
      setBgTab('transparent');
      setShadowPreset('none');
      setOutlineEnabled(false);
      setCropPreset('original');
      setFormat('png');
    } else if (style === 'white') {
      setBgTab('color');
      setSolidColor('#ffffff');
      setShadowPreset('none');
      setOutlineEnabled(false);
      setCropPreset('original');
      setFormat('jpg');
    } else if (style === 'ecommerce') {
      setBgTab('color');
      setSolidColor('#ffffff');
      setShadowPreset('contact');
      setOutlineEnabled(false);
      setCropPreset('amazon');
      setPaddingPct(12);
      setFormat('webp');
      setViewMode('cutout');
    } else if (style === 'headshot') {
      setBgTab('color');
      setSolidColor('#e8e8e3');
      setShadowPreset('none');
      setOutlineEnabled(false);
      setCropPreset('linkedin');
      setPaddingPct(12);
      setFormat('jpg');
      setViewMode('cutout');
    } else if (style === 'sticker') {
      setBgTab('transparent');
      setOutlineEnabled(true);
      setOutlineSize(10);
      setOutlineColor('#ffffff');
      setShadowPreset('soft');
      setCropPreset('auto-trim');
      setPaddingPct(6);
      setFormat('png');
      setViewMode('cutout');
    }
  };

  const activeSpecimen = SPECIMENS[specimenKey];
  const activeSpecBg = SPECIMEN_BACKDROPS.find((b) => b.id === specimenBackdrop) || SPECIMEN_BACKDROPS[0];

  return (
    <div class="space-y-4">
      {activeItem && (
        <StudioHeader
          meta={`${activeItem.file.name} · ${activeItem.width}×${activeItem.height}px (${formatBytes(activeItem.file.size)})`}
          telemetryLabel={telemetryLabel}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={handleResetWorkspace}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} telemetry={progress.telemetry} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!activeItem ? (
        <div class="shadow-workbench grid grid-cols-1 overflow-hidden rounded-2xl border border-line bg-surface lg:grid-cols-12">
          {/* Left Drop Pane (7/12) */}
          <div class="flex flex-col lg:col-span-7">
            <Dropzone
              accept="image/jpeg,image/png,image/webp,image/avif,image/bmp"
              multiple
              embedded
              fullHeight
              maxFileSizeMB={maxSizeMB}
              maxBatchCount={maxBatchCount}
              title={captions?.dropImages || 'Drop images here, or paste (Ctrl+V)'}
              subtitle={captions?.imageFormats || 'JPG, PNG, WebP, AVIF, BMP · Native resolution with edge-aware hair matting'}
              ctaLabel={captions?.selectImages || 'Select Images'}
              onFiles={processFiles}
              onError={setError}
              footerSlot={
                <div class="flex flex-wrap items-center justify-center gap-2 text-xs text-ink-muted">
                  <span class="font-medium">{captions?.trySample || 'Try a sample:'}</span>
                  {EXTRA_SAMPLES.map((s) => {
                    const label = s.id === 'portrait'
                      ? (captions?.samplePortrait || s.label)
                      : s.id === 'product'
                        ? (captions?.sampleProduct || s.label)
                        : (captions?.samplePet || s.label);
                    const ariaLabel = s.id === 'portrait'
                      ? (captions?.trySamplePortrait || s.ariaLabel)
                      : s.id === 'product'
                        ? (captions?.trySampleProduct || s.ariaLabel)
                        : (captions?.trySamplePet || s.ariaLabel);
                    return (
                    <button
                      key={s.url}
                      type="button"
                      aria-label={ariaLabel}
                      onClick={() => handleLoadSampleUrl(s.url, s.name)}
                      class="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink transition-colors duration-100 hover:border-accent hover:bg-surface"
                    >
                      <img src={s.thumbUrl} alt="" width="20" height="20" class="h-5 w-5 rounded-xs object-cover" decoding="async" />
                      <span>{label}</span>
                    </button>
                    );
                  })}
                </div>
              }
            />
          </div>

          {/* Right Integrated Output Proof Pane (5/12) — true 4:3 full-bleed real model output */}
          <div class="flex flex-col justify-between border-t border-line bg-surface lg:col-span-5 lg:border-t-0 lg:border-l">
            <div class="flex min-h-[45px] items-center justify-between gap-2 border-b border-line px-4 py-2">
              <span class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
                {captions?.realLocalOutput || 'Real Local Output'}
              </span>
              <div class="inline-flex rounded-md border border-line bg-surface-subtle p-0.5 text-[11px] font-medium">
                {(['portrait', 'product'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSpecimenKey(k)}
                    class={`cursor-pointer rounded px-2.5 py-0.5 transition-colors duration-100 ${
                      specimenKey === k ? 'bg-surface font-semibold text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {k === 'portrait' ? (captions?.portrait || SPECIMENS[k].label) : (captions?.product || SPECIMENS[k].label)}
                  </button>
                ))}
              </div>
            </div>

            <div class="flex-1 bg-surface-subtle">
              <SplitSlider
                key={specimenKey}
                testId="specimen-slider"
                fit="cover"
                borderless
                priority
                beforeUrl={activeSpecimen.beforeUrl}
                afterUrl={activeSpecimen.afterUrl}
                beforeLabel={captions?.original || 'Original'}
                afterLabel={activeSpecBg.id === 'alpha' ? (captions?.cutout || 'Cutout') : (captions?.preview || 'Preview')}
                backgroundStyle={activeSpecBg.bg}
                backdropClass={activeSpecBg.bg ? '' : 'bg-checkerboard'}
                initialPosition={52}
                aspectRatio="4 / 3"
                alt={`${activeSpecimen.label} cutout preview`}
              />
            </div>

            <div class="flex min-h-[44px] flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-[11px]">
              <div class="flex items-center gap-1.5" title="Test real cutout edge fidelity against different backgrounds">
                <span class="font-mono text-[10px] font-medium text-ink-muted uppercase">{captions?.bgLabel || 'Bg'}</span>
                {SPECIMEN_BACKDROPS.map((bd) => {
                  const backdropLabel = bd.id === 'alpha'
                    ? (captions?.checkerboard || bd.label)
                    : bd.id === 'white'
                      ? (captions?.pureWhite || bd.label)
                      : bd.id === 'carbon'
                        ? (captions?.carbonDark || bd.label)
                        : (captions?.studioGray || bd.label);
                  return (
                  <button
                    key={bd.id}
                    type="button"
                    aria-label={backdropLabel}
                    title={backdropLabel}
                    onClick={() => setSpecimenBackdrop(bd.id)}
                    class={`h-4 w-4 cursor-pointer rounded-full border transition ${bd.cls} ${
                      specimenBackdrop === bd.id
                        ? 'ring-2 ring-accent ring-offset-1 ring-offset-surface'
                        : 'border-line-strong'
                    }`}
                  />
                  );
                })}
              </div>
              <TelemetryPill label={telemetryLabel} tone={progress ? 'compute' : 'ready'} />
            </div>
          </div>
        </div>
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={processFiles} label="Drop images to add to this batch" />
          {lastExport && (
            <ExportNotice fileName={lastExport.fileName} sizeBytes={lastExport.sizeBytes} detail={lastExport.detail} />
          )}
          {activeItem.safariScaled && (
            <AlertBanner tone="warn">
              Safari 16 MP guard: Image scaled to {activeItem.width}×{activeItem.height}px to stay within iOS canvas memory limits.
            </AlertBanner>
          )}

          {activeItem.fallbackNote && (
            <AlertBanner tone="info">{activeItem.fallbackNote}</AlertBanner>
          )}

          {/* Two-panel Studio: 66% Interactive Canvas / 34% Inspector */}
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left/Center Canvas (8/12) */}
            <div class="space-y-3 lg:col-span-8">
              <div class="flex flex-wrap items-center justify-between gap-2">
                {/* View mode switcher */}
                <div class="inline-flex rounded-lg border border-line bg-surface-subtle p-0.5 text-xs font-medium">
                  {[
                    { id: 'split', label: 'Before / After' },
                    { id: 'cutout', label: 'Cutout' },
                    { id: 'brush', label: 'Brush Refine' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setViewMode(tab.id as 'split' | 'cutout' | 'brush')}
                      class={`min-h-[30px] cursor-pointer rounded-md px-3 py-1 transition-colors duration-100 ${
                        viewMode === tab.id
                          ? 'bg-surface text-ink shadow-xs'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Right toolbar: QA Backdrop Dots (when transparent) + Add Images */}
                <div class="flex flex-wrap items-center gap-2">
                  {bgTab === 'transparent' && (
                    <div
                      class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5"
                      title="Preview backdrop (does not affect transparent PNG export)"
                    >
                      <span class="font-mono text-[10px] font-semibold text-ink-muted uppercase">Backdrop</span>
                      {[
                        { id: 'checker-light', label: 'Light checkerboard', cls: 'bg-checkerboard' },
                        { id: 'checker-dark', label: 'Dark checkerboard', cls: 'bg-checkerboard-dark' },
                        { id: 'black', label: 'Pure black backdrop', cls: 'bg-black' },
                        { id: 'white', label: 'Pure white backdrop', cls: 'bg-white' },
                        { id: 'green', label: 'Chroma green edge check', cls: 'bg-green-500' },
                      ].map((bd) => (
                        <button
                          key={bd.id}
                          type="button"
                          aria-label={bd.label}
                          title={bd.label}
                          onClick={() => setQaBackdrop(bd.id as QaBackdrop)}
                          class={`h-4 w-4 cursor-pointer rounded-full border ${bd.cls} ${
                            qaBackdrop === bd.id
                              ? 'ring-2 ring-accent ring-offset-1 ring-offset-surface'
                              : 'border-line-strong'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  <label class="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors duration-100 hover:border-ink/40">
                    + Add ({items.length}/{maxBatchCount})
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      class="sr-only"
                      onChange={(e) => {
                        if (e.currentTarget.files?.length) processFiles(Array.from(e.currentTarget.files));
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Active Viewport */}
              {viewMode === 'split' && splitAfterUrl ? (
                <SplitSlider
                  fit="stage"
                  imageAspectRatio={activeItem.width / activeItem.height}
                  beforeUrl={activeItem.originalUrl}
                  afterUrl={splitAfterUrl}
                  beforeLabel="Original"
                  afterLabel={bgTab === 'transparent' ? 'Alpha' : bgTab === 'blur' ? 'Blur' : 'Cutout'}
                  backgroundStyle={qaPreviewProps.backgroundStyle}
                  backdropClass={qaPreviewProps.backdropClass || 'bg-checkerboard'}
                />
              ) : viewMode === 'cutout' && cutoutPreviewUrl ? (
                <div
                  data-testid="cutout-preview"
                  class={`relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-line ${
                    bgTab === 'transparent'
                      ? qaPreviewProps.backgroundStyle
                        ? ''
                        : qaPreviewProps.backdropClass
                      : 'bg-surface-subtle p-3'
                  }`}
                  style={{
                    aspectRatio: '4 / 3',
                    maxHeight: '64vh',
                    background: bgTab === 'transparent' ? qaPreviewProps.backgroundStyle : undefined,
                  }}
                >
                  <img
                    src={holdingOriginal ? activeItem.originalUrl : cutoutPreviewUrl}
                    alt={holdingOriginal ? 'Original photo comparison' : 'Final cutout preview'}
                    class={`max-h-full max-w-full object-contain ${
                      bgTab !== 'transparent' ? 'rounded-md shadow-md ring-1 ring-black/10 dark:ring-white/10' : 'h-full w-full'
                    }`}
                    draggable={false}
                  />
                  <button
                    type="button"
                    onPointerDown={() => setHoldingOriginal(true)}
                    onPointerUp={() => setHoldingOriginal(false)}
                    onPointerLeave={() => setHoldingOriginal(false)}
                    onPointerCancel={() => setHoldingOriginal(false)}
                    class="absolute top-3 left-3 cursor-pointer rounded-md bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs select-none transition hover:bg-black"
                  >
                    {holdingOriginal ? 'Showing Original' : 'Hold to Compare'}
                  </button>
                  {outputDims && (
                    <span class="pointer-events-none absolute top-3 right-3 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[11px] font-medium text-white tabular-nums backdrop-blur-xs">
                      {outputDims.w} × {outputDims.h} px
                    </span>
                  )}
                </div>
              ) : (
                <BrushCanvas
                  originalRgba={activeItem.originalRgba}
                  decontaminatedRgba={activeItem.decontaminatedRgba}
                  alpha={activeItem.alpha}
                  width={activeItem.width}
                  height={activeItem.height}
                  mode={brushMode}
                  brushSize={brushSize}
                  feather={brushFeather}
                  smartEdge={smartEdgeBrush}
                  showOriginalGhost={showOriginalGhost}
                  showMaskOverlay={showMaskOverlay}
                  zoom={zoom}
                  backdropClass={qaPreviewProps.backdropClass || 'bg-checkerboard'}
                  backgroundStyle={qaPreviewProps.backgroundStyle}
                  onZoomChange={setZoom}
                  onAlphaChange={updateActiveAlpha}
                />
              )}

              {/* Floating Brush & Refinement Toolbar */}
              <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('brush');
                      setBrushMode('erase');
                    }}
                    class={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors duration-100 ${
                      viewMode === 'brush' && brushMode === 'erase'
                        ? 'bg-danger text-white'
                        : 'border border-line text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <kbd class="rounded bg-black/10 px-1 py-0.2 font-mono text-[10px] dark:bg-white/15">E</kbd>
                    <span>Erase</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('brush');
                      setBrushMode('restore');
                    }}
                    class={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors duration-100 ${
                      viewMode === 'brush' && brushMode === 'restore'
                        ? 'bg-verified text-white'
                        : 'border border-line text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <kbd class="rounded bg-black/10 px-1 py-0.2 font-mono text-[10px] dark:bg-white/15">R</kbd>
                    <span>Restore</span>
                  </button>
                  <button
                    type="button"
                    title="Color-aware brush: targets pixels matching the color under your cursor"
                    onClick={() => {
                      setViewMode('brush');
                      setSmartEdgeBrush((v) => !v);
                    }}
                    class={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors duration-100 ${
                      smartEdgeBrush
                        ? 'border border-accent bg-accent-soft text-accent-text'
                        : 'border border-line text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    Edge-Aware
                  </button>
                  <button
                    type="button"
                    title="Show faint ghost of original background behind transparent areas (G)"
                    onClick={() => {
                      setViewMode('brush');
                      setShowMaskOverlay(false);
                      setShowOriginalGhost((v) => !v);
                    }}
                    class={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors duration-100 ${
                      showOriginalGhost && !showMaskOverlay
                        ? 'bg-action text-action-ink'
                        : 'border border-line text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <kbd class="rounded bg-black/10 px-1 py-0.2 font-mono text-[10px] dark:bg-white/15">G</kbd>
                    <span>Ghost</span>
                  </button>
                  <button
                    type="button"
                    title="Toggle high-contrast alpha mask overlay (M)"
                    onClick={() => {
                      setViewMode('brush');
                      setShowMaskOverlay((v) => !v);
                    }}
                    class={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors duration-100 ${
                      showMaskOverlay
                        ? 'bg-accent text-accent-ink'
                        : 'border border-line text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <kbd class="rounded bg-black/10 px-1 py-0.2 font-mono text-[10px] dark:bg-white/15">M</kbd>
                    <span>Mask</span>
                  </button>
                </div>

                <div class="flex items-center gap-2 text-[11px] text-ink-2">
                  <label class="flex items-center gap-1.5">
                    <span>Size</span>
                    <input
                      type="range"
                      min={4}
                      max={120}
                      value={brushSize}
                      onInput={(e) => setBrushSize(Number(e.currentTarget.value))}
                      class="w-16 accent-accent"
                    />
                    <span class="w-6 font-mono tabular-nums">{brushSize}</span>
                  </label>
                  <label class="hidden items-center gap-1 sm:flex">
                    <select
                      aria-label="Canvas Zoom"
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.currentTarget.value))}
                      class="rounded border border-line bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink tabular-nums"
                    >
                      <option value={50}>50%</option>
                      <option value={100}>100%</option>
                      <option value={150}>150%</option>
                      <option value={200}>200%</option>
                      <option value={300}>300%</option>
                      <option value={400}>400%</option>
                    </select>
                  </label>
                </div>

                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={activeItem.historyIdx <= 0}
                    aria-label="Undo"
                    class="cursor-pointer rounded p-1.5 text-ink-2 hover:bg-surface-subtle hover:text-ink disabled:opacity-35"
                  >
                    <IconUndo size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={activeItem.historyIdx >= activeItem.history.length - 1}
                    aria-label="Redo"
                    class="cursor-pointer rounded p-1.5 text-ink-2 hover:bg-surface-subtle hover:text-ink disabled:opacity-35"
                  >
                    <IconRedo size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={handleResetMask}
                    title="Reset mask to model output"
                    aria-label="Reset mask"
                    class="cursor-pointer rounded p-1.5 text-ink-2 hover:bg-surface-subtle hover:text-ink"
                  >
                    <IconRotate size={15} />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Inspector Panel (4/12) */}
            <aside class="shadow-workbench flex h-fit flex-col rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-4">
              {/* 1-Click Intent Quick Styles */}
              <div class="mb-3.5 border-b border-line pb-3.5">
                <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  Quick Styles
                </p>
                <div class="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['cutout', 'Cutout'],
                      ['white', 'White'],
                      ['ecommerce', 'E-Commerce'],
                      ['headshot', 'Headshot'],
                      ['sticker', 'Sticker'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => applyQuickStyle(id)}
                      class="min-h-[28px] cursor-pointer rounded-md border border-line bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-ink-2 transition-colors duration-100 hover:border-accent hover:text-accent-text"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Fill Controls */}
              <div>
                <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  Background
                </p>
                <div class="flex items-center gap-0.5 rounded-lg border border-line bg-surface-subtle p-0.5 text-[11px] font-medium">
                  {(
                    [
                      ['transparent', 'Alpha'],
                      ['color', 'Color'],
                      ['gradient', 'Gradient'],
                      ['blur', 'Blur'],
                      ['custom', 'Photo'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        if (id === 'custom' && !customBgImg) customBgInputRef.current?.click();
                        else setBgTab(id);
                      }}
                      class={`min-h-[28px] flex-1 cursor-pointer rounded-md px-1.5 py-1 whitespace-nowrap transition-colors duration-100 ${
                        bgTab === id
                          ? 'bg-surface font-semibold text-ink shadow-xs'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {bgTab === 'transparent' && (
                  <p class="mt-2 text-[11px] text-ink-muted">
                    32-bit RGBA alpha transparency. Use the backdrop controls above the canvas to inspect edges.
                  </p>
                )}

                {bgTab === 'color' && (
                  <div class="mt-2.5 space-y-2">
                    <div class="flex flex-wrap items-center gap-2">
                      {SOLID_SWATCHES.map((sw) => (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.label}
                          onClick={() => setSolidColor(sw.hex)}
                          class={`h-7 w-7 cursor-pointer rounded-md border transition ${
                            solidColor.toLowerCase() === sw.hex
                              ? 'ring-2 ring-accent ring-offset-1 ring-offset-surface'
                              : 'border-line-strong'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                      <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line-strong px-2 py-1 text-[11px] font-medium text-ink">
                        <input
                          type="color"
                          value={solidColor}
                          onInput={(e) => setSolidColor(e.currentTarget.value)}
                          class="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                        />
                        <span class="font-mono uppercase">{solidColor}</span>
                      </label>
                    </div>
                  </div>
                )}

                {bgTab === 'gradient' && (
                  <div class="mt-2.5 space-y-2">
                    <div class="grid grid-cols-3 gap-1.5">
                      {STUDIO_GRADIENTS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setGradientId(g.id)}
                          class={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border p-1 text-[10px] font-medium ${
                            gradientId === g.id
                              ? 'border-accent bg-accent-soft text-accent-text'
                              : 'border-line text-ink-2 hover:border-line-strong'
                          }`}
                        >
                          <span class="h-5 w-full rounded" style={{ background: g.css }} />
                          <span>{g.label}</span>
                        </button>
                      ))}
                    </div>
                    <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                      <span>Angle</span>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        value={gradientAngle}
                        onInput={(e) => setGradientAngle(Number(e.currentTarget.value))}
                        class="w-28 accent-accent"
                      />
                      <span class="w-9 text-right font-mono tabular-nums">{gradientAngle}°</span>
                    </label>
                  </div>
                )}

                {bgTab === 'blur' && (
                  <label class="mt-2.5 flex items-center justify-between gap-2 text-xs text-ink-2">
                    <span>Blur Radius</span>
                    <input
                      type="range"
                      min={4}
                      max={36}
                      value={blurAmount}
                      onInput={(e) => setBlurAmount(Number(e.currentTarget.value))}
                      class="w-28 accent-accent"
                    />
                    <span class="w-8 text-right font-mono tabular-nums">{blurAmount}px</span>
                  </label>
                )}

                {bgTab === 'custom' && (
                  <div class="mt-2.5 space-y-2">
                    <button
                      type="button"
                      onClick={() => customBgInputRef.current?.click()}
                      class="min-h-[36px] w-full cursor-pointer rounded-lg border border-dashed border-line-strong px-3 py-2 text-xs font-semibold text-ink hover:border-accent"
                    >
                      {customBgImg ? 'Replace Background Image' : 'Select Background Image'}
                    </button>
                    {customBgImg && (
                      <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                        <span>Background Blur</span>
                        <input
                          type="range"
                          min={0}
                          max={24}
                          value={customBgBlur}
                          onInput={(e) => setCustomBgBlur(Number(e.currentTarget.value))}
                          class="w-24 accent-accent"
                        />
                        <span class="w-8 text-right font-mono tabular-nums">{customBgBlur}px</span>
                      </label>
                    )}
                  </div>
                )}

                <input
                  ref={customBgInputRef}
                  type="file"
                  accept="image/*"
                  class="sr-only"
                  onChange={(e) => {
                    const f = e.currentTarget.files?.[0];
                    if (!f) return;
                    const img = new Image();
                    img.onload = () => {
                      setCustomBgImg(img);
                      setBgTab('custom');
                    };
                    img.src = URL.createObjectURL(f);
                    e.currentTarget.value = '';
                  }}
                />
              </div>

              {/* Primary Export Actions */}
              <div class="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={handleDownloadActive}
                  data-testid="bg-download-btn"
                  class="flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-3.5 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover active:scale-[0.99]"
                >
                  <IconDownload size={16} />
                  <span class="tabular-nums">
                    Download {format.toUpperCase()}
                    {outputDims ? ` (${outputDims.w}×${outputDims.h})` : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyPng}
                  title="Copy full-resolution PNG to clipboard (⌘C)"
                  class="min-h-[42px] cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-3 py-2.5 text-xs font-semibold text-ink transition-colors duration-100 hover:border-ink/40"
                >
                  {copiedFeedback ? 'Copied' : 'Copy'}
                </button>
              </div>

              {/* Collapsible Inspector Accordions */}
              <div class="mt-4">
                <CollapsibleSection
                  title="Shadow & Outline"
                  badge={shadowPreset !== 'none' || outlineEnabled ? 'Active' : undefined}
                  defaultOpen={initOutlineEnabled || initShadowPreset !== 'none'}
                >
                  <div class="space-y-3">
                    <div>
                      <p class="mb-1.5 text-[11px] font-medium text-ink-muted">Shadow</p>
                      <div class="grid grid-cols-4 gap-1 text-[11px]">
                        {(
                          [
                            ['none', 'None'],
                            ['soft', 'Soft'],
                            ['elevated', 'Float'],
                            ['contact', 'Ground'],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setShadowPreset(id)}
                            class={`min-h-[30px] cursor-pointer rounded-md border py-1 font-medium ${
                              shadowPreset === id
                                ? 'border-accent bg-accent-soft text-accent-text'
                                : 'border-line text-ink-2 hover:border-line-strong'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {shadowPreset !== 'none' && (
                      <div class="space-y-2">
                        <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                          <span>Opacity</span>
                          <input
                            type="range"
                            min={10}
                            max={80}
                            value={Math.round(shadowOpacity * 100)}
                            onInput={(e) => setShadowOpacity(Number(e.currentTarget.value) / 100)}
                            class="w-24 accent-accent"
                          />
                          <span class="w-8 text-right font-mono tabular-nums">{Math.round(shadowOpacity * 100)}%</span>
                        </label>
                        <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                          <span>Blur</span>
                          <input
                            type="range"
                            min={4}
                            max={50}
                            value={shadowBlur}
                            onInput={(e) => setShadowBlur(Number(e.currentTarget.value))}
                            class="w-24 accent-accent"
                          />
                          <span class="w-8 text-right font-mono tabular-nums">{shadowBlur}px</span>
                        </label>
                      </div>
                    )}

                    <div class="border-t border-line pt-2.5">
                      <label class="flex cursor-pointer items-center justify-between text-xs font-medium text-ink-2">
                        <span>Outline</span>
                        <input
                          type="checkbox"
                          checked={outlineEnabled}
                          onChange={(e) => setOutlineEnabled(e.currentTarget.checked)}
                          class="h-4 w-4 accent-accent"
                        />
                      </label>
                      {outlineEnabled && (
                        <div class="mt-2 space-y-2">
                          <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                            <span>Width</span>
                            <input
                              type="range"
                              min={2}
                              max={28}
                              value={outlineSize}
                              onInput={(e) => setOutlineSize(Number(e.currentTarget.value))}
                              class="w-24 accent-accent"
                            />
                            <span class="w-8 text-right font-mono tabular-nums">{outlineSize}px</span>
                          </label>
                          <div class="flex items-center justify-between text-xs text-ink-2">
                            <span>Color</span>
                            <div class="flex items-center gap-1.5">
                              {['#ffffff', '#141413', '#c83e14', '#facc15'].map((c) => (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() => setOutlineColor(c)}
                                  class={`h-5 w-5 cursor-pointer rounded border ${
                                    outlineColor.toLowerCase() === c ? 'ring-2 ring-accent' : 'border-line-strong'
                                  }`}
                                  style={{ backgroundColor: c }}
                                />
                              ))}
                              <input
                                type="color"
                                value={outlineColor}
                                onInput={(e) => setOutlineColor(e.currentTarget.value)}
                                class="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </CollapsibleSection>

                <CollapsibleSection
                  title="Edge Refinement"
                  badge={decontamStrength > 0 ? `${Math.round(decontamStrength * 100)}%` : 'Raw'}
                >
                  <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                    <span>Color Decontamination</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(decontamStrength * 100)}
                      onInput={(e) => setDecontamStrength(Number(e.currentTarget.value) / 100)}
                      class="w-24 accent-accent"
                    />
                    <span class="w-8 text-right font-mono tabular-nums">{Math.round(decontamStrength * 100)}%</span>
                  </label>
                  <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                    <span>Guided Edge Snap</span>
                    <input
                      type="checkbox"
                      checked={edgeSnap}
                      onChange={(e) => handleToggleEdgeSnap(e.currentTarget.checked)}
                      class="h-4 w-4 accent-accent"
                    />
                  </label>
                  <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                    <span>Choke / Expand</span>
                    <input
                      type="range"
                      min={-10}
                      max={10}
                      value={choke}
                      onInput={(e) => setChoke(Number(e.currentTarget.value))}
                      class="w-24 accent-accent"
                    />
                    <span class="w-8 text-right font-mono tabular-nums">{choke}</span>
                  </label>
                  <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                    <span>Edge Feather</span>
                    <input
                      type="range"
                      min={0}
                      max={6}
                      value={feather}
                      onInput={(e) => setFeather(Number(e.currentTarget.value))}
                      class="w-24 accent-accent"
                    />
                    <span class="w-8 text-right font-mono tabular-nums">{feather}px</span>
                  </label>
                  <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                    <span>Brush Softness</span>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      value={Math.round(brushFeather * 100)}
                      onInput={(e) => setBrushFeather(Number(e.currentTarget.value) / 100)}
                      class="w-24 accent-accent"
                    />
                    <span class="w-8 text-right font-mono tabular-nums">{Math.round(brushFeather * 100)}%</span>
                  </label>
                </CollapsibleSection>

                <CollapsibleSection title="Canvas & Crop" badge={cropPreset !== 'original' ? cropPreset : undefined}>
                  <div class="grid grid-cols-1 gap-1.5">
                    {CROP_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setCropPreset(p.id);
                          if (p.id !== 'original') setViewMode('cutout');
                          if (p.defaultBg && bgTab === 'transparent') {
                            setBgTab('color');
                            setSolidColor(p.defaultBg);
                          }
                        }}
                        class={`flex min-h-[34px] cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                          cropPreset === p.id
                            ? 'border-accent bg-accent-soft font-semibold text-accent-text'
                            : 'border-line text-ink-2 hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        <span>{p.label}</span>
                        <span class="font-mono text-[10px] text-ink-muted">{p.note}</span>
                      </button>
                    ))}
                  </div>
                  {cropPreset !== 'original' && (
                    <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                      <span>Padding</span>
                      <input
                        type="range"
                        min={0}
                        max={35}
                        value={paddingPct}
                        onInput={(e) => setPaddingPct(Number(e.currentTarget.value))}
                        class="w-24 accent-accent"
                      />
                      <span class="w-8 text-right font-mono tabular-nums">{paddingPct}%</span>
                    </label>
                  )}
                </CollapsibleSection>

                <CollapsibleSection
                  title="Segmentation Model"
                  badge={activeItem.modelId === 'birefnet-lite-fp16' ? 'BiRefNet' : 'ORMBG'}
                >
                  <div class="grid grid-cols-1 gap-1.5 text-xs">
                    {(
                      [
                        {
                          id: 'auto',
                          title: 'Auto (Recommended)',
                          desc: 'BiRefNet Lite on WebGPU · ORMBG on CPU/WASM',
                        },
                        {
                          id: 'birefnet-lite-fp16',
                          title: 'BiRefNet Lite (118 MB)',
                          desc: 'Highest fidelity for hair, fur, and intricate contours',
                        },
                        {
                          id: 'ormbg-q8',
                          title: 'ORMBG Quantized (42 MB)',
                          desc: 'Fast low-memory WASM SIMD segmentation',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleRerunActiveModel(opt.id)}
                        class={`cursor-pointer rounded-lg border p-2 text-left transition-colors duration-100 ${
                          modelPref === opt.id
                            ? 'border-accent bg-accent-soft'
                            : 'border-line hover:border-line-strong'
                        }`}
                      >
                        <p class="font-semibold text-ink">{opt.title}</p>
                        <p class="text-[10px] text-ink-muted">{opt.desc}</p>
                      </button>
                    ))}
                  </div>
                </CollapsibleSection>

                <CollapsibleSection title="Export Format" badge={format.toUpperCase()}>
                  <div class="grid grid-cols-3 gap-1.5 text-xs">
                    {(['png', 'webp', 'jpg'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setFormat(fmt)}
                        class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-mono font-semibold uppercase ${
                          format === fmt
                            ? 'border-accent bg-accent-soft text-accent-text'
                            : 'border-line text-ink-2 hover:border-line-strong'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                  {format !== 'png' && (
                    <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                      <span>Quality</span>
                      <input
                        type="range"
                        min={60}
                        max={100}
                        value={exportQuality}
                        onInput={(e) => setExportQuality(Number(e.currentTarget.value))}
                        class="w-24 accent-accent"
                      />
                      <span class="w-8 text-right font-mono tabular-nums">{exportQuality}%</span>
                    </label>
                  )}
                </CollapsibleSection>
              </div>
            </aside>
          </div>

          {/* Bottom Batch Queue Filmstrip + Zero-Copy OPFS Chaining */}
          <div class="space-y-3">
            {items.length > 1 && (
              <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3">
                <div class="flex items-center gap-2 overflow-x-auto pb-1">
                  {items.map((it) => (
                    <div key={it.id} class="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveId(it.id)}
                        class={`h-14 w-14 cursor-pointer overflow-hidden rounded-lg border-2 ${
                          it.id === activeItem.id ? 'border-accent' : 'border-line'
                        }`}
                      >
                        <img src={it.originalUrl} alt={it.file.name} class="h-full w-full object-cover" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${it.file.name}`}
                        onClick={() => handleRemoveItem(it.id)}
                        class="absolute -top-1.5 -right-1.5 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-action text-[10px] font-bold text-action-ink hover:bg-danger hover:text-white"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <div class="flex flex-wrap items-center gap-3">
                  <span class="text-[11px] text-ink-muted">Active style &amp; format apply to all {items.length} images</span>
                  <button
                    type="button"
                    disabled={zipping}
                    onClick={handleDownloadZip}
                    class="min-h-[38px] cursor-pointer rounded-lg bg-action px-3.5 py-2 text-xs font-semibold text-action-ink hover:bg-action-hover"
                  >
                    {zipping ? 'Packing ZIP…' : `Download All (${items.length}) .ZIP`}
                  </button>
                </div>
              </div>
            )}

            <ChainBar sourceTool="bg-remover" targetSlugs={bgRemoverLite.chainTargets} getFiles={getExportFilesForChain} />
          </div>
        </div>
      )}
    </div>
  );
}
