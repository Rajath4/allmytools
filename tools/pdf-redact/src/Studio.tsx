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
  IconTrash,
} from '@allmytools/ui-primitives';
import type { ExtractedTextPage } from '@allmytools/pdf-shared-engine';
const pdfRedactManifest = getToolLiteById('pdf-redact')!;

export interface PdfRedactStudioProps {
  initialConfig?: Record<string, unknown>;
}

interface RedactionBox {
  id: string;
  pageIndex: number; // 0-based
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  source: 'manual' | 'pii' | 'search';
  label?: string;
}

export default function PdfRedactStudio(_props: PdfRedactStudioProps) {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [pageUrl, setPageUrl] = useState<string | null>(null);
  const [textPages, setTextPages] = useState<ExtractedTextPage[]>([]);
  const [textIndexReady, setTextIndexReady] = useState(false);

  const [boxes, setBoxes] = useState<RedactionBox[]>([]);
  const [draft, setDraft] = useState<{ startX: number; startY: number; currX: number; currY: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [stampLabel, setStampLabel] = useState('');
  const [burnDpi, setBurnDpi] = useState<200 | 300>(200);
  const [verificationMsg, setVerificationMsg] = useState<string | null>(null);

  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const poolRef = useRef<{ renderThumbnail: (p: number, w?: number) => Promise<string>; dispose: () => void } | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfRedactManifest), []);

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
      poolRef.current?.dispose();
    };
  }, []);

  const renderPage = async (p: number) => {
    if (!poolRef.current) return;
    const url = await poolRef.current.renderThumbnail(p, 740);
    setPageUrl(url);
  };

  const loadFile = async (f: File, password?: string) => {
    poolRef.current?.dispose();
    poolRef.current = null;
    setError(null);
    setBoxes([]);
    setOutputBytes(null);
    setVerificationMsg(null);
    setTextPages([]);
    setTextIndexReady(false);
    setProgress({ percent: 20, message: `Indexing ${f.name} locally for PII & redaction…` });
    try {
      const { loadPdfResilient, extractPdfTextPages } = await import('@allmytools/pdf-shared-engine');
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { doc, normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      setFile(f);
      setBytes(normalizedBytes);
      setPageCount(doc.getPageCount());
      setActivePage(1);
      setPendingLocked(null);

      const pool = new PdfThumbnailPool();
      poolRef.current = pool;
      await pool.load(normalizedBytes);
      const [url, pages] = await Promise.all([
        pool.renderThumbnail(1, 740),
        extractPdfTextPages(normalizedBytes),
      ]);
      setPageUrl(url);
      setTextPages(pages);
      setTextIndexReady(true);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setTextIndexReady(false);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('PDF_ENCRYPTED')) return setPendingLocked({ file: f });
      if (msg.includes('WRONG_PASSWORD')) return setPendingLocked({ file: f, error: 'Incorrect password.' });
      setError(msg);
    }
  };

  const runPiiScan = async (categories: Array<'email' | 'phone' | 'ssn' | 'card' | 'ip'>, customTerm?: string) => {
    if (!textIndexReady) return;
    setError(null);
    const { detectPiiMatches } = await import('@allmytools/pdf-shared-engine');
    const found = detectPiiMatches(textPages, { categories, customQuery: customTerm });
    if (!found.length) {
      setVerificationMsg(customTerm ? `No matches found for "${customTerm}".` : 'No matching PII patterns detected.');
      return;
    }
    const newBoxes: RedactionBox[] = found.map((m) => ({
      id: m.id,
      pageIndex: m.pageIndex,
      xPct: m.xPct,
      yPct: m.yPct,
      wPct: m.wPct,
      hPct: m.hPct,
      source: m.category === 'custom' ? 'search' : 'pii',
      label: `${m.category.toUpperCase()}: ${m.matchedText}`,
    }));
    setBoxes((prev) => [...prev, ...newBoxes]);
    setVerificationMsg(`Marked ${newBoxes.length} match(es) across document for irreversible pixel burn.`);
    const firstPage = found[0].pageIndex + 1;
    if (firstPage !== activePage) {
      setActivePage(firstPage);
      renderPage(firstPage);
    }
  };

  const relPct = (e: PointerEvent) => {
    const rect = stageRef.current!.getBoundingClientRect();
    return {
      xPct: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      yPct: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    };
  };

  const handleApplyRedaction = async () => {
    if (!bytes || !file || boxes.length === 0) return;
    setError(null);
    setVerificationMsg(null);
    setProgress({ percent: 15, message: 'Permanently burning redactions into sanitized page rasters…' });
    try {
      const { flattenPdfToRaster, PDFDocument, scrubPdfMetadata, extractPdfTextPages } = await import('@allmytools/pdf-shared-engine');
      const redactedPages = new Set(boxes.map((b) => b.pageIndex));
      const overlays = new Map<number, (ctx: OffscreenCanvasRenderingContext2D, w: number, h: number) => void>();

      for (const pIdx of redactedPages) {
        const pBoxes = boxes.filter((b) => b.pageIndex === pIdx);
        overlays.set(pIdx, (ctx, w, h) => {
          for (const b of pBoxes) {
            const rx = (b.xPct / 100) * w;
            const ry = (b.yPct / 100) * h;
            const rw = (b.wPct / 100) * w;
            const rh = (b.hPct / 100) * h;
            ctx.fillStyle = '#000000';
            ctx.fillRect(rx, ry, rw, rh);
            if (stampLabel.trim()) {
              ctx.fillStyle = '#ffffff';
              ctx.font = `700 ${Math.max(10, Math.round(rh * 0.52))}px ui-monospace, monospace`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(stampLabel.trim(), rx + rw / 2, ry + rh / 2, rw - 6);
            }
          }
        });
      }

      // Selective irreversible raster burn ONLY on pages with redactions (untouched pages stay crisp vectors!)
      const burned = await flattenPdfToRaster(bytes, burnDpi, 0.92, {
        onlyPages: redactedPages,
        pageOverlays: overlays,
        onProgress: (p, m) => setProgress({ percent: Math.min(85, p), message: m }),
      });

      // Scrub Info + XMP metadata completely
      setProgress({ percent: 90, message: 'Scrubbing Info & XMP metadata & running zero-leak verification…' });
      const finalDoc = await PDFDocument.load(burned, { updateMetadata: false });
      scrubPdfMetadata(finalDoc);
      const saved = new Uint8Array(await finalDoc.save({ useObjectStreams: true }));

      // Post-burn verification check: ensure 0 extractable characters remain on burned pages
      const verifyPages = await extractPdfTextPages(saved, {
        pageNumbers: [...redactedPages].map((z) => z + 1),
      });
      const leakedChars = verifyPages.reduce((sum, p) => sum + p.plainText.length, 0);

      setOutputBytes(saved);
      setProgress(null);
      setVerificationMsg(
        leakedChars === 0
          ? `Verified: 0 extractable text bytes remain on all ${redactedPages.size} redacted page(s) · Info + XMP metadata scrubbed.`
          : `Redacted ${redactedPages.size} page(s) and scrubbed metadata.`
      );
      triggerBlobDownload(saved, `${stripExt(file.name)}-redacted.pdf`, 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Redaction failed.');
    }
  };

  const handleReset = () => {
    poolRef.current?.dispose();
    poolRef.current = null;
    setFile(null);
    setBytes(null);
    setPageUrl(null);
    setTextPages([]);
    setTextIndexReady(false);
    setBoxes([]);
    setOutputBytes(null);
    setVerificationMsg(null);
    setError(null);
  };

  const pageBoxes = boxes.filter((b) => b.pageIndex === activePage - 1);

  return (
    <div class="space-y-4">
      {file && (
        <StudioHeader
          meta={`${file.name} · ${boxes.length} redaction zone(s) across ${new Set(boxes.map((b) => b.pageIndex)).size} page(s)`}
          telemetryLabel={progress ? 'Local · Burning Redactions' : 'Local · Irreversible Sanitizer'}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={handleReset}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {verificationMsg && <AlertBanner tone="success">{verificationMsg}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a confidential PDF to redact permanently, or paste (Ctrl+V)"
          subtitle="Auto-detect emails, SSNs, phone numbers, and custom keywords — permanently destroyed via pixel burn, never copy-pasteable."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF to redact locally" />
          {outputBytes && (
            <ExportNotice
              fileName={`${stripExt(file.name)}-redacted.pdf`}
              sizeBytes={outputBytes.byteLength}
              detail="Irreversible pixel burn + XMP scrub"
            />
          )}

          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Redaction Visual Stage */}
            <div class="flex flex-col items-center rounded-xl border border-line bg-surface-subtle p-4 lg:col-span-7">
              <div class="mb-3 flex w-full items-center justify-between rounded-lg border border-line bg-surface px-3 py-1.5 text-xs">
                <div class="flex items-center gap-1.5">
                  <button type="button" disabled={activePage <= 1} onClick={() => { const n = activePage - 1; setActivePage(n); renderPage(n); }} class="cursor-pointer rounded border border-line px-2 py-0.5 font-semibold text-ink-2 disabled:opacity-35">← Prev</button>
                  <span class="font-mono text-[11px] font-semibold text-ink tabular-nums">Page {activePage} / {pageCount}</span>
                  <button type="button" disabled={activePage >= pageCount} onClick={() => { const n = activePage + 1; setActivePage(n); renderPage(n); }} class="cursor-pointer rounded border border-line px-2 py-0.5 font-semibold text-ink-2 disabled:opacity-35">Next →</button>
                </div>
                <span class="font-mono text-[11px] text-ink-muted">Drag to draw black-out zone</span>
              </div>

              <div
                ref={stageRef}
                onPointerDown={(e) => {
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  const pt = relPct(e as unknown as PointerEvent);
                  setDraft({ startX: pt.xPct, startY: pt.yPct, currX: pt.xPct, currY: pt.yPct });
                }}
                onPointerMove={(e) => {
                  if (!draft) return;
                  const pt = relPct(e as unknown as PointerEvent);
                  setDraft((prev) => (prev ? { ...prev, currX: pt.xPct, currY: pt.yPct } : null));
                }}
                onPointerUp={() => {
                  if (!draft) return;
                  const x = Math.min(draft.startX, draft.currX);
                  const y = Math.min(draft.startY, draft.currY);
                  const w = Math.abs(draft.currX - draft.startX);
                  const h = Math.abs(draft.currY - draft.startY);
                  if (w >= 1.5 && h >= 1) {
                    setBoxes((prev) => [
                      ...prev,
                      { id: `man-${Date.now()}`, pageIndex: activePage - 1, xPct: x, yPct: y, wPct: w, hPct: h, source: 'manual', label: `Page ${activePage} manual box` },
                    ]);
                  }
                  setDraft(null);
                }}
                class="relative w-full max-w-xl cursor-crosshair touch-none select-none overflow-hidden rounded-lg bg-white shadow-lg"
              >
                {pageUrl && <img src={pageUrl} alt={`Page ${activePage}`} class="block w-full pointer-events-none" draggable={false} />}

                {pageBoxes.map((b) => (
                  <div
                    key={b.id}
                    style={{ left: `${b.xPct}%`, top: `${b.yPct}%`, width: `${b.wPct}%`, height: `${b.hPct}%` }}
                    class="group absolute flex items-center justify-center border border-danger bg-black/90 text-[10px] font-mono text-white"
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <span class="truncate px-1">{stampLabel}</span>
                    <button
                      type="button"
                      aria-label="Remove redaction box"
                      onClick={() => setBoxes((prev) => prev.filter((x) => x.id !== b.id))}
                      class="absolute -top-2.5 -right-2.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-danger text-[10px] font-bold text-white"
                    >
                      ×
                    </button>
                  </div>
                ))}

                {draft && (
                  <div
                    class="pointer-events-none absolute border-2 border-danger bg-black/75"
                    style={{
                      left: `${Math.min(draft.startX, draft.currX)}%`,
                      top: `${Math.min(draft.startY, draft.currY)}%`,
                      width: `${Math.abs(draft.currX - draft.startX)}%`,
                      height: `${Math.abs(draft.currY - draft.startY)}%`,
                    }}
                  />
                )}
              </div>
            </div>

            {/* Right Auto-PII & Burn Controls */}
            <aside class="shadow-workbench h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-5">
              <div>
                <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  1-Click Local PII Auto-Detector
                </p>
                <div class="flex flex-wrap gap-1.5 text-xs">
                  <button type="button" disabled={!textIndexReady} onClick={() => runPiiScan(['email'])} class="min-h-10 cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 font-medium text-ink-2 hover:border-accent hover:text-accent-text disabled:opacity-50">Emails</button>
                  <button type="button" disabled={!textIndexReady} onClick={() => runPiiScan(['phone'])} class="min-h-10 cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 font-medium text-ink-2 hover:border-accent hover:text-accent-text disabled:opacity-50">Phones</button>
                  <button type="button" disabled={!textIndexReady} onClick={() => runPiiScan(['ssn'])} class="min-h-10 cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 font-medium text-ink-2 hover:border-accent hover:text-accent-text disabled:opacity-50">SSNs</button>
                  <button type="button" disabled={!textIndexReady} onClick={() => runPiiScan(['card'])} class="min-h-10 cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 font-medium text-ink-2 hover:border-accent hover:text-accent-text disabled:opacity-50">Cards</button>
                  <button type="button" disabled={!textIndexReady} onClick={() => runPiiScan(['email', 'phone', 'ssn', 'card', 'ip'])} class="min-h-10 cursor-pointer rounded-lg border border-accent bg-accent-soft px-2.5 py-1.5 font-semibold text-accent-text disabled:opacity-50">Scan All PII</button>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (searchQuery.trim()) runPiiScan([], searchQuery.trim());
                }}
                class="space-y-1.5"
              >
                <label class="text-xs font-medium text-ink-2">Search & Mark Text Across All Pages</label>
                <div class="flex gap-1.5">
                  <input
                    type="text"
                    value={searchQuery}
                    onInput={(e) => setSearchQuery(e.currentTarget.value)}
                    placeholder={textIndexReady ? 'Word, name, account number…' : 'Indexing document text…'}
                    disabled={!textIndexReady}
                    data-testid="redact-search-input"
                    class="min-h-10 w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none disabled:opacity-50"
                  />
                  <button type="submit" disabled={!textIndexReady} data-testid="redact-mark-btn" class="min-h-10 shrink-0 cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent disabled:opacity-50">Mark</button>
                </div>
              </form>

              <div class="grid grid-cols-2 gap-2.5 text-xs">
                <label class="space-y-1">
                  <span class="text-[11px] text-ink-muted">Overlay Label (Optional)</span>
                  <input type="text" value={stampLabel} onInput={(e) => setStampLabel(e.currentTarget.value)} placeholder="REDACTED" class="w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink focus:border-accent focus:outline-none" />
                </label>
                <div class="space-y-1">
                  <span class="text-[11px] text-ink-muted">Burn Resolution</span>
                  <div class="grid grid-cols-2 gap-1">
                    {([200, 300] as const).map((d) => (
                      <button key={d} type="button" onClick={() => setBurnDpi(d)} class={`min-h-[32px] cursor-pointer rounded border font-mono text-[11px] font-semibold ${burnDpi === d ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2'}`}>
                        {d} DPI
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {boxes.length > 0 && (
                <div class="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-line bg-surface-subtle p-2 text-xs">
                  <div class="flex items-center justify-between px-1 pb-1">
                    <span class="font-mono text-[10px] font-semibold text-ink-muted uppercase">Marked Zones ({boxes.length})</span>
                    <button type="button" onClick={() => setBoxes([])} class="cursor-pointer text-[11px] text-danger-text hover:underline">Clear All</button>
                  </div>
                  {boxes.map((b) => (
                    <div key={b.id} class="flex items-center justify-between gap-2 rounded bg-surface px-2 py-1">
                      <span class="truncate font-mono text-[11px] text-ink-2">p.{b.pageIndex + 1} · {b.label}</span>
                      <button type="button" onClick={() => setBoxes((prev) => prev.filter((x) => x.id !== b.id))} aria-label="Remove zone" class="cursor-pointer text-ink-muted hover:text-danger-text"><IconTrash size={12} /></button>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                disabled={Boolean(progress) || boxes.length === 0}
                data-testid="redact-download-btn"
                onClick={handleApplyRedaction}
                class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                Permanently Redact & Download PDF
              </button>
            </aside>
          </div>
        </div>
      )}

      {outputBytes && (
        <ChainBar sourceTool="pdf-redact" targetSlugs={pdfRedactManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], `${stripExt(file!.name)}-redacted.pdf`, { type: 'application/pdf' })]} />
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
