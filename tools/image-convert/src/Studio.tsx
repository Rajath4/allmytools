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
import type { OutputImageFormat } from '@allmytools/image-shared-engine';

const toolLite = getToolLiteById('image-convert')!;

export interface ImageConvertStudioProps {
  initialConfig?: Record<string, unknown>;
}

interface ConvertedItem {
  id: string;
  file: File;
  previewUrl: string;
  status: 'queued' | 'processing' | 'done' | 'error';
  outBytes?: Uint8Array;
  outMime?: string;
  outExt?: string;
  outUrl?: string;
  width?: number;
  height?: number;
  error?: string;
}

const FORMAT_OPTIONS: Array<{ id: OutputImageFormat; label: string; desc: string }> = [
  { id: 'webp', label: 'WebP', desc: 'Modern web · 30% smaller than JPG with alpha' },
  { id: 'jpeg', label: 'JPG', desc: 'Universal photo format · customizable matte fill' },
  { id: 'png', label: 'PNG', desc: 'Lossless 32-bit RGBA transparency' },
  { id: 'png8', label: 'PNG-8', desc: 'Quantized palette PNG · TinyPNG-class savings' },
  { id: 'avif', label: 'AVIF', desc: 'Next-gen HDR/web codec (browser hardware encode)' },
  { id: 'bmp', label: 'BMP', desc: 'Uncompressed 32-bit bitmap' },
  { id: 'ico', label: 'ICO', desc: 'Multi-size 16/32/48px Windows & browser icon' },
];

export default function ImageConvertStudio({ initialConfig }: ImageConvertStudioProps) {
  const device = useMemo(() => detectDeviceProfile(), []);
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);
  const maxBatch = getAdaptiveMaxBatchCount(toolLite.maxBatchCount, 25);

  const [format, setFormat] = useState<OutputImageFormat>(
    (initialConfig?.format as OutputImageFormat) || 'webp'
  );
  const [quality, setQuality] = useState<number>(
    typeof initialConfig?.quality === 'number' ? initialConfig.quality : 90
  );
  const [matteHex, setMatteHex] = useState<string>('#ffffff');
  const [svgScale, setSvgScale] = useState<number>(
    typeof initialConfig?.svgScale === 'number' ? initialConfig.svgScale : 2
  );
  const [dpi, setDpi] = useState<number>(0);
  const [avifSupported, setAvifSupported] = useState<boolean>(false);
  const [folderSupported] = useState<boolean>(() => isFolderAccessSupported());

  const [items, setItems] = useState<ConvertedItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savingFolder, setSavingFolder] = useState(false);
  const [progress, setProgress] = useState<{ pct: number; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const runSeqRef = useRef(0);
  const itemsRef = useRef<ConvertedItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    import('@allmytools/image-shared-engine')
      .then((m) => m.detectBrowserImageCodecs())
      .then((c) => setAvifSupported(c.avif))
      .catch(() => {});
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
        if (item.outUrl) URL.revokeObjectURL(item.outUrl);
      }
    };
  }, []);

  const convertBatch = async (
    list: ConvertedItem[],
    opts: { format: OutputImageFormat; quality: number; matteHex: string; svgScale: number; dpi: number }
  ) => {
    if (!list.length) return;
    const seq = ++runSeqRef.current;
    setBusy(true);
    setError(null);
    setExportNotice(null);

    try {
      const eng = await import('@allmytools/image-shared-engine');
      const targetFmt = opts.format === 'avif' && !avifSupported ? 'webp' : opts.format;
      const outExt = eng.extForFormat(targetFmt);

      for (let i = 0; i < list.length; i++) {
        if (seq !== runSeqRef.current) return;
        const cur = list[i];
        setProgress({
          pct: Math.round(((i + 0.2) / list.length) * 100),
          label: `Converting ${cur.file.name} to ${targetFmt.toUpperCase()} (${i + 1}/${list.length})…`,
        });
        setItems((prev) =>
          prev.map((x) => (x.id === cur.id ? { ...x, status: 'processing', error: undefined } : x))
        );

        try {
          const decoded = await eng.decodeImageFileToRgba(cur.file, {
            svgScale: opts.svgScale,
            isSafari: device.isSafari,
          });
          const encoded = await eng.encodeRgbaImage(decoded.rgba, decoded.width, decoded.height, {
            format: targetFmt,
            quality: opts.quality / 100,
            matteHex: opts.matteHex,
            dpi: opts.dpi > 0 ? opts.dpi : undefined,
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
                status: 'done',
                outBytes: encoded.bytes,
                outMime: encoded.mime,
                outExt,
                outUrl,
                width: decoded.width,
                height: decoded.height,
              };
            })
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Conversion failed.';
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
      .filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|bmp|gif|svg|ico)$/i.test(f.name))
      .slice(0, maxBatch);
    if (!valid.length) {
      setError('Select JPG, PNG, WebP, AVIF, BMP, GIF, SVG, or ICO files.');
      return;
    }
    const entries: ConvertedItem[] = valid.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'queued',
    }));
    const nextList = append ? [...itemsRef.current, ...entries].slice(0, maxBatch) : entries;
    if (!append) {
      for (const old of itemsRef.current) {
        URL.revokeObjectURL(old.previewUrl);
        if (old.outUrl) URL.revokeObjectURL(old.outUrl);
      }
    }
    setItems(nextList);
    setSelectedId((prev) => (append && prev ? prev : entries[0].id));
    void convertBatch(entries, { format, quality, matteHex, svgScale, dpi });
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
  }, [format, quality, matteHex, svgScale, dpi]);

  const reprocessAll = (overrides?: Partial<{
    format: OutputImageFormat;
    quality: number;
    matteHex: string;
    svgScale: number;
    dpi: number;
  }>) => {
    const nextOpts = {
      format: overrides?.format ?? format,
      quality: overrides?.quality ?? quality,
      matteHex: overrides?.matteHex ?? matteHex,
      svgScale: overrides?.svgScale ?? svgScale,
      dpi: overrides?.dpi ?? dpi,
    };
    if (itemsRef.current.length) void convertBatch(itemsRef.current, nextOpts);
  };

  const resetAll = () => {
    runSeqRef.current++;
    for (const item of itemsRef.current) {
      URL.revokeObjectURL(item.previewUrl);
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
  const outputNameFor = (item: ConvertedItem) => `${stripExt(item.file.name)}.${item.outExt || 'webp'}`;

  const downloadSingle = (item: ConvertedItem) => {
    if (!item.outBytes) return;
    const name = outputNameFor(item);
    triggerBlobDownload(new Blob([item.outBytes as BlobPart], { type: item.outMime || 'image/webp' }), name);
    setExportNotice({ name, bytes: item.outBytes.byteLength });
  };

  const downloadAllZip = async () => {
    if (!doneItems.length) return;
    const { buildBatchZipBlob } = await import('@allmytools/image-shared-engine');
    const blob = buildBatchZipBlob(doneItems.map((i) => ({ name: outputNameFor(i), bytes: i.outBytes! })));
    const name = `converted-${format}-${doneItems.length}.zip`;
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
    dimensions: item.width && item.height ? `${item.width}×${item.height}` : undefined,
    previewUrl: item.outUrl || item.previewUrl,
    status: item.status,
    detail: item.outExt ? item.outExt.toUpperCase() : undefined,
    error: item.error,
  }));

  if (items.length === 0) {
    return (
      <div class="space-y-3">
        {error && <AlertBanner tone="error">{error}</AlertBanner>}
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif,image/svg+xml,.svg,.ico"
          multiple
          maxFileSizeMB={maxFileMB}
          maxBatchCount={maxBatch}
          title="Drop images to convert"
          subtitle="Convert JPG, PNG, WebP, AVIF, SVG, BMP, GIF & ICO locally · Zero uploads · Up to 100 images"
          ctaLabel="Select Images"
          sampleLabel="Try Sample Product"
          sampleUrl="/samples/sample-product.jpg"
          sampleName="sample-product.jpg"
          secondarySampleLabel="Try Sample Portrait"
          secondarySampleUrl="/samples/sample-portrait.jpg"
          secondarySampleName="sample-portrait.jpg"
          onFiles={(f) => addFiles(f)}
          onError={setError}
          testId="image-convert-dropzone"
        />
      </div>
    );
  }

  const visibleFormats = FORMAT_OPTIONS.filter((o) => o.id !== 'avif' || avifSupported);

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => addFiles(f, true)} label="Drop more images to batch convert" />

      <StudioHeader
        meta={`${items.length} image${items.length > 1 ? 's' : ''} → ${format.toUpperCase()}`}
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? 'Converting…' : `Local · ${format.toUpperCase()} Output`}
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
                <span class="font-mono text-[11px] text-ink-muted tabular-nums">
                  {selected.width && selected.height ? `${selected.width}×${selected.height} · ` : ''}
                  {selected.outBytes ? formatBytes(selected.outBytes.byteLength) : formatBytes(selected.file.size)}
                </span>
              </div>
              <div class="bg-checkerboard flex max-h-[420px] min-h-[260px] items-center justify-center p-5">
                <img
                  src={selected.outUrl || selected.previewUrl}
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
            onRetryItem={(id) => {
              const found = items.find((i) => i.id === id);
              if (found) void convertBatch([found], { format, quality, matteHex, svgScale, dpi });
            }}
            onRemoveItem={(id) => {
              const target = items.find((i) => i.id === id);
              if (target) {
                URL.revokeObjectURL(target.previewUrl);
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
            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Target Format
              </p>
              <div class="grid grid-cols-2 gap-1.5">
                {visibleFormats.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`convert-fmt-${opt.id}`}
                    onClick={() => {
                      setFormat(opt.id);
                      reprocessAll({ format: opt.id });
                    }}
                    class={`min-h-10 cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors ${
                      format === opt.id
                        ? 'border-accent bg-accent-soft text-accent-text'
                        : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <span class="block font-mono text-xs font-bold">{opt.label}</span>
                  </button>
                ))}
              </div>
              <p class="mt-2 text-[11px] text-ink-muted">
                {FORMAT_OPTIONS.find((f) => f.id === format)?.desc}
              </p>
            </div>

            {(format === 'jpeg' || format === 'webp' || format === 'avif') && (
              <div>
                <div class="mb-1 flex items-center justify-between text-xs">
                  <label for="conv-quality" class="font-semibold text-ink">Encoding Quality</label>
                  <span class="font-mono font-semibold text-accent-text tabular-nums">{quality}%</span>
                </div>
                <input
                  id="conv-quality"
                  type="range"
                  min={20}
                  max={100}
                  value={quality}
                  onInput={(e) => setQuality(Number((e.currentTarget as HTMLInputElement).value))}
                  onChange={(e) => {
                    const q = Number((e.currentTarget as HTMLInputElement).value);
                    setQuality(q);
                    reprocessAll({ quality: q });
                  }}
                  class="w-full accent-accent"
                />
              </div>
            )}

            {(format === 'jpeg' || format === 'bmp') && (
              <div class="flex items-center justify-between gap-2 text-xs">
                <span class="font-medium text-ink-2">Transparent Background Fill</span>
                <div class="flex items-center gap-1.5">
                  {['#ffffff', '#141413', '#f3f3f0'].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Fill ${hex}`}
                      onClick={() => {
                        setMatteHex(hex);
                        reprocessAll({ matteHex: hex });
                      }}
                      style={{ backgroundColor: hex }}
                      class={`h-6 w-6 cursor-pointer rounded border ${matteHex === hex ? 'border-accent ring-2 ring-accent/40' : 'border-line-strong'}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={matteHex}
                    onChange={(e) => {
                      const hex = (e.currentTarget as HTMLInputElement).value;
                      setMatteHex(hex);
                      reprocessAll({ matteHex: hex });
                    }}
                    class="h-7 w-9 cursor-pointer rounded border border-line bg-surface p-0.5"
                  />
                </div>
              </div>
            )}

            <CollapsibleSection title="SVG Raster Scale & Print DPI">
              <div class="space-y-3 text-xs">
                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">SVG Rasterization Scale</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{svgScale}×</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    step={1}
                    value={svgScale}
                    onChange={(e) => {
                      const s = Number((e.currentTarget as HTMLInputElement).value);
                      setSvgScale(s);
                      reprocessAll({ svgScale: s });
                    }}
                    class="w-full accent-accent"
                  />
                </div>
                <div>
                  <label for="conv-dpi" class="mb-1 block text-ink-2">Embed Print DPI (JPG / PNG)</label>
                  <select
                    id="conv-dpi"
                    value={dpi}
                    onChange={(e) => {
                      const next = Number((e.currentTarget as HTMLSelectElement).value);
                      setDpi(next);
                      reprocessAll({ dpi: next });
                    }}
                    class="h-9 w-full rounded-lg border border-line-strong bg-surface px-2.5 font-mono text-xs text-ink"
                  >
                    <option value={0}>Default (Browser standard)</option>
                    <option value={72}>72 DPI (Screen)</option>
                    <option value={150}>150 DPI (Draft Print)</option>
                    <option value={300}>300 DPI (Commercial Print)</option>
                    <option value={600}>600 DPI (Archival Print)</option>
                  </select>
                </div>
              </div>
            </CollapsibleSection>

            <div class="space-y-2 border-t border-line pt-3">
              <button
                type="button"
                data-testid="image-convert-download-btn"
                disabled={busy || !doneItems.length}
                onClick={() => {
                  if (doneItems.length === 1) downloadSingle(doneItems[0]);
                  else void downloadAllZip();
                }}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                {doneItems.length > 1
                  ? `Download ${doneItems.length} ${format.toUpperCase()} Files (.ZIP)`
                  : `Download ${format.toUpperCase()}`}
              </button>
              <label class="flex min-h-9 cursor-pointer items-center justify-center rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-2 transition-colors hover:border-ink/40 hover:text-ink">
                + Add More Images
                <input
                  type="file"
                  accept="image/*,.svg,.ico"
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
          sourceTool="image-convert"
          targetSlugs={toolLite.chainTargets}
          getFiles={async () =>
            doneItems.map(
              (i) => new File([i.outBytes! as BlobPart], outputNameFor(i), { type: i.outMime || 'image/webp' })
            )
          }
        />
      )}
    </div>
  );
}
