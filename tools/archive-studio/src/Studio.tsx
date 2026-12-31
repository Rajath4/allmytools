import { useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import {
  AlertBanner,
  Dropzone,
  ExportNotice,
  StudioHeader,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import { buildZipArchive, inspectArchiveBytes, type ArchiveEntry } from './engine';

export interface ArchiveStudioProps {
  initialConfig?: Record<string, unknown>;
}

export default function ArchiveStudio({ initialConfig }: ArchiveStudioProps) {
  const [mode, setMode] = useState<'extract' | 'create'>(
    initialConfig?.mode === 'create' ? 'create' : 'extract'
  );
  const [archiveName, setArchiveName] = useState<string | null>(null);
  const [archiveSize, setArchiveSize] = useState(0);
  const [entries, setEntries] = useState<ArchiveEntry[]>([]);
  const [previewEntry, setPreviewEntry] = useState<ArchiveEntry | null>(null);

  // Create ZIP state
  const [packFiles, setPackFiles] = useState<Array<{ id: string; file: File }>>([]);
  const [zipLevel, setZipLevel] = useState<0 | 6 | 9>(6);
  const [zipOutName, setZipOutName] = useState('archive-bundle.zip');
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const openArchive = async (file: File) => {
    setError(null);
    setExportNotice(null);
    setPreviewEntry(null);
    try {
      const raw = new Uint8Array(await file.arrayBuffer());
      const list = inspectArchiveBytes(file.name, raw);
      setArchiveName(file.name);
      setArchiveSize(file.size);
      setEntries(list);
      const firstText = list.find((e) => e.isText && e.size <= 150_000);
      if (firstText) setPreviewEntry(firstText);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to unpack archive (ensure valid .zip or .gz file).');
    }
  };

  const loadSampleZip = () => {
    const sampleBytes = buildZipArchive([
      { path: 'README.md', bytes: new TextEncoder().encode('# allmytools.app Local Archive\n\nZero bytes uploaded. Inspect, preview, and repack ZIP files offline.\n') },
      { path: 'config/settings.json', bytes: new TextEncoder().encode(JSON.stringify({ mode: 'local', zeroEgress: true, files: 3 }, null, 2)) },
      { path: 'data/metrics.csv', bytes: new TextEncoder().encode('day,uploads\nMon,0\nTue,0\nWed,0\n') },
    ]);
    const file = new File([sampleBytes as BlobPart], 'sample-bundle.zip', { type: 'application/zip' });
    void openArchive(file);
  };

  const createZipNow = async () => {
    if (!packFiles.length) return;
    setError(null);
    try {
      const payloads = await Promise.all(
        packFiles.map(async (item) => ({
          path: item.file.name,
          bytes: new Uint8Array(await item.file.arrayBuffer()),
        }))
      );
      const out = buildZipArchive(payloads, zipLevel);
      const name = zipOutName.endsWith('.zip') ? zipOutName : `${zipOutName}.zip`;
      triggerBlobDownload(new Blob([out as BlobPart], { type: 'application/zip' }), name);
      setExportNotice({ name, bytes: out.byteLength });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build ZIP archive.');
    }
  };

  const totalUnpacked = entries.reduce((s, e) => s + e.size, 0);

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          mode === 'extract'
            ? archiveName
              ? `${archiveName} (${formatBytes(archiveSize)}) → ${entries.length} files (${formatBytes(totalUnpacked)} unpacked)`
              : 'Inspect & extract .ZIP / .GZ archives locally'
            : `${packFiles.length} file${packFiles.length === 1 ? '' : 's'} staged for local .ZIP compression`
        }
        telemetryTone="ready"
        telemetryLabel="fflate Local · 0 B Uploaded"
        onReset={
          archiveName || packFiles.length
            ? () => {
                setArchiveName(null);
                setEntries([]);
                setPreviewEntry(null);
                setPackFiles([]);
                setExportNotice(null);
                setError(null);
              }
            : undefined
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="flex flex-wrap gap-1.5 rounded-xl border border-line bg-surface p-2 text-xs">
        <button
          type="button"
          data-testid="archive-tab-extract"
          onClick={() => setMode('extract')}
          class={`min-h-9 cursor-pointer rounded-lg px-3.5 py-1.5 font-semibold ${
            mode === 'extract' ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
          }`}
        >
          Unzip &amp; Inspect Archive
        </button>
        <button
          type="button"
          data-testid="archive-tab-create"
          onClick={() => setMode('create')}
          class={`min-h-9 cursor-pointer rounded-lg px-3.5 py-1.5 font-semibold ${
            mode === 'create' ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
          }`}
        >
          Create .ZIP Archive
        </button>
      </div>

      {mode === 'extract' ? (
        !archiveName ? (
          <div class="space-y-3">
            <Dropzone
              accept=".zip,.gz,application/zip,application/gzip"
              multiple={false}
              maxFileSizeMB={250}
              maxBatchCount={1}
              title="Drop a .ZIP or .GZ archive to inspect and extract locally"
              subtitle="Browse directory contents, preview code/JSON/CSV inline, and extract single files with zero uploads."
              ctaLabel="Select Archive"
              onFiles={(f) => f[0] && void openArchive(f[0])}
              onError={setError}
              testId="archive-dropzone"
              footerSlot={
                <button
                  type="button"
                  data-testid="archive-sample-btn"
                  onClick={loadSampleZip}
                  class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
                >
                  Try Sample .ZIP Bundle (3 Files)
                </button>
              }
            />
          </div>
        ) : (
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div class="overflow-hidden rounded-xl border border-line bg-surface lg:col-span-7">
              <div class="border-b border-line bg-surface-subtle px-4 py-2 font-mono text-[11px] font-semibold text-ink uppercase">
                Archive Contents ({entries.length} files)
              </div>
              <div data-testid="archive-entry-list" class="max-h-[420px] divide-y divide-line overflow-auto text-xs">
                {entries.map((entry) => (
                  <div
                    key={entry.path}
                    class={`flex items-center justify-between gap-3 px-4 py-2.5 ${
                      previewEntry?.path === entry.path ? 'bg-accent-soft/50' : 'hover:bg-surface-subtle/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewEntry(entry)}
                      class="min-w-0 flex-1 cursor-pointer truncate text-left font-mono text-xs text-ink hover:text-accent-text"
                    >
                      {entry.path}
                    </button>
                    <span class="shrink-0 font-mono text-[11px] text-ink-muted tabular-nums">
                      {formatBytes(entry.size)}
                    </span>
                    <button
                      type="button"
                      data-testid={`extract-entry-${entry.path.replace(/[^a-z0-9]/gi, '-')}`}
                      onClick={() => {
                        const base = entry.path.split('/').pop() || 'file';
                        triggerBlobDownload(new Blob([entry.bytes as BlobPart]), base);
                        setExportNotice({ name: base, bytes: entry.size });
                      }}
                      class="inline-flex min-h-7 shrink-0 cursor-pointer items-center gap-1 rounded border border-line-strong bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink hover:border-accent hover:text-accent-text"
                    >
                      <IconDownload size={11} />
                      Extract
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div class="overflow-hidden rounded-xl border border-line bg-surface lg:col-span-5">
              <div class="border-b border-line bg-surface-subtle px-4 py-2 font-mono text-[11px] font-semibold text-ink uppercase">
                {previewEntry ? `Preview: ${previewEntry.path}` : 'Inline File Preview'}
              </div>
              {previewEntry ? (
                previewEntry.isText && previewEntry.size <= 200_000 ? (
                  <pre class="max-h-[420px] overflow-auto p-4 font-mono text-xs leading-relaxed text-ink-2">
                    {new TextDecoder().decode(previewEntry.bytes)}
                  </pre>
                ) : (
                  <div class="p-6 text-center text-xs text-ink-muted">
                    Binary file ({formatBytes(previewEntry.size)}) — click Extract to download directly to disk.
                  </div>
                )
              ) : (
                <div class="p-6 text-center text-xs text-ink-muted">Select any file on the left to inspect inline.</div>
              )}
            </div>
          </div>
        )
      ) : (
        <div class="space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <label class="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-dashed border-line-strong bg-surface-subtle px-4 font-semibold text-ink hover:border-accent">
              + Add Files to Pack into .ZIP
              <input
                type="file"
                multiple
                class="sr-only"
                onChange={(e) => {
                  const files = [...((e.currentTarget as HTMLInputElement).files || [])];
                  setPackFiles((prev) => [
                    ...prev,
                    ...files.map((file, i) => ({ id: `${Date.now()}-${i}`, file })),
                  ]);
                  (e.currentTarget as HTMLInputElement).value = '';
                }}
              />
            </label>
            <div class="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={zipOutName}
                onInput={(e) => setZipOutName((e.currentTarget as HTMLInputElement).value)}
                class="h-9 w-48 rounded-lg border border-line-strong bg-surface px-3 font-mono text-xs text-ink"
              />
              <select
                value={zipLevel}
                onChange={(e) => setZipLevel(Number((e.currentTarget as HTMLSelectElement).value) as 0 | 6 | 9)}
                class="h-9 rounded-lg border border-line bg-surface px-2.5 font-mono text-xs text-ink"
              >
                <option value={0}>Store (0)</option>
                <option value={6}>Balanced (6)</option>
                <option value={9}>Maximum (9)</option>
              </select>
              <button
                type="button"
                disabled={!packFiles.length}
                onClick={() => void createZipNow()}
                class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-action px-4 font-semibold text-action-ink hover:bg-action-hover disabled:opacity-40"
              >
                <IconDownload size={13} />
                Build &amp; Download .ZIP
              </button>
            </div>
          </div>

          {packFiles.length > 0 && (
            <div class="divide-y divide-line rounded-lg border border-line">
              {packFiles.map((item) => (
                <div key={item.id} class="flex items-center justify-between px-3.5 py-2 font-mono">
                  <span class="truncate text-ink">{item.file.name}</span>
                  <div class="flex items-center gap-3">
                    <span class="text-ink-muted">{formatBytes(item.file.size)}</span>
                    <button
                      type="button"
                      onClick={() => setPackFiles((prev) => prev.filter((x) => x.id !== item.id))}
                      class="cursor-pointer text-danger-text hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
