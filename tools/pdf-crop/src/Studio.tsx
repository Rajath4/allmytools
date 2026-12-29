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
} from '@allmytools/ui-primitives';
const pdfCropManifest = getToolLiteById('pdf-crop')!;

export interface PdfCropStudioProps {
  initialConfig?: Record<string, unknown>;
}

type CropScope = 'all' | 'current' | 'odd' | 'even' | 'custom';
type Unit = 'pt' | 'mm' | 'in';

interface CropMargins {
  topPct: number;
  rightPct: number;
  bottomPct: number;
  leftPct: number;
}

export default function PdfCropStudio(_props: PdfCropStudioProps) {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [pageUrl, setPageUrl] = useState<string | null>(null);
  const [pageSizePt, setPageSizePt] = useState<{ width: number; height: number }>({ width: 595.28, height: 841.89 });

  const [crop, setCrop] = useState<CropMargins>({ topPct: 5, rightPct: 5, bottomPct: 5, leftPct: 5 });
  const [scope, setScope] = useState<CropScope>('all');
  const [customRange, setCustomRange] = useState('');
  const [unit, setUnit] = useState<Unit>('mm');
  const [dragHandle, setDragHandle] = useState<{
    kind: 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se' | 'move';
    startX: number;
    startY: number;
    orig: CropMargins;
  } | null>(null);

  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const poolRef = useRef<{
    renderThumbnail: (p: number, w?: number) => Promise<string>;
    getPageSizePt: (p: number) => Promise<{ width: number; height: number }>;
    detectContentBounds: (p: number, padPct?: number) => Promise<CropMargins>;
    dispose: () => void;
  } | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfCropManifest), []);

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

  const showPage = async (p: number) => {
    if (!poolRef.current) return;
    const [url, sz] = await Promise.all([poolRef.current.renderThumbnail(p, 720), poolRef.current.getPageSizePt(p)]);
    setPageUrl(url);
    setPageSizePt(sz);
  };

  const loadFile = async (f: File, password?: string) => {
    poolRef.current?.dispose();
    poolRef.current = null;
    setError(null);
    setOutputBytes(null);
    setProgress({ percent: 20, message: `Opening ${f.name} locally…` });
    try {
      const { loadPdfResilient } = await import('@allmytools/pdf-shared-engine');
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
      const [url, sz] = await Promise.all([pool.renderThumbnail(1, 720), pool.getPageSizePt(1)]);
      setPageUrl(url);
      setPageSizePt(sz);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('PDF_ENCRYPTED')) return setPendingLocked({ file: f });
      if (msg.includes('WRONG_PASSWORD')) return setPendingLocked({ file: f, error: 'Incorrect password.' });
      setError(msg);
    }
  };

  const handleAutoDetectMargins = async () => {
    if (!poolRef.current) return;
    setProgress({ percent: 45, message: 'Scanning content ink bounds locally…' });
    try {
      const bounds = await poolRef.current.detectContentBounds(activePage, 2);
      setCrop(bounds);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Auto-detect failed.');
    }
  };

  const onStagePointerMove = (e: PointerEvent) => {
    if (!dragHandle || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragHandle.startX) / rect.width) * 100;
    const dy = ((e.clientY - dragHandle.startY) / rect.height) * 100;
    const o = dragHandle.orig;
    const next = { ...o };

    if (dragHandle.kind === 'move') {
      const boxW = 100 - o.leftPct - o.rightPct;
      const boxH = 100 - o.topPct - o.bottomPct;
      const nl = Math.max(0, Math.min(100 - boxW, o.leftPct + dx));
      const nt = Math.max(0, Math.min(100 - boxH, o.topPct + dy));
      next.leftPct = nl;
      next.rightPct = 100 - nl - boxW;
      next.topPct = nt;
      next.bottomPct = 100 - nt - boxH;
    } else {
      if (dragHandle.kind.includes('w')) next.leftPct = Math.max(0, Math.min(90 - o.rightPct, o.leftPct + dx));
      if (dragHandle.kind.includes('e')) next.rightPct = Math.max(0, Math.min(90 - o.leftPct, o.rightPct - dx));
      if (dragHandle.kind.includes('n')) next.topPct = Math.max(0, Math.min(90 - o.bottomPct, o.topPct + dy));
      if (dragHandle.kind.includes('s')) next.bottomPct = Math.max(0, Math.min(90 - o.topPct, o.bottomPct - dy));
    }

    setCrop({
      topPct: Math.round(next.topPct * 10) / 10,
      rightPct: Math.round(next.rightPct * 10) / 10,
      bottomPct: Math.round(next.bottomPct * 10) / 10,
      leftPct: Math.round(next.leftPct * 10) / 10,
    });
  };

  const handleCropApply = async () => {
    if (!bytes || !file) return;
    setError(null);
    setProgress({ percent: 30, message: 'Applying lossless CropBox + MediaBox locally…' });
    try {
      const { PDFDocument, parsePageRanges } = await import('@allmytools/pdf-shared-engine');
      const doc = await PDFDocument.load(bytes, { updateMetadata: false });
      const pages = doc.getPages();

      let customSet: Set<number> | null = null;
      if (scope === 'custom' && customRange.trim()) {
        customSet = new Set(parsePageRanges(customRange, pages.length).flat());
      }

      for (let i = 0; i < pages.length; i++) {
        const apply =
          scope === 'all' ||
          (scope === 'current' && i === activePage - 1) ||
          (scope === 'odd' && (i + 1) % 2 === 1) ||
          (scope === 'even' && (i + 1) % 2 === 0) ||
          (scope === 'custom' && (!customSet || customSet.has(i)));
        if (!apply) continue;

        const page = pages[i];
        const { width, height } = page.getSize();
        const x = (crop.leftPct / 100) * width;
        const y = (crop.bottomPct / 100) * height;
        const w = Math.max(24, width * (1 - (crop.leftPct + crop.rightPct) / 100));
        const h = Math.max(24, height * (1 - (crop.topPct + crop.bottomPct) / 100));

        page.setCropBox(x, y, w, h);
        page.setMediaBox(x, y, w, h);
      }

      const saved = new Uint8Array(await doc.save({ useObjectStreams: true }));
      setOutputBytes(saved);
      setProgress(null);
      triggerBlobDownload(saved, `${stripExt(file.name)}-cropped.pdf`, 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Crop failed.');
    }
  };

  const fmtUnit = (pt: number) => {
    if (unit === 'mm') return `${(pt * 0.352778).toFixed(1)} mm`;
    if (unit === 'in') return `${(pt / 72).toFixed(2)} in`;
    return `${Math.round(pt)} pt`;
  };

  const croppedW = pageSizePt.width * (1 - (crop.leftPct + crop.rightPct) / 100);
  const croppedH = pageSizePt.height * (1 - (crop.topPct + crop.bottomPct) / 100);

  const handleReset = () => {
    poolRef.current?.dispose();
    poolRef.current = null;
    setFile(null);
    setBytes(null);
    setPageUrl(null);
    setOutputBytes(null);
    setError(null);
  };

  return (
    <div class="space-y-4">
      {file && (
        <StudioHeader
          meta={`${file.name} · New Box: ${fmtUnit(croppedW)} × ${fmtUnit(croppedH)} · Lossless Vector`}
          telemetryLabel={progress ? 'Local · Cropping' : 'Local · Lossless CropBox'}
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
          title="Drop a PDF to crop or auto-trim whitespace, or paste (Ctrl+V)"
          subtitle="Interactive 8-handle visual crop box, 1-click Auto-Detect Content Margins, and lossless vector MediaBox/CropBox output."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF to crop locally" />
          {outputBytes && (
            <ExportNotice
              fileName={`${stripExt(file.name)}-cropped.pdf`}
              sizeBytes={outputBytes.byteLength}
              detail={`${fmtUnit(croppedW)} × ${fmtUnit(croppedH)}`}
            />
          )}

          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Interactive Visual Crop Stage */}
            <div class="flex flex-col items-center rounded-xl border border-line bg-surface-subtle p-5 lg:col-span-7">
              {pageCount > 1 && (
                <div class="mb-3 flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1 text-xs">
                  <button type="button" disabled={activePage <= 1} onClick={() => { const n = activePage - 1; setActivePage(n); showPage(n); }} class="cursor-pointer rounded px-2 py-0.5 font-semibold text-ink-2 hover:bg-surface-subtle disabled:opacity-35">← Prev</button>
                  <span class="font-mono text-[11px] font-semibold text-ink tabular-nums">Page {activePage} / {pageCount}</span>
                  <button type="button" disabled={activePage >= pageCount} onClick={() => { const n = activePage + 1; setActivePage(n); showPage(n); }} class="cursor-pointer rounded px-2 py-0.5 font-semibold text-ink-2 hover:bg-surface-subtle disabled:opacity-35">Next →</button>
                </div>
              )}

              <div
                ref={stageRef}
                onPointerMove={(e) => onStagePointerMove(e as unknown as PointerEvent)}
                onPointerUp={() => setDragHandle(null)}
                onPointerCancel={() => setDragHandle(null)}
                class="relative w-full max-w-md touch-none select-none overflow-hidden rounded-lg bg-white shadow-lg"
              >
                {pageUrl && <img src={pageUrl} alt={`Page ${activePage}`} class="block w-full pointer-events-none" draggable={false} />}

                {/* Dimmed outside regions */}
                <div class="pointer-events-none absolute top-0 right-0 left-0 bg-black/45" style={{ height: `${crop.topPct}%` }} />
                <div class="pointer-events-none absolute right-0 bottom-0 left-0 bg-black/45" style={{ height: `${crop.bottomPct}%` }} />
                <div class="pointer-events-none absolute left-0 bg-black/45" style={{ top: `${crop.topPct}%`, bottom: `${crop.bottomPct}%`, width: `${crop.leftPct}%` }} />
                <div class="pointer-events-none absolute right-0 bg-black/45" style={{ top: `${crop.topPct}%`, bottom: `${crop.bottomPct}%`, width: `${crop.rightPct}%` }} />

                {/* Draggable Crop Box */}
                <div
                  onPointerDown={(e) => {
                    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                    setDragHandle({ kind: 'move', startX: e.clientX, startY: e.clientY, orig: { ...crop } });
                  }}
                  style={{
                    top: `${crop.topPct}%`,
                    right: `${crop.rightPct}%`,
                    bottom: `${crop.bottomPct}%`,
                    left: `${crop.leftPct}%`,
                  }}
                  class="absolute cursor-move border-2 border-accent"
                >
                  {(
                    [
                      { k: 'nw', cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
                      { k: 'ne', cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
                      { k: 'sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                      { k: 'se', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
                      { k: 'n', cls: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                      { k: 's', cls: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                      { k: 'w', cls: 'top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize' },
                      { k: 'e', cls: 'top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize' },
                    ] as const
                  ).map((h) => (
                    <div
                      key={h.k}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                        setDragHandle({ kind: h.k, startX: e.clientX, startY: e.clientY, orig: { ...crop } });
                      }}
                      class={`absolute h-3 w-3 rounded-sm border border-white bg-accent ${h.cls}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Right Precision Controls */}
            <aside class="shadow-workbench h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-5">
              <div class="flex gap-2">
                <button
                  type="button"
                  data-testid="crop-auto-trim-btn"
                  onClick={handleAutoDetectMargins}
                  class="min-h-[38px] flex-1 cursor-pointer rounded-lg border border-accent bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-text transition-colors hover:bg-accent hover:text-accent-ink"
                >
                  Auto-Trim Whitespace
                </button>
                <button
                  type="button"
                  onClick={() => setCrop({ topPct: 0, rightPct: 0, bottomPct: 0, leftPct: 0 })}
                  class="min-h-[38px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-2 hover:border-line-strong"
                >
                  Reset Box
                </button>
              </div>

              <div class="flex items-center justify-between text-xs">
                <span class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">Display Units</span>
                <div class="flex gap-1">
                  {(['mm', 'in', 'pt'] as Unit[]).map((u) => (
                    <button key={u} type="button" onClick={() => setUnit(u)} class={`cursor-pointer rounded border px-2 py-0.5 font-mono text-[11px] uppercase ${unit === u ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2'}`}>
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5 text-xs">
                {(
                  [
                    { key: 'topPct', label: 'Top Trim %' },
                    { key: 'bottomPct', label: 'Bottom Trim %' },
                    { key: 'leftPct', label: 'Left Trim %' },
                    { key: 'rightPct', label: 'Right Trim %' },
                  ] as const
                ).map((m) => (
                  <label key={m.key} class="space-y-1">
                    <span class="text-[11px] text-ink-muted">{m.label}</span>
                    <input
                      type="number"
                      min={0}
                      max={45}
                      step={0.5}
                      value={crop[m.key]}
                      onInput={(e) => setCrop((prev) => ({ ...prev, [m.key]: Math.max(0, Math.min(45, Number(e.currentTarget.value))) }))}
                      class="w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                  </label>
                ))}
              </div>

              <div>
                <p class="mb-2 font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">Apply To</p>
                <div class="grid grid-cols-3 gap-1.5 text-xs">
                  {(
                    [
                      { id: 'all', label: 'All Pages' },
                      { id: 'current', label: `Page ${activePage}` },
                      { id: 'odd', label: 'Odd' },
                      { id: 'even', label: 'Even' },
                      { id: 'custom', label: 'Custom' },
                    ] as Array<{ id: CropScope; label: string }>
                  ).map((s) => (
                    <button key={s.id} type="button" onClick={() => setScope(s.id)} class={`min-h-[32px] cursor-pointer rounded-lg border py-1 font-medium ${scope === s.id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}>
                      {s.label}
                    </button>
                  ))}
                </div>
                {scope === 'custom' && (
                  <input
                    type="text"
                    value={customRange}
                    onInput={(e) => setCustomRange(e.currentTarget.value)}
                    placeholder="e.g. 1-3, 5-end"
                    class="mt-2 w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                  />
                )}
              </div>

              <button
                type="button"
                disabled={Boolean(progress)}
                data-testid="crop-download-btn"
                onClick={handleCropApply}
                class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                Crop & Download PDF
              </button>
            </aside>
          </div>
        </div>
      )}

      {outputBytes && (
        <ChainBar sourceTool="pdf-crop" targetSlugs={pdfCropManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], `${stripExt(file!.name)}-cropped.pdf`, { type: 'application/pdf' })]} />
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
