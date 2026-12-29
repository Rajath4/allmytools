import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  TelemetryPill,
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
      } else {
        const { zipSync } = await import('@allmytools/pdf-shared-engine');
        const map: Record<string, Uint8Array> = {};
        for (const f of outFiles) map[f.name] = new Uint8Array(await f.arrayBuffer());
        const zip = zipSync(map, { level: 0 });
        triggerBlobDownload(zip, `${stripExt(file.name)}-${dpi}dpi-${ext}.zip`, 'application/zip');
      }
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-slate-600 dark:text-slate-400">
          {file ? `${file.name} · ${selected.size}/${pageCount} page(s) selected · ${formatBytes(file.size)}` : 'Exact 72 / 150 / 300 DPI · JPG, PNG & WebP · Off-thread ZIP'}
        </span>
        <TelemetryPill label={progress ? 'Rendering pages…' : `pdfjs-dist 6.5 · ${dpi} DPI`} tone={progress ? 'compute' : 'ready'} />
      </div>

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <div role="alert" class="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{error}</div>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          badgeText={`FORMAT: ${format.toUpperCase()} · ${dpi} DPI`}
          title="Drop a PDF to convert to images — or paste Ctrl+V"
          subtitle="Render crisp vector pages off-thread into JPG, lossless PNG, or compact WebP"
          ctaLabel="Choose PDF Locally"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:col-span-8">
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => {
              const isSel = selected.has(p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePage(p)}
                  class={`flex cursor-pointer flex-col rounded-xl border bg-white p-2 text-left transition dark:bg-slate-900 ${
                    isSel ? 'border-teal-600 ring-2 ring-teal-500/20' : 'border-slate-200 opacity-60 hover:opacity-100 dark:border-slate-800'
                  }`}
                >
                  <div class="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                    {thumbs[p] ? <img src={thumbs[p]} alt={`Page ${p}`} class="max-h-full max-w-full object-contain" /> : <span class="text-xs text-slate-400">p.{p}</span>}
                  </div>
                  <span class="mt-1.5 flex items-center justify-between text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                    <span>Page {p}</span>
                    {isSel && <span class="text-teal-600 dark:text-teal-400">✓</span>}
                  </span>
                </button>
              );
            })}
          </div>

          <aside class="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p class="mb-2 text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300">Output Format</p>
              <div class="grid grid-cols-3 gap-1.5 text-xs">
                {(['jpeg', 'png', 'webp'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    class={`cursor-pointer rounded-lg border py-1.5 font-semibold uppercase ${
                      format === f ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-200' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {f === 'jpeg' ? 'JPG' : f}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p class="mb-2 text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300">Render DPI</p>
              <div class="grid grid-cols-3 gap-1.5 text-xs">
                {[72, 150, 300].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDpi(d)}
                    class={`cursor-pointer rounded-lg border py-1.5 font-semibold tabular-nums ${
                      dpi === d ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-200' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {d} DPI
                  </button>
                ))}
              </div>
            </div>

            {format !== 'png' && (
              <label class="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300">
                <span>Quality</span>
                <input type="range" min={50} max={100} value={Math.round(quality * 100)} onInput={(e) => setQuality(Number(e.currentTarget.value) / 100)} class="w-28 accent-teal-600" />
                <span class="w-9 text-right tabular-nums">{Math.round(quality * 100)}%</span>
              </label>
            )}

            <button
              type="button"
              disabled={Boolean(progress) || selected.size === 0}
              onClick={handleExport}
              class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950"
            >
              <IconDownload size={16} />
              Export {selected.size} {selected.size === 1 ? 'Image' : 'Images (.ZIP)'}
            </button>

            <div class="flex justify-between text-[11px] text-slate-500">
              <button type="button" onClick={() => setSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1)))} class="cursor-pointer hover:underline">Select All</button>
              <button type="button" onClick={() => setSelected(new Set())} class="cursor-pointer hover:underline">Clear</button>
            </div>
          </aside>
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
