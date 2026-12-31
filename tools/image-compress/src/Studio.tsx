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
  CompareLoupe,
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
import type { OutputImageFormat, QualityMetrics } from '@allmytools/image-shared-engine';

const toolLite = getToolLiteById('image-compress')!;

export interface ImageCompressStudioProps {
  initialConfig?: Record<string, unknown>;
}

type CompressMode = 'smart' | 'target-kb' | 'lossless-png';
type FormatChoice = 'auto' | 'jpeg' | 'webp' | 'avif' | 'png8';

interface CompressedItem {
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
  metrics?: QualityMetrics;
  scaledDown?: boolean;
  hitTarget?: boolean;
  detail?: string;
  error?: string;
}

const TARGET_QUICK_KB = [20, 50, 100, 200, 500];

export default function ImageCompressStudio({ initialConfig }: ImageCompressStudioProps) {
  const device = useMemo(() => detectDeviceProfile(), []);
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);
  const maxBatch = getAdaptiveMaxBatchCount(toolLite.maxBatchCount, 25);

  const [mode, setMode] = useState<CompressMode>(
    initialConfig?.mode === 'target-kb'
      ? 'target-kb'
      : initialConfig?.mode === 'lossless-png'
        ? 'lossless-png'
        : 'smart'
  );
  const [formatChoice, setFormatChoice] = useState<FormatChoice>(
    (initialConfig?.format as FormatChoice) || 'auto'
  );
  const [quality, setQuality] = useState<number>(
    typeof initialConfig?.quality === 'number' ? initialConfig.quality : 82
  );
  const [targetKB, setTargetKB] = useState<number>(
    typeof initialConfig?.targetKB === 'number' ? initialConfig.targetKB : 100
  );
  const [pngColors, setPngColors] = useState<number>(256);
  const [pngDither, setPngDither] = useState<number>(65);
  const [allowDownscale, setAllowDownscale] = useState<boolean>(true);
  const [matteHex, setMatteHex] = useState<string>('#ffffff');
  const [avifSupported, setAvifSupported] = useState<boolean>(false);
  const [folderSupported] = useState<boolean>(() => isFolderAccessSupported());

  const [items, setItems] = useState<CompressedItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savingFolder, setSavingFolder] = useState(false);
  const [progress, setProgress] = useState<{ pct: number; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const runSeqRef = useRef(0);
  const itemsRef = useRef<CompressedItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    import('@allmytools/image-shared-engine')
      .then((m) => m.detectBrowserImageCodecs())
      .then((c) => setAvifSupported(c.avif))
      .catch(() => {});

    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.origUrl);
        if (item.outUrl) URL.revokeObjectURL(item.outUrl);
      }
    };
  }, []);

  const resolveFormatForFile = (file: File, choice: FormatChoice): Exclude<OutputImageFormat, 'bmp' | 'ico'> => {
    if (choice !== 'auto') {
      if (choice === 'avif' && !avifSupported) return 'webp';
      return choice;
    }
    const lower = file.name.toLowerCase();
    if (file.type === 'image/png' || lower.endsWith('.png')) return 'png8';
    if (file.type === 'image/webp' || lower.endsWith('.webp')) return 'webp';
    if (file.type === 'image/avif' || lower.endsWith('.avif')) return avifSupported ? 'avif' : 'webp';
    return 'jpeg';
  };

  const processBatch = async (
    targetItems: CompressedItem[],
    opts: {
      mode: CompressMode;
      formatChoice: FormatChoice;
      quality: number;
      targetKB: number;
      pngColors: number;
      pngDither: number;
      allowDownscale: boolean;
      matteHex: string;
    }
  ) => {
    if (!targetItems.length) return;
    const seq = ++runSeqRef.current;
    setBusy(true);
    setError(null);
    setExportNotice(null);

    try {
      const eng = await import('@allmytools/image-shared-engine');

      for (let i = 0; i < targetItems.length; i++) {
        if (seq !== runSeqRef.current) return;
        const cur = targetItems[i];
        setProgress({
          pct: Math.round(((i + 0.2) / targetItems.length) * 100),
          label: `Compressing ${cur.file.name} (${i + 1}/${targetItems.length})…`,
        });

        setItems((prev) =>
          prev.map((x) => (x.id === cur.id ? { ...x, status: 'processing', error: undefined } : x))
        );

        try {
          const decoded = await eng.decodeImageFileToRgba(cur.file, { isSafari: device.isSafari });
          const fmt = resolveFormatForFile(cur.file, opts.formatChoice);
          const ext = eng.extForFormat(fmt);

          let outBytes: Uint8Array;
          let outMime: string;
          let outW = decoded.width;
          let outH = decoded.height;
          let metrics: QualityMetrics | undefined;
          let scaledDown = false;
          let hitTarget = true;
          let detail = `${fmt.toUpperCase()}`;

          if (opts.mode === 'target-kb') {
            const res = await eng.compressToTargetKb(decoded.rgba, decoded.width, decoded.height, {
              format: fmt,
              targetKB: opts.targetKB,
              matteHex: opts.matteHex,
              allowDownscale: opts.allowDownscale,
            });
            outBytes = res.bytes;
            outMime = res.mime;
            outW = res.width;
            outH = res.height;
            metrics = res.metrics;
            scaledDown = res.scaledDown;
            hitTarget = res.hitTarget;
            detail = `${fmt.toUpperCase()} · SSIM ${res.metrics.ssim.toFixed(3)}${scaledDown ? ' · Rescaled' : ''}`;
          } else {
            const useFmt: OutputImageFormat = opts.mode === 'lossless-png' ? 'png' : fmt;
            const encoded = await eng.encodeRgbaImage(decoded.rgba, decoded.width, decoded.height, {
              format: useFmt,
              quality: opts.quality / 100,
              matteHex: opts.matteHex,
              pngColors: opts.pngColors,
              pngDither: opts.pngDither / 100,
            });
            outBytes = encoded.bytes;
            outMime = encoded.mime;
            // Calculate real SSIM against decoded input
            try {
              const check = await eng.decodeImageFileToRgba(new Blob([outBytes as BlobPart], { type: outMime }));
              metrics = eng.computeQualityMetrics(decoded.rgba, decoded.width, decoded.height, check.rgba, check.width, check.height);
              detail = `${useFmt === 'png8' ? `PNG-8 (${opts.pngColors}c)` : useFmt.toUpperCase()} · SSIM ${metrics.ssim.toFixed(3)}`;
            } catch {
              detail = useFmt.toUpperCase();
            }
          }

          const outUrl = URL.createObjectURL(new Blob([outBytes as BlobPart], { type: outMime }));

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
                outBytes,
                outMime,
                outExt: ext,
                outUrl,
                outW,
                outH,
                metrics,
                scaledDown,
                hitTarget,
                detail,
              };
            })
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Failed to compress image.';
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

  const addFiles = (files: File[], append = false) => {
    const valid = files
      .filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|bmp|gif|svg)$/i.test(f.name))
      .slice(0, maxBatch);
    if (!valid.length) {
      setError('Select JPG, PNG, WebP, AVIF, BMP, GIF, or SVG images.');
      return;
    }

    const nextEntries: CompressedItem[] = valid.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      origUrl: URL.createObjectURL(file),
      origW: 0,
      origH: 0,
      status: 'queued',
    }));

    const combined = append ? [...itemsRef.current, ...nextEntries].slice(0, maxBatch) : nextEntries;
    if (!append) {
      for (const old of itemsRef.current) {
        URL.revokeObjectURL(old.origUrl);
        if (old.outUrl) URL.revokeObjectURL(old.outUrl);
      }
    }
    setItems(combined);
    setSelectedId((prev) => (append && prev ? prev : nextEntries[0].id));
    void processBatch(nextEntries, {
      mode,
      formatChoice,
      quality,
      targetKB,
      pngColors,
      pngDither,
      allowDownscale,
      matteHex,
    });
  };

  // Honor early dropped files and OPFS cross-route handoffs on mount
  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length) {
      addFiles(early);
      return;
    }
    readAndPurgeHandoff().then((handoff) => {
      if (handoff?.files.length) addFiles(handoff.files);
    });
  }, []);

  // Active-studio clipboard paste (⌘V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files || [])];
      if (files.length) {
        e.preventDefault();
        addFiles(files, itemsRef.current.length > 0);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [mode, formatChoice, quality, targetKB, pngColors, pngDither, allowDownscale, matteHex]);

  const reprocessAll = (overrides?: Partial<{
    mode: CompressMode;
    formatChoice: FormatChoice;
    quality: number;
    targetKB: number;
    pngColors: number;
    pngDither: number;
    allowDownscale: boolean;
    matteHex: string;
  }>) => {
    const nextOpts = {
      mode: overrides?.mode ?? mode,
      formatChoice: overrides?.formatChoice ?? formatChoice,
      quality: overrides?.quality ?? quality,
      targetKB: overrides?.targetKB ?? targetKB,
      pngColors: overrides?.pngColors ?? pngColors,
      pngDither: overrides?.pngDither ?? pngDither,
      allowDownscale: overrides?.allowDownscale ?? allowDownscale,
      matteHex: overrides?.matteHex ?? matteHex,
    };
    if (itemsRef.current.length) {
      void processBatch(itemsRef.current, nextOpts);
    }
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

  const outputNameFor = (item: CompressedItem) =>
    `${stripExt(item.file.name)}-compressed.${item.outExt || 'jpg'}`;

  const downloadSingle = (item: CompressedItem) => {
    if (!item.outBytes) return;
    const name = outputNameFor(item);
    triggerBlobDownload(new Blob([item.outBytes as BlobPart], { type: item.outMime || 'image/jpeg' }), name);
    setExportNotice({ name, bytes: item.outBytes.byteLength });
  };

  const downloadAllZip = async () => {
    if (!doneItems.length) return;
    const { buildBatchZipBlob } = await import('@allmytools/image-shared-engine');
    const blob = buildBatchZipBlob(doneItems.map((i) => ({ name: outputNameFor(i), bytes: i.outBytes! })));
    const name = `compressed-images-${doneItems.length}.zip`;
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

  const totalOrigBytes = doneItems.reduce((s, i) => s + i.file.size, 0);
  const totalOutBytes = doneItems.reduce((s, i) => s + (i.outBytes?.byteLength || 0), 0);
  const totalSavedPct = totalOrigBytes > 0 ? Math.round(((totalOrigBytes - totalOutBytes) / totalOrigBytes) * 100) : 0;

  const queueItems: BatchQueueItem[] = items.map((item) => ({
    id: item.id,
    name: item.file.name,
    outputName: item.status === 'done' ? outputNameFor(item) : undefined,
    inputBytes: item.file.size,
    outputBytes: item.outBytes?.byteLength,
    dimensions: item.outW && item.outH ? `${item.outW}×${item.outH}` : undefined,
    previewUrl: item.outUrl || item.origUrl,
    status: item.status,
    detail: item.detail,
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
          title="Drop images to compress"
          subtitle="JPG, PNG (quantized PNG-8 with alpha), WebP, AVIF · Target-KB binary search & live SSIM · Up to 100 images"
          ctaLabel="Select Images"
          sampleLabel="Try Sample Portrait"
          sampleUrl="/samples/sample-portrait.jpg"
          sampleName="sample-portrait.jpg"
          secondarySampleLabel="Try Sample Product"
          secondarySampleUrl="/samples/sample-product.jpg"
          secondarySampleName="sample-product.jpg"
          onFiles={(f) => addFiles(f)}
          onError={setError}
          testId="image-compress-dropzone"
        />
      </div>
    );
  }

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => addFiles(f, true)} label="Drop more images to append to batch" />

      <StudioHeader
        meta={
          selected
            ? `${selected.file.name}${selected.origW ? ` · ${selected.origW}×${selected.origH}` : ''} · ${formatBytes(selected.file.size)}${items.length > 1 ? ` (+${items.length - 1} more)` : ''}`
            : `${items.length} image(s)`
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={
          busy
            ? 'Compressing…'
            : mode === 'target-kb'
              ? `Local · Target <= ${targetKB} KB`
              : `Local · ${formatChoice === 'auto' ? 'Auto Codec' : formatChoice.toUpperCase()}`
        }
        onReset={resetAll}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {progress && <ProgressBanner label={progress.label} pct={progress.pct} />}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Stage (8 cols): Live CompareLoupe + BatchQueueTable */}
        <div class="space-y-4 lg:col-span-8">
          {selected && (
            <CompareLoupe
              beforeSrc={selected.origUrl}
              afterSrc={selected.outUrl || selected.origUrl}
              beforeLabel={`Original (${formatBytes(selected.file.size)})`}
              afterLabel={
                selected.outBytes
                  ? `Compressed (${formatBytes(selected.outBytes.byteLength)})`
                  : 'Processing…'
              }
              imageAspectRatio={selected.origW && selected.origH ? selected.origW / selected.origH : undefined}
              qualityScore={
                selected.metrics
                  ? `SSIM ${selected.metrics.ssim.toFixed(3)} · ${selected.metrics.rating}`
                  : undefined
              }
              telemetry={
                selected.outW && selected.outH ? `${selected.outW}×${selected.outH} px` : undefined
              }
            />
          )}

          {selected?.status === 'done' && selected.hitTarget === false && (
            <AlertBanner tone="warn">
              Reached minimum quality floor ({formatBytes(selected.outBytes?.byteLength || 0)}). Enable Allow Dimension Scale or choose WebP to hit {targetKB} KB.
            </AlertBanner>
          )}

          <BatchQueueTable
            items={queueItems}
            selectedId={selected?.id}
            onSelect={setSelectedId}
            onDownloadItem={(id) => {
              const found = items.find((i) => i.id === id);
              if (found) downloadSingle(found);
            }}
            onRetryItem={(id) => {
              const found = items.find((i) => i.id === id);
              if (found) {
                void processBatch([found], {
                  mode,
                  formatChoice,
                  quality,
                  targetKB,
                  pngColors,
                  pngDither,
                  allowDownscale,
                  matteHex,
                });
              }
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

        {/* Right Sticky Inspector (4 cols) */}
        <aside class="lg:col-span-4">
          <div class="shadow-workbench sticky top-[68px] space-y-4 rounded-xl border border-line bg-surface p-5">
            {/* Savings KPI Strip */}
            {doneItems.length > 0 && (
              <div class="grid grid-cols-2 gap-2.5">
                <div class="rounded-lg border border-line bg-surface-subtle p-3">
                  <p class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">Output Size</p>
                  <p data-testid="compressed-img-size" class="mt-1 font-mono text-base font-bold text-ink tabular-nums">
                    {formatBytes(totalOutBytes)}
                  </p>
                </div>
                <div class="rounded-lg border border-verified/25 bg-verified-soft p-3">
                  <p class="font-mono text-[10px] font-semibold tracking-wider text-verified-text uppercase">Saved</p>
                  <p class="mt-1 font-mono text-base font-bold text-verified-text tabular-nums">
                    {totalSavedPct >= 0 ? `−${totalSavedPct}%` : `+${Math.abs(totalSavedPct)}%`}
                  </p>
                </div>
              </div>
            )}

            {/* Mode Selector */}
            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Compression Mode
              </p>
              <div class="grid grid-cols-2 gap-1.5 rounded-lg border border-line bg-surface-subtle p-1">
                {(
                  [
                    ['smart', 'Quality Slider'],
                    ['target-kb', 'Exact Target KB'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setMode(id);
                      reprocessAll({ mode: id });
                    }}
                    class={`min-h-9 cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      mode === id
                        ? 'bg-action text-action-ink'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'target-kb' ? (
              <div class="space-y-3">
                <div>
                  <label for="img-target-kb" class="mb-1.5 block text-xs font-semibold text-ink">
                    Maximum Size (KB)
                  </label>
                  <div class="flex gap-2">
                    <input
                      id="img-target-kb"
                      type="number"
                      min={10}
                      max={10000}
                      value={targetKB}
                      onInput={(e) => setTargetKB(Math.max(10, Number((e.currentTarget as HTMLInputElement).value) || 100))}
                      class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-sm font-semibold text-ink tabular-nums outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => reprocessAll({ targetKB })}
                      class="min-h-10 shrink-0 cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-3 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
                    >
                      Apply
                    </button>
                  </div>
                </div>
                <div class="flex flex-wrap gap-1.5">
                  {TARGET_QUICK_KB.map((kb) => (
                    <button
                      key={kb}
                      type="button"
                      onClick={() => {
                        setTargetKB(kb);
                        reprocessAll({ targetKB: kb });
                      }}
                      class={`min-h-8 cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                        targetKB === kb
                          ? 'border-accent bg-accent-soft text-accent-text'
                          : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      {kb} KB
                    </button>
                  ))}
                </div>
                <label class="flex cursor-pointer items-center gap-2 text-xs text-ink-2">
                  <input
                    type="checkbox"
                    checked={allowDownscale}
                    onChange={(e) => {
                      const next = (e.currentTarget as HTMLInputElement).checked;
                      setAllowDownscale(next);
                      reprocessAll({ allowDownscale: next });
                    }}
                    class="h-4 w-4 accent-accent"
                  />
                  Allow smart Lanczos3 downscale if quality floor exceeds limit
                </label>
              </div>
            ) : (
              <div>
                <div class="mb-1.5 flex items-center justify-between text-xs">
                  <label for="img-quality-slider" class="font-semibold text-ink">Visual Quality</label>
                  <span class="font-mono font-semibold text-accent-text tabular-nums">{quality}%</span>
                </div>
                <input
                  id="img-quality-slider"
                  type="range"
                  min={15}
                  max={96}
                  value={quality}
                  onInput={(e) => setQuality(Number((e.currentTarget as HTMLInputElement).value))}
                  onChange={(e) => {
                    const q = Number((e.currentTarget as HTMLInputElement).value);
                    setQuality(q);
                    reprocessAll({ quality: q });
                  }}
                  class="w-full accent-accent"
                />
                <div class="mt-1 flex justify-between font-mono text-[10px] text-ink-muted">
                  <span>Smallest</span>
                  <span>Balanced (82%)</span>
                  <span>Archive</span>
                </div>
              </div>
            )}

            {/* Output Format */}
            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Output Codec
              </p>
              <div class="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['auto', 'Auto'],
                    ['webp', 'WebP'],
                    ['jpeg', 'JPG'],
                    ['png8', 'PNG-8'],
                    ...(avifSupported ? ([['avif', 'AVIF']] as const) : []),
                  ] as Array<[FormatChoice, string]>
                ).map(([fmt, label]) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      setFormatChoice(fmt);
                      reprocessAll({ formatChoice: fmt });
                    }}
                    class={`min-h-9 cursor-pointer rounded-lg border px-2 py-1.5 font-mono text-xs font-semibold transition-colors ${
                      formatChoice === fmt
                        ? 'border-accent bg-accent-soft text-accent-text'
                        : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <CollapsibleSection title="Advanced PNG-8 & Transparency Controls">
              <div class="space-y-3 text-xs">
                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">PNG-8 Palette Colors</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{pngColors}</span>
                  </div>
                  <input
                    type="range"
                    min={16}
                    max={256}
                    step={16}
                    value={pngColors}
                    onChange={(e) => {
                      const c = Number((e.currentTarget as HTMLInputElement).value);
                      setPngColors(c);
                      reprocessAll({ pngColors: c });
                    }}
                    class="w-full accent-accent"
                  />
                </div>
                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">Floyd-Steinberg Dithering</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{pngDither}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={pngDither}
                    onChange={(e) => {
                      const d = Number((e.currentTarget as HTMLInputElement).value);
                      setPngDither(d);
                      reprocessAll({ pngDither: d });
                    }}
                    class="w-full accent-accent"
                  />
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-ink-2">JPG Alpha Matte Fill</span>
                  <input
                    type="color"
                    value={matteHex}
                    onChange={(e) => {
                      const hex = (e.currentTarget as HTMLInputElement).value;
                      setMatteHex(hex);
                      reprocessAll({ matteHex: hex });
                    }}
                    class="h-8 w-12 cursor-pointer rounded border border-line bg-surface p-0.5"
                  />
                </div>
              </div>
            </CollapsibleSection>

            {/* Primary Download CTA */}
            <div class="space-y-2 border-t border-line pt-3">
              <button
                type="button"
                data-testid="image-compress-download-btn"
                disabled={busy || !doneItems.length}
                onClick={() => {
                  if (doneItems.length === 1) downloadSingle(doneItems[0]);
                  else void downloadAllZip();
                }}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                {doneItems.length > 1
                  ? `Download ${doneItems.length} Images (.ZIP)`
                  : selected?.outBytes
                    ? `Download ${(selected.outExt || 'jpg').toUpperCase()} (${formatBytes(selected.outBytes.byteLength)})`
                    : 'Download Compressed Image'}
              </button>
              <label class="flex min-h-9 cursor-pointer items-center justify-center rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-2 transition-colors hover:border-ink/40 hover:text-ink">
                + Add More Images (Up to {maxBatch})
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  class="sr-only"
                  onChange={(e) => {
                    const files = [...((e.currentTarget as HTMLInputElement).files || [])];
                    if (files.length) addFiles(files, true);
                    (e.currentTarget as HTMLInputElement).value = '';
                  }}
                />
              </label>
            </div>
          </div>
        </aside>
      </div>

      {doneItems.length > 0 && (
        <ChainBar
          sourceTool="image-compress"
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
