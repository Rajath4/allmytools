import { useEffect, useMemo, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  CollapsibleSection,
  TelemetryPill,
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

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-slate-600 dark:text-slate-400">
          {file ? `${file.name} · Original: ${formatBytes(file.size)}` : 'QPDF 12.4.4 lossless · Balanced 150 DPI · Target-KB binary search'}
        </span>
        <TelemetryPill
          label={progress ? 'Compressing locally…' : mode === 'target-kb' ? `Target <= ${targetKB} KB` : 'QPDF 12.4.4 WASM Ready'}
          tone={progress ? 'compute' : 'ready'}
        />
      </div>

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <div role="alert" class="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{error}</div>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          badgeText={mode === 'target-kb' ? `TARGET: <= ${targetKB} KB` : 'VECTOR-SAFE QPDF COMPRESSION'}
          title="Drop a PDF to compress — or paste Ctrl+V"
          subtitle="Strips XMP bloat, linearizes for Fast Web View & binary-searches image quality to hit exact KB caps"
          ctaLabel="Choose PDF Locally"
          sampleLabel="Try Sample Report (1.08 MB)"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => acceptFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Delta Summary Card */}
          <div class="space-y-4 lg:col-span-8">
            <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div class="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p class="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">Size Comparison</p>
                  <div class="mt-2 flex flex-wrap items-baseline gap-3">
                    <span class="text-lg font-medium text-slate-500 line-through tabular-nums">{formatBytes(rawBytes?.byteLength || file.size)}</span>
                    <span class="text-slate-400">→</span>
                    <span data-testid="compressed-size" class={`text-3xl font-bold tabular-nums ${isUnderTarget ? 'text-teal-700 dark:text-teal-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      {result ? formatBytes(result.finalBytes) : '…'}
                    </span>
                    {result && (
                      <span class="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 tabular-nums dark:bg-teal-950/60 dark:text-teal-300">
                        -{result.ratioPct}% saved
                      </span>
                    )}
                  </div>
                </div>

                {result && (
                  <button
                    type="button"
                    data-testid="compress-download-btn"
                    onClick={() => triggerBlobDownload(result.bytes, `${stripExt(file.name)}-compressed.pdf`, 'application/pdf')}
                    class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
                  >
                    <IconDownload size={16} />
                    Download PDF
                  </button>
                )}
              </div>

              {result && (
                <div class="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4 dark:border-slate-800">
                  <div>
                    <p class="text-slate-500 dark:text-slate-400">Mode</p>
                    <p class="font-semibold text-slate-900 dark:text-slate-100">
                      {result.modeUsed === 'target-kb' ? 'Target-KB' : result.modeUsed === 'raster-fallback' ? 'Raster Fallback' : result.modeUsed === 'balanced' ? 'Balanced' : 'Lossless'}
                    </p>
                  </div>
                  <div>
                    <p class="text-slate-500 dark:text-slate-400">Images tuned</p>
                    <p class="font-semibold text-slate-900 tabular-nums dark:text-slate-100">{result.imagesReencoded}</p>
                  </div>
                  <div>
                    <p class="text-slate-500 dark:text-slate-400">Passes</p>
                    <p class="font-semibold text-slate-900 tabular-nums dark:text-slate-100">{result.iterations}</p>
                  </div>
                  <div>
                    <p class="text-slate-500 dark:text-slate-400">Fast Web View</p>
                    <p class="font-semibold text-teal-700 dark:text-teal-400">{result.linearized ? 'Linearized' : 'Standard'}</p>
                  </div>
                </div>
              )}

              {result?.vectorFloorExceeded && (
                <div class="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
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
                    class="mt-2.5 cursor-pointer rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700"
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
          <aside class="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p class="mb-2 text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300">Compression Tier</p>
              <div class="space-y-1.5 text-xs">
                {[
                  { id: 'lossless', title: 'Lossless QPDF', sub: 'Object streams + Fast Web View' },
                  { id: 'balanced', title: 'Balanced (150 DPI)', sub: 'Great clarity, ~45–75% smaller' },
                  { id: 'target-kb', title: 'Target KB (Exact)', sub: '5-pass binary search for portals' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMode(opt.id as CompMode)}
                    class={`w-full cursor-pointer rounded-lg border px-3 py-2 text-left ${
                      mode === opt.id
                        ? 'border-teal-600 bg-teal-50/70 dark:border-teal-400 dark:bg-teal-950/40'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <p class="font-semibold text-slate-900 dark:text-slate-100">{opt.title}</p>
                    <p class="text-[11px] text-slate-500 dark:text-slate-400">{opt.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            {mode === 'target-kb' && (
              <div class="space-y-2">
                <label class="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <span>Target max size (KB)</span>
                  <input
                    type="number"
                    min={20}
                    max={50000}
                    value={targetKB}
                    onInput={(e) => setTargetKB(Number(e.currentTarget.value))}
                    class="w-24 rounded-lg border border-slate-300 bg-transparent px-2 py-1 text-right font-semibold tabular-nums dark:border-slate-700"
                  />
                </label>
                <div class="flex flex-wrap gap-1.5">
                  {[50, 100, 200, 500, 1024].map((kb) => (
                    <button
                      key={kb}
                      type="button"
                      onClick={() => setTargetKB(kb)}
                      class={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-semibold tabular-nums ${
                        targetKB === kb
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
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
              class="w-full cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500"
            >
              Re-run Compression
            </button>

            <CollapsibleSection title="Privacy & Structure">
              <label class="flex cursor-pointer items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                <span>Strip Info + XMP Metadata</span>
                <input type="checkbox" checked={stripMetadata} onChange={(e) => setStripMetadata(e.currentTarget.checked)} class="h-4 w-4 accent-teal-600" />
              </label>
              <label class="flex cursor-pointer items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                <span>Linearize (Fast Web View)</span>
                <input type="checkbox" checked={linearize} onChange={(e) => setLinearize(e.currentTarget.checked)} class="h-4 w-4 accent-teal-600" />
              </label>
              <label class="flex cursor-pointer items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                <span>Allow Raster Fallback</span>
                <input type="checkbox" checked={allowRasterFallback} onChange={(e) => setAllowRasterFallback(e.currentTarget.checked)} class="h-4 w-4 accent-teal-600" />
              </label>
            </CollapsibleSection>

            <button type="button" onClick={() => { setFile(null); setRawBytes(null); setResult(null); }} class="w-full cursor-pointer text-xs text-slate-500 hover:underline">
              Choose a different PDF
            </button>
          </aside>
        </div>
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => acceptFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
