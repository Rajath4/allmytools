import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB, getToolLiteById } from '@allmytools/core-shell/client';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  StudioHeader,
  AlertBanner,
  ExportNotice,
  ProgressBanner,
  triggerBlobDownload,
  getEarlyDroppedFiles,
  IconDownload,
} from '@allmytools/ui-primitives';
import type { ExtractedTextPage, TextDiffLine } from '@allmytools/pdf-shared-engine';
const pdfCompareManifest = getToolLiteById('pdf-compare')!;

export interface PdfCompareStudioProps {
  initialConfig?: Record<string, unknown>;
}

type ViewTab = 'overlay' | 'side-by-side' | 'text';

interface LoadedSide {
  name: string;
  size: number;
  bytes: Uint8Array;
  pageCount: number;
  textPages: ExtractedTextPage[];
}

export default function PdfCompareStudio(_props: PdfCompareStudioProps) {
  const [docA, setDocA] = useState<LoadedSide | null>(null);
  const [docB, setDocB] = useState<LoadedSide | null>(null);
  const [activePage, setActivePage] = useState(1);
  const [viewTab, setViewTab] = useState<ViewTab>('overlay');
  const [sensitivity, setSensitivity] = useState(24);

  const [imgAUrl, setImgAUrl] = useState<string | null>(null);
  const [imgBUrl, setImgBUrl] = useState<string | null>(null);
  const [diffUrl, setDiffUrl] = useState<string | null>(null);
  const [diffPct, setDiffPct] = useState<number>(0);
  const [textDiff, setTextDiff] = useState<TextDiffLine[]>([]);

  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number } | null>(null);

  const inputARef = useRef<HTMLInputElement>(null);
  const inputBRef = useRef<HTMLInputElement>(null);
  const poolARef = useRef<{ renderPageToCanvas: (p: number, w: number) => Promise<{ canvas: HTMLCanvasElement; width: number; height: number }>; dispose: () => void } | null>(null);
  const poolBRef = useRef<{ renderPageToCanvas: (p: number, w: number) => Promise<{ canvas: HTMLCanvasElement; width: number; height: number }>; dispose: () => void } | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfCompareManifest), []);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length >= 2) {
      loadSide('A', early[0]).then(() => loadSide('B', early[1]));
    } else if (early.length === 1) {
      loadSide('A', early[0]);
    }
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.length) {
          loadSide('A', res.files[0]);
          if (res.files[1]) loadSide('B', res.files[1]);
        }
      });
    }
    return () => {
      poolARef.current?.dispose();
      poolBRef.current?.dispose();
    };
  }, []);

  const loadSide = async (side: 'A' | 'B', f: File) => {
    setError(null);
    setProgress({ percent: 25, message: `Loading Document ${side} (${f.name}) locally…` });
    try {
      const { loadPdfResilient, extractPdfTextPages } = await import('@allmytools/pdf-shared-engine');
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { doc, normalizedBytes } = await loadPdfResilient(raw, { allowQpdfRepair: true });
      const textPages = await extractPdfTextPages(normalizedBytes);

      const pool = new PdfThumbnailPool();
      await pool.load(normalizedBytes);
      if (side === 'A') {
        poolARef.current?.dispose();
        poolARef.current = pool;
        setDocA({ name: f.name, size: f.size, bytes: normalizedBytes, pageCount: doc.getPageCount(), textPages });
      } else {
        poolBRef.current?.dispose();
        poolBRef.current = pool;
        setDocB({ name: f.name, size: f.size, bytes: normalizedBytes, pageCount: doc.getPageCount(), textPages });
      }
      setActivePage(1);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : `Failed to load Document ${side}.`);
    }
  };

  const loadSamplePair = async () => {
    setError(null);
    setProgress({ percent: 20, message: 'Loading sample v1 & revised v2 locally…' });
    try {
      const { PDFDocument, drawUnicodeText } = await import('@allmytools/pdf-shared-engine');
      const resp = await fetch('/samples/sample-document.pdf');
      const bytesA = new Uint8Array(await resp.arrayBuffer());
      const fileA = new File([bytesA as BlobPart], 'contract-v1-original.pdf', { type: 'application/pdf' });

      // Generate a realistic revised v2 copy locally in memory with an added clause on page 1
      const revDoc = await PDFDocument.load(bytesA, { updateMetadata: false });
      const p1 = revDoc.getPages()[0];
      if (p1) {
        const { width } = p1.getSize();
        await drawUnicodeText(revDoc, p1, 'REVISION 2.1 - UPDATED PAYMENT TERMS: NET 30 DAYS', {
          x: width / 2,
          y: 72,
          size: 13,
          colorHex: '#b91c1c',
          opacity: 1,
          align: 'center',
          bold: true,
        });
      }
      const bytesB = new Uint8Array(await revDoc.save({ useObjectStreams: true }));
      const fileB = new File([bytesB as BlobPart], 'contract-v2-revised.pdf', { type: 'application/pdf' });

      await loadSide('A', fileA);
      await loadSide('B', fileB);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Sample comparison failed.');
    }
  };

  // Render pixel overlay diff + text diff whenever page / docs / sensitivity change
  useEffect(() => {
    if (!docA || !docB || !poolARef.current || !poolBRef.current) return;
    let active = true;

    (async () => {
      const { computeTextDiff } = await import('@allmytools/pdf-shared-engine');
      const linesA = docA.textPages[activePage - 1]?.lines.map((l) => l.text) || [];
      const linesB = docB.textPages[activePage - 1]?.lines.map((l) => l.text) || [];
      if (active) setTextDiff(computeTextDiff(linesA, linesB));

      const hasA = activePage <= docA.pageCount;
      const hasB = activePage <= docB.pageCount;
      const resA = hasA ? await poolARef.current!.renderPageToCanvas(activePage, 680) : null;
      const resB = hasB ? await poolBRef.current!.renderPageToCanvas(activePage, 680) : null;
      if (!active) return;

      setImgAUrl(resA ? resA.canvas.toDataURL('image/jpeg', 0.85) : null);
      setImgBUrl(resB ? resB.canvas.toDataURL('image/jpeg', 0.85) : null);

      const w = Math.max(resA?.width || 1, resB?.width || 1);
      const h = Math.max(resA?.height || 1, resB?.height || 1);

      const cA = document.createElement('canvas');
      cA.width = w;
      cA.height = h;
      const ctxA = cA.getContext('2d')!;
      ctxA.fillStyle = '#ffffff';
      ctxA.fillRect(0, 0, w, h);
      if (resA) ctxA.drawImage(resA.canvas, 0, 0);

      const cB = document.createElement('canvas');
      cB.width = w;
      cB.height = h;
      const ctxB = cB.getContext('2d')!;
      ctxB.fillStyle = '#ffffff';
      ctxB.fillRect(0, 0, w, h);
      if (resB) ctxB.drawImage(resB.canvas, 0, 0);

      const dA = ctxA.getImageData(0, 0, w, h).data;
      const dB = ctxB.getImageData(0, 0, w, h).data;
      const outCanvas = document.createElement('canvas');
      outCanvas.width = w;
      outCanvas.height = h;
      const outCtx = outCanvas.getContext('2d')!;
      const outImg = outCtx.createImageData(w, h);
      const o = outImg.data;

      let changed = 0;
      const total = w * h;
      for (let i = 0; i < dA.length; i += 4) {
        const lumA = (dA[i] + dA[i + 1] + dA[i + 2]) / 3;
        const lumB = (dB[i] + dB[i + 1] + dB[i + 2]) / 3;
        const dr = Math.abs(dA[i] - dB[i]);
        const dg = Math.abs(dA[i + 1] - dB[i + 1]);
        const db = Math.abs(dA[i + 2] - dB[i + 2]);
        const delta = Math.max(dr, dg, db);

        if (delta > sensitivity) {
          changed++;
          if (lumB < lumA) {
            // Added ink in Document B -> Vivid Emerald/Teal
            o[i] = 13;
            o[i + 1] = 148;
            o[i + 2] = 136;
            o[i + 3] = 255;
          } else {
            // Removed ink from Document A -> Signal Vermilion
            o[i] = 200;
            o[i + 1] = 62;
            o[i + 2] = 20;
            o[i + 3] = 255;
          }
        } else {
          // Softened unchanged grayscale backdrop so diffs pop immediately
          const muted = Math.round(255 - (255 - lumB) * 0.28);
          o[i] = muted;
          o[i + 1] = muted;
          o[i + 2] = muted;
          o[i + 3] = 255;
        }
      }

      outCtx.putImageData(outImg, 0, 0);
      if (active) {
        setDiffUrl(outCanvas.toDataURL('image/png'));
        setDiffPct(Math.round((changed / total) * 10000) / 100);
      }
    })();

    return () => {
      active = false;
    };
  }, [docA, docB, activePage, sensitivity]);

  const handleExportReport = async () => {
    if (!docA || !docB) return;
    const { computeTextDiff } = await import('@allmytools/pdf-shared-engine');
    const maxP = Math.max(docA.pageCount, docB.pageCount);
    const mdLines: string[] = [
      `# PDF Comparison Report`,
      `- **Original (A):** ${docA.name} (${docA.pageCount} pages, ${formatBytes(docA.size)})`,
      `- **Revised (B):** ${docB.name} (${docB.pageCount} pages, ${formatBytes(docB.size)})`,
      '',
    ];
    for (let p = 0; p < maxP; p++) {
      const diff = computeTextDiff(
        docA.textPages[p]?.lines.map((l) => l.text) || [],
        docB.textPages[p]?.lines.map((l) => l.text) || []
      );
      const changes = diff.filter((d) => d.type !== 'same');
      mdLines.push(`## Page ${p + 1} (${changes.length} text change(s))`);
      if (!changes.length) {
        mdLines.push('No text differences detected.\n');
      } else {
        mdLines.push('```diff');
        for (const c of changes) {
          mdLines.push(`${c.type === 'add' ? '+' : '-'} ${c.text}`);
        }
        mdLines.push('```\n');
      }
    }
    const bytes = new TextEncoder().encode(mdLines.join('\n'));
    const outName = 'pdf-comparison-report.md';
    triggerBlobDownload(bytes, outName, 'text/markdown;charset=utf-8');
    setLastExport({ fileName: outName, sizeBytes: bytes.byteLength });
  };

  const handleReset = () => {
    poolARef.current?.dispose();
    poolBRef.current?.dispose();
    poolARef.current = null;
    poolBRef.current = null;
    setDocA(null);
    setDocB(null);
    setImgAUrl(null);
    setImgBUrl(null);
    setDiffUrl(null);
    setTextDiff([]);
    setLastExport(null);
    setError(null);
  };

  const maxPages = Math.max(docA?.pageCount || 0, docB?.pageCount || 0);
  const addedCount = textDiff.filter((d) => d.type === 'add').length;
  const removedCount = textDiff.filter((d) => d.type === 'del').length;

  return (
    <div class="space-y-4">
      {(docA || docB) && (
        <StudioHeader
          meta={`${docA ? docA.name : 'Document A pending'} vs ${docB ? docB.name : 'Document B pending'}`}
          telemetryLabel={progress ? 'Local · Diffing' : docA && docB ? `Local · Page ${activePage} Diff ${diffPct}%` : 'Local · Waiting for 2nd PDF'}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={handleReset}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {lastExport && <ExportNotice fileName={lastExport.fileName} sizeBytes={lastExport.sizeBytes} />}

      {!docA || !docB ? (
        <div class="space-y-4">
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(
              [
                { side: 'A' as const, label: 'Document A — Original', loaded: docA, ref: inputARef },
                { side: 'B' as const, label: 'Document B — Revised', loaded: docB, ref: inputBRef },
              ] as const
            ).map((slot) => (
              <div
                key={slot.side}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer?.files?.[0];
                  if (f) loadSide(slot.side, f);
                }}
                class={`bg-workbench-grid flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed p-6 text-center ${
                  slot.loaded ? 'border-verified bg-verified-soft/30' : 'border-line-strong bg-surface'
                }`}
              >
                <span class="font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">{slot.label}</span>
                {slot.loaded ? (
                  <>
                    <p class="mt-2 text-sm font-semibold text-ink">{slot.loaded.name}</p>
                    <p class="mt-1 font-mono text-xs text-verified-text">
                      {slot.loaded.pageCount} page(s) · {formatBytes(slot.loaded.size)} · Ready
                    </p>
                  </>
                ) : (
                  <p class="mt-2 text-xs text-ink-2">Drop PDF here (up to {maxSizeMB} MB)</p>
                )}
                <button
                  type="button"
                  onClick={() => slot.ref.current?.click()}
                  class="mt-4 min-h-[38px] cursor-pointer rounded-lg bg-action px-4 py-2 text-xs font-semibold text-action-ink hover:bg-action-hover"
                >
                  {slot.loaded ? `Replace Document ${slot.side}` : `Select Document ${slot.side}`}
                </button>
                <input
                  ref={slot.ref}
                  type="file"
                  accept="application/pdf"
                  class="sr-only"
                  onChange={(e) => {
                    const f = e.currentTarget.files?.[0];
                    if (f) loadSide(slot.side, f);
                    e.currentTarget.value = '';
                  }}
                />
              </div>
            ))}
          </div>
          <div class="flex justify-center">
            <button
              type="button"
              data-testid="compare-sample-btn"
              onClick={loadSamplePair}
              class="min-h-[38px] cursor-pointer rounded-lg border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
            >
              Try Sample Comparison (v1 vs Revised v2)
            </button>
          </div>
        </div>
      ) : (
        <div class="space-y-4">
          {/* Controls Header */}
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2">
            <div class="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  { id: 'overlay', label: 'Visual Overlay Diff' },
                  { id: 'side-by-side', label: 'Side-by-Side' },
                  { id: 'text', label: `Text Diff (+${addedCount} / -${removedCount})` },
                ] as Array<{ id: ViewTab; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setViewTab(t.id)}
                  class={`min-h-[34px] cursor-pointer rounded-lg border px-3 py-1.5 font-semibold ${viewTab === t.id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div class="flex items-center gap-2 text-xs">
              <button type="button" disabled={activePage <= 1} onClick={() => setActivePage((p) => Math.max(1, p - 1))} class="cursor-pointer rounded border border-line px-2 py-1 font-semibold text-ink-2 disabled:opacity-35">← Prev</button>
              <span class="font-mono text-[11px] font-semibold text-ink tabular-nums">Page {activePage} / {maxPages}</span>
              <button type="button" disabled={activePage >= maxPages} onClick={() => setActivePage((p) => Math.min(maxPages, p + 1))} class="cursor-pointer rounded border border-line px-2 py-1 font-semibold text-ink-2 disabled:opacity-35">Next →</button>
              <button
                type="button"
                data-testid="compare-export-btn"
                onClick={handleExportReport}
                class="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-action px-3 py-1.5 font-semibold text-action-ink hover:bg-action-hover"
              >
                <IconDownload size={14} /> Export Report (.md)
              </button>
            </div>
          </div>

          {viewTab === 'overlay' && (
            <div class="rounded-xl border border-line bg-surface-subtle p-5">
              <div class="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div class="flex items-center gap-4 font-mono text-[11px]">
                  <span class="flex items-center gap-1.5 text-ink-2"><span class="inline-block h-2.5 w-2.5 rounded-sm bg-accent" /> Removed in B</span>
                  <span class="flex items-center gap-1.5 text-ink-2"><span class="inline-block h-2.5 w-2.5 rounded-sm bg-verified" /> Added in B</span>
                  <span data-testid="compare-diff-pct" class="font-semibold text-ink tabular-nums">{diffPct}% pixels changed</span>
                </div>
                <label class="flex items-center gap-2 text-ink-2">
                  <span>Sensitivity</span>
                  <input type="range" min={8} max={80} value={sensitivity} onInput={(e) => setSensitivity(Number(e.currentTarget.value))} class="w-24 accent-accent" />
                </label>
              </div>
              <div class="flex justify-center">
                {diffUrl && <img src={diffUrl} alt="Visual PDF pixel diff" class="max-h-[75vh] w-auto rounded-lg border border-line bg-white shadow-lg" />}
              </div>
            </div>
          )}

          {viewTab === 'side-by-side' && (
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div class="rounded-xl border border-line bg-surface-subtle p-3">
                <p class="mb-2 truncate font-mono text-[11px] font-semibold text-ink-muted">A: {docA.name}</p>
                {imgAUrl ? <img src={imgAUrl} alt="Original page" class="w-full rounded-lg bg-white shadow" /> : <p class="py-12 text-center text-xs text-ink-muted">Page does not exist in Document A</p>}
              </div>
              <div class="rounded-xl border border-line bg-surface-subtle p-3">
                <p class="mb-2 truncate font-mono text-[11px] font-semibold text-ink-muted">B: {docB.name}</p>
                {imgBUrl ? <img src={imgBUrl} alt="Revised page" class="w-full rounded-lg bg-white shadow" /> : <p class="py-12 text-center text-xs text-ink-muted">Page does not exist in Document B</p>}
              </div>
            </div>
          )}

          {viewTab === 'text' && (
            <div class="rounded-xl border border-line bg-surface p-4 font-mono text-xs">
              {textDiff.length === 0 ? (
                <p class="text-ink-muted">No extractable text on this page.</p>
              ) : (
                <div class="space-y-1">
                  {textDiff.map((line, idx) => (
                    <div
                      key={idx}
                      class={`rounded px-2.5 py-1 ${
                        line.type === 'add'
                          ? 'bg-verified-soft text-verified-text'
                          : line.type === 'del'
                            ? 'bg-danger-soft text-danger-text line-through'
                            : 'text-ink-2'
                      }`}
                    >
                      <span class="mr-2 font-bold select-none">{line.type === 'add' ? '+' : line.type === 'del' ? '−' : ' '}</span>
                      {line.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
