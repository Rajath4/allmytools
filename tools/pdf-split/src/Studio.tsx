import { useEffect, useMemo, useState } from 'preact/hooks';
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
import { pdfSplitManifest } from '../manifest';

type SplitMode = 'ranges' | 'every-n' | 'max-mb' | 'visual';

export default function PdfSplitStudio() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [mode, setMode] = useState<SplitMode>('ranges');
  const [rangeText, setRangeText] = useState('1-2, 3-end');
  const [everyN, setEveryN] = useState(2);
  const [maxMB, setMaxMB] = useState(5);
  const [cutAfterPages, setCutAfterPages] = useState<Set<number>>(new Set());
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastPdfBytes, setLastPdfBytes] = useState<Uint8Array | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfSplitManifest), []);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) loadFile(early[0]);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.[0]) loadFile(res.files[0]);
      });
    }
  }, []);

  const loadFile = async (f: File, password?: string) => {
    setError(null);
    setThumbs({});
    setLastPdfBytes(null);
    setProgress({ percent: 20, message: `Loading ${f.name} locally…` });
    try {
      const { loadPdfResilient } = await import('@allmytools/pdf-shared-engine');
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { doc, normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      const count = doc.getPageCount();
      setFile(f);
      setBytes(normalizedBytes);
      setPageCount(count);
      setCutAfterPages(new Set());
      setRangeText(count >= 4 ? `1-2, 3-${count}` : `1-${count}`);
      setPendingLocked(null);

      const pool = new PdfThumbnailPool();
      await pool.load(normalizedBytes);
      const cap = Math.min(count, 60);
      for (let p = 1; p <= cap; p++) {
        const url = await pool.renderThumbnail(p, 180);
        setThumbs((prev) => ({ ...prev, [p]: url }));
      }
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('PDF_ENCRYPTED')) return setPendingLocked({ file: f });
      if (msg.includes('WRONG_PASSWORD')) return setPendingLocked({ file: f, error: 'Incorrect password.' });
      setError(msg);
    }
  };

  const toggleCut = (pageOneBased: number) => {
    setCutAfterPages((prev) => {
      const next = new Set(prev);
      if (next.has(pageOneBased)) next.delete(pageOneBased);
      else next.add(pageOneBased);
      return next;
    });
  };

  const handleSplit = async () => {
    if (!bytes || !file) return;
    setError(null);
    setProgress({ percent: 15, message: 'Computing split partitions…' });
    try {
      const { PDFDocument, parsePageRanges } = await import('@allmytools/pdf-shared-engine');
      const src = await PDFDocument.load(bytes, { updateMetadata: false });
      const groups: number[][] = [];

      if (mode === 'ranges') {
        groups.push(...parsePageRanges(rangeText, pageCount));
      } else if (mode === 'every-n') {
        const step = Math.max(1, everyN);
        for (let i = 0; i < pageCount; i += step) {
          const chunk: number[] = [];
          for (let j = i; j < Math.min(pageCount, i + step); j++) chunk.push(j);
          groups.push(chunk);
        }
      } else if (mode === 'visual') {
        let current: number[] = [];
        for (let i = 0; i < pageCount; i++) {
          current.push(i);
          if (cutAfterPages.has(i + 1) && i < pageCount - 1) {
            groups.push(current);
            current = [];
          }
        }
        if (current.length) groups.push(current);
      } else {
        // Split by max file size (MB) greedily
        const limitBytes = Math.max(64 * 1024, maxMB * 1024 * 1024);
        let bucket: number[] = [];
        for (let i = 0; i < pageCount; i++) {
          const candidate = [...bucket, i];
          const probe = await PDFDocument.create();
          const copied = await probe.copyPages(src, candidate);
          copied.forEach((p) => probe.addPage(p));
          const sz = (await probe.save({ useObjectStreams: true })).byteLength;
          if (bucket.length > 0 && sz > limitBytes) {
            groups.push(bucket);
            bucket = [i];
          } else {
            bucket = candidate;
          }
        }
        if (bucket.length) groups.push(bucket);
      }

      if (groups.length === 0) throw new Error('No pages selected to split.');

      const outParts: Array<{ name: string; bytes: Uint8Array }> = [];
      for (let g = 0; g < groups.length; g++) {
        setProgress({ percent: 30 + Math.round((g / groups.length) * 60), message: `Building part ${g + 1} of ${groups.length}…` });
        const part = await PDFDocument.create();
        const copied = await part.copyPages(src, groups[g]);
        copied.forEach((p) => part.addPage(p));
        const outBytes = new Uint8Array(await part.save({ useObjectStreams: true }));
        const rangeLabel = `${groups[g][0] + 1}-${groups[g][groups[g].length - 1] + 1}`;
        outParts.push({ name: `${stripExt(file.name)}-part${g + 1}-p${rangeLabel}.pdf`, bytes: outBytes });
      }

      if (outParts.length === 1) {
        setLastPdfBytes(outParts[0].bytes);
        triggerBlobDownload(outParts[0].bytes, outParts[0].name, 'application/pdf');
      } else {
        const { zipSync } = await import('@allmytools/pdf-shared-engine');
        const map: Record<string, Uint8Array> = {};
        for (const p of outParts) map[p.name] = p.bytes;
        const zip = zipSync(map, { level: 0 });
        setLastPdfBytes(outParts[0].bytes);
        triggerBlobDownload(zip, `${stripExt(file.name)}-split-${outParts.length}-parts.zip`, 'application/zip');
      }
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Split failed.');
    }
  };

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-slate-600 dark:text-slate-400">
          {file ? `${file.name} · ${pageCount} pages · ${formatBytes(file.size)}` : 'Custom ranges · Every N pages · Split by max MB · Visual scissors'}
        </span>
        <TelemetryPill label={progress ? 'Splitting locally…' : 'Local Worker (@cantoo/pdf-lib + fflate)'} tone={progress ? 'compute' : 'ready'} />
      </div>

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <div role="alert" class="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{error}</div>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          badgeText="RANGE · CHUNK · MAX MB SPLIT"
          title="Drop a PDF to split — or paste Ctrl+V"
          subtitle="Extract exact page ranges, split every N pages, or auto-chunk below email MB limits"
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
              const isCut = cutAfterPages.has(p);
              return (
                <div key={p} class="relative flex flex-col rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
                  <div class="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                    {thumbs[p] ? <img src={thumbs[p]} alt={`Page ${p}`} class="max-h-full max-w-full object-contain" /> : <span class="text-[11px] text-slate-400">p.{p}</span>}
                  </div>
                  <div class="mt-1.5 flex items-center justify-between">
                    <span class="text-[11px] font-semibold text-slate-700 tabular-nums dark:text-slate-300">Page {p}</span>
                    {mode === 'visual' && p < pageCount && (
                      <button
                        type="button"
                        onClick={() => toggleCut(p)}
                        class={`cursor-pointer rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          isCut ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-teal-100 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {isCut ? '✂ Cut' : 'Cut after'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <aside class="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
            <p class="text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300">Split Mode</p>
            <div class="grid grid-cols-2 gap-1.5 text-xs">
              {[
                { id: 'ranges', label: 'Ranges' },
                { id: 'every-n', label: 'Every N' },
                { id: 'max-mb', label: 'Max MB' },
                { id: 'visual', label: 'Visual Cuts' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id as SplitMode)}
                  class={`cursor-pointer rounded-lg border py-1.5 font-medium ${
                    mode === m.id
                      ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-200'
                      : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {mode === 'ranges' && (
              <div class="space-y-1">
                <label class="text-xs font-medium text-slate-700 dark:text-slate-300">Custom ranges</label>
                <input
                  type="text"
                  value={rangeText}
                  onInput={(e) => setRangeText(e.currentTarget.value)}
                  placeholder="1-3, 5, 8-end"
                  class="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 font-mono text-xs dark:border-slate-700"
                />
                <p class="text-[10px] text-slate-500">Comma-separated ranges create separate PDFs bundled into a ZIP.</p>
              </div>
            )}

            {mode === 'every-n' && (
              <label class="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                <span>Pages per file</span>
                <input type="number" min={1} max={Math.max(1, pageCount)} value={everyN} onInput={(e) => setEveryN(Number(e.currentTarget.value))} class="w-20 rounded-lg border border-slate-300 bg-transparent px-2 py-1 text-right tabular-nums dark:border-slate-700" />
              </label>
            )}

            {mode === 'max-mb' && (
              <label class="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                <span>Max chunk size (MB)</span>
                <input type="number" min={0.2} max={100} step={0.5} value={maxMB} onInput={(e) => setMaxMB(Number(e.currentTarget.value))} class="w-20 rounded-lg border border-slate-300 bg-transparent px-2 py-1 text-right tabular-nums dark:border-slate-700" />
              </label>
            )}

            {mode === 'visual' && (
              <p class="text-xs text-slate-600 dark:text-slate-400">
                Click <strong>Cut after</strong> on any page card to insert a split seam ({cutAfterPages.size} cut(s) = {cutAfterPages.size + 1} PDFs).
              </p>
            )}

            <button
              type="button"
              disabled={Boolean(progress)}
              onClick={handleSplit}
              class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
            >
              <IconDownload size={16} />
              Split & Download
            </button>

            <button type="button" onClick={() => { setFile(null); setBytes(null); }} class="w-full cursor-pointer text-xs text-slate-500 hover:underline">
              Choose a different PDF
            </button>
          </aside>
        </div>
      )}

      {lastPdfBytes && (
        <ChainBar sourceTool="pdf-split" targetSlugs={pdfSplitManifest.chainTargets} getFiles={() => [new File([lastPdfBytes as BlobPart], 'split-part.pdf', { type: 'application/pdf' })]} />
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
