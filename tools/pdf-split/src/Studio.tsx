import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB, getToolLiteById } from '@allmytools/core-shell/client';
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
  IconZoomIn,
  IconClose,
} from '@allmytools/ui-primitives';
const pdfSplitManifest = getToolLiteById('pdf-split')!;

export interface PdfSplitStudioProps {
  initialConfig?: Record<string, unknown>;
}

type SplitMode = 'ranges' | 'extract' | 'every-n' | 'max-mb' | 'visual';

interface GeneratedPart {
  name: string;
  rangeLabel: string;
  pageCount: number;
  bytes: Uint8Array;
}

export default function PdfSplitStudio({ initialConfig }: PdfSplitStudioProps) {
  const initMode = ((initialConfig?.mode as SplitMode) || 'ranges') as SplitMode;

  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [bookmarkCuts, setBookmarkCuts] = useState<number[]>([]);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [mode, setMode] = useState<SplitMode>(initMode);
  const [rangeText, setRangeText] = useState('1-2, 3-end');
  const [mergeRanges, setMergeRanges] = useState(false);
  const [extractSelected, setExtractSelected] = useState<Set<number>>(new Set());
  const [extractAsSingle, setExtractAsSingle] = useState(true);
  const [everyN, setEveryN] = useState(2);
  const [maxMB, setMaxMB] = useState(5);
  const [cutAfterPages, setCutAfterPages] = useState<Set<number>>(new Set());
  const [generatedParts, setGeneratedParts] = useState<GeneratedPart[]>([]);
  const [lightboxPage, setLightboxPage] = useState<{ page: number; url: string } | null>(null);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastPdfBytes, setLastPdfBytes] = useState<Uint8Array | null>(null);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number; detail?: string } | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);

  const poolRef = useRef<{ dispose: () => void } | null>(null);
  const sessionRef = useRef(0);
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
    return () => {
      sessionRef.current++;
      poolRef.current?.dispose();
    };
  }, []);

  const loadFile = async (f: File, password?: string) => {
    const sid = ++sessionRef.current;
    poolRef.current?.dispose();
    poolRef.current = null;
    setError(null);
    setThumbs({});
    setGeneratedParts([]);
    setLastPdfBytes(null);
    setLastExport(null);
    setProgress({ percent: 20, message: `Loading ${f.name} locally…` });
    try {
      const { loadPdfResilient, extractBookmarks } = await import('@allmytools/pdf-shared-engine');
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { doc, normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      if (sessionRef.current !== sid) return;

      const count = doc.getPageCount();
      const bms = extractBookmarks(doc);
      // Convert chapter start pages into cut-after indices
      const chapterStarts = [...new Set(bms.map((b) => b.pageIndex).filter((idx) => idx > 0 && idx < count))].sort((a, b) => a - b);

      setFile(f);
      setBytes(normalizedBytes);
      setPageCount(count);
      setBookmarkCuts(chapterStarts);
      setCutAfterPages(new Set());
      setExtractSelected(new Set(Array.from({ length: Math.min(count, 2) }, (_, i) => i + 1)));
      setRangeText(count >= 4 ? `1-2, 3-${count}` : `1-${count}`);
      setPendingLocked(null);

      const pool = new PdfThumbnailPool();
      poolRef.current = pool;
      await pool.load(normalizedBytes);
      const cap = Math.min(count, 60);
      for (let p = 1; p <= cap; p++) {
        if (sessionRef.current !== sid) return;
        const url = await pool.renderThumbnail(p, 190);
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

  const toggleExtract = (pageOneBased: number) => {
    setExtractSelected((prev) => {
      const next = new Set(prev);
      if (next.has(pageOneBased)) next.delete(pageOneBased);
      else next.add(pageOneBased);
      return next;
    });
  };

  const applyBookmarkCuts = () => {
    setMode('visual');
    setCutAfterPages(new Set(bookmarkCuts));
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
        const parsed = parsePageRanges(rangeText, pageCount);
        if (mergeRanges) {
          groups.push(parsed.flat());
        } else {
          groups.push(...parsed);
        }
      } else if (mode === 'extract') {
        const picked = [...extractSelected].sort((a, b) => a - b).map((p) => p - 1);
        if (!picked.length) throw new Error('Select at least one page to extract.');
        if (extractAsSingle) {
          groups.push(picked);
        } else {
          for (const p of picked) groups.push([p]);
        }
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

      const outParts: GeneratedPart[] = [];
      for (let g = 0; g < groups.length; g++) {
        setProgress({ percent: 30 + Math.round((g / groups.length) * 60), message: `Building part ${g + 1} of ${groups.length}…` });
        const part = await PDFDocument.create();
        const copied = await part.copyPages(src, groups[g]);
        copied.forEach((p) => part.addPage(p));
        const outBytes = new Uint8Array(await part.save({ useObjectStreams: true }));
        const rangeLabel =
          groups[g].length === 1
            ? `p${groups[g][0] + 1}`
            : `p${groups[g][0] + 1}-${groups[g][groups[g].length - 1] + 1}`;
        outParts.push({
          name: `${stripExt(file.name)}-part${g + 1}-${rangeLabel}.pdf`,
          rangeLabel,
          pageCount: groups[g].length,
          bytes: outBytes,
        });
      }

      setGeneratedParts(outParts);

      if (outParts.length === 1) {
        setLastPdfBytes(outParts[0].bytes);
        triggerBlobDownload(outParts[0].bytes, outParts[0].name, 'application/pdf');
        setLastExport({ fileName: outParts[0].name, sizeBytes: outParts[0].bytes.byteLength, detail: `${outParts[0].pageCount} page(s)` });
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
    sessionRef.current++;
    poolRef.current?.dispose();
    poolRef.current = null;
    setFile(null);
    setBytes(null);
    setThumbs({});
    setGeneratedParts([]);
    setLastPdfBytes(null);
    setLastExport(null);
    setLightboxPage(null);
    setError(null);
  };

  return (
    <div class="space-y-4">
      {file && (
        <StudioHeader
          meta={`${file.name} · ${pageCount} pages · ${formatBytes(file.size)}`}
          telemetryLabel={progress ? 'Local · Splitting' : 'Local · PDF Split Ready'}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={handleReset}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a PDF to split or extract pages, or paste (Ctrl+V)"
          subtitle="Split by ranges, extract chosen pages, divide every N pages, chunk by max MB, or split at chapter bookmarks."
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
            <div class="space-y-4 lg:col-span-8">
              <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => {
                  const isCut = cutAfterPages.has(p);
                  const isPicked = extractSelected.has(p);
                  return (
                    <div
                      key={p}
                      onClick={() => {
                        if (mode === 'extract') toggleExtract(p);
                        else if (mode === 'visual' && p < pageCount) toggleCut(p);
                      }}
                      class={`group relative flex flex-col rounded-xl border bg-surface p-2 transition-colors duration-100 ${
                        mode === 'extract' || mode === 'visual' ? 'cursor-pointer' : ''
                      } ${
                        mode === 'extract' && isPicked
                          ? 'border-accent ring-2 ring-accent/20'
                          : mode === 'visual' && isCut
                            ? 'border-accent'
                            : 'border-line hover:border-line-strong'
                      }`}
                    >
                      <div class="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-surface-subtle">
                        {thumbs[p] ? (
                          <img src={thumbs[p]} alt={`Page ${p}`} class="max-h-full max-w-full object-contain" />
                        ) : (
                          <span class="font-mono text-[11px] text-ink-muted">p.{p}</span>
                        )}
                        {thumbs[p] && (
                          <button
                            type="button"
                            aria-label={`Inspect page ${p}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setLightboxPage({ page: p, url: thumbs[p] });
                            }}
                            class="absolute right-1.5 bottom-1.5 cursor-pointer rounded bg-black/80 p-1.5 text-white opacity-100 transition-opacity hover:bg-accent sm:opacity-0 sm:group-hover:opacity-100"
                          >
                            <IconZoomIn size={12} />
                          </button>
                        )}
                      </div>
                      <div class="mt-1.5 flex items-center justify-between">
                        <span class="font-mono text-[11px] font-semibold text-ink-2 tabular-nums">Page {p}</span>
                        {mode === 'extract' && (
                          <span class={`font-mono text-[10px] font-semibold ${isPicked ? 'text-accent-text' : 'text-ink-muted'}`}>
                            {isPicked ? 'Extract' : 'Skip'}
                          </span>
                        )}
                        {mode === 'visual' && p < pageCount && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCut(p);
                            }}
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

              {generatedParts.length > 0 && (
                <div class="rounded-xl border border-line bg-surface p-4">
                  <p class="mb-2.5 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                    Generated Partitions ({generatedParts.length})
                  </p>
                  <div class="divide-y divide-line">
                    {generatedParts.map((part) => (
                      <div key={part.name} class="flex items-center justify-between gap-3 py-2 text-xs">
                        <div class="min-w-0">
                          <p class="truncate font-mono font-semibold text-ink">{part.name}</p>
                          <p class="text-[11px] text-ink-muted">{part.pageCount} page(s) · {formatBytes(part.bytes.byteLength)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => triggerBlobDownload(part.bytes, part.name, 'application/pdf')}
                          class="shrink-0 cursor-pointer rounded-md border border-line-strong bg-surface-subtle px-2.5 py-1 font-semibold text-ink hover:border-accent hover:text-accent-text"
                        >
                          Download
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside class="shadow-workbench h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-4">
              <p class="font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Split Mode</p>
              <div class="grid grid-cols-2 gap-1.5 text-xs">
                {[
                  { id: 'ranges', label: 'Ranges' },
                  { id: 'extract', label: 'Extract Pages' },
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
                    } ${m.id === 'visual' ? 'col-span-2' : ''}`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {mode === 'ranges' && (
                <div class="space-y-2.5">
                  <div class="space-y-1">
                    <label class="text-xs font-medium text-ink-2">Custom ranges</label>
                    <input
                      type="text"
                      value={rangeText}
                      onInput={(e) => setRangeText(e.currentTarget.value)}
                      placeholder="1-3, 5, 8-end"
                      class="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                    <span>Merge all ranges into 1 PDF</span>
                    <input type="checkbox" checked={mergeRanges} onChange={(e) => setMergeRanges(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                  </label>
                </div>
              )}

              {mode === 'extract' && (
                <div class="space-y-2.5 text-xs">
                  <div class="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => setExtractSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1)))} class="cursor-pointer rounded border border-line px-2 py-1 text-[11px] text-ink-2 hover:border-line-strong">All</button>
                    <button type="button" onClick={() => setExtractSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => p % 2 === 1)))} class="cursor-pointer rounded border border-line px-2 py-1 text-[11px] text-ink-2 hover:border-line-strong">Odd</button>
                    <button type="button" onClick={() => setExtractSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => p % 2 === 0)))} class="cursor-pointer rounded border border-line px-2 py-1 text-[11px] text-ink-2 hover:border-line-strong">Even</button>
                    <button type="button" onClick={() => setExtractSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => !extractSelected.has(p))))} class="cursor-pointer rounded border border-line px-2 py-1 text-[11px] text-ink-2 hover:border-line-strong">Invert</button>
                    <button type="button" onClick={() => setExtractSelected(new Set())} class="cursor-pointer rounded border border-line px-2 py-1 text-[11px] text-ink-muted hover:text-ink">Clear</button>
                  </div>
                  <label class="flex cursor-pointer items-center justify-between text-ink-2">
                    <span>Combine into single PDF</span>
                    <input type="checkbox" checked={extractAsSingle} onChange={(e) => setExtractAsSingle(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                  </label>
                  <p class="text-[11px] text-ink-muted">{extractSelected.size} of {pageCount} page(s) selected.</p>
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
                  Click any page card or <strong>Cut after</strong> to place split points ({cutAfterPages.size} cut(s) = {cutAfterPages.size + 1} PDFs).
                </p>
              )}

              {bookmarkCuts.length > 0 && (mode === 'ranges' || mode === 'visual') && (
                <button
                  type="button"
                  onClick={applyBookmarkCuts}
                  class="min-h-[34px] w-full cursor-pointer rounded-lg border border-accent/40 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-text hover:border-accent"
                >
                  Split at {bookmarkCuts.length} Chapter Bookmarks
                </button>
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

      {lightboxPage && (
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={() => setLightboxPage(null)}>
          <div class="relative max-h-[90vh] max-w-2xl rounded-2xl border border-line bg-surface p-4" onClick={(e) => e.stopPropagation()}>
            <div class="mb-2 flex items-center justify-between">
              <span class="font-mono text-xs font-semibold text-ink">Page {lightboxPage.page}</span>
              <button type="button" onClick={() => setLightboxPage(null)} aria-label="Close preview" class="cursor-pointer rounded p-1 text-ink-muted hover:text-ink"><IconClose size={16} /></button>
            </div>
            <img src={lightboxPage.url} alt={`Page ${lightboxPage.page}`} class="max-h-[75vh] rounded-lg object-contain" />
          </div>
        </div>
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
