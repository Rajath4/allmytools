import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  StudioHeader,
  AlertBanner,
  ExportNotice,
  WindowDropOverlay,
  ProgressBanner,
  ChainBar,
  UnlockPdfModal,
  triggerBlobDownload,
  stripExt,
  getEarlyDroppedFiles,
  IconDownload,
} from '@allmytools/ui-primitives';
import { pdfToJpgManifest } from '../manifest';

export interface PdfToJpgStudioProps {
  initialConfig?: Record<string, unknown>;
}

type ImgFmt = 'jpeg' | 'png' | 'webp';

export default function PdfToJpgStudio({ initialConfig }: PdfToJpgStudioProps) {
  const initFmtRaw = (initialConfig?.format as string) || 'jpeg';
  const initFmt: ImgFmt = initFmtRaw === 'png' ? 'png' : initFmtRaw === 'webp' ? 'webp' : 'jpeg';
  const initDpi = Number(initialConfig?.dpi) || 150;

  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [format, setFormat] = useState<ImgFmt>(initFmt);
  const [dpi, setDpi] = useState(initDpi);
  const [quality, setQuality] = useState(Number(initialConfig?.quality) || 0.9);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);
  const [exportedFiles, setExportedFiles] = useState<File[]>([]);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number; detail?: string } | null>(null);
  const poolRef = useRef<{ load: (b: Uint8Array, pw?: string) => Promise<number>; renderThumbnail: (p: number, w?: number) => Promise<string>; renderPageToBlob: (p: number, dpi: number, fmt: ImgFmt, q: number) => Promise<{ blob: Blob; width: number; height: number }>; dispose: () => void } | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfToJpgManifest), []);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) loadFile(early[0]);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.[0]) loadFile(res.files[0]);
      });
    }
    return () => poolRef.current?.dispose();
  }, []);

  const loadFile = async (f: File, password?: string) => {
    setError(null);
    setThumbs({});
    setExportedFiles([]);
    setProgress({ percent: 15, message: `Opening ${f.name} locally…` });
    try {
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const raw = new Uint8Array(await f.arrayBuffer());
      const pool = new PdfThumbnailPool();
      const count = await pool.load(raw, password);
      poolRef.current?.dispose();
      poolRef.current = pool;
      setFile(f);
      setPageCount(count);
      setSelected(new Set(Array.from({ length: count }, (_, i) => i + 1)));
      setPendingLocked(null);

      for (let p = 1; p <= Math.min(count, 60); p++) {
        const url = await pool.renderThumbnail(p, 190);
        setThumbs((prev) => ({ ...prev, [p]: url }));
      }
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      if (/password/i.test(msg)) {
        return setPendingLocked({ file: f, error: password ? 'Incorrect password.' : undefined });
      }
      setError(msg);
    }
  };

  const togglePage = (p: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  };

  const handleExport = async () => {
    if (!poolRef.current || !file || selected.size === 0) return;
    const list = [...selected].sort((a, b) => a - b);
    const ext = format === 'jpeg' ? 'jpg' : format;
    const outFiles: File[] = [];

    try {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        setProgress({ percent: Math.round(((i + 0.5) / list.length) * 90), message: `Rendering page ${p} at ${dpi} DPI (${format.toUpperCase()})…` });
        const { blob } = await poolRef.current.renderPageToBlob(p, dpi, format, quality);
        outFiles.push(new File([blob], `${stripExt(file.name)}-page-${String(p).padStart(2, '0')}.${ext}`, { type: blob.type }));
      }
      setExportedFiles(outFiles);
      if (outFiles.length === 1) {
        triggerBlobDownload(outFiles[0], outFiles[0].name, outFiles[0].type);
        setLastExport({ fileName: outFiles[0].name, sizeBytes: outFiles[0].size, detail: `${dpi} DPI` });
      } else {
        const { zipSync } = await import('@allmytools/pdf-shared-engine');
        const map: Record<string, Uint8Array> = {};
        for (const f of outFiles) map[f.name] = new Uint8Array(await f.arrayBuffer());
        const zip = zipSync(map, { level: 0 });
        const zipName = `${stripExt(file.name)}-${dpi}dpi-${ext}.zip`;
        triggerBlobDownload(zip, zipName, 'application/zip');
        setLastExport({ fileName: zipName, sizeBytes: zip.byteLength, detail: `${outFiles.length} images · ${dpi} DPI` });
      }
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleReset = () => {
    poolRef.current?.dispose();
    poolRef.current = null;
    setFile(null);
    setPageCount(0);
    setThumbs({});
    setSelected(new Set());
    setExportedFiles([]);
    setLastExport(null);
    setError(null);
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          file
            ? `${file.name} · ${selected.size}/${pageCount} page(s) selected · ${formatBytes(file.size)}`
            : 'Exact 72 / 150 / 300 DPI · JPG, PNG & WebP · Local ZIP export'
        }
        telemetryLabel={progress ? 'Local · Rendering' : `Local · ${dpi} DPI`}
        telemetryTone={progress ? 'compute' : 'ready'}
        onReset={file ? handleReset : undefined}
      />

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a PDF to convert to images, or paste (Ctrl+V)"
          subtitle="Render vector PDF pages off-thread into JPG, lossless PNG, or compact WebP."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF to convert to images locally" />
          {lastExport && <ExportNotice fileName={lastExport.fileName} sizeBytes={lastExport.sizeBytes} detail={lastExport.detail} />}
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:col-span-8">
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => {
              const isSel = selected.has(p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePage(p)}
                  class={`flex cursor-pointer flex-col rounded-xl border bg-surface p-2 text-left transition-colors duration-100 ${
                    isSel ? 'border-accent ring-2 ring-accent/20' : 'border-line opacity-60 hover:opacity-100'
                  }`}
                >
                  <div class="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-surface-subtle">
                    {thumbs[p] ? <img src={thumbs[p]} alt={`Page ${p}`} class="max-h-full max-w-full object-contain" /> : <span class="font-mono text-xs text-ink-muted">p.{p}</span>}
                  </div>
                  <span class="mt-1.5 flex items-center justify-between font-mono text-[11px] font-semibold text-ink-2 tabular-nums">
                    <span>Page {p}</span>
                    {isSel && <span class="text-accent-text">●</span>}
                  </span>
                </button>
              );
            })}
          </div>

          <aside class="h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:col-span-4">
            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Output Format</p>
              <div class="grid grid-cols-3 gap-1.5 text-xs">
                {(['jpeg', 'png', 'webp'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-mono font-semibold uppercase ${
                      format === f ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'
                    }`}
                  >
                    {f === 'jpeg' ? 'JPG' : f}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Resolution</p>
              <div class="grid grid-cols-3 gap-1.5 text-xs">
                {[72, 150, 300].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDpi(d)}
                    class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-mono font-semibold tabular-nums ${
                      dpi === d ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'
                    }`}
                  >
                    {d} DPI
                  </button>
                ))}
              </div>
            </div>

            {format !== 'png' && (
              <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                <span>Quality</span>
                <input type="range" min={50} max={100} value={Math.round(quality * 100)} onInput={(e) => setQuality(Number(e.currentTarget.value) / 100)} class="w-28 accent-accent" />
                <span class="w-9 text-right font-mono tabular-nums">{Math.round(quality * 100)}%</span>
              </label>
            )}

            <button
              type="button"
              disabled={Boolean(progress) || selected.size === 0}
              onClick={handleExport}
              class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
            >
              <IconDownload size={16} />
              Export {selected.size} {selected.size === 1 ? 'Image' : 'Images (.ZIP)'}
            </button>

            <div class="flex justify-between text-xs text-ink-muted">
              <button type="button" onClick={() => setSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1)))} class="cursor-pointer hover:text-ink hover:underline">Select All</button>
              <button type="button" onClick={() => setSelected(new Set())} class="cursor-pointer hover:text-ink hover:underline">Clear Selection</button>
            </div>
          </aside>
        </div>
        </div>
      )}

      {exportedFiles.length > 0 && (
        <ChainBar sourceTool="pdf-to-jpg" targetSlugs={pdfToJpgManifest.chainTargets} getFiles={() => exportedFiles} />
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
