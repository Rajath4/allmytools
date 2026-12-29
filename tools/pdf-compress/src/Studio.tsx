import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB, getToolLiteById } from '@allmytools/core-shell/client';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  CollapsibleSection,
  StudioHeader,
  AlertBanner,
  ExportNotice,
  WindowDropOverlay,
  ProgressBanner,
  SplitSlider,
  ChainBar,
  UnlockPdfModal,
  triggerBlobDownload,
  stripExt,
  getEarlyDroppedFiles,
  IconDownload,
} from '@allmytools/ui-primitives';
const pdfCompressManifest = getToolLiteById('pdf-compress')!;

export interface PdfCompressStudioProps {
  initialConfig?: Record<string, unknown>;
}

type CompMode = 'lossless' | 'balanced' | 'extreme' | 'target-kb';

interface CompressedItem {
  id: string;
  file: File;
  rawBytes: Uint8Array;
  result: {
    bytes: Uint8Array;
    originalBytes: number;
    finalBytes: number;
    ratioPct: number;
    vectorFloorExceeded?: boolean;
    vectorFloorBytes?: number;
    linearized: boolean;
    imagesReencoded: number;
    iterations: number;
    modeUsed: string;
  } | null;
  pageCount: number;
  embeddedImages: number;
  error?: string;
}

export default function PdfCompressStudio({ initialConfig }: PdfCompressStudioProps) {
  const initMode = ((initialConfig?.mode as CompMode) || 'balanced') as CompMode;
  const initTarget = Number(initialConfig?.targetKB) || 200;

  const [items, setItems] = useState<CompressedItem[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [mode, setMode] = useState<CompMode>(initMode);
  const [targetKB, setTargetKB] = useState<number>(initTarget);
  const [stripMetadata, setStripMetadata] = useState<boolean>(initialConfig?.stripMetadata !== false);
  const [linearize, setLinearize] = useState<boolean>(initialConfig?.linearize !== false);
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [allowRasterFallback, setAllowRasterFallback] = useState(false);

  const [qaBeforeUrl, setQaBeforeUrl] = useState<string | null>(null);
  const [qaAfterUrl, setQaAfterUrl] = useState<string | null>(null);
  const [qaAspect, setQaAspect] = useState<number>(0.75);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number; detail?: string } | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);

  const qaPoolsRef = useRef<Array<{ dispose: () => void }>>([]);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfCompressManifest), []);

  const active = items[activeIdx] || items[0] || null;

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) acceptFiles(early);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.length) acceptFiles(res.files);
      });
    }
    return () => {
      qaPoolsRef.current.forEach((p) => p.dispose());
    };
  }, []);

  const renderQaPreview = async (origBytes: Uint8Array, compBytes: Uint8Array) => {
    qaPoolsRef.current.forEach((p) => p.dispose());
    qaPoolsRef.current = [];
    try {
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const poolA = new PdfThumbnailPool();
      const poolB = new PdfThumbnailPool();
      qaPoolsRef.current = [poolA, poolB];
      await poolA.load(origBytes);
      await poolB.load(compBytes);
      const sizePt = await poolA.getPageSizePt(1);
      setQaAspect(Math.max(0.5, Math.min(1.8, sizePt.width / Math.max(1, sizePt.height))));
      const [uA, uB] = await Promise.all([poolA.renderThumbnail(1, 720), poolB.renderThumbnail(1, 720)]);
      setQaBeforeUrl(uA);
      setQaAfterUrl(uB);
    } catch {
      setQaBeforeUrl(null);
      setQaAfterUrl(null);
    }
  };

  const compressBatch = async (
    entries: CompressedItem[],
    opts: {
      mode: CompMode;
      targetKB: number;
      stripMetadata: boolean;
      linearize: boolean;
      grayscale: boolean;
      allowRasterFallback: boolean;
    }
  ) => {
    setError(null);
    const { compressPdf } = await import('@allmytools/pdf-shared-engine');
    const updated = [...entries];

    for (let i = 0; i < updated.length; i++) {
      const entry = updated[i];
      setProgress({
        percent: Math.round(((i + 0.1) / updated.length) * 100),
        message: updated.length > 1 ? `Compressing ${entry.file.name} (${i + 1}/${updated.length})…` : 'Compressing locally via QPDF WASM…',
      });
      try {
        const res = await compressPdf(entry.rawBytes, {
          mode: opts.mode,
          targetKB: opts.targetKB,
          stripMetadata: opts.stripMetadata,
          linearize: opts.linearize,
          grayscale: opts.grayscale,
          allowRasterFallback: opts.allowRasterFallback,
          onProgress: (p, m) =>
            setProgress({
              percent: Math.round(((i + p / 100) / updated.length) * 100),
              message: updated.length > 1 ? `[${i + 1}/${updated.length}] ${m}` : m,
            }),
        });
        updated[i] = { ...entry, result: res, error: undefined };
      } catch (err) {
        updated[i] = { ...entry, error: err instanceof Error ? err.message : 'Compression failed.' };
      }
      setItems([...updated]);
    }

    setProgress(null);
    const firstValid = updated[activeIdx] || updated[0];
    if (firstValid?.result) {
      renderQaPreview(firstValid.rawBytes, firstValid.result.bytes);
    }
  };

  const acceptFiles = async (incoming: File[], password?: string) => {
    setError(null);
    setQaBeforeUrl(null);
    setQaAfterUrl(null);
    setProgress({ percent: 8, message: 'Inspecting PDF structure locally…' });
    const { loadPdfResilient, inspectPdfDocument } = await import('@allmytools/pdf-shared-engine');
    const loaded: CompressedItem[] = [];

    for (const f of incoming.slice(0, 20)) {
      try {
        const raw = new Uint8Array(await f.arrayBuffer());
        const { normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
        const diag = await inspectPdfDocument(normalizedBytes);
        loaded.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          file: f,
          rawBytes: normalizedBytes,
          result: null,
          pageCount: diag.pageCount,
          embeddedImages: diag.images.count,
        });
        setPendingLocked(null);
      } catch (err) {
        setProgress(null);
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('PDF_ENCRYPTED')) return setPendingLocked({ file: f });
        if (msg.includes('WRONG_PASSWORD')) return setPendingLocked({ file: f, error: 'Incorrect password.' });
        setError(msg);
        return;
      }
    }

    if (!loaded.length) {
      setProgress(null);
      return;
    }

    setItems(loaded);
    setActiveIdx(0);
    await compressBatch(loaded, { mode, targetKB, stripMetadata, linearize, grayscale, allowRasterFallback });
  };

  const handleDownloadAllZip = async () => {
    const ready = items.filter((it) => it.result);
    if (!ready.length) return;
    if (ready.length === 1) {
      const one = ready[0];
      const outName = `${stripExt(one.file.name)}-compressed.pdf`;
      triggerBlobDownload(one.result!.bytes, outName, 'application/pdf');
      setLastExport({ fileName: outName, sizeBytes: one.result!.bytes.byteLength });
      return;
    }
    const { zipSync } = await import('@allmytools/pdf-shared-engine');
    const map: Record<string, Uint8Array> = {};
    for (const it of ready) {
      map[`${stripExt(it.file.name)}-compressed.pdf`] = it.result!.bytes;
    }
    const zip = zipSync(map, { level: 0 });
    const zipName = `compressed-${ready.length}-pdfs.zip`;
    triggerBlobDownload(zip, zipName, 'application/zip');
    setLastExport({ fileName: zipName, sizeBytes: zip.byteLength, detail: `${ready.length} PDFs` });
  };

  const handleReset = () => {
    qaPoolsRef.current.forEach((p) => p.dispose());
    qaPoolsRef.current = [];
    setItems([]);
    setActiveIdx(0);
    setQaBeforeUrl(null);
    setQaAfterUrl(null);
    setLastExport(null);
    setError(null);
  };

  const isUnderTarget =
    active?.result && mode === 'target-kb' ? active.result.finalBytes <= targetKB * 1024 : true;

  const totalOrig = items.reduce((a, b) => a + b.rawBytes.byteLength, 0);
  const totalFinal = items.reduce((a, b) => a + (b.result?.finalBytes ?? b.rawBytes.byteLength), 0);

  return (
    <div class="space-y-4">
      {active && (
        <StudioHeader
          meta={
            items.length > 1
              ? `${items.length} PDFs queued · ${formatBytes(totalOrig)} → ${formatBytes(totalFinal)}`
              : `${active.file.name} · ${active.pageCount}p · ${active.embeddedImages} embedded image(s) · Original: ${formatBytes(active.rawBytes.byteLength)}`
          }
          telemetryLabel={progress ? 'Local · Compressing' : mode === 'target-kb' ? `Local · Target <= ${targetKB} KB` : 'Local · QPDF Ready'}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={handleReset}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!active ? (
        <Dropzone
          accept="application/pdf"
          multiple
          maxFileSizeMB={maxSizeMB}
          maxBatchCount={20}
          title="Drop 1 or up to 20 PDFs to compress, or paste (Ctrl+V)"
          subtitle="Lossless QPDF, Balanced 150 DPI, Extreme 96 DPI, or exact Target-KB binary search with visual before/after QA."
          ctaLabel="Select PDFs"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => acceptFiles(f)}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => acceptFiles(f)} label="Drop PDF(s) to compress locally" />
          {lastExport && <ExportNotice fileName={lastExport.fileName} sizeBytes={lastExport.sizeBytes} detail={lastExport.detail} />}

          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Delta & Visual Quality QA Column */}
            <div class="space-y-4 lg:col-span-8">
              <div class="rounded-xl border border-line bg-surface p-6">
                <div class="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
                      {items.length > 1 ? `Active File (${activeIdx + 1}/${items.length})` : 'Size Comparison'}
                    </p>
                    <div class="mt-2 flex flex-wrap items-baseline gap-3">
                      <span class="font-mono text-lg font-medium text-ink-muted line-through tabular-nums">
                        {formatBytes(active.rawBytes.byteLength)}
                      </span>
                      <span class="text-ink-muted">→</span>
                      <span
                        data-testid="compressed-size"
                        class={`font-mono text-3xl font-bold tabular-nums ${isUnderTarget ? 'text-verified-text' : 'text-warn-text'}`}
                      >
                        {active.result ? formatBytes(active.result.finalBytes) : '…'}
                      </span>
                      {active.result && (
                        <span class="rounded-md border border-verified/25 bg-verified-soft px-2 py-0.5 font-mono text-xs font-semibold text-verified-text tabular-nums">
                          -{active.result.ratioPct}% saved
                        </span>
                      )}
                    </div>
                  </div>

                  {active.result && (
                    <div class="flex flex-wrap gap-2">
                      <button
                        type="button"
                        data-testid="compress-download-btn"
                        onClick={() => {
                          const outName = `${stripExt(active.file.name)}-compressed.pdf`;
                          triggerBlobDownload(active.result!.bytes, outName, 'application/pdf');
                          setLastExport({ fileName: outName, sizeBytes: active.result!.bytes.byteLength });
                        }}
                        class="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg bg-action px-5 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover"
                      >
                        <IconDownload size={16} />
                        Download PDF
                      </button>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={handleDownloadAllZip}
                          class="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-line-strong bg-surface-subtle px-4 py-2.5 text-sm font-semibold text-ink hover:border-accent hover:text-accent-text"
                        >
                          All (.ZIP)
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {active.result && (
                  <div class="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-xs sm:grid-cols-4">
                    <div>
                      <p class="text-ink-muted">Mode</p>
                      <p class="mt-0.5 font-semibold text-ink capitalize">{active.result.modeUsed}</p>
                    </div>
                    <div>
                      <p class="text-ink-muted">Images Tuned</p>
                      <p class="mt-0.5 font-mono font-semibold text-ink tabular-nums">
                        {active.result.imagesReencoded}/{active.embeddedImages}
                      </p>
                    </div>
                    <div>
                      <p class="text-ink-muted">Passes</p>
                      <p class="mt-0.5 font-mono font-semibold text-ink tabular-nums">{active.result.iterations}</p>
                    </div>
                    <div>
                      <p class="text-ink-muted">Fast Web View</p>
                      <p class="mt-0.5 font-semibold text-verified-text">{active.result.linearized ? 'Linearized' : 'Standard'}</p>
                    </div>
                  </div>
                )}

                {active.result?.vectorFloorExceeded && (
                  <div class="mt-4 rounded-lg border border-warn/30 bg-warn-soft p-4 text-xs text-warn-text">
                    <p class="font-semibold">Vector floor detected ({formatBytes(active.result.vectorFloorBytes || active.result.finalBytes)})</p>
                    <p class="mt-1">
                      Pure selectable text and embedded fonts exceed {targetKB} KB without flattening. Save at this lossless floor, or enable <strong>Flatten to Raster Pages</strong> to force under {targetKB} KB.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setAllowRasterFallback(true);
                        compressBatch(items, { mode, targetKB, stripMetadata, linearize, grayscale, allowRasterFallback: true });
                      }}
                      class="mt-2.5 min-h-[34px] cursor-pointer rounded-lg bg-action px-3 py-1.5 font-semibold text-action-ink hover:bg-action-hover"
                    >
                      Flatten to Raster & Retry &lt;= {targetKB} KB
                    </button>
                  </div>
                )}
              </div>

              {/* Batch Queue List */}
              {items.length > 1 && (
                <div class="rounded-xl border border-line bg-surface p-4">
                  <p class="mb-2.5 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                    Batch Queue ({items.length} PDFs)
                  </p>
                  <div class="divide-y divide-line">
                    {items.map((it, idx) => (
                      <div
                        key={it.id}
                        onClick={() => {
                          setActiveIdx(idx);
                          if (it.result) renderQaPreview(it.rawBytes, it.result.bytes);
                        }}
                        class={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-2 text-xs ${idx === activeIdx ? 'bg-accent-soft/60' : 'hover:bg-surface-subtle'}`}
                      >
                        <span class="truncate font-semibold text-ink">{it.file.name}</span>
                        <div class="flex shrink-0 items-center gap-3 font-mono tabular-nums">
                          <span class="text-ink-muted">{formatBytes(it.rawBytes.byteLength)}</span>
                          <span>→</span>
                          <span class="font-semibold text-verified-text">
                            {it.result ? `${formatBytes(it.result.finalBytes)} (-${it.result.ratioPct}%)` : it.error || 'Pending'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Visual Before / After Quality Comparator */}
              {qaBeforeUrl && qaAfterUrl && (
                <div class="overflow-hidden rounded-xl border border-line bg-surface">
                  <div class="flex items-center justify-between border-b border-line px-4 py-2.5">
                    <span class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
                      Visual Quality Check · Page 1
                    </span>
                    <span class="font-mono text-[11px] text-ink-muted">Drag beam to inspect text & image clarity</span>
                  </div>
                  <div class="flex justify-center bg-surface-subtle p-4">
                    <div class="w-full max-w-lg">
                      <SplitSlider
                        beforeUrl={qaBeforeUrl}
                        afterUrl={qaAfterUrl}
                        beforeLabel="Original"
                        afterLabel="Compressed"
                        backdropClass="bg-white"
                        fit="stage"
                        imageAspectRatio={qaAspect}
                      />
                    </div>
                  </div>
                </div>
              )}

              {active.result && (
                <ChainBar
                  sourceTool="pdf-compress"
                  targetSlugs={pdfCompressManifest.chainTargets}
                  getFiles={() =>
                    items
                      .filter((it) => it.result)
                      .map((it) => new File([it.result!.bytes as BlobPart], `${stripExt(it.file.name)}-compressed.pdf`, { type: 'application/pdf' }))
                  }
                />
              )}
            </div>

            {/* Right Controls Drawer */}
            <aside class="shadow-workbench h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-4">
              <div>
                <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Compression Mode</p>
                <div class="space-y-1.5 text-xs">
                  {[
                    { id: 'lossless', title: 'Lossless QPDF', sub: 'Zero image loss · Object streams + Linearize' },
                    { id: 'balanced', title: 'Balanced (150 DPI)', sub: 'High clarity · Optimizes JPEG & Flate images' },
                    { id: 'extreme', title: 'Extreme (96 DPI)', sub: 'Maximum shrink for heavy photo scans' },
                    { id: 'target-kb', title: 'Target KB (Exact)', sub: '5-pass binary search for strict portals' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMode(opt.id as CompMode)}
                      class={`w-full cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors duration-100 ${
                        mode === opt.id ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong'
                      }`}
                    >
                      <p class="font-semibold text-ink">{opt.title}</p>
                      <p class="text-[11px] text-ink-muted">{opt.sub}</p>
                    </button>
                  ))}
                </div>
              </div>

              {mode === 'target-kb' && (
                <div class="space-y-2">
                  <label class="flex items-center justify-between text-xs font-medium text-ink-2">
                    <span>Target max size (KB)</span>
                    <input
                      type="number"
                      min={20}
                      max={50000}
                      value={targetKB}
                      onInput={(e) => setTargetKB(Number(e.currentTarget.value))}
                      class="w-24 rounded-lg border border-line-strong bg-canvas px-2 py-1 text-right font-mono font-semibold text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                  </label>
                  <div class="flex flex-wrap gap-1.5">
                    {[50, 100, 200, 500, 1024].map((kb) => (
                      <button
                        key={kb}
                        type="button"
                        onClick={() => setTargetKB(kb)}
                        class={`min-h-[30px] cursor-pointer rounded-md border px-2 py-1 font-mono text-[11px] font-semibold tabular-nums ${
                          targetKB === kb
                            ? 'border-accent bg-accent text-accent-ink'
                            : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong'
                        }`}
                      >
                        {kb >= 1024 ? '1 MB' : `${kb} KB`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={Boolean(progress)}
                onClick={() => compressBatch(items, { mode, targetKB, stripMetadata, linearize, grayscale, allowRasterFallback })}
                class="min-h-[40px] w-full cursor-pointer rounded-lg border border-accent bg-accent-soft px-4 py-2 text-sm font-semibold text-accent-text transition-colors duration-100 hover:bg-accent hover:text-accent-ink disabled:opacity-50"
              >
                Re-run Compression
              </button>

              <CollapsibleSection title="Optimization & Privacy" defaultOpen={grayscale}>
                <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                  <span>Convert Images to Grayscale</span>
                  <input type="checkbox" checked={grayscale} onChange={(e) => setGrayscale(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                </label>
                <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                  <span>Strip Info + XMP Metadata</span>
                  <input type="checkbox" checked={stripMetadata} onChange={(e) => setStripMetadata(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                </label>
                <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                  <span>Linearize (Fast Web View)</span>
                  <input type="checkbox" checked={linearize} onChange={(e) => setLinearize(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                </label>
                <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                  <span>Allow Raster Fallback</span>
                  <input type="checkbox" checked={allowRasterFallback} onChange={(e) => setAllowRasterFallback(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                </label>
              </CollapsibleSection>
            </aside>
          </div>
        </div>
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => acceptFiles([pendingLocked.file], pw)} />
      )}
    </div>
  );
}
