import { useEffect, useMemo, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  CollapsibleSection,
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
import { pdfCompressManifest } from '../manifest';

export interface PdfCompressStudioProps {
  initialConfig?: Record<string, unknown>;
}

type CompMode = 'lossless' | 'balanced' | 'target-kb';

export default function PdfCompressStudio({ initialConfig }: PdfCompressStudioProps) {
  const initMode = ((initialConfig?.mode as CompMode) || 'balanced') as CompMode;
  const initTarget = Number(initialConfig?.targetKB) || 200;

  const [file, setFile] = useState<File | null>(null);
  const [rawBytes, setRawBytes] = useState<Uint8Array | null>(null);
  const [mode, setMode] = useState<CompMode>(initMode);
  const [targetKB, setTargetKB] = useState<number>(initTarget);
  const [stripMetadata, setStripMetadata] = useState<boolean>(initialConfig?.stripMetadata !== false);
  const [linearize, setLinearize] = useState<boolean>(initialConfig?.linearize !== false);
  const [allowRasterFallback, setAllowRasterFallback] = useState(false);

  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number } | null>(null);
  const [result, setResult] = useState<{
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
  } | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfCompressManifest), []);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) acceptFile(early[0]);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.[0]) acceptFile(res.files[0]);
      });
    }
  }, []);

  const acceptFile = async (f: File, password?: string) => {
    setError(null);
    setResult(null);
    const bytes = new Uint8Array(await f.arrayBuffer());
    setFile(f);
    setRawBytes(bytes);
    await runCompress(f, bytes, { mode, targetKB, stripMetadata, linearize, allowRasterFallback, password });
  };

  const runCompress = async (
    targetFile: File,
    bytes: Uint8Array,
    opts: {
      mode: CompMode;
      targetKB: number;
      stripMetadata: boolean;
      linearize: boolean;
      allowRasterFallback: boolean;
      password?: string;
    }
  ) => {
    setError(null);
    setProgress({ percent: 8, message: 'Initializing QPDF 12.4.4 WASM engine…' });
    try {
      const { loadPdfResilient, compressPdf } = await import('@allmytools/pdf-shared-engine');
      const { normalizedBytes } = await loadPdfResilient(bytes, { password: opts.password, allowQpdfRepair: true });
      if (opts.password) setRawBytes(normalizedBytes);
      setPendingLocked(null);

      const res = await compressPdf(normalizedBytes, {
        mode: opts.mode,
        targetKB: opts.targetKB,
        stripMetadata: opts.stripMetadata,
        linearize: opts.linearize,
        allowRasterFallback: opts.allowRasterFallback,
        onProgress: (percent, message) => setProgress({ percent, message }),
      });
      setResult(res);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('PDF_ENCRYPTED')) return setPendingLocked({ file: targetFile });
      if (msg.includes('WRONG_PASSWORD')) return setPendingLocked({ file: targetFile, error: 'Incorrect password.' });
      setError(msg);
    }
  };

  const isUnderTarget = result && mode === 'target-kb' ? result.finalBytes <= targetKB * 1024 : true;

  const handleReset = () => {
    setFile(null);
    setRawBytes(null);
    setResult(null);
    setLastExport(null);
    setError(null);
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          file
            ? `${file.name} · Original: ${formatBytes(file.size)}`
            : 'Lossless QPDF · Balanced 150 DPI · Exact Target-KB binary search'
        }
        telemetryLabel={progress ? 'Local · Compressing' : mode === 'target-kb' ? `Local · Target <= ${targetKB} KB` : 'Local · QPDF Ready'}
        telemetryTone={progress ? 'compute' : 'ready'}
        onReset={file ? handleReset : undefined}
      />

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a PDF to compress, or paste (Ctrl+V)"
          subtitle="Strips metadata bloat, linearizes for Fast Web View, and optimizes embedded images to exact KB caps."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => acceptFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => acceptFile(f[0])} label="Drop a PDF to compress locally" />
          {lastExport && <ExportNotice fileName={lastExport.fileName} sizeBytes={lastExport.sizeBytes} />}
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Delta Summary Card */}
          <div class="space-y-4 lg:col-span-8">
            <div class="rounded-xl border border-line bg-surface p-6">
              <div class="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">Size Comparison</p>
                  <div class="mt-2 flex flex-wrap items-baseline gap-3">
                    <span class="font-mono text-lg font-medium text-ink-muted line-through tabular-nums">{formatBytes(rawBytes?.byteLength || file.size)}</span>
                    <span class="text-ink-muted">→</span>
                    <span data-testid="compressed-size" class={`font-mono text-3xl font-bold tabular-nums ${isUnderTarget ? 'text-verified-text' : 'text-warn-text'}`}>
                      {result ? formatBytes(result.finalBytes) : '…'}
                    </span>
                    {result && (
                      <span class="rounded-md border border-verified/25 bg-verified-soft px-2 py-0.5 font-mono text-xs font-semibold text-verified-text tabular-nums">
                        -{result.ratioPct}% saved
                      </span>
                    )}
                  </div>
                </div>

                {result && (
                  <button
                    type="button"
                    data-testid="compress-download-btn"
                    onClick={() => {
                      const outName = `${stripExt(file.name)}-compressed.pdf`;
                      triggerBlobDownload(result.bytes, outName, 'application/pdf');
                      setLastExport({ fileName: outName, sizeBytes: result.bytes.byteLength });
                    }}
                    class="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg bg-action px-5 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover"
                  >
                    <IconDownload size={16} />
                    Download PDF
                  </button>
                )}
              </div>

              {result && (
                <div class="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-xs sm:grid-cols-4">
                  <div>
                    <p class="text-ink-muted">Mode</p>
                    <p class="mt-0.5 font-semibold text-ink">
                      {result.modeUsed === 'target-kb' ? 'Target-KB' : result.modeUsed === 'raster-fallback' ? 'Raster Fallback' : result.modeUsed === 'balanced' ? 'Balanced' : 'Lossless'}
                    </p>
                  </div>
                  <div>
                    <p class="text-ink-muted">Images Tuned</p>
                    <p class="mt-0.5 font-mono font-semibold text-ink tabular-nums">{result.imagesReencoded}</p>
                  </div>
                  <div>
                    <p class="text-ink-muted">Passes</p>
                    <p class="mt-0.5 font-mono font-semibold text-ink tabular-nums">{result.iterations}</p>
                  </div>
                  <div>
                    <p class="text-ink-muted">Fast Web View</p>
                    <p class="mt-0.5 font-semibold text-verified-text">{result.linearized ? 'Linearized' : 'Standard'}</p>
                  </div>
                </div>
              )}

              {result?.vectorFloorExceeded && (
                <div class="mt-4 rounded-lg border border-warn/30 bg-warn-soft p-4 text-xs text-warn-text">
                  <p class="font-semibold">Vector floor detected ({formatBytes(result.vectorFloorBytes || result.finalBytes)})</p>
                  <p class="mt-1">
                    Pure selectable text and embedded fonts exceed {targetKB} KB without flattening. Save at this lossless floor, or enable <strong>Flatten to Raster Pages</strong> to force under {targetKB} KB.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAllowRasterFallback(true);
                      if (rawBytes) runCompress(file, rawBytes, { mode, targetKB, stripMetadata, linearize, allowRasterFallback: true });
                    }}
                    class="mt-2.5 min-h-[34px] cursor-pointer rounded-lg bg-action px-3 py-1.5 font-semibold text-action-ink hover:bg-action-hover"
                  >
                    Flatten to Raster & Retry &lt;= {targetKB} KB
                  </button>
                </div>
              )}
            </div>

            {result && (
              <ChainBar
                sourceTool="pdf-compress"
                targetSlugs={pdfCompressManifest.chainTargets}
                getFiles={() => [new File([result.bytes as BlobPart], `${stripExt(file.name)}-compressed.pdf`, { type: 'application/pdf' })]}
              />
            )}
          </div>

          {/* Right Controls Drawer */}
          <aside class="h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:col-span-4">
            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Compression Mode</p>
              <div class="space-y-1.5 text-xs">
                {[
                  { id: 'lossless', title: 'Lossless QPDF', sub: 'Object streams + Fast Web View' },
                  { id: 'balanced', title: 'Balanced (150 DPI)', sub: 'High clarity, ~45–75% smaller' },
                  { id: 'target-kb', title: 'Target KB (Exact)', sub: '5-pass binary search for portals' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMode(opt.id as CompMode)}
                    class={`w-full cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors duration-100 ${
                      mode === opt.id
                        ? 'border-accent bg-accent-soft'
                        : 'border-line hover:border-line-strong'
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
              disabled={Boolean(progress) || !rawBytes}
              onClick={() => rawBytes && runCompress(file, rawBytes, { mode, targetKB, stripMetadata, linearize, allowRasterFallback })}
              class="min-h-[40px] w-full cursor-pointer rounded-lg border border-accent bg-accent-soft px-4 py-2 text-sm font-semibold text-accent-text transition-colors duration-100 hover:bg-accent hover:text-accent-ink disabled:opacity-50"
            >
              Re-run Compression
            </button>

            <CollapsibleSection title="Privacy & Structure">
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
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => acceptFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
