import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, detectDeviceProfile, getAdaptiveMaxFileSizeMB, getToolLiteById } from '@allmytools/core-shell/client';
import { readAndPurgeHandoff, recordVerifiedEngine } from '@allmytools/storage-opfs';
import { WorkerRpcClient } from '@allmytools/worker-bridge';
import {
  Dropzone,
  SplitSlider,
  CollapsibleSection,
  TelemetryPill,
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
  baseAlpha: Uint8ClampedArray;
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
  { hex: '#0f172a', label: 'Obsidian' },
  { hex: '#e2e8f0', label: 'Studio' },
  { hex: '#fef3c7', label: 'Cream' },
  { hex: '#0d9488', label: 'Teal' },
];

const EXTRA_SAMPLES = [
  { label: 'Portrait (Hair)', url: '/samples/sample-portrait.jpg', name: 'sample-portrait.jpg' },
  { label: 'Product (Sneakers)', url: '/samples/sample-product.jpg', name: 'sample-product.jpg' },
  { label: 'Pet (Puppies)', url: '/samples/sample-pet.jpg', name: 'sample-pet.jpg' },
];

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

export default function BgRemoverStudio({ initialConfig }: BgRemoverStudioProps) {
  const rpcRef = useRef<WorkerRpcClient | null>(null);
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

  const hasPresetLock =
    initBgTab !== 'transparent' ||
    initCrop !== 'original' ||
    initOutlineEnabled ||
    initShadowPreset !== 'none';

  const [items, setItems] = useState<ProcessedItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ percent: number; message: string; telemetry?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [telemetryLabel, setTelemetryLabel] = useState('Detecting GPU / WASM…');
  const [hwWebGpu, setHwWebGpu] = useState<boolean | null>(null);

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

  const ensureRpc = () => {
    if (!rpcRef.current) {
      rpcRef.current = new WorkerRpcClient(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
    }
    return rpcRef.current;
  };

  useEffect(() => {
    // Probe real hardware WebGPU inside worker (rejects slow SwiftShader fallback adapters)
    const rpc = ensureRpc();
    rpc
      .call<{ webgpu: boolean; gpuLabel: string; recommendedModel: ResolvedModelId }>('probeCapabilities', {})
      .then((cap) => {
        setHwWebGpu(cap.webgpu);
        setTelemetryLabel(
          cap.webgpu ? `${cap.gpuLabel} · BiRefNet HD Ready` : 'WASM SIMD · ORMBG Fast Ready'
        );
        // Zero-network silent pre-warm if model is already cached in OPFS (instant ~2s first cutout)
        window.setTimeout(() => {
          rpc
            .call<{ warmed: boolean; modelId?: ResolvedModelId; verifiedEngine?: RemoveBgResult['verifiedEngine'] }>('warmIfCached', {})
            .then((warm) => {
              if (warm.warmed && warm.verifiedEngine) {
                recordVerifiedEngine(warm.verifiedEngine);
                const label = warm.modelId === 'birefnet-lite-fp16' ? 'BiRefNet HD Warm' : 'ORMBG Warm';
                setTelemetryLabel(`${cap.webgpu ? cap.gpuLabel : 'WASM SIMD'} · ${label}`);
              }
            })
            .catch(() => {});
        }, 350);
      })
      .catch(() => {
        const profile = detectDeviceProfile();
        setHwWebGpu(profile.supportsWebGPU);
        setTelemetryLabel(profile.supportsWebGPU ? 'WebGPU · BiRefNet HD Ready' : 'WASM SIMD · ORMBG Ready');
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
      if (prevSplitUrlRef.current) URL.revokeObjectURL(prevSplitUrlRef.current);
      if (prevCutoutUrlRef.current && prevCutoutUrlRef.current !== prevSplitUrlRef.current) {
        URL.revokeObjectURL(prevCutoutUrlRef.current);
      }
      rpcRef.current?.terminate();
    };
  }, []);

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
    const buffer = await file.arrayBuffer();
    const res = await rpc.call<RemoveBgResult>(
      'removeBackground',
      {
        imageBytes: buffer,
        mimeType: file.type || 'image/jpeg',
        modelId: chosenModel,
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
      baseAlpha: new Uint8ClampedArray(chosenAlpha),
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
    const chosenModel = overrideModel || modelPref;
    const batch = incoming.slice(0, bgRemoverLite.maxBatchCount);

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
    triggerBlobDownload(blob, `${stripExt(activeItem.file.name)}-nobg.${ext}`, blob.type);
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
      triggerBlobDownload(zipped, `allmytools-cutouts-${items.length}.zip`, 'application/zip');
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
    if (bgTab === 'blur' || bgTab === 'custom') return { backgroundStyle: undefined, backdropClass: 'bg-slate-100 dark:bg-slate-900' };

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

  return (
    <div class="space-y-4">
      {/* Sub-header live WebGPU / WASM compute telemetry bar */}
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
          {activeItem
            ? `${activeItem.file.name} · ${activeItem.width}×${activeItem.height}px (${formatBytes(activeItem.file.size)})`
            : 'Free full-resolution HD · BiRefNet WebGPU + ORMBG · Zero credits'}
        </span>
        <TelemetryPill label={telemetryLabel} tone={progress ? 'compute' : 'ready'} />
      </div>

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} telemetry={progress.telemetry} />}
      {error && (
        <div
          role="alert"
          class="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {!activeItem ? (
        <div class="space-y-3">
          <Dropzone
            accept="image/jpeg,image/png,image/webp,image/avif,image/bmp"
            multiple
            maxFileSizeMB={maxSizeMB}
            maxBatchCount={20}
            badgeText={
              hasPresetLock
                ? undefined
                : hwWebGpu === false
                  ? 'FULL NATIVE HD · ORMBG WASM'
                  : 'FULL NATIVE HD · BIREFNET WEBGPU'
            }
            title="Drop up to 20 images here — or paste Ctrl+V"
            subtitle="JPG, PNG, WebP, AVIF, BMP · Zero uploads · Multi-level hair decontamination + Magic Edge Brush"
            ctaLabel="Choose Images Locally"
            sampleLabel="Try Sample Portrait"
            sampleUrl="/samples/sample-portrait.jpg"
            sampleName="sample-portrait.jpg"
            onFiles={processFiles}
            onError={setError}
          />

          {/* 1-click real photo sample gallery for instant quality verification */}
          <div class="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span class="font-medium">Or test on real photos:</span>
            {EXTRA_SAMPLES.map((s) => (
              <button
                key={s.url}
                type="button"
                onClick={() => handleLoadSampleUrl(s.url, s.name)}
                class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-teal-500 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-400"
              >
                <img src={s.url} alt="" class="h-4 w-4 rounded-xs object-cover" loading="lazy" />
                {s.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div class="space-y-4">
          {activeItem.safariScaled && (
            <div class="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              Safari 16 MP Safe Mode: Image was automatically scaled to {activeItem.width}×{activeItem.height}px to avoid iOS canvas memory limits.
            </div>
          )}

          {activeItem.fallbackNote && (
            <div class="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200">
              {activeItem.fallbackNote}
            </div>
          )}

          {/* Two-panel Pro Studio: 66% Interactive Canvas / 34% Inspector */}
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left/Center Canvas (8/12) */}
            <div class="space-y-3 lg:col-span-8">
              <div class="flex flex-wrap items-center justify-between gap-2">
                {/* View mode switcher */}
                <div class="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
                  {[
                    { id: 'split', label: 'Before / After' },
                    { id: 'cutout', label: 'Cutout' },
                    { id: 'brush', label: 'Brush Refine' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setViewMode(tab.id as 'split' | 'cutout' | 'brush')}
                      class={`cursor-pointer rounded-md px-3 py-1 transition ${
                        viewMode === tab.id
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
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
                      class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                      title="Preview backdrop (does not affect transparent PNG export)"
                    >
                      <span class="mr-1 text-[10px] font-semibold text-slate-500 uppercase">QA</span>
                      {[
                        { id: 'checker-light', label: 'Light checkerboard', cls: 'bg-checkerboard' },
                        { id: 'checker-dark', label: 'Dark checkerboard', cls: 'bg-checkerboard-dark' },
                        { id: 'black', label: 'Pure black QA backdrop', cls: 'bg-black' },
                        { id: 'white', label: 'Pure white QA backdrop', cls: 'bg-white' },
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
                              ? 'ring-2 ring-teal-500 ring-offset-1 dark:ring-offset-slate-900'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    + Add ({items.length}/20)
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

                  <button
                    type="button"
                    onClick={() => {
                      for (const it of items) URL.revokeObjectURL(it.originalUrl);
                      setItems([]);
                      setActiveId(null);
                      setError(null);
                    }}
                    title="Clear workspace and start over with new images"
                    class="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-rose-400 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    New
                  </button>
                </div>
              </div>

              {/* Active Viewport */}
              {viewMode === 'split' && splitAfterUrl ? (
                <SplitSlider
                  beforeUrl={activeItem.originalUrl}
                  afterUrl={splitAfterUrl}
                  beforeLabel="Original"
                  afterLabel={bgTab === 'transparent' ? 'Alpha HD' : bgTab === 'blur' ? 'Bokeh Blur' : 'Cutout HD'}
                  backgroundStyle={qaPreviewProps.backgroundStyle}
                  backdropClass={qaPreviewProps.backdropClass || 'bg-checkerboard'}
                />
              ) : viewMode === 'cutout' && cutoutPreviewUrl ? (
                <div
                  data-testid="cutout-preview"
                  class={`relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 ${
                    bgTab === 'transparent'
                      ? qaPreviewProps.backgroundStyle
                        ? ''
                        : qaPreviewProps.backdropClass
                      : 'bg-slate-100/90 p-3 dark:bg-slate-950'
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
                      bgTab !== 'transparent' ? 'rounded-md shadow-md ring-1 ring-slate-900/10 dark:ring-white/10' : 'h-full w-full'
                    }`}
                    draggable={false}
                  />
                  <button
                    type="button"
                    onPointerDown={() => setHoldingOriginal(true)}
                    onPointerUp={() => setHoldingOriginal(false)}
                    onPointerLeave={() => setHoldingOriginal(false)}
                    onPointerCancel={() => setHoldingOriginal(false)}
                    class="absolute top-3 left-3 cursor-pointer rounded-md bg-slate-900/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs select-none transition hover:bg-slate-900"
                  >
                    {holdingOriginal ? 'Showing Original' : 'Hold to Compare'}
                  </button>
                  {outputDims && (
                    <span class="pointer-events-none absolute top-3 right-3 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums backdrop-blur-xs">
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

              {/* Floating Pro Brush & Refinement Toolbar */}
              <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div class="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('brush');
                      setBrushMode('erase');
                    }}
                    class={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      viewMode === 'brush' && brushMode === 'erase'
                        ? 'bg-rose-600 text-white'
                        : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    [E] Erase
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('brush');
                      setBrushMode('restore');
                    }}
                    class={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      viewMode === 'brush' && brushMode === 'restore'
                        ? 'bg-teal-600 text-white'
                        : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    [R] Restore
                  </button>
                  <button
                    type="button"
                    title="Color-aware smart brush: targets only pixels matching the color under your cursor"
                    onClick={() => {
                      setViewMode('brush');
                      setSmartEdgeBrush((v) => !v);
                    }}
                    class={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      smartEdgeBrush
                        ? 'bg-amber-500 text-slate-950'
                        : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    Magic Edge
                  </button>
                  <button
                    type="button"
                    title="Show faint ghost of original background behind transparent areas [G]"
                    onClick={() => {
                      setViewMode('brush');
                      setShowMaskOverlay(false);
                      setShowOriginalGhost((v) => !v);
                    }}
                    class={`cursor-pointer rounded-md px-2 py-1 text-xs font-semibold transition ${
                      showOriginalGhost && !showMaskOverlay
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    [G] Ghost
                  </button>
                  <button
                    type="button"
                    title="Toggle high-contrast alpha mask overlay [M]"
                    onClick={() => {
                      setViewMode('brush');
                      setShowMaskOverlay((v) => !v);
                    }}
                    class={`cursor-pointer rounded-md px-2 py-1 text-xs font-semibold transition ${
                      showMaskOverlay
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    [M] Mask
                  </button>
                </div>

                <div class="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                  <label class="flex items-center gap-1.5">
                    <span>Size</span>
                    <input
                      type="range"
                      min={4}
                      max={120}
                      value={brushSize}
                      onInput={(e) => setBrushSize(Number(e.currentTarget.value))}
                      class="w-16 accent-teal-600"
                    />
                    <span class="w-6 tabular-nums">{brushSize}</span>
                  </label>
                  <label class="hidden items-center gap-1 sm:flex">
                    <select
                      aria-label="Canvas Zoom"
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.currentTarget.value))}
                      class="rounded border border-slate-200 bg-transparent px-1 py-0.5 text-[11px] tabular-nums dark:border-slate-700"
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
                    class="cursor-pointer rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <IconUndo size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={activeItem.historyIdx >= activeItem.history.length - 1}
                    aria-label="Redo"
                    class="cursor-pointer rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <IconRedo size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={handleResetMask}
                    title="Reset mask to AI output"
                    aria-label="Reset mask"
                    class="cursor-pointer rounded p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <IconRotate size={15} />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Inspector Panel (4/12) */}
            <aside class="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
              {/* Primary 1-Click Background Studio */}
              <div>
                <p class="mb-2 text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300">
                  Background Studio
                </p>
                <div class="grid grid-cols-5 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800">
                  {(
                    [
                      ['transparent', 'Alpha'],
                      ['color', 'Color'],
                      ['gradient', 'Grad'],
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
                      class={`cursor-pointer rounded-md py-1 transition ${
                        bgTab === id
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Quick visual swatches per tab */}
                {bgTab === 'transparent' && (
                  <p class="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    True 32-bit RGBA alpha transparency. Switch QA dots above the canvas to inspect edges on light, dark, or green.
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
                          class={`h-7 w-7 cursor-pointer rounded-lg border transition ${
                            solidColor.toLowerCase() === sw.hex
                              ? 'ring-2 ring-teal-600 ring-offset-1 dark:ring-offset-slate-900'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                      <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">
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
                              ? 'border-teal-600 bg-teal-50/50 text-teal-900 dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-200'
                              : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span class="h-5 w-full rounded" style={{ background: g.css }} />
                          <span>{g.label}</span>
                        </button>
                      ))}
                    </div>
                    <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <span>Angle</span>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        value={gradientAngle}
                        onInput={(e) => setGradientAngle(Number(e.currentTarget.value))}
                        class="w-28 accent-teal-600"
                      />
                      <span class="w-9 text-right tabular-nums">{gradientAngle}°</span>
                    </label>
                  </div>
                )}

                {bgTab === 'blur' && (
                  <label class="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span>Optical Bokeh Blur</span>
                    <input
                      type="range"
                      min={4}
                      max={36}
                      value={blurAmount}
                      onInput={(e) => setBlurAmount(Number(e.currentTarget.value))}
                      class="w-28 accent-teal-600"
                    />
                    <span class="w-8 text-right tabular-nums">{blurAmount}px</span>
                  </label>
                )}

                {bgTab === 'custom' && (
                  <div class="mt-2.5 space-y-2">
                    <button
                      type="button"
                      onClick={() => customBgInputRef.current?.click()}
                      class="w-full cursor-pointer rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-teal-500 dark:border-slate-700 dark:text-slate-200"
                    >
                      {customBgImg ? 'Replace Background Image' : 'Choose Background Photo Locally'}
                    </button>
                    {customBgImg && (
                      <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                        <span>BG Depth Blur</span>
                        <input
                          type="range"
                          min={0}
                          max={24}
                          value={customBgBlur}
                          onInput={(e) => setCustomBgBlur(Number(e.currentTarget.value))}
                          class="w-24 accent-teal-600"
                        />
                        <span class="w-8 text-right tabular-nums">{customBgBlur}px</span>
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
                  class="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-600 px-3.5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700 active:scale-[0.99] dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                >
                  <IconDownload size={16} />
                  <span>
                    Download {format.toUpperCase()}
                    {outputDims ? ` (${outputDims.w}×${outputDims.h})` : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyPng}
                  title="Copy full-resolution PNG to clipboard (⌘C)"
                  class="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-xs font-semibold text-slate-700 transition hover:border-teal-500 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {copiedFeedback ? '✓ Copied' : 'Copy'}
                </button>
              </div>

              {/* Collapsible Pro Inspector Accordions (100% Unlocked) */}
              <div class="mt-4">
                <CollapsibleSection
                  title="Shadow & Sticker Outline"
                  badge={shadowPreset !== 'none' || outlineEnabled ? 'Active' : undefined}
                  defaultOpen={initOutlineEnabled || initShadowPreset !== 'none'}
                >
                  <div class="space-y-3">
                    <div>
                      <p class="mb-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">Studio Shadow</p>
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
                            class={`cursor-pointer rounded-lg border py-1 font-medium ${
                              shadowPreset === id
                                ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-200'
                                : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {shadowPreset !== 'none' && (
                      <div class="space-y-2">
                        <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <span>Shadow Opacity</span>
                          <input
                            type="range"
                            min={10}
                            max={80}
                            value={Math.round(shadowOpacity * 100)}
                            onInput={(e) => setShadowOpacity(Number(e.currentTarget.value) / 100)}
                            class="w-24 accent-teal-600"
                          />
                          <span class="w-8 text-right tabular-nums">{Math.round(shadowOpacity * 100)}%</span>
                        </label>
                        <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <span>Shadow Softness</span>
                          <input
                            type="range"
                            min={4}
                            max={50}
                            value={shadowBlur}
                            onInput={(e) => setShadowBlur(Number(e.currentTarget.value))}
                            class="w-24 accent-teal-600"
                          />
                          <span class="w-8 text-right tabular-nums">{shadowBlur}px</span>
                        </label>
                      </div>
                    )}

                    <div class="border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      <label class="flex cursor-pointer items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                        <span>Die-Cut Sticker Outline</span>
                        <input
                          type="checkbox"
                          checked={outlineEnabled}
                          onChange={(e) => setOutlineEnabled(e.currentTarget.checked)}
                          class="h-4 w-4 accent-teal-600"
                        />
                      </label>
                      {outlineEnabled && (
                        <div class="mt-2 space-y-2">
                          <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                            <span>Thickness</span>
                            <input
                              type="range"
                              min={2}
                              max={28}
                              value={outlineSize}
                              onInput={(e) => setOutlineSize(Number(e.currentTarget.value))}
                              class="w-24 accent-teal-600"
                            />
                            <span class="w-8 text-right tabular-nums">{outlineSize}px</span>
                          </label>
                          <div class="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                            <span>Outline Color</span>
                            <div class="flex items-center gap-1.5">
                              {['#ffffff', '#0f172a', '#0d9488', '#facc15'].map((c) => (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() => setOutlineColor(c)}
                                  class={`h-5 w-5 cursor-pointer rounded border ${
                                    outlineColor.toLowerCase() === c ? 'ring-2 ring-teal-600' : 'border-slate-300'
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
                  title="Edge Matting & Decontamination"
                  badge={decontamStrength > 0 ? `${Math.round(decontamStrength * 100)}%` : 'Raw'}
                >
                  <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span>Color Decontamination</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(decontamStrength * 100)}
                      onInput={(e) => setDecontamStrength(Number(e.currentTarget.value) / 100)}
                      class="w-24 accent-teal-600"
                    />
                    <span class="w-8 text-right tabular-nums">{Math.round(decontamStrength * 100)}%</span>
                  </label>
                  <label class="flex cursor-pointer items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                    <span>Native-Res Guided Edge Snap</span>
                    <input
                      type="checkbox"
                      checked={edgeSnap}
                      onChange={(e) => handleToggleEdgeSnap(e.currentTarget.checked)}
                      class="h-4 w-4 accent-teal-600"
                    />
                  </label>
                  <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span>Edge Choke / Expand</span>
                    <input
                      type="range"
                      min={-10}
                      max={10}
                      value={choke}
                      onInput={(e) => setChoke(Number(e.currentTarget.value))}
                      class="w-24 accent-teal-600"
                    />
                    <span class="w-8 text-right tabular-nums">{choke}</span>
                  </label>
                  <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span>Edge Feather</span>
                    <input
                      type="range"
                      min={0}
                      max={6}
                      value={feather}
                      onInput={(e) => setFeather(Number(e.currentTarget.value))}
                      class="w-24 accent-teal-600"
                    />
                    <span class="w-8 text-right tabular-nums">{feather}px</span>
                  </label>
                  <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span>Brush Softness</span>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      value={Math.round(brushFeather * 100)}
                      onInput={(e) => setBrushFeather(Number(e.currentTarget.value) / 100)}
                      class="w-24 accent-teal-600"
                    />
                    <span class="w-8 text-right tabular-nums">{Math.round(brushFeather * 100)}%</span>
                  </label>
                </CollapsibleSection>

                <CollapsibleSection title="Smart Preset & Auto-Crop" badge={cropPreset !== 'original' ? cropPreset : undefined}>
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
                        class={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                          cropPreset === p.id
                            ? 'border-teal-600 bg-teal-50/70 font-semibold text-teal-900 dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-200'
                            : 'border-slate-200 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span>{p.label}</span>
                        <span class="text-[10px] text-slate-500">{p.note}</span>
                      </button>
                    ))}
                  </div>
                  {cropPreset !== 'original' && (
                    <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <span>Padding / Headroom</span>
                      <input
                        type="range"
                        min={0}
                        max={35}
                        value={paddingPct}
                        onInput={(e) => setPaddingPct(Number(e.currentTarget.value))}
                        class="w-24 accent-teal-600"
                      />
                      <span class="w-8 text-right tabular-nums">{paddingPct}%</span>
                    </label>
                  )}
                </CollapsibleSection>

                <CollapsibleSection
                  title="AI Engine"
                  badge={activeItem.modelId === 'birefnet-lite-fp16' ? 'BiRefNet HD' : 'ORMBG q8'}
                >
                  <div class="grid grid-cols-1 gap-1.5 text-xs">
                    {(
                      [
                        {
                          id: 'auto',
                          title: 'Auto (Recommended)',
                          desc: 'BiRefNet Lite HD on WebGPU · ORMBG on CPU/WASM',
                        },
                        {
                          id: 'birefnet-lite-fp16',
                          title: 'BiRefNet Lite HD (MIT · 118 MB)',
                          desc: 'Best hair, fur, spokes & complex edges (WebGPU)',
                        },
                        {
                          id: 'ormbg-q8',
                          title: 'ORMBG Fast (Apache-2.0 · 42 MB)',
                          desc: 'Universal low-RAM WASM SIMD engine',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleRerunActiveModel(opt.id)}
                        class={`cursor-pointer rounded-lg border p-2 text-left transition ${
                          modelPref === opt.id
                            ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/40'
                            : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        <p class="font-semibold text-slate-900 dark:text-slate-100">{opt.title}</p>
                        <p class="text-[10px] text-slate-500 dark:text-slate-400">{opt.desc}</p>
                      </button>
                    ))}
                  </div>
                </CollapsibleSection>

                <CollapsibleSection title="Export Format" badge={format.toUpperCase()}>
                  <div class="grid grid-cols-3 gap-2 text-xs">
                    {(['png', 'webp', 'jpg'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setFormat(fmt)}
                        class={`cursor-pointer rounded-lg border py-1.5 font-semibold uppercase ${
                          format === fmt
                            ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-200'
                            : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                  {format !== 'png' && (
                    <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <span>Quality</span>
                      <input
                        type="range"
                        min={60}
                        max={100}
                        value={exportQuality}
                        onInput={(e) => setExportQuality(Number(e.currentTarget.value))}
                        class="w-24 accent-teal-600"
                      />
                      <span class="w-8 text-right tabular-nums">{exportQuality}%</span>
                    </label>
                  )}
                </CollapsibleSection>
              </div>
            </aside>
          </div>

          {/* Bottom Batch Queue Filmstrip + Zero-Copy OPFS Chaining */}
          <div class="space-y-3">
            {items.length > 1 && (
              <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div class="flex items-center gap-2 overflow-x-auto pb-1">
                  {items.map((it) => (
                    <div key={it.id} class="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveId(it.id)}
                        class={`h-14 w-14 cursor-pointer overflow-hidden rounded-lg border-2 ${
                          it.id === activeItem.id ? 'border-teal-600' : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <img src={it.originalUrl} alt={it.file.name} class="h-full w-full object-cover" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${it.file.name}`}
                        onClick={() => handleRemoveItem(it.id)}
                        class="absolute -top-1.5 -right-1.5 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white hover:bg-rose-600"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={zipping}
                  onClick={handleDownloadZip}
                  class="cursor-pointer rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                >
                  {zipping ? 'Packing ZIP…' : `Download All (${items.length}) .ZIP`}
                </button>
              </div>
            )}

            <ChainBar sourceTool="bg-remover" targetSlugs={bgRemoverLite.chainTargets} getFiles={getExportFilesForChain} />
          </div>
        </div>
      )}
    </div>
  );
}
