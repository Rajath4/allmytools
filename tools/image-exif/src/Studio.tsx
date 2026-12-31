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
  Dropzone,
  ExportNotice,
  StudioHeader,
  WindowDropOverlay,
  getEarlyDroppedFiles,
  stripExt,
  triggerBlobDownload,
  IconDownload,
  IconShield,
  type BatchQueueItem,
} from '@allmytools/ui-primitives';
import type { ImageMetadataReport } from '@allmytools/image-shared-engine';

const toolLite = getToolLiteById('image-exif')!;

export interface ImageExifStudioProps {
  initialConfig?: Record<string, unknown>;
}

interface InspectedFile {
  id: string;
  file: File;
  previewUrl: string;
  rawBytes: Uint8Array;
  report: ImageMetadataReport;
  cleanedBytes?: Uint8Array;
  removedSegments?: string[];
  bytesRemoved?: number;
  status: 'queued' | 'processing' | 'done' | 'error';
}

export default function ImageExifStudio({ initialConfig }: ImageExifStudioProps) {
  const device = useMemo(() => detectDeviceProfile(), []);
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);
  const maxBatch = getAdaptiveMaxBatchCount(toolLite.maxBatchCount, 25);

  const [keepIcc, setKeepIcc] = useState(true);
  const [keepDpi, setKeepDpi] = useState(true);
  const [folderSupported] = useState(() => isFolderAccessSupported());

  const [items, setItems] = useState<InspectedFile[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savingFolder, setSavingFolder] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const itemsRef = useRef<InspectedFile[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      for (const i of itemsRef.current) URL.revokeObjectURL(i.previewUrl);
    };
  }, []);

  const inspectAndScrub = async (
    files: File[],
    append = false,
    autoScrub = Boolean(initialConfig?.autoStrip)
  ) => {
    setBusy(true);
    setError(null);
    setExportNotice(null);
    try {
      const eng = await import('@allmytools/image-shared-engine');
      const valid = files.filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name)).slice(0, maxBatch);
      if (!valid.length) {
        setError('Drop JPG, PNG, or WebP images to inspect and losslessly strip metadata.');
        return;
      }

      const inspected: InspectedFile[] = [];
      for (let i = 0; i < valid.length; i++) {
        const f = valid[i];
        const rawBytes = new Uint8Array(await f.arrayBuffer());
        const report = eng.inspectImageMetadata(rawBytes);
        const stripped = autoScrub
          ? eng.stripImageMetadataLossless(rawBytes, { keepIccProfile: keepIcc, keepDpi })
          : null;
        inspected.push({
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          file: f,
          previewUrl: URL.createObjectURL(f),
          rawBytes,
          report,
          cleanedBytes: stripped?.bytes,
          removedSegments: stripped?.removedSegments,
          bytesRemoved: stripped?.bytesRemoved,
          status: stripped ? 'done' : 'queued',
        });
      }

      if (!append) {
        for (const old of itemsRef.current) URL.revokeObjectURL(old.previewUrl);
      }
      const next = append ? [...itemsRef.current, ...inspected].slice(0, maxBatch) : inspected;
      setItems(next);
      setSelectedId((prev) => (append && prev ? prev : inspected[0].id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse image metadata.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length) {
      void inspectAndScrub(early, false, true);
      return;
    }
    readAndPurgeHandoff().then((h) => {
      if (h?.files.length) void inspectAndScrub(h.files, false, true);
    });
  }, []);

  const scrubAll = async (nextKeepIcc = keepIcc, nextKeepDpi = keepDpi) => {
    if (!itemsRef.current.length) return;
    const eng = await import('@allmytools/image-shared-engine');
    setItems((prev) =>
      prev.map((item) => {
        const res = eng.stripImageMetadataLossless(item.rawBytes, {
          keepIccProfile: nextKeepIcc,
          keepDpi: nextKeepDpi,
        });
        return {
          ...item,
          cleanedBytes: res.bytes,
          removedSegments: res.removedSegments,
          bytesRemoved: res.bytesRemoved,
          status: 'done',
        };
      })
    );
  };

  const resetAll = () => {
    for (const i of itemsRef.current) URL.revokeObjectURL(i.previewUrl);
    setItems([]);
    setSelectedId(null);
    setError(null);
    setExportNotice(null);
  };

  const selected = items.find((i) => i.id === selectedId) || items[0] || null;
  const outputNameFor = (item: InspectedFile) => {
    const ext = item.report.format === 'png' ? 'png' : item.report.format === 'webp' ? 'webp' : 'jpg';
    return `${stripExt(item.file.name)}-clean.${ext}`;
  };

  const downloadClean = async (item: InspectedFile) => {
    const eng = await import('@allmytools/image-shared-engine');
    const bytes =
      item.cleanedBytes ||
      eng.stripImageMetadataLossless(item.rawBytes, { keepIccProfile: keepIcc, keepDpi }).bytes;
    const name = outputNameFor(item);
    triggerBlobDownload(new Blob([bytes as BlobPart], { type: item.file.type || 'image/jpeg' }), name);
    setExportNotice({ name, bytes: bytes.byteLength });
  };

  const downloadAllZip = async () => {
    const eng = await import('@allmytools/image-shared-engine');
    const entries = items.map((item) => {
      const bytes =
        item.cleanedBytes ||
        eng.stripImageMetadataLossless(item.rawBytes, { keepIccProfile: keepIcc, keepDpi }).bytes;
      return { name: outputNameFor(item), bytes };
    });
    const blob = eng.buildBatchZipBlob(entries);
    const name = `clean-metadata-${entries.length}.zip`;
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  const saveAllFolder = async () => {
    setSavingFolder(true);
    try {
      const eng = await import('@allmytools/image-shared-engine');
      const entries = items.map((item) => {
        const bytes =
          item.cleanedBytes ||
          eng.stripImageMetadataLossless(item.rawBytes, { keepIccProfile: keepIcc, keepDpi }).bytes;
        return { name: outputNameFor(item), bytes };
      });
      const res = await eng.exportBatchToLocalFolder(entries);
      if (res) {
        setExportNotice({
          name: `${res.folderName}/ (${res.count} files)`,
          bytes: entries.reduce((s, e) => s + e.bytes.byteLength, 0),
        });
      }
    } finally {
      setSavingFolder(false);
    }
  };

  const queueItems: BatchQueueItem[] = items.map((item) => ({
    id: item.id,
    name: item.file.name,
    outputName: item.cleanedBytes ? outputNameFor(item) : item.file.name,
    inputBytes: item.file.size,
    outputBytes: item.cleanedBytes?.byteLength,
    previewUrl: item.previewUrl,
    status: item.status === 'queued' ? 'done' : item.status,
    detail: item.report.hasGps
      ? 'GPS Detected'
      : item.report.hasC2paAiLabel
        ? 'AI / C2PA Tag'
        : item.report.segmentsFound.length
          ? `${item.report.segmentsFound.length} metadata block(s)`
          : 'Clean',
  }));

  if (items.length === 0) {
    return (
      <div class="space-y-3">
        {error && <AlertBanner tone="error">{error}</AlertBanner>}
        <Dropzone
          accept="image/jpeg,image/png,image/webp"
          multiple
          maxFileSizeMB={maxFileMB}
          maxBatchCount={maxBatch}
          title="Drop photos to inspect & strip EXIF, GPS & AI metadata"
          subtitle="Lossless binary scrubbing (0% re-encoding) · Detects GPS, camera serials, XMP & C2PA AI labels · Up to 100 photos"
          ctaLabel="Select Photos"
          sampleLabel="Try Sample Portrait"
          sampleUrl="/samples/sample-portrait.jpg"
          sampleName="sample-portrait.jpg"
          secondarySampleLabel="Try Sample Product"
          secondarySampleUrl="/samples/sample-product.jpg"
          secondarySampleName="sample-product.jpg"
          onFiles={(f) => void inspectAndScrub(f, false, true)}
          onError={setError}
          testId="image-exif-dropzone"
        />
      </div>
    );
  }

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => void inspectAndScrub(f, true, true)} label="Drop more photos to batch inspect" />

      <StudioHeader
        meta={
          selected
            ? `${selected.file.name} · ${selected.report.format.toUpperCase()} · ${formatBytes(selected.file.size)}`
            : `${items.length} photo(s)`
        }
        telemetryTone={selected?.report.hasGps ? 'warn' : 'ready'}
        telemetryLabel={selected?.report.hasGps ? 'GPS Coordinates Found' : 'Local · Lossless Binary Parser'}
        onReset={resetAll}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div class="space-y-4 lg:col-span-8">
          {selected && (
            <div class="space-y-4 rounded-xl border border-line bg-surface p-5">
              {/* Privacy Audit KPI Row */}
              <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div class={`rounded-lg border p-3 ${selected.report.hasGps ? 'border-danger/35 bg-danger-soft' : 'border-verified/25 bg-verified-soft'}`}>
                  <p class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">GPS Location</p>
                  <p class={`mt-1 font-mono text-sm font-bold ${selected.report.hasGps ? 'text-danger-text' : 'text-verified-text'}`}>
                    {selected.report.hasGps ? 'Exposed' : 'None'}
                  </p>
                </div>
                <div class="rounded-lg border border-line bg-surface-subtle p-3">
                  <p class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">EXIF / XMP / IPTC</p>
                  <p class="mt-1 font-mono text-sm font-bold text-ink tabular-nums">
                    {selected.report.segmentsFound.length} block(s)
                  </p>
                </div>
                <div class={`rounded-lg border p-3 ${selected.report.hasC2paAiLabel ? 'border-warn/35 bg-warn-soft' : 'border-line bg-surface-subtle'}`}>
                  <p class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">AI / C2PA Tag</p>
                  <p class={`mt-1 font-mono text-sm font-bold ${selected.report.hasC2paAiLabel ? 'text-warn-text' : 'text-ink'}`}>
                    {selected.report.hasC2paAiLabel ? 'Detected' : 'None'}
                  </p>
                </div>
                <div class="rounded-lg border border-line bg-surface-subtle p-3">
                  <p class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">Metadata Size</p>
                  <p class="mt-1 font-mono text-sm font-bold text-ink tabular-nums">
                    {formatBytes(selected.report.metadataBytes)}
                  </p>
                </div>
              </div>

              {selected.report.gps && (
                <AlertBanner tone="warn">
                  Hidden GPS coordinates detected: <span class="font-mono font-semibold">{selected.report.gps.formatted}</span>. Click Strip Metadata to remove them losslessly without altering pixels.
                </AlertBanner>
              )}

              {/* Parsed Tags Table */}
              <div>
                <h3 class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  Embedded Metadata Fields ({selected.report.tags.length})
                </h3>
                {selected.report.tags.length === 0 ? (
                  <p class="rounded-lg border border-verified/25 bg-verified-soft px-4 py-3 text-xs font-medium text-verified-text">
                    No EXIF, GPS, XMP, IPTC, or C2PA metadata tags found in this image.
                  </p>
                ) : (
                  <div class="max-h-[340px] overflow-auto rounded-lg border border-line">
                    <table class="w-full text-start text-xs">
                      <thead class="sticky top-0 bg-surface-subtle text-ink-muted">
                        <tr>
                          <th class="px-3.5 py-2 font-semibold">Group</th>
                          <th class="px-3.5 py-2 font-semibold">Field</th>
                          <th class="px-3.5 py-2 font-semibold">Value</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-line">
                        {selected.report.tags.map((tag, idx) => (
                          <tr key={`${tag.tag}-${idx}`} class="text-ink-2">
                            <td class="whitespace-nowrap px-3.5 py-2 font-mono text-[11px] text-ink-muted">{tag.group}</td>
                            <td class="whitespace-nowrap px-3.5 py-2 font-semibold text-ink">{tag.tag}</td>
                            <td class={`px-3.5 py-2 font-mono text-[11px] ${tag.sensitive ? 'font-semibold text-danger-text' : 'text-ink-2'}`}>
                              {tag.value}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {items.length > 1 && (
            <BatchQueueTable
              items={queueItems}
              selectedId={selected?.id}
              onSelect={setSelectedId}
              onDownloadItem={(id) => {
                const found = items.find((i) => i.id === id);
                if (found) void downloadClean(found);
              }}
              onDownloadAllZip={downloadAllZip}
              onSaveToFolder={saveAllFolder}
              folderSupported={folderSupported}
              savingFolder={savingFolder}
            />
          )}
        </div>

        <aside class="lg:col-span-4">
          <div class="shadow-workbench sticky top-[68px] space-y-4 rounded-xl border border-line bg-surface p-5">
            {selected && (
              <div class="flex items-center gap-3 rounded-lg border border-line bg-surface-subtle p-2.5">
                <img src={selected.previewUrl} alt="" class="h-14 w-14 rounded-md object-cover" />
                <div class="min-w-0 text-xs">
                  <p class="truncate font-semibold text-ink">{selected.file.name}</p>
                  <p class="mt-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
                    {formatBytes(selected.file.size)}
                    {selected.bytesRemoved !== undefined && selected.bytesRemoved > 0
                      ? ` · −${formatBytes(selected.bytesRemoved)} scrubbed`
                      : ' · 0% pixel loss'}
                  </p>
                </div>
              </div>
            )}

            <div class="space-y-2.5 text-xs">
              <p class="font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Lossless Scrub Options
              </p>
              <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                <input
                  type="checkbox"
                  checked={keepIcc}
                  onChange={(e) => {
                    const next = (e.currentTarget as HTMLInputElement).checked;
                    setKeepIcc(next);
                    void scrubAll(next, keepDpi);
                  }}
                  class="h-4 w-4 accent-accent"
                />
                Preserve ICC Color Profile (prevents Display-P3 color shift)
              </label>
              <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                <input
                  type="checkbox"
                  checked={keepDpi}
                  onChange={(e) => {
                    const next = (e.currentTarget as HTMLInputElement).checked;
                    setKeepDpi(next);
                    void scrubAll(keepIcc, next);
                  }}
                  class="h-4 w-4 accent-accent"
                />
                Preserve Print DPI Header (JFIF / pHYs)
              </label>
              <p class="rounded-lg border border-verified/25 bg-verified-soft px-3 py-2 text-[11px] text-verified-text">
                Strips APP1 (EXIF/GPS/XMP), APP11 (C2PA), APP13 (IPTC), COM, and PNG text chunks directly at byte level — zero recompression.
              </p>
            </div>

            <div class="space-y-2 border-t border-line pt-3">
              <button
                type="button"
                data-testid="image-exif-download-btn"
                disabled={busy || !items.length}
                onClick={() => {
                  if (items.length === 1) void downloadClean(items[0]);
                  else void downloadAllZip();
                }}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors hover:bg-action-hover disabled:opacity-50"
              >
                <IconShield size={16} />
                {items.length > 1
                  ? `Strip & Download ${items.length} Clean (.ZIP)`
                  : 'Strip Metadata & Download Clean Copy'}
              </button>
              <label class="flex min-h-9 cursor-pointer items-center justify-center rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-2 hover:border-ink/40 hover:text-ink">
                + Add More Photos
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  class="sr-only"
                  onChange={(e) => {
                    const files = [...((e.currentTarget as HTMLInputElement).files || [])];
                    if (files.length) void inspectAndScrub(files, true, true);
                    (e.currentTarget as HTMLInputElement).value = '';
                  }}
                />
              </label>
            </div>
          </div>
        </aside>
      </div>

      {selected && (
        <ChainBar
          sourceTool="image-exif"
          targetSlugs={toolLite.chainTargets}
          getFiles={async () => {
            const eng = await import('@allmytools/image-shared-engine');
            return items.map((i) => {
              const bytes = i.cleanedBytes || eng.stripImageMetadataLossless(i.rawBytes, { keepIccProfile: keepIcc, keepDpi }).bytes;
              return new File([bytes as BlobPart], outputNameFor(i), { type: i.file.type || 'image/jpeg' });
            });
          }}
        />
      )}
    </div>
  );
}
