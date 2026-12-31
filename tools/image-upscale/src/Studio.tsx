import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  detectDeviceProfile,
  formatBytes,
  getAdaptiveMaxBatchCount,
  getAdaptiveMaxFileSizeMB,
  getToolLiteById,
} from '@allmytools/core-shell/client';
import { probeComputeHardware, type ComputeCapabilities } from '@allmytools/ai-runtime';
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
import type { UpscaleProfile } from './upscale-engine';

const toolLite = getToolLiteById('image-upscale')!;

export interface ImageUpscaleStudioProps {
  initialConfig?: Record<string, unknown>;
}

interface UpscaleItem {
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
  detail?: string;
  error?: string;
}

export default function ImageUpscaleStudio({ initialConfig }: ImageUpscaleStudioProps) {
  const device = useMemo(() => detectDeviceProfile(), []);
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);
  const maxBatch = getAdaptiveMaxBatchCount(toolLite.maxBatchCount, 12);

  const [scale, setScale] = useState<2 | 4>(initialConfig?.scale === 4 ? 4 : 2);
  const [profile, setProfile] = useState<UpscaleProfile>(
    (initialConfig?.profile as UpscaleProfile) || 'photo'
  );
  const [denoise, setDenoise] = useState<number>(30);
  const [clarity, setClarity] = useState<number>(52);
  const [outFormat, setOutFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [print300Dpi, setPrint300Dpi] = useState<boolean>(true);
  const [hw, setHw] = useState<ComputeCapabilities | null>(null);
  const [folderSupported] = useState(() => isFolderAccessSupported());

  const [items, setItems] = useState<UpscaleItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savingFolder, setSavingFolder] = useState(false);
  const [progress, setProgress] = useState<{ pct: number; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const runSeqRef = useRef(0);
  const itemsRef = useRef<UpscaleItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    probeComputeHardware().then(setHw).catch(() => {});
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.origUrl);
        if (item.outUrl) URL.revokeObjectURL(item.outUrl);
      }
    };
  }, []);

  const processBatch = async (
    targetItems: UpscaleItem[],
    opts: { scale: 2 | 4; profile: UpscaleProfile; denoise: number; clarity: number; outFormat: 'png' | 'jpeg' | 'webp'; print300Dpi: boolean }
  ) => {
    if (!targetItems.length) return;
    const seq = ++runSeqRef.current;
    setBusy(true);
    setError(null);
    setExportNotice(null);

    try {
      const [imgEng, upEng] = await Promise.all([
        import('@allmytools/image-shared-engine'),
        import('./upscale-engine'),
      ]);

      for (let i = 0; i < targetItems.length; i++) {
        if (seq !== runSeqRef.current) return;
        const cur = targetItems[i];
        setItems((prev) => prev.map((x) => (x.id === cur.id ? { ...x, status: 'processing', error: undefined } : x)));

        try {
          const dec = await imgEng.decodeImageFileToRgba(cur.file, { isSafari: device.isSafari });
          const maxPx = device.isIOS || device.isMobile ? 16_000_000 : 36_000_000;
          const up = upEng.upscaleImageTiled(dec.rgba, dec.width, dec.height, {
            scale: opts.scale,
            profile: opts.profile,
            denoise: opts.denoise,
            clarity: opts.clarity,
            maxOutputPixels: maxPx,
            onProgress: (pct, label) => {
              if (seq === runSeqRef.current) {
                setProgress({ pct, label: `${cur.file.name}: ${label}` });
              }
            },
          });

          const enc = await imgEng.encodeRgbaImage(up.rgba, up.width, up.height, {
            format: opts.outFormat,
            quality: 0.94,
            dpi: opts.print300Dpi ? 300 : undefined,
          });
          const outUrl = URL.createObjectURL(new Blob([enc.bytes as BlobPart], { type: enc.mime }));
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
                origW: dec.width,
                origH: dec.height,
                status: 'done',
                outBytes: enc.bytes,
                outMime: enc.mime,
                outExt: opts.outFormat === 'jpeg' ? 'jpg' : opts.outFormat,
                outUrl,
                outW: up.width,
                outH: up.height,
                detail: `${up.scaleApplied}× · ${up.tileCount} tile${up.tileCount > 1 ? 's' : ''} · ${up.durationMs}ms${opts.print300Dpi ? ' · 300 DPI' : ''}`,
              };
            })
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Upscale failed.';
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
    const valid = files.filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|bmp)$/i.test(f.name)).slice(0, maxBatch);
    if (!valid.length) {
      setError('Select JPG, PNG, WebP, AVIF, or BMP images to upscale.');
      return;
    }
    const entries: UpscaleItem[] = valid.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      origUrl: URL.createObjectURL(file),
      origW: 0,
      origH: 0,
      status: 'queued',
    }));
    const combined = append ? [...itemsRef.current, ...entries].slice(0, maxBatch) : entries;
    if (!append) {
      for (const old of itemsRef.current) {
        URL.revokeObjectURL(old.origUrl);
        if (old.outUrl) URL.revokeObjectURL(old.outUrl);
      }
    }
    setItems(combined);
    setSelectedId((prev) => (append && prev ? prev : entries[0].id));
    void processBatch(entries, { scale, profile, denoise, clarity, outFormat, print300Dpi });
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

  const reprocess = (overrides?: Partial<{ scale: 2 | 4; profile: UpscaleProfile; denoise: number; clarity: number; outFormat: 'png' | 'jpeg' | 'webp'; print300Dpi: boolean }>) => {
    const next = {
      scale: overrides?.scale ?? scale,
      profile: overrides?.profile ?? profile,
      denoise: overrides?.denoise ?? denoise,
      clarity: overrides?.clarity ?? clarity,
      outFormat: overrides?.outFormat ?? outFormat,
      print300Dpi: overrides?.print300Dpi ?? print300Dpi,
    };
    if (itemsRef.current.length) void processBatch(itemsRef.current, next);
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
  const outNameFor = (item: UpscaleItem) => `${stripExt(item.file.name)}-${scale}x.${item.outExt || 'png'}`;

  const downloadSingle = (item: UpscaleItem) => {
    if (!item.outBytes) return;
    const name = outNameFor(item);
    triggerBlobDownload(new Blob([item.outBytes as BlobPart], { type: item.outMime || 'image/png' }), name);
    setExportNotice({ name, bytes: item.outBytes.byteLength });
  };

  const downloadAllZip = async () => {
    if (!doneItems.length) return;
    const { buildBatchZipBlob } = await import('@allmytools/image-shared-engine');
    const blob = buildBatchZipBlob(doneItems.map((i) => ({ name: outNameFor(i), bytes: i.outBytes! })));
    const name = `upscaled-${scale}x-${doneItems.length}.zip`;
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  const saveAllFolder = async () => {
    if (!doneItems.length) return;
    setSavingFolder(true);
    try {
      const { exportBatchToLocalFolder } = await import('@allmytools/image-shared-engine');
      const res = await exportBatchToLocalFolder(doneItems.map((i) => ({ name: outNameFor(i), bytes: i.outBytes! })));
      if (res) {
        const total = doneItems.reduce((s, i) => s + (i.outBytes?.byteLength || 0), 0);
        setExportNotice({ name: `${res.folderName}/ (${res.count} files)`, bytes: total });
      }
    } finally {
      setSavingFolder(false);
    }
  };

  const queueItems: BatchQueueItem[] = items.map((item) => ({
    id: item.id,
    name: item.file.name,
    outputName: item.status === 'done' ? outNameFor(item) : undefined,
    inputBytes: item.file.size,
    outputBytes: item.outBytes?.byteLength,
    dimensions: item.outW && item.outH ? `${item.outW}×${item.outH}` : undefined,
    previewUrl: item.outUrl || item.origUrl,
    status: item.status,
    detail: item.detail,
    error: item.error,
  }));

  if (!items.length) {
    return (
      <div class="space-y-3">
        {error && <AlertBanner tone="error">{error}</AlertBanner>}
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp"
          multiple
          maxFileSizeMB={maxFileMB}
          maxBatchCount={maxBatch}
          title="Drop low-res images to upscale 2× or 4× locally"
          subtitle="Tiled edge-directed super-resolution · Bilateral JPEG denoise · Halo-free clarity & 300 DPI print ready · Zero watermarks"
          ctaLabel="Select Images"
          sampleLabel="Try Sample Product"
          sampleUrl="/samples/sample-product.jpg"
          sampleName="sample-product.jpg"
          secondarySampleLabel="Try Sample Portrait"
          secondarySampleUrl="/samples/sample-portrait.jpg"
          secondarySampleName="sample-portrait.jpg"
          onFiles={(f) => addFiles(f)}
          onError={setError}
          testId="image-upscale-dropzone"
        />
      </div>
    );
  }

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => addFiles(f, true)} label="Drop more images to batch upscale" />

      <StudioHeader
        meta={
          selected && selected.origW
            ? `${selected.file.name} · ${selected.origW}×${selected.origH} → ${selected.outW || '…'}×${selected.outH || '…'} px`
            : `${items.length} image(s)`
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? `Upscaling ${scale}×…` : `Local · ${scale}× Tiled ${hw?.preferredBackend === 'webgpu' ? 'GPU/SIMD' : 'Engine'}`}
        onReset={resetAll}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {progress && <ProgressBanner label={progress.label} pct={progress.pct} />}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div class="space-y-4 lg:col-span-8">
          {selected && (
            <CompareLoupe
              beforeSrc={selected.origUrl}
              afterSrc={selected.outUrl || selected.origUrl}
              beforeLabel={selected.origW ? `Original (${selected.origW}×${selected.origH})` : 'Original'}
              afterLabel={selected.outW ? `Upscaled ${scale}× (${selected.outW}×${selected.outH})` : 'Upscaling…'}
              imageAspectRatio={selected.origW && selected.origH ? selected.origW / selected.origH : undefined}
              telemetry={selected.detail}
            />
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
          <div class="shadow-workbench sticky top-[68px] space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
            {selected?.outW && selected?.outH && (
              <div class="rounded-lg border border-verified/25 bg-verified-soft p-3">
                <p class="font-mono text-[10px] font-semibold text-verified-text uppercase">Enhanced Resolution</p>
                <p data-testid="upscaled-dimensions" class="mt-1 font-mono text-base font-bold text-verified-text tabular-nums">
                  {selected.outW} × {selected.outH} px
                </p>
              </div>
            )}

            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Upscale Factor</p>
              <div class="grid grid-cols-2 gap-1.5">
                {([2, 4] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setScale(s);
                      reprocess({ scale: s });
                    }}
                    class={`min-h-10 cursor-pointer rounded-lg border font-mono text-sm font-bold ${
                      scale === s ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    {s}× Super-Res
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Detail Profile</p>
              <div class="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['photo', 'Photo'],
                    ['illustration', 'Artwork'],
                    ['text', 'Text / UI'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setProfile(id);
                      reprocess({ profile: id });
                    }}
                    class={`min-h-9 cursor-pointer rounded-lg border px-2 py-1 font-semibold ${
                      profile === id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div class="space-y-3">
              <div>
                <div class="mb-1 flex justify-between">
                  <span class="font-semibold text-ink">JPEG Artifact Denoise</span>
                  <span class="font-mono font-semibold text-ink tabular-nums">{denoise}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={denoise}
                  onInput={(e) => setDenoise(Number((e.currentTarget as HTMLInputElement).value))}
                  onChange={(e) => reprocess({ denoise: Number((e.currentTarget as HTMLInputElement).value) })}
                  class="w-full accent-accent"
                />
              </div>
              <div>
                <div class="mb-1 flex justify-between">
                  <span class="font-semibold text-ink">Edge Micro-Clarity</span>
                  <span class="font-mono font-semibold text-ink tabular-nums">{clarity}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={clarity}
                  onInput={(e) => setClarity(Number((e.currentTarget as HTMLInputElement).value))}
                  onChange={(e) => reprocess({ clarity: Number((e.currentTarget as HTMLInputElement).value) })}
                  class="w-full accent-accent"
                />
              </div>
            </div>

            <CollapsibleSection title="Export Format & Print DPI">
              <div class="space-y-3">
                <div class="grid grid-cols-3 gap-1.5">
                  {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => {
                        setOutFormat(fmt);
                        reprocess({ outFormat: fmt });
                      }}
                      class={`min-h-8 cursor-pointer rounded border font-mono text-[11px] font-semibold uppercase ${
                        outFormat === fmt ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                      }`}
                    >
                      {fmt === 'jpeg' ? 'JPG' : fmt}
                    </button>
                  ))}
                </div>
                <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                  <input
                    type="checkbox"
                    checked={print300Dpi}
                    onChange={(e) => {
                      const v = (e.currentTarget as HTMLInputElement).checked;
                      setPrint300Dpi(v);
                      reprocess({ print300Dpi: v });
                    }}
                    class="h-4 w-4 accent-accent"
                  />
                  Embed 300 DPI print resolution header
                </label>
              </div>
            </CollapsibleSection>

            <div class="space-y-2 border-t border-line pt-3">
              <button
                type="button"
                data-testid="image-upscale-download-btn"
                disabled={busy || !doneItems.length}
                onClick={() => {
                  if (doneItems.length === 1) downloadSingle(doneItems[0]);
                  else void downloadAllZip();
                }}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                {doneItems.length > 1
                  ? `Download ${doneItems.length} Upscaled (.ZIP)`
                  : selected?.outBytes
                    ? `Download ${scale}× ${(selected.outExt || 'png').toUpperCase()} (${formatBytes(selected.outBytes.byteLength)})`
                    : 'Download Upscaled Image'}
              </button>
            </div>
          </div>
        </aside>
      </div>

      <ChainBar
        sourceTool="image-upscale"
        targetSlugs={toolLite.chainTargets}
        getFiles={async () =>
          doneItems.map((i) => new File([i.outBytes! as BlobPart], outNameFor(i), { type: i.outMime || 'image/png' }))
        }
      />
    </div>
  );
}
