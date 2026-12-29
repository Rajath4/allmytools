import { useEffect, useMemo, useState } from 'preact/hooks';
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
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number; detail?: string } | null>(null);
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
        setLastExport({ fileName: outParts[0].name, sizeBytes: outParts[0].bytes.byteLength, detail: '1 file' });
      } else {
        const { zipSync } = await import('@allmytools/pdf-shared-engine');
        const map: Record<string, Uint8Array> = {};
        for (const p of outParts) map[p.name] = p.bytes;
        const zip = zipSync(map, { level: 0 });
        const zipName = `${stripExt(file.name)}-split-${outParts.length}-parts.zip`;
        setLastPdfBytes(outParts[0].bytes);
        triggerBlobDownload(zip, zipName, 'application/zip');
        setLastExport({ fileName: zipName, sizeBytes: zip.byteLength, detail: `${outParts.length} PDFs` });
      }
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Split failed.');
    }
  };

  const handleReset = () => {
    setFile(null);
    setBytes(null);
    setThumbs({});
    setLastPdfBytes(null);
    setLastExport(null);
    setError(null);
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          file
            ? `${file.name} · ${pageCount} pages · ${formatBytes(file.size)}`
            : 'Custom ranges · Every N pages · Max MB chunks · Visual cuts'
        }
        telemetryLabel={progress ? 'Local · Splitting' : 'Local · PDF Split Ready'}
        telemetryTone={progress ? 'compute' : 'ready'}
        onReset={file ? handleReset : undefined}
      />

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a PDF to split, or paste (Ctrl+V)"
          subtitle="Extract page ranges, split every N pages, or chunk automatically by max MB."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF to split locally" />
          {lastExport && <ExportNotice fileName={lastExport.fileName} sizeBytes={lastExport.sizeBytes} detail={lastExport.detail} />}
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:col-span-8">
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => {
              const isCut = cutAfterPages.has(p);
              return (
                <div key={p} class="relative flex flex-col rounded-xl border border-line bg-surface p-2">
                  <div class="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-surface-subtle">
                    {thumbs[p] ? <img src={thumbs[p]} alt={`Page ${p}`} class="max-h-full max-w-full object-contain" /> : <span class="font-mono text-[11px] text-ink-muted">p.{p}</span>}
                  </div>
                  <div class="mt-1.5 flex items-center justify-between">
                    <span class="font-mono text-[11px] font-semibold text-ink-2 tabular-nums">Page {p}</span>
                    {mode === 'visual' && p < pageCount && (
                      <button
                        type="button"
                        onClick={() => toggleCut(p)}
                        class={`cursor-pointer rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          isCut ? 'bg-accent text-accent-ink' : 'bg-surface-subtle text-ink-2 hover:bg-accent-soft hover:text-accent-text'
                        }`}
                      >
                        {isCut ? 'Cut' : 'Cut after'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <aside class="h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:col-span-4">
            <p class="font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Split Mode</p>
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
                  class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-medium transition-colors duration-100 ${
                    mode === m.id
                      ? 'border-accent bg-accent-soft text-accent-text'
                      : 'border-line text-ink-2 hover:border-line-strong'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {mode === 'ranges' && (
              <div class="space-y-1">
                <label class="text-xs font-medium text-ink-2">Custom ranges</label>
                <input
                  type="text"
                  value={rangeText}
                  onInput={(e) => setRangeText(e.currentTarget.value)}
                  placeholder="1-3, 5, 8-end"
                  class="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                />
                <p class="text-[11px] text-ink-muted">Comma-separated ranges create separate PDFs bundled into a ZIP.</p>
              </div>
            )}

            {mode === 'every-n' && (
              <label class="flex items-center justify-between text-xs text-ink-2">
                <span>Pages per file</span>
                <input type="number" min={1} max={Math.max(1, pageCount)} value={everyN} onInput={(e) => setEveryN(Number(e.currentTarget.value))} class="w-20 rounded-lg border border-line-strong bg-canvas px-2 py-1 text-right font-mono text-ink tabular-nums focus:border-accent focus:outline-none" />
              </label>
            )}

            {mode === 'max-mb' && (
              <label class="flex items-center justify-between text-xs text-ink-2">
                <span>Max chunk size (MB)</span>
                <input type="number" min={0.2} max={100} step={0.5} value={maxMB} onInput={(e) => setMaxMB(Number(e.currentTarget.value))} class="w-20 rounded-lg border border-line-strong bg-canvas px-2 py-1 text-right font-mono text-ink tabular-nums focus:border-accent focus:outline-none" />
              </label>
            )}

            {mode === 'visual' && (
              <p class="text-xs text-ink-2">
                Select <strong>Cut after</strong> on any page card to insert a split point ({cutAfterPages.size} cut(s) = {cutAfterPages.size + 1} PDFs).
              </p>
            )}

            <button
              type="button"
              disabled={Boolean(progress)}
              onClick={handleSplit}
              class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
            >
              <IconDownload size={16} />
              Split & Download
            </button>
          </aside>
        </div>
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
