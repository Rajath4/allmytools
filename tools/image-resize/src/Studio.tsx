import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  detectDeviceProfile,
  formatBytes,
  getAdaptiveMaxBatchCount,
  getAdaptiveMaxFileSizeMB,
  getToolLiteById,
} from '@allmytools/core-shell/client';
import { isFolderAccessSupported, readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  AlertBanner,
  BatchQueueTable,
  ChainBar,
  CollapsibleSection,
  Dropzone,
  ExportNotice,
  ProgressBanner,
  StudioHeader,
  WindowDropOverlay,
  getEarlyDroppedFiles,
  stripExt,
  triggerBlobDownload,
  IconDownload,
  type BatchQueueItem,
} from '@allmytools/ui-primitives';
import type { OutputImageFormat, ResampleKernel } from '@allmytools/image-shared-engine';

const toolLite = getToolLiteById('image-resize')!;

export interface ImageResizeStudioProps {
  initialConfig?: Record<string, unknown>;
}

type Unit = 'px' | 'pct' | 'cm' | 'mm' | 'in';
type FitMode = 'contain' | 'cover' | 'pad' | 'stretch';

interface ResizedItem {
  id: string;
  file: File;
  origUrl: string;
  origW: number;
  origH: number;
  status: 'queued' | 'processing' | 'done' | 'error';
  outBytes?: Uint8Array;
  outMime?: string;
  outExt?: string;
  outUrl?: string;
  outW?: number;
  outH?: number;
  error?: string;
}

const SOCIAL_PRESETS: Array<{ label: string; w: number; h: number; fit: FitMode }> = [
  { label: 'Instagram 1:1', w: 1080, h: 1080, fit: 'cover' },
  { label: 'Instagram 4:5', w: 1080, h: 1350, fit: 'cover' },
  { label: 'Story / Reels', w: 1080, h: 1920, fit: 'cover' },
  { label: 'YouTube Thumb', w: 1280, h: 720, fit: 'cover' },
  { label: 'Amazon 2000px', w: 2000, h: 2000, fit: 'pad' },
  { label: 'Passport 2×2"', w: 600, h: 600, fit: 'cover' },
  { label: 'HD 1920×1080', w: 1920, h: 1080, fit: 'contain' },
  { label: 'LinkedIn Banner', w: 1584, h: 396, fit: 'cover' },
];

function unitToPx(val: number, unit: Unit, origPx: number, dpi: number): number {
  if (unit === 'px') return Math.max(1, Math.round(val));
  if (unit === 'pct') return Math.max(1, Math.round((origPx * val) / 100));
  if (unit === 'in') return Math.max(1, Math.round(val * dpi));
  if (unit === 'cm') return Math.max(1, Math.round((val / 2.54) * dpi));
  return Math.max(1, Math.round((val / 25.4) * dpi));
}

export default function ImageResizeStudio({ initialConfig }: ImageResizeStudioProps) {
  const device = useMemo(() => detectDeviceProfile(), []);
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);
  const maxBatch = getAdaptiveMaxBatchCount(toolLite.maxBatchCount, 25);

  const [unit, setUnit] = useState<Unit>((initialConfig?.unit as Unit) || 'px');
  const [widthVal, setWidthVal] = useState<number>(
    typeof initialConfig?.width === 'number' ? initialConfig.width : 1080
  );
  const [heightVal, setHeightVal] = useState<number>(
    typeof initialConfig?.height === 'number' ? initialConfig.height : 1080
  );
  const [lockAspect, setLockAspect] = useState<boolean>(
    initialConfig?.lockAspect !== undefined ? Boolean(initialConfig.lockAspect) : true
  );
  const [fitMode, setFitMode] = useState<FitMode>((initialConfig?.fit as FitMode) || 'contain');
  const [kernel, setKernel] = useState<ResampleKernel>('lanczos3');
  const [dpi, setDpi] = useState<number>(typeof initialConfig?.dpi === 'number' ? initialConfig.dpi : 300);
  const [sharpen, setSharpen] = useState<number>(15);
  const [outFormat, setOutFormat] = useState<'same' | 'jpeg' | 'png' | 'webp'>('same');
  const [quality, setQuality] = useState<number>(92);
  const [padHex, setPadHex] = useState<string>('#ffffff');
  const [folderSupported] = useState<boolean>(() => isFolderAccessSupported());

  const [items, setItems] = useState<ResizedItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savingFolder, setSavingFolder] = useState(false);
  const [progress, setProgress] = useState<{ pct: number; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const runSeqRef = useRef(0);
  const itemsRef = useRef<ResizedItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.origUrl);
        if (item.outUrl) URL.revokeObjectURL(item.outUrl);
      }
    };
  }, []);

  const resolveFormat = (file: File): OutputImageFormat => {
    if (outFormat !== 'same') return outFormat;
    if (file.type === 'image/png' || file.name.toLowerCase().endsWith('.png')) return 'png';
    if (file.type === 'image/webp' || file.name.toLowerCase().endsWith('.webp')) return 'webp';
    return 'jpeg';
  };

  const processList = async (
    list: ResizedItem[],
    cfg: {
      unit: Unit;
      widthVal: number;
      heightVal: number;
      lockAspect: boolean;
      fitMode: FitMode;
      kernel: ResampleKernel;
      dpi: number;
      sharpen: number;
      quality: number;
      padHex: string;
    }
  ) => {
    if (!list.length) return;
    const seq = ++runSeqRef.current;
    setBusy(true);
    setError(null);
    setExportNotice(null);

    try {
      const eng = await import('@allmytools/image-shared-engine');

      for (let i = 0; i < list.length; i++) {
        if (seq !== runSeqRef.current) return;
        const cur = list[i];
        setProgress({
          pct: Math.round(((i + 0.2) / list.length) * 100),
          label: `Resizing ${cur.file.name} with ${cfg.kernel === 'lanczos3' ? 'Lanczos-3' : cfg.kernel} (${i + 1}/${list.length})…`,
        });
        setItems((prev) =>
          prev.map((x) => (x.id === cur.id ? { ...x, status: 'processing', error: undefined } : x))
        );

        try {
          const decoded = await eng.decodeImageFileToRgba(cur.file, { isSafari: device.isSafari });
          let targetW = unitToPx(cfg.widthVal, cfg.unit, decoded.width, cfg.dpi);
          let targetH = unitToPx(cfg.heightVal, cfg.unit, decoded.height, cfg.dpi);

          if (cfg.lockAspect && cfg.fitMode === 'contain' && cfg.unit !== 'pct') {
            targetH = Math.max(1, Math.round((targetW * decoded.height) / decoded.width));
          } else if (cfg.unit === 'pct') {
            targetH = Math.max(1, Math.round((decoded.height * cfg.widthVal) / 100));
          }

          const resized = eng.resizeWithFitMode(
            decoded.rgba,
            decoded.width,
            decoded.height,
            targetW,
            targetH,
            cfg.fitMode,
            cfg.kernel,
            cfg.padHex,
            cfg.sharpen / 100
          );

          const fmt = resolveFormat(cur.file);
          const encoded = await eng.encodeRgbaImage(resized.rgba, resized.width, resized.height, {
            format: fmt,
            quality: cfg.quality / 100,
            matteHex: cfg.padHex === 'transparent' ? '#ffffff' : cfg.padHex,
            dpi: cfg.dpi,
          });
          const outUrl = URL.createObjectURL(new Blob([encoded.bytes as BlobPart], { type: encoded.mime }));
          if (seq !== runSeqRef.current) {
            URL.revokeObjectURL(outUrl);
            return;
          }
          setItems((prev) =>
            prev.map((x) => {
              if (x.id !== cur.id) return x;
              if (x.outUrl) URL.revokeObjectURL(x.outUrl);
              return {
                ...x,
                origW: decoded.width,
                origH: decoded.height,
                status: 'done',
                outBytes: encoded.bytes,
                outMime: encoded.mime,
                outExt: eng.extForFormat(fmt),
                outUrl,
                outW: resized.width,
                outH: resized.height,
              };
            })
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Resize failed.';
          setItems((prev) => prev.map((x) => (x.id === cur.id ? { ...x, status: 'error', error: msg } : x)));
        }
      }
    } finally {
      if (seq === runSeqRef.current) {
        setBusy(false);
        setProgress(null);
      }
    }
  };

  const currentCfg = () => ({
    unit,
    widthVal,
    heightVal,
    lockAspect,
    fitMode,
    kernel,
    dpi,
    sharpen,
    quality,
    padHex,
  });

  const addFiles = (files: File[], append = false) => {
    const valid = files
      .filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|bmp|gif|svg)$/i.test(f.name))
      .slice(0, maxBatch);
    if (!valid.length) {
      setError('Select JPG, PNG, WebP, AVIF, BMP, GIF, or SVG images.');
      return;
    }
    const entries: ResizedItem[] = valid.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      origUrl: URL.createObjectURL(file),
      origW: 0,
      origH: 0,
      status: 'queued',
    }));
    const nextList = append ? [...itemsRef.current, ...entries].slice(0, maxBatch) : entries;
    if (!append) {
      for (const old of itemsRef.current) {
        URL.revokeObjectURL(old.origUrl);
        if (old.outUrl) URL.revokeObjectURL(old.outUrl);
      }
    }
    setItems(nextList);
    setSelectedId((prev) => (append && prev ? prev : entries[0].id));
    void processList(entries, currentCfg());
  };

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length) {
      addFiles(early);
      return;
    }
    readAndPurgeHandoff().then((h) => {
      if (h?.files.length) addFiles(h.files);
    });
  }, []);

  const reprocessAll = (overrides?: Partial<ReturnType<typeof currentCfg>>) => {
    const next = { ...currentCfg(), ...overrides };
    if (itemsRef.current.length) void processList(itemsRef.current, next);
  };

  const resetAll = () => {
    runSeqRef.current++;
    for (const item of itemsRef.current) {
      URL.revokeObjectURL(item.origUrl);
      if (item.outUrl) URL.revokeObjectURL(item.outUrl);
    }
    setItems([]);
    setSelectedId(null);
    setBusy(false);
    setProgress(null);
    setError(null);
    setExportNotice(null);
  };

  const selected = items.find((i) => i.id === selectedId) || items[0] || null;
  const doneItems = items.filter((i) => i.status === 'done' && i.outBytes);
  const outputNameFor = (item: ResizedItem) =>
    `${stripExt(item.file.name)}-${item.outW || widthVal}x${item.outH || heightVal}.${item.outExt || 'jpg'}`;

  const downloadSingle = (item: ResizedItem) => {
    if (!item.outBytes) return;
    const name = outputNameFor(item);
    triggerBlobDownload(new Blob([item.outBytes as BlobPart], { type: item.outMime || 'image/jpeg' }), name);
    setExportNotice({ name, bytes: item.outBytes.byteLength });
  };

  const downloadAllZip = async () => {
    if (!doneItems.length) return;
    const { buildBatchZipBlob } = await import('@allmytools/image-shared-engine');
    const blob = buildBatchZipBlob(doneItems.map((i) => ({ name: outputNameFor(i), bytes: i.outBytes! })));
    const name = `resized-images-${doneItems.length}.zip`;
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  const saveAllFolder = async () => {
    if (!doneItems.length) return;
    setSavingFolder(true);
    try {
      const { exportBatchToLocalFolder } = await import('@allmytools/image-shared-engine');
      const res = await exportBatchToLocalFolder(
        doneItems.map((i) => ({ name: outputNameFor(i), bytes: i.outBytes! }))
      );
      if (res) {
        const total = doneItems.reduce((s, i) => s + (i.outBytes?.byteLength || 0), 0);
        setExportNotice({ name: `${res.folderName}/ (${res.count} files)`, bytes: total });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Folder export failed.');
    } finally {
      setSavingFolder(false);
    }
  };

  const queueItems: BatchQueueItem[] = items.map((item) => ({
    id: item.id,
    name: item.file.name,
    outputName: item.status === 'done' ? outputNameFor(item) : undefined,
    inputBytes: item.file.size,
    outputBytes: item.outBytes?.byteLength,
    dimensions: item.outW && item.outH ? `${item.outW}×${item.outH}` : undefined,
    previewUrl: item.outUrl || item.origUrl,
    status: item.status,
    detail: `${dpi} DPI`,
    error: item.error,
  }));

  if (items.length === 0) {
    return (
      <div class="space-y-3">
        {error && <AlertBanner tone="error">{error}</AlertBanner>}
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif,image/svg+xml"
          multiple
          maxFileSizeMB={maxFileMB}
          maxBatchCount={maxBatch}
          title="Drop images to resize"
          subtitle="Lanczos-3 resampling · px, %, cm, mm, inches + exact 300 DPI injection · Up to 100 images"
          ctaLabel="Select Images"
          sampleLabel="Try Sample Portrait"
          sampleUrl="/samples/sample-portrait.jpg"
          sampleName="sample-portrait.jpg"
          secondarySampleLabel="Try Sample Product"
          secondarySampleUrl="/samples/sample-product.jpg"
          secondarySampleName="sample-product.jpg"
          onFiles={(f) => addFiles(f)}
          onError={setError}
          testId="image-resize-dropzone"
        />
      </div>
    );
  }

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => addFiles(f, true)} label="Drop more images to batch resize" />

      <StudioHeader
        meta={
          selected && selected.origW
            ? `${selected.file.name} · ${selected.origW}×${selected.origH} → ${selected.outW || '…'}×${selected.outH || '…'} px`
            : `${items.length} image(s)`
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? 'Resampling…' : `Local · ${kernel === 'lanczos3' ? 'Lanczos-3' : kernel} · ${dpi} DPI`}
        onReset={resetAll}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {progress && <ProgressBanner label={progress.label} pct={progress.pct} />}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div class="space-y-4 lg:col-span-8">
          {selected && (
            <div class="overflow-hidden rounded-xl border border-line bg-surface">
              <div class="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-2 text-xs">
                <span class="truncate font-semibold text-ink">{outputNameFor(selected)}</span>
                <span data-testid="resized-dimensions" class="font-mono text-[11px] font-semibold text-accent-text tabular-nums">
                  {selected.outW && selected.outH ? `${selected.outW} × ${selected.outH} px` : 'Resizing…'}
                </span>
              </div>
              <div class="bg-checkerboard flex max-h-[420px] min-h-[260px] items-center justify-center p-5">
                <img
                  src={selected.outUrl || selected.origUrl}
                  alt={selected.file.name}
                  class="max-h-[380px] max-w-full rounded-md object-contain shadow-xs"
                />
              </div>
            </div>
          )}

          <BatchQueueTable
            items={queueItems}
            selectedId={selected?.id}
            onSelect={setSelectedId}
            onDownloadItem={(id) => {
              const found = items.find((i) => i.id === id);
              if (found) downloadSingle(found);
            }}
            onRemoveItem={(id) => {
              const target = items.find((i) => i.id === id);
              if (target) {
                URL.revokeObjectURL(target.origUrl);
                if (target.outUrl) URL.revokeObjectURL(target.outUrl);
              }
              const next = items.filter((i) => i.id !== id);
              setItems(next);
              if (selectedId === id) setSelectedId(next[0]?.id || null);
            }}
            onDownloadAllZip={downloadAllZip}
            onSaveToFolder={saveAllFolder}
            folderSupported={folderSupported}
            savingFolder={savingFolder}
          />
        </div>

        <aside class="lg:col-span-4">
          <div class="shadow-workbench sticky top-[68px] space-y-4 rounded-xl border border-line bg-surface p-5">
            {/* Quick Social / Print Presets */}
            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Quick Dimensions
              </p>
              <div class="grid grid-cols-2 gap-1.5">
                {SOCIAL_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setUnit('px');
                      setWidthVal(p.w);
                      setHeightVal(p.h);
                      setLockAspect(false);
                      setFitMode(p.fit);
                      reprocessAll({ unit: 'px', widthVal: p.w, heightVal: p.h, lockAspect: false, fitMode: p.fit });
                    }}
                    class={`min-h-9 cursor-pointer rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                      unit === 'px' && widthVal === p.w && heightVal === p.h
                        ? 'border-accent bg-accent-soft text-accent-text'
                        : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <span class="block text-[11px] font-semibold">{p.label}</span>
                    <span class="font-mono text-[10px] opacity-75 tabular-nums">{p.w}×{p.h}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Unit & Dimensions */}
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Units</span>
                <div class="inline-flex rounded-lg border border-line bg-surface-subtle p-0.5">
                  {(['px', 'pct', 'cm', 'mm', 'in'] as Unit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        setUnit(u);
                        if (u === 'pct') {
                          setWidthVal(50);
                          setHeightVal(50);
                          reprocessAll({ unit: u, widthVal: 50, heightVal: 50 });
                        } else if (u === 'cm') {
                          setWidthVal(10);
                          setHeightVal(15);
                          reprocessAll({ unit: u, widthVal: 10, heightVal: 15 });
                        } else if (u === 'mm') {
                          setWidthVal(35);
                          setHeightVal(45);
                          reprocessAll({ unit: u, widthVal: 35, heightVal: 45 });
                        } else if (u === 'in') {
                          setWidthVal(4);
                          setHeightVal(6);
                          reprocessAll({ unit: u, widthVal: 4, heightVal: 6 });
                        }
                      }}
                      class={`min-h-7 cursor-pointer rounded px-2 font-mono text-[11px] font-semibold ${
                        unit === u ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      {u === 'pct' ? '%' : u}
                    </button>
                  ))}
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label for="resize-w" class="mb-1 block text-xs font-medium text-ink-2">
                    {unit === 'pct' ? 'Scale (%)' : `Width (${unit})`}
                  </label>
                  <input
                    id="resize-w"
                    type="number"
                    min={1}
                    max={12000}
                    step={unit === 'in' || unit === 'cm' ? 0.1 : 1}
                    value={widthVal}
                    onInput={(e) => {
                      const v = Math.max(1, Number((e.currentTarget as HTMLInputElement).value) || 1);
                      setWidthVal(v);
                      if (lockAspect && selected?.origW && selected?.origH && unit !== 'pct') {
                        setHeightVal(Math.max(1, Math.round((v * selected.origH) / selected.origW)));
                      }
                    }}
                    class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-sm font-semibold text-ink tabular-nums outline-none focus:border-accent"
                  />
                </div>
                {unit !== 'pct' && (
                  <div>
                    <label for="resize-h" class="mb-1 block text-xs font-medium text-ink-2">
                      Height ({unit})
                    </label>
                    <input
                      id="resize-h"
                      type="number"
                      min={1}
                      max={12000}
                      step={unit === 'in' || unit === 'cm' ? 0.1 : 1}
                      value={heightVal}
                      onInput={(e) => {
                        const v = Math.max(1, Number((e.currentTarget as HTMLInputElement).value) || 1);
                        setHeightVal(v);
                        if (lockAspect && selected?.origW && selected?.origH) {
                          setWidthVal(Math.max(1, Math.round((v * selected.origW) / selected.origH)));
                        }
                      }}
                      class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-sm font-semibold text-ink tabular-nums outline-none focus:border-accent"
                    />
                  </div>
                )}
              </div>

              <div class="flex items-center justify-between gap-2">
                <label class="flex cursor-pointer items-center gap-2 text-xs text-ink-2">
                  <input
                    type="checkbox"
                    checked={lockAspect}
                    onChange={(e) => setLockAspect((e.currentTarget as HTMLInputElement).checked)}
                    class="h-4 w-4 accent-accent"
                  />
                  Lock aspect ratio
                </label>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => reprocessAll()}
                  class="min-h-9 cursor-pointer rounded-lg border border-accent bg-accent-soft px-3 text-xs font-semibold text-accent-text hover:bg-accent hover:text-accent-ink"
                >
                  Apply Size
                </button>
              </div>
            </div>

            {/* Fit Mode */}
            <div>
              <p class="mb-1.5 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Fit Mode
              </p>
              <div class="grid grid-cols-4 gap-1">
                {(
                  [
                    ['contain', 'Fit'],
                    ['cover', 'Fill'],
                    ['pad', 'Pad'],
                    ['stretch', 'Exact'],
                  ] as Array<[FitMode, string]>
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setFitMode(m);
                      reprocessAll({ fitMode: m });
                    }}
                    class={`min-h-8 cursor-pointer rounded-md border text-xs font-medium transition-colors ${
                      fitMode === m
                        ? 'border-accent bg-accent-soft font-semibold text-accent-text'
                        : 'border-line bg-surface-subtle text-ink-2 hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <CollapsibleSection title="Resampler, Print DPI & Micro-Sharpen">
              <div class="space-y-3 text-xs">
                <div>
                  <label for="resize-kernel" class="mb-1 block text-ink-2">Resampling Algorithm</label>
                  <select
                    id="resize-kernel"
                    value={kernel}
                    onChange={(e) => {
                      const k = (e.currentTarget as HTMLSelectElement).value as ResampleKernel;
                      setKernel(k);
                      reprocessAll({ kernel: k });
                    }}
                    class="h-9 w-full rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
                  >
                    <option value="lanczos3">Lanczos-3 (Sharpest photos & UI)</option>
                    <option value="mitchell">Mitchell-Netravali (Smooth bicubic)</option>
                    <option value="nearest">Nearest Neighbor (Crisp pixel art)</option>
                  </select>
                </div>
                <div>
                  <label for="resize-dpi" class="mb-1 block text-ink-2">Embedded Print DPI</label>
                  <select
                    id="resize-dpi"
                    value={dpi}
                    onChange={(e) => {
                      const d = Number((e.currentTarget as HTMLSelectElement).value);
                      setDpi(d);
                      reprocessAll({ dpi: d });
                    }}
                    class="h-9 w-full rounded-lg border border-line-strong bg-surface px-2.5 font-mono text-xs text-ink"
                  >
                    <option value={72}>72 DPI (Web)</option>
                    <option value={150}>150 DPI (Draft Print)</option>
                    <option value={300}>300 DPI (Commercial Print)</option>
                    <option value={600}>600 DPI (Fine Art / Archive)</option>
                  </select>
                </div>
                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">Unsharp Mask Clarity</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{sharpen}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    value={sharpen}
                    onChange={(e) => {
                      const s = Number((e.currentTarget as HTMLInputElement).value);
                      setSharpen(s);
                      reprocessAll({ sharpen: s });
                    }}
                    class="w-full accent-accent"
                  />
                </div>
                <div>
                  <label for="resize-fmt" class="mb-1 block text-ink-2">Output Format</label>
                  <select
                    id="resize-fmt"
                    value={outFormat}
                    onChange={(e) => {
                      setOutFormat((e.currentTarget as HTMLSelectElement).value as 'same' | 'jpeg' | 'png' | 'webp');
                      setTimeout(() => reprocessAll(), 0);
                    }}
                    class="h-9 w-full rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
                  >
                    <option value="same">Keep Original Format</option>
                    <option value="jpeg">JPG (with DPI header)</option>
                    <option value="png">PNG (lossless + pHYs DPI)</option>
                    <option value="webp">WebP (compact)</option>
                  </select>
                </div>
              </div>
            </CollapsibleSection>

            <div class="space-y-2 border-t border-line pt-3">
              <button
                type="button"
                data-testid="image-resize-download-btn"
                disabled={busy || !doneItems.length}
                onClick={() => {
                  if (doneItems.length === 1) downloadSingle(doneItems[0]);
                  else void downloadAllZip();
                }}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                {doneItems.length > 1
                  ? `Download ${doneItems.length} Resized (.ZIP)`
                  : `Download Resized Image`}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {doneItems.length > 0 && (
        <ChainBar
          sourceTool="image-resize"
          targetSlugs={toolLite.chainTargets}
          getFiles={async () =>
            doneItems.map(
              (i) => new File([i.outBytes! as BlobPart], outputNameFor(i), { type: i.outMime || 'image/jpeg' })
            )
          }
        />
      )}
    </div>
  );
}
