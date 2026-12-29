import { useEffect, useMemo, useState } from 'preact/hooks';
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
import type { PdfDiagnosticReport, PdfMetadataFields } from '@allmytools/pdf-shared-engine';
const pdfRepairManifest = getToolLiteById('pdf-repair')!;

export interface PdfRepairStudioProps {
  initialConfig?: Record<string, unknown>;
}

type RepairTab = 'repair' | 'flatten' | 'metadata';

export default function PdfRepairStudio({ initialConfig }: PdfRepairStudioProps) {
  const initTab = ((initialConfig?.mode as RepairTab) || 'repair') as RepairTab;

  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [report, setReport] = useState<PdfDiagnosticReport | null>(null);
  const [activeTab, setActiveTab] = useState<RepairTab>(initTab);

  // Repair options
  const [linearize, setLinearize] = useState(true);
  const [stripMetaOnRepair, setStripMetaOnRepair] = useState(false);

  // Flatten options
  const [flattenKind, setFlattenKind] = useState<'forms' | 'raster'>('forms');
  const [flattenDpi, setFlattenDpi] = useState<150 | 200 | 300>(200);

  // Metadata editor fields
  const [meta, setMeta] = useState<Omit<PdfMetadataFields, 'hasXmp'>>({
    title: '',
    author: '',
    subject: '',
    keywords: '',
    creator: '',
    producer: '',
  });

  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number; detail: string } | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);

  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfRepairManifest), []);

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
    setOutputBytes(null);
    setLastExport(null);
    setProgress({ percent: 25, message: `Inspecting & diagnosing ${f.name} locally…` });
    try {
      const { loadPdfResilient, inspectPdfDocument } = await import('@allmytools/pdf-shared-engine');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      const diag = await inspectPdfDocument(normalizedBytes);

      setFile(f);
      setBytes(normalizedBytes);
      setReport(diag);
      setMeta({
        title: diag.metadata.title,
        author: diag.metadata.author,
        subject: diag.metadata.subject,
        keywords: diag.metadata.keywords,
        creator: diag.metadata.creator,
        producer: diag.metadata.producer,
      });
      setPendingLocked(null);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('PDF_ENCRYPTED')) return setPendingLocked({ file: f });
      if (msg.includes('WRONG_PASSWORD')) return setPendingLocked({ file: f, error: 'Incorrect password.' });
      setError(msg);
    }
  };

  const handleRunRepair = async () => {
    if (!bytes || !file) return;
    setError(null);
    setProgress({ percent: 30, message: 'Rebuilding XRef tables & streams via QPDF 12.4.4 WASM…' });
    try {
      const { PDFDocument, scrubPdfMetadata, qpdfOptimizeAndLinearize, qpdfRepair } = await import('@allmytools/pdf-shared-engine');
      let working = await qpdfRepair(bytes);
      if (stripMetaOnRepair) {
        const doc = await PDFDocument.load(working, { updateMetadata: false });
        scrubPdfMetadata(doc);
        working = new Uint8Array(await doc.save({ useObjectStreams: true }));
      }
      const repaired = await qpdfOptimizeAndLinearize(working, { linearize });
      const outName = `${stripExt(file.name)}-repaired.pdf`;
      setOutputBytes(repaired);
      setLastExport({
        fileName: outName,
        sizeBytes: repaired.byteLength,
        detail: linearize ? 'XRef rebuilt · Linearized' : 'XRef rebuilt',
      });
      setProgress(null);
      triggerBlobDownload(repaired, outName, 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Repair failed.');
    }
  };

  const handleRunFlatten = async () => {
    if (!bytes || !file) return;
    setError(null);
    setProgress({ percent: 25, message: flattenKind === 'forms' ? 'Flattening AcroForm fields…' : `Flattening all pages at ${flattenDpi} DPI…` });
    try {
      let flattened: Uint8Array;
      if (flattenKind === 'forms') {
        const { PDFDocument } = await import('@allmytools/pdf-shared-engine');
        const doc = await PDFDocument.load(bytes, { updateMetadata: false });
        try {
          doc.getForm().flatten();
        } catch {
          // Document has no AcroForm; still save cleanly
        }
        flattened = new Uint8Array(await doc.save({ useObjectStreams: true }));
      } else {
        const { flattenPdfToRaster } = await import('@allmytools/pdf-shared-engine');
        flattened = await flattenPdfToRaster(bytes, flattenDpi, 0.9, {
          onProgress: (p, m) => setProgress({ percent: p, message: m }),
        });
      }
      const outName = `${stripExt(file.name)}-flattened.pdf`;
      setOutputBytes(flattened);
      setLastExport({
        fileName: outName,
        sizeBytes: flattened.byteLength,
        detail: flattenKind === 'forms' ? 'Forms flattened' : `Print-safe raster (${flattenDpi} DPI)`,
      });
      setProgress(null);
      triggerBlobDownload(flattened, outName, 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Flatten failed.');
    }
  };

  const handleSaveMetadata = async (scrubAll = false) => {
    if (!bytes || !file) return;
    setError(null);
    setProgress({ percent: 35, message: scrubAll ? 'Scrubbing Info & XMP metadata…' : 'Updating PDF metadata fields…' });
    try {
      const { PDFDocument, scrubPdfMetadata, applyPdfMetadata } = await import('@allmytools/pdf-shared-engine');
      const doc = await PDFDocument.load(bytes, { updateMetadata: false });
      scrubPdfMetadata(doc);
      if (!scrubAll) applyPdfMetadata(doc, meta);
      const saved = new Uint8Array(await doc.save({ useObjectStreams: true, updateFieldAppearances: false }));
      const outName = `${stripExt(file.name)}-${scrubAll ? 'scrubbed' : 'metadata'}.pdf`;
      setOutputBytes(saved);
      setLastExport({
        fileName: outName,
        sizeBytes: saved.byteLength,
        detail: scrubAll ? 'All Info & XMP metadata removed' : 'Updated document metadata',
      });
      setProgress(null);
      triggerBlobDownload(saved, outName, 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Metadata update failed.');
    }
  };

  const handleReset = () => {
    setFile(null);
    setBytes(null);
    setReport(null);
    setOutputBytes(null);
    setLastExport(null);
    setError(null);
  };

  return (
    <div class="space-y-4">
      {file && report && (
        <StudioHeader
          meta={`${file.name} · PDF ${report.pdfVersion} · ${report.pageCount}p · ${report.pageSummary} · ${formatBytes(report.fileSizeBytes)}`}
          telemetryLabel={progress ? 'Local · Processing' : 'Local · QPDF Diagnostic Studio'}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={handleReset}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file || !report ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a PDF to repair, inspect, flatten, or edit metadata"
          subtitle="Rebuilds damaged XRef tables via QPDF 12.4.4, inspects internal structure, flattens forms/pages, and edits or scrubs XMP."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF to inspect & repair locally" />
          {lastExport && <ExportNotice fileName={lastExport.fileName} sizeBytes={lastExport.sizeBytes} detail={lastExport.detail} />}

          {/* Diagnostic Spec Grid */}
          <div class="grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface p-4 text-xs sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <p class="text-ink-muted">PDF Spec</p>
              <p class="mt-0.5 font-mono font-bold text-ink">v{report.pdfVersion}</p>
            </div>
            <div>
              <p class="text-ink-muted">Pages & Size</p>
              <p class="mt-0.5 font-mono font-semibold text-ink">{report.pageCount} · {report.pageSummary}</p>
            </div>
            <div>
              <p class="text-ink-muted">Fast Web View</p>
              <p class={`mt-0.5 font-semibold ${report.linearized ? 'text-verified-text' : 'text-ink-2'}`}>{report.linearized ? 'Linearized' : 'Standard'}</p>
            </div>
            <div>
              <p class="text-ink-muted">Embedded Images</p>
              <p class="mt-0.5 font-mono font-semibold text-ink tabular-nums">{report.images.count} ({formatBytes(report.images.totalBytes)})</p>
            </div>
            <div>
              <p class="text-ink-muted">Bookmarks / Annots</p>
              <p class="mt-0.5 font-mono font-semibold text-ink tabular-nums">{report.bookmarksCount} / {report.annotationsCount}</p>
            </div>
            <div>
              <p class="text-ink-muted">Form Fields / XMP</p>
              <p class="mt-0.5 font-mono font-semibold text-ink tabular-nums">{report.formFields.length} / {report.metadata.hasXmp ? 'Present' : 'Clean'}</p>
            </div>
          </div>

          {/* Mode Tabs */}
          <div class="flex flex-wrap gap-1.5 text-xs">
            {(
              [
                { id: 'repair', label: 'Repair Structure (QPDF)' },
                { id: 'flatten', label: 'Flatten Forms & Pages' },
                { id: 'metadata', label: 'Edit / Scrub Metadata' },
              ] as Array<{ id: RepairTab; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                class={`min-h-[36px] cursor-pointer rounded-lg border px-3.5 py-1.5 font-semibold ${activeTab === t.id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface text-ink-2 hover:border-line-strong'}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'repair' && (
            <div class="max-w-2xl space-y-4 rounded-xl border border-line bg-surface p-5">
              <div>
                <h3 class="text-sm font-semibold text-ink">QPDF 12.4.4 Structural Recovery</h3>
                <p class="mt-1 text-xs text-ink-2">
                  Reconstructs damaged cross-reference tables, strips orphaned unreferenced objects, regenerates clean PDF object streams, and optionally linearizes for instant streaming.
                </p>
              </div>
              <div class="space-y-2 text-xs text-ink-2">
                <label class="flex cursor-pointer items-center justify-between">
                  <span>Linearize for Fast Web View</span>
                  <input type="checkbox" checked={linearize} onChange={(e) => setLinearize(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                </label>
                <label class="flex cursor-pointer items-center justify-between">
                  <span>Also Scrub Info + XMP Metadata</span>
                  <input type="checkbox" checked={stripMetaOnRepair} onChange={(e) => setStripMetaOnRepair(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                </label>
              </div>
              <button
                type="button"
                disabled={Boolean(progress)}
                data-testid="repair-download-btn"
                onClick={handleRunRepair}
                class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                Repair & Download PDF
              </button>
            </div>
          )}

          {activeTab === 'flatten' && (
            <div class="max-w-2xl space-y-4 rounded-xl border border-line bg-surface p-5">
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                <button
                  type="button"
                  onClick={() => setFlattenKind('forms')}
                  class={`cursor-pointer rounded-lg border p-3 text-left ${flattenKind === 'forms' ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong'}`}
                >
                  <p class="font-semibold text-ink">Flatten Form Fields (Vector)</p>
                  <p class="mt-0.5 text-[11px] text-ink-muted">Locks interactive AcroForm fields into static non-editable vector text.</p>
                </button>
                <button
                  type="button"
                  onClick={() => setFlattenKind('raster')}
                  class={`cursor-pointer rounded-lg border p-3 text-left ${flattenKind === 'raster' ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong'}`}
                >
                  <p class="font-semibold text-ink">Print-Safe Page Flatten (Raster)</p>
                  <p class="mt-0.5 text-[11px] text-ink-muted">Bakes fonts, layers, comments, and transparencies into clean page images.</p>
                </button>
              </div>

              {flattenKind === 'raster' && (
                <div class="flex items-center justify-between text-xs text-ink-2">
                  <span>Flatten Resolution</span>
                  <div class="flex gap-1.5">
                    {([150, 200, 300] as const).map((d) => (
                      <button key={d} type="button" onClick={() => setFlattenDpi(d)} class={`cursor-pointer rounded border px-2.5 py-1 font-mono font-semibold ${flattenDpi === d ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2'}`}>
                        {d} DPI
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={Boolean(progress)}
                onClick={handleRunFlatten}
                class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                Flatten & Download PDF
              </button>
            </div>
          )}

          {activeTab === 'metadata' && (
            <div class="max-w-2xl space-y-3 rounded-xl border border-line bg-surface p-5 text-xs">
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    { key: 'title', label: 'Title' },
                    { key: 'author', label: 'Author' },
                    { key: 'subject', label: 'Subject' },
                    { key: 'keywords', label: 'Keywords (comma-separated)' },
                    { key: 'creator', label: 'Creator App' },
                    { key: 'producer', label: 'Producer' },
                  ] as const
                ).map((field) => (
                  <label key={field.key} class="space-y-1">
                    <span class="text-[11px] font-medium text-ink-muted">{field.label}</span>
                    <input
                      type="text"
                      value={meta[field.key]}
                      onInput={(e) => setMeta((prev) => ({ ...prev, [field.key]: e.currentTarget.value }))}
                      class="w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </label>
                ))}
              </div>
              <div class="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  disabled={Boolean(progress)}
                  onClick={() => handleSaveMetadata(false)}
                  class="flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2 text-xs font-semibold text-action-ink hover:bg-action-hover disabled:opacity-50"
                >
                  <IconDownload size={15} />
                  Save Updated Metadata
                </button>
                <button
                  type="button"
                  disabled={Boolean(progress)}
                  onClick={() => handleSaveMetadata(true)}
                  class="min-h-[40px] cursor-pointer rounded-lg border border-danger/30 bg-danger-soft px-4 py-2 text-xs font-semibold text-danger-text hover:border-danger disabled:opacity-50"
                >
                  Scrub All Info & XMP
                </button>
              </div>
            </div>
          )}

          {outputBytes && (
            <ChainBar
              sourceTool="pdf-repair"
              targetSlugs={pdfRepairManifest.chainTargets}
              getFiles={() => [new File([outputBytes as BlobPart], lastExport?.fileName || `${stripExt(file.name)}-repaired.pdf`, { type: 'application/pdf' })]}
            />
          )}
        </div>
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
