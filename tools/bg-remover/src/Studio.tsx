import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, detectDeviceProfile, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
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
import { bgRemoverManifest } from '../manifest';
import { decontaminateForeground, refineAlphaMatte } from './decontamination';
import { CROP_PRESETS, detectSubjectBounds, computePresetPlacement, type CropPresetId } from './preset-crop';
import { BrushCanvas, type BrushMode } from './BrushCanvas';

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
  baseAlpha: Uint8ClampedArray;
  alpha: Uint8ClampedArray;
  history: Uint8ClampedArray[];
  historyIdx: number;
  provider: 'webgpu' | 'wasm';
  modelId: string;
  elapsedMs: number;
  safariScaled: boolean;
}

type BgFillMode = 'transparent' | '#ffffff' | '#0f172a' | '#e2e8f0' | 'blur' | 'custom';

function composeOutputCanvas(
  item: ProcessedItem,
  opts: {
    decontamination: boolean;
    choke: number;
    feather: number;
    bgFill: BgFillMode;
    blurAmount: number;
    customBgImg: HTMLImageElement | null;
    cropPreset: CropPresetId;
    paddingPct: number;
  }
): HTMLCanvasElement {
  const { width, height, originalRgba, alpha } = item;
  const refinedAlpha =
    opts.choke !== 0 || opts.feather > 0 ? refineAlphaMatte(alpha, width, height, opts.choke, opts.feather) : alpha;

  const fgPixels = opts.decontamination
    ? decontaminateForeground(originalRgba, refinedAlpha, width, height)
    : (() => {
        const copy = new Uint8ClampedArray(originalRgba);
        for (let i = 0; i < width * height; i++) copy[i * 4 + 3] = refinedAlpha[i];
        return copy;
      })();

  const fgCanvas = document.createElement('canvas');
  fgCanvas.width = width;
  fgCanvas.height = height;
  const fgCtx = fgCanvas.getContext('2d')!;
  fgCtx.putImageData(new ImageData(fgPixels as unknown as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0);

  const spec = CROP_PRESETS.find((c) => c.id === opts.cropPreset) || CROP_PRESETS[0];
  const bounds = spec.id === 'original' ? { x: 0, y: 0, width, height } : detectSubjectBounds(refinedAlpha, width, height);
  const placement = computePresetPlacement(width, height, bounds, spec, opts.paddingPct);

  const out = document.createElement('canvas');
  out.width = placement.canvasW;
  out.height = placement.canvasH;
  const ctx = out.getContext('2d')!;

  if (opts.bgFill === '#ffffff' || opts.bgFill === '#0f172a' || opts.bgFill === '#e2e8f0') {
    ctx.fillStyle = opts.bgFill;
    ctx.fillRect(0, 0, out.width, out.height);
  } else if (opts.bgFill === 'blur') {
    const origCanvas = document.createElement('canvas');
    origCanvas.width = width;
    origCanvas.height = height;
    origCanvas.getContext('2d')!.putImageData(new ImageData(originalRgba as unknown as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0);
    ctx.filter = `blur(${opts.blurAmount}px)`;
    ctx.drawImage(origCanvas, placement.dx - 16, placement.dy - 16, placement.dw + 32, placement.dh + 32);
    ctx.filter = 'none';
  } else if (opts.bgFill === 'custom' && opts.customBgImg) {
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
    ctx.drawImage(opts.customBgImg, bx, by, bw, bh);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(fgCanvas, placement.dx, placement.dy, placement.dw, placement.dh);
  return out;
}

export default function BgRemoverStudio({ initialConfig }: BgRemoverStudioProps) {
  const rpcRef = useRef<WorkerRpcClient | null>(null);
  const customBgInputRef = useRef<HTMLInputElement>(null);

  const initBg = (initialConfig?.background as string) || 'transparent';
  const initCrop = (initialConfig?.cropPreset as CropPresetId) || 'original';
  const initFmt = ((initialConfig?.format as string) || 'png') as 'png' | 'webp' | 'jpg';

  const [items, setItems] = useState<ProcessedItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ percent: number; message: string; telemetry?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [telemetryLabel, setTelemetryLabel] = useState('WebGPU / WASM · Ready');

  // Studio controls
  const [modelId, setModelId] = useState<'ormbg-q8' | 'birefnet-lite-fp16'>('ormbg-q8');
  const [bgFill, setBgFill] = useState<BgFillMode>(
    initBg === '#ffffff' || initBg === '#0f172a' || initBg === '#e2e8f0' ? (initBg as BgFillMode) : 'transparent'
  );
  const [blurAmount, setBlurAmount] = useState(14);
  const [customBgImg, setCustomBgImg] = useState<HTMLImageElement | null>(null);
  const [decontamination, setDecontamination] = useState<boolean>(initialConfig?.decontamination !== false);
  const [choke, setChoke] = useState(0);
  const [feather, setFeather] = useState(0);
  const [cropPreset, setCropPreset] = useState<CropPresetId>(initCrop);
  const [paddingPct, setPaddingPct] = useState(15);
  const [format, setFormat] = useState<'png' | 'webp' | 'jpg'>(initFmt);

  // Brush refine state
  const [viewMode, setViewMode] = useState<'split' | 'brush'>('split');
  const [brushMode, setBrushMode] = useState<BrushMode>('erase');
  const [brushSize, setBrushSize] = useState(28);
  const [brushFeather, setBrushFeather] = useState(0.45);
  const [showMaskOverlay, setShowMaskOverlay] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [zipping, setZipping] = useState(false);
  const [afterPreviewUrl, setAfterPreviewUrl] = useState<string | null>(null);

  const activeItem = useMemo(() => items.find((i) => i.id === activeId) || items[0] || null, [items, activeId]);

  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(bgRemoverManifest), []);

  const ensureRpc = () => {
    if (!rpcRef.current) {
      rpcRef.current = new WorkerRpcClient(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
    }
    return rpcRef.current;
  };

  useEffect(() => {
    const profile = detectDeviceProfile();
    setTelemetryLabel(profile.supportsWebGPU ? 'WebGPU · ORMBG q8 Ready' : 'WASM SIMD · ORMBG q8 Ready');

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
      rpcRef.current?.terminate();
    };
  }, []);

  // Power-user keyboard shortcuts (E, R, M, [, ], Cmd+Z, Cmd+Shift+Z)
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
      } else if (k === '[') {
        setBrushSize((s) => Math.max(4, s - 6));
      } else if (k === ']') {
        setBrushSize((s) => Math.min(120, s + 6));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeItem, items]);

  // Re-compose preview ObjectURL whenever active item or inspector controls change
  useEffect(() => {
    if (!activeItem) {
      setAfterPreviewUrl(null);
      return;
    }
    const canvas = composeOutputCanvas(activeItem, {
      decontamination,
      choke,
      feather,
      bgFill,
      blurAmount,
      customBgImg,
      cropPreset,
      paddingPct,
    });
    let revoked = false;
    let url = '';
    canvas.toBlob((blob) => {
      if (!blob || revoked) return;
      url = URL.createObjectURL(blob);
      setAfterPreviewUrl(url);
    }, 'image/png');
    return () => {
      revoked = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [activeItem, decontamination, choke, feather, bgFill, blurAmount, customBgImg, cropPreset, paddingPct]);

  const processFiles = async (incoming: File[], overrideModel?: 'ormbg-q8' | 'birefnet-lite-fp16') => {
    setError(null);
    const chosenModel = overrideModel || modelId;
    const isSafari = detectDeviceProfile().isSafari;
    const batch = incoming.slice(0, bgRemoverManifest.maxBatchCount);
    const rpc = ensureRpc();

    // Sequential processing protects VRAM on 8 GB laptops & mobile devices
    for (let i = 0; i < batch.length; i++) {
      const file = batch[i];
      try {
        const buffer = await file.arrayBuffer();
        const res = await rpc.call<{
          width: number;
          height: number;
          originalRgba: Uint8ClampedArray;
          alpha: Uint8ClampedArray;
          provider: 'webgpu' | 'wasm';
          modelId: string;
          elapsedMs: number;
          safariScaled: boolean;
        }>(
          'removeBackground',
          {
            imageBytes: buffer,
            mimeType: file.type || 'image/jpeg',
            modelId: chosenModel,
            isSafari,
          },
          {
            onProgress: (ev) => {
              const basePct = (i / batch.length) * 100;
              const slicePct = (ev.percent / 100) * (100 / batch.length);
              setProgress({
                percent: Math.round(basePct + slicePct),
                message: batch.length > 1 ? `[${i + 1}/${batch.length}] ${ev.message}` : ev.message,
                telemetry: ev.telemetry,
              });
            },
          }
        );

        const id = `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
        const origUrl = URL.createObjectURL(file);
        const item: ProcessedItem = {
          id,
          file,
          originalUrl: origUrl,
          width: res.width,
          height: res.height,
          originalRgba: res.originalRgba,
          baseAlpha: new Uint8ClampedArray(res.alpha),
          alpha: res.alpha,
          history: [new Uint8ClampedArray(res.alpha)],
          historyIdx: 0,
          provider: res.provider,
          modelId: res.modelId,
          elapsedMs: res.elapsedMs,
          safariScaled: res.safariScaled,
        };

        setItems((prev) => [...prev, item]);
        if (i === 0) setActiveId(id);
        setTelemetryLabel(
          `${res.provider === 'webgpu' ? 'WebGPU' : 'WASM SIMD'} · ${res.modelId} (${(res.elapsedMs / 1000).toFixed(2)}s)`
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Background removal failed.');
      }
    }
    setProgress(null);
  };

  const updateActiveAlpha = (next: Uint8ClampedArray) => {
    if (!activeItem) return;
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== activeItem.id) return it;
        const truncated = it.history.slice(0, it.historyIdx + 1);
        truncated.push(new Uint8ClampedArray(next));
        if (truncated.length > 20) truncated.shift();
        return { ...it, alpha: next, history: truncated, historyIdx: truncated.length - 1 };
      })
    );
  };

  const handleUndo = () => {
    if (!activeItem || activeItem.historyIdx <= 0) return;
    const nextIdx = activeItem.historyIdx - 1;
    setItems((prev) =>
      prev.map((it) => (it.id === activeItem.id ? { ...it, historyIdx: nextIdx, alpha: new Uint8ClampedArray(it.history[nextIdx]) } : it))
    );
  };

  const handleRedo = () => {
    if (!activeItem || activeItem.historyIdx >= activeItem.history.length - 1) return;
    const nextIdx = activeItem.historyIdx + 1;
    setItems((prev) =>
      prev.map((it) => (it.id === activeItem.id ? { ...it, historyIdx: nextIdx, alpha: new Uint8ClampedArray(it.history[nextIdx]) } : it))
    );
  };

  const handleResetMask = () => {
    if (!activeItem) return;
    updateActiveAlpha(new Uint8ClampedArray(activeItem.baseAlpha));
  };

  const renderItemBlob = async (item: ProcessedItem): Promise<{ blob: Blob; ext: string }> => {
    const outCanvas = composeOutputCanvas(item, {
      decontamination,
      choke,
      feather,
      bgFill: format === 'jpg' && bgFill === 'transparent' ? '#ffffff' : bgFill,
      blurAmount,
      customBgImg,
      cropPreset,
      paddingPct,
    });
    const mime = format === 'webp' ? 'image/webp' : format === 'jpg' ? 'image/jpeg' : 'image/png';
    const blob = await new Promise<Blob>((resolve, reject) =>
      outCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), mime, format === 'png' ? undefined : 0.94)
    );
    return { blob, ext: format };
  };

  const handleDownloadActive = async () => {
    if (!activeItem) return;
    const { blob, ext } = await renderItemBlob(activeItem);
    triggerBlobDownload(blob, `${stripExt(activeItem.file.name)}-nobg.${ext}`, blob.type);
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

  const cssBgPreview =
    bgFill === '#ffffff'
      ? '#ffffff'
      : bgFill === '#0f172a'
        ? '#0f172a'
        : bgFill === '#e2e8f0'
          ? '#e2e8f0'
          : undefined;

  return (
    <div class="space-y-4">
      {/* Sub-header live WebGPU telemetry bar */}
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-slate-600 dark:text-slate-400">
          {activeItem
            ? `${activeItem.file.name} · ${activeItem.width}×${activeItem.height}px (${formatBytes(activeItem.file.size)})`
            : 'Free full-resolution HD · No 500px preview cap · No credits'}
        </span>
        <TelemetryPill label={telemetryLabel} tone={progress ? 'compute' : 'ready'} />
      </div>

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} telemetry={progress.telemetry} />}
      {error && (
        <div role="alert" class="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
          {error}
        </div>
      )}

      {!activeItem ? (
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp"
          multiple
          maxFileSizeMB={maxSizeMB}
          maxBatchCount={20}
          badgeText={bgFill === '#ffffff' ? 'PURE #FFFFFF READY' : cropPreset !== 'original' ? `PRESET: ${cropPreset.toUpperCase()}` : 'FULL NATIVE HD · WEBGPU ORMBG'}
          title="Drop up to 20 images here — or paste Ctrl+V"
          subtitle="JPG, PNG, WebP, AVIF, BMP · Zero uploads · Edge decontamination + Erase/Restore brushes"
          ctaLabel="Choose Images Locally"
          sampleLabel="Try Sample Portrait"
          sampleUrl="/samples/sample-portrait.jpg"
          sampleName="sample-portrait.jpg"
          onFiles={processFiles}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          {activeItem.safariScaled && (
            <div class="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              Safari 16 MP Safe Mode: Image was automatically scaled to {activeItem.width}×{activeItem.height}px to avoid iOS canvas memory limits.
            </div>
          )}

          {/* Two-panel Studio: 65% Canvas / 35% Inspector */}
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left/Center Canvas (8/12 ≈ 66%) */}
            <div class="space-y-3 lg:col-span-8">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setViewMode('split')}
                    class={`cursor-pointer rounded-md px-3 py-1 transition ${
                      viewMode === 'split'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                    }`}
                  >
                    Before / After Split
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('brush')}
                    class={`cursor-pointer rounded-md px-3 py-1 transition ${
                      viewMode === 'brush'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                    }`}
                  >
                    Brush Refine
                  </button>
                </div>

                <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  + Add Images ({items.length}/20)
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

              {viewMode === 'split' && afterPreviewUrl ? (
                <SplitSlider
                  beforeUrl={activeItem.originalUrl}
                  afterUrl={afterPreviewUrl}
                  beforeLabel="Original"
                  afterLabel={bgFill === 'transparent' ? 'Alpha HD' : bgFill === 'blur' ? 'Studio Blur' : 'Cutout HD'}
                  backgroundStyle={cssBgPreview}
                />
              ) : (
                <BrushCanvas
                  originalRgba={activeItem.originalRgba}
                  alpha={activeItem.alpha}
                  width={activeItem.width}
                  height={activeItem.height}
                  mode={brushMode}
                  brushSize={brushSize}
                  feather={brushFeather}
                  showMaskOverlay={showMaskOverlay}
                  zoom={zoom}
                  backgroundStyle={cssBgPreview}
                  onAlphaChange={updateActiveAlpha}
                />
              )}

              {/* Floating Brush Toolbar */}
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
                    onClick={() => {
                      setViewMode('brush');
                      setShowMaskOverlay((v) => !v);
                    }}
                    class={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition ${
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
                    <span class="w-7 tabular-nums">{brushSize}</span>
                  </label>
                  <label class="hidden items-center gap-1.5 sm:flex">
                    <span>Zoom</span>
                    <select
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.currentTarget.value))}
                      class="rounded border border-slate-200 bg-transparent px-1 py-0.5 text-[11px] dark:border-slate-700"
                    >
                      <option value={100}>100%</option>
                      <option value={150}>150%</option>
                      <option value={200}>200%</option>
                    </select>
                  </label>
                </div>

                <div class="flex items-center gap-1">
                  <button type="button" onClick={handleUndo} disabled={activeItem.historyIdx <= 0} aria-label="Undo" class="cursor-pointer rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800">
                    <IconUndo size={15} />
                  </button>
                  <button type="button" onClick={handleRedo} disabled={activeItem.historyIdx >= activeItem.history.length - 1} aria-label="Redo" class="cursor-pointer rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800">
                    <IconRedo size={15} />
                  </button>
                  <button type="button" onClick={handleResetMask} title="Reset mask" class="cursor-pointer rounded p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                    <IconRotate size={15} />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Inspector Panel (4/12 ≈ 33%) */}
            <aside class="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
              {/* Primary 1-click actions always visible */}
              <div>
                <p class="mb-2 text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300">
                  Background Fill
                </p>
                <div class="grid grid-cols-3 gap-2">
                  {[
                    { id: 'transparent', label: 'Alpha', swatch: 'bg-checkerboard' },
                    { id: '#ffffff', label: 'White', swatch: 'bg-white' },
                    { id: '#0f172a', label: 'Dark', swatch: 'bg-slate-900' },
                    { id: '#e2e8f0', label: 'Studio', swatch: 'bg-slate-200' },
                    { id: 'blur', label: 'Blur', swatch: 'bg-gradient-to-br from-teal-200 via-indigo-200 to-slate-300' },
                    { id: 'custom', label: '+ Image', swatch: 'bg-slate-100 dark:bg-slate-800' },
                  ].map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => {
                        if (sw.id === 'custom') customBgInputRef.current?.click();
                        else setBgFill(sw.id as BgFillMode);
                      }}
                      class={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border p-1.5 text-[11px] font-medium transition ${
                        bgFill === sw.id
                          ? 'border-teal-600 bg-teal-50/50 text-teal-900 dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-200'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span class={`h-6 w-full rounded border border-slate-300/70 ${sw.swatch}`} />
                      <span>{sw.label}</span>
                    </button>
                  ))}
                </div>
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
                      setBgFill('custom');
                    };
                    img.src = URL.createObjectURL(f);
                  }}
                />
                {bgFill === 'blur' && (
                  <label class="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span>Blur Strength</span>
                    <input type="range" min={4} max={32} value={blurAmount} onInput={(e) => setBlurAmount(Number(e.currentTarget.value))} class="w-28 accent-teal-600" />
                    <span class="w-8 text-right tabular-nums">{blurAmount}px</span>
                  </label>
                )}
              </div>

              <button
                type="button"
                onClick={handleDownloadActive}
                data-testid="bg-download-btn"
                class="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700 active:scale-[0.99] dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                <IconDownload size={16} />
                Download {format.toUpperCase()} (Free HD)
              </button>

              {/* Collapsible Pro Inspector Accordions */}
              <div class="mt-4">
                <CollapsibleSection title="AI Model Quality" badge={modelId === 'ormbg-q8' ? 'ORMBG q8' : 'BiRefNet 2K'}>
                  <div class="grid grid-cols-2 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setModelId('ormbg-q8')}
                      class={`cursor-pointer rounded-lg border p-2 text-left ${
                        modelId === 'ormbg-q8'
                          ? 'border-teal-600 bg-teal-50 dark:border-teal-400 dark:bg-teal-950/40'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <p class="font-semibold text-slate-900 dark:text-slate-100">ORMBG q8</p>
                      <p class="text-[10px] text-slate-500">42 MB · Fastest</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setModelId('birefnet-lite-fp16')}
                      class={`cursor-pointer rounded-lg border p-2 text-left ${
                        modelId === 'birefnet-lite-fp16'
                          ? 'border-indigo-600 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/40'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <p class="font-semibold text-slate-900 dark:text-slate-100">BiRefNet 2K</p>
                      <p class="text-[10px] text-slate-500">91 MB · R2 CDN HD</p>
                    </button>
                  </div>
                  <p class="text-[10px] text-slate-500 dark:text-slate-400">
                    ORMBG q8 is bundled locally with verified SHA-256; BiRefNet 2K streams on demand from R2 CDN.
                  </p>
                </CollapsibleSection>

                <CollapsibleSection title="Edge Refinement" badge={decontamination ? 'Decontam ON' : 'Raw'}>
                  <label class="flex cursor-pointer items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                    <span>Foreground Color Decontamination</span>
                    <input type="checkbox" checked={decontamination} onChange={(e) => setDecontamination(e.currentTarget.checked)} class="h-4 w-4 accent-teal-600" />
                  </label>
                  <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span>Edge Choke</span>
                    <input type="range" min={-10} max={10} value={choke} onInput={(e) => setChoke(Number(e.currentTarget.value))} class="w-28 accent-teal-600" />
                    <span class="w-6 text-right tabular-nums">{choke}</span>
                  </label>
                  <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span>Edge Feather</span>
                    <input type="range" min={0} max={6} value={feather} onInput={(e) => setFeather(Number(e.currentTarget.value))} class="w-28 accent-teal-600" />
                    <span class="w-6 text-right tabular-nums">{feather}px</span>
                  </label>
                  <label class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span>Brush Feather</span>
                    <input type="range" min={10} max={90} value={Math.round(brushFeather * 100)} onInput={(e) => setBrushFeather(Number(e.currentTarget.value) / 100)} class="w-28 accent-teal-600" />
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
                          if (p.defaultBg && bgFill === 'transparent') setBgFill(p.defaultBg as BgFillMode);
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
                      <input type="range" min={5} max={35} value={paddingPct} onInput={(e) => setPaddingPct(Number(e.currentTarget.value))} class="w-24 accent-teal-600" />
                      <span class="w-8 text-right tabular-nums">{paddingPct}%</span>
                    </label>
                  )}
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
                </CollapsibleSection>
              </div>
            </aside>
          </div>

          {/* Bottom Batch Filmstrip Queue + Zero-Copy Chaining */}
          <div class="space-y-3">
            {items.length > 1 && (
              <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div class="flex items-center gap-2 overflow-x-auto pb-1">
                  {items.map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => setActiveId(it.id)}
                      class={`h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 ${
                        it.id === activeItem.id ? 'border-teal-600' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <img src={it.originalUrl} alt={it.file.name} class="h-full w-full object-cover" />
                    </button>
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

            <ChainBar sourceTool="bg-remover" targetSlugs={bgRemoverManifest.chainTargets} getFiles={getExportFilesForChain} />
          </div>
        </div>
      )}
    </div>
  );
}
