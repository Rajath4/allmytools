import { useEffect, useState } from 'preact/hooks';
import {
  formatBytes,
  getAdaptiveMaxFileSizeMB,
  getToolLiteById,
} from '@allmytools/core-shell/client';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  AlertBanner,
  ChainBar,
  Dropzone,
  ExportNotice,
  StudioHeader,
  WindowDropOverlay,
  getEarlyDroppedFiles,
  stripExt,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import type { BatesCorner, NupLayout, SheetSizeId } from './engine';

const toolLite = getToolLiteById('pdf-impose-nup')!;

export interface PdfImposeNupStudioProps {
  initialConfig?: Record<string, unknown>;
}

type ImposeMode = 'nup' | 'booklet' | 'bates';

export default function PdfImposeNupStudio({ initialConfig }: PdfImposeNupStudioProps) {
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);

  const [mode, setMode] = useState<ImposeMode>(
    initialConfig?.mode === 'booklet' ? 'booklet' : initialConfig?.mode === 'bates' ? 'bates' : 'nup'
  );
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pagesPerSheet, setPagesPerSheet] = useState<NupLayout>(
    (initialConfig?.pagesPerSheet as NupLayout) || 2
  );
  const [sheetSize, setSheetSize] = useState<SheetSizeId>('A4');
  const [drawBorders, setDrawBorders] = useState(true);

  // Bates controls
  const [batesPrefix, setBatesPrefix] = useState('EXHIBIT-');
  const [batesStart, setBatesStart] = useState(1);
  const [batesDigits, setBatesDigits] = useState(4);
  const [batesCorner, setBatesCorner] = useState<BatesCorner>('bottom-right');

  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [lastOut, setLastOut] = useState<{ bytes: Uint8Array; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const loadFile = async (f: File) => {
    setError(null);
    setSummary(null);
    setExportNotice(null);
    setLastOut(null);
    setFile(f);
    setPdfBytes(new Uint8Array(await f.arrayBuffer()));
  };

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length) {
      void loadFile(early[0]);
      return;
    }
    readAndPurgeHandoff().then((h) => {
      if (h?.files.length) void loadFile(h.files[0]);
    });
  }, []);

  const runProduction = async () => {
    if (!file || !pdfBytes || busy) return;
    setBusy(true);
    setError(null);
    setExportNotice(null);
    try {
      const eng = await import('./engine');
      let outBytes: Uint8Array;
      let suffix: string;

      if (mode === 'nup') {
        const res = await eng.imposePdfNup(pdfBytes, { pagesPerSheet, sheetSize, drawBorders });
        outBytes = res.bytes;
        suffix = `${pagesPerSheet}up`;
        setSummary(`${res.inputPages} pages imposed onto ${res.outputSheets} ${sheetSize} sheet${res.outputSheets > 1 ? 's' : ''} (${pagesPerSheet}-Up vector).`);
      } else if (mode === 'booklet') {
        const res = await eng.imposePdfBooklet(pdfBytes, { sheetSize, drawFoldLine: drawBorders });
        outBytes = res.bytes;
        suffix = 'booklet';
        setSummary(`${res.inputPages} pages ordered into ${res.outputSheets} duplex saddle-stitch spread${res.outputSheets > 1 ? 's' : ''}.`);
      } else {
        const res = await eng.applyBatesNumbering(pdfBytes, {
          prefix: batesPrefix,
          startNumber: batesStart,
          digits: batesDigits,
          corner: batesCorner,
        });
        outBytes = res.bytes;
        suffix = 'bates';
        setSummary(`Stamped ${res.pageCount} pages: ${res.firstLabel} → ${res.lastLabel}.`);
      }

      const name = `${stripExt(file.name)}-${suffix}.pdf`;
      setLastOut({ bytes: outBytes, name });
      triggerBlobDownload(new Blob([outBytes as BlobPart], { type: 'application/pdf' }), name);
      setExportNotice({ name, bytes: outBytes.byteLength });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF imposition failed.');
    } finally {
      setBusy(false);
    }
  };

  if (!file || !pdfBytes) {
    return (
      <div class="space-y-3">
        {error && <AlertBanner tone="error">{error}</AlertBanner>}
        <Dropzone
          accept="application/pdf,.pdf"
          multiple={false}
          maxFileSizeMB={maxFileMB}
          maxBatchCount={1}
          title="Drop a PDF for N-Up sheets, saddle-stitch booklets, or Legal Bates numbering"
          subtitle="Pure vector imposition (2/4/6/9 pages per sheet), duplex center-fold booklet ordering & sequential EXHIBIT-0001 Bates stamps."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Document"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => f[0] && void loadFile(f[0])}
          onError={setError}
          testId="pdf-impose-dropzone"
        />
      </div>
    );
  }

  const previewBates = `${batesPrefix}${String(batesStart).padStart(batesDigits, '0')}`;

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => f[0] && void loadFile(f[0])} label="Drop a PDF to impose locally" />

      <StudioHeader
        meta={`${file.name} · ${formatBytes(file.size)} · Pure Vector PDF Production`}
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={
          busy
            ? 'Building PDF…'
            : mode === 'nup'
              ? `Local · ${pagesPerSheet}-Up (${sheetSize})`
              : mode === 'booklet'
                ? `Local · Booklet (${sheetSize})`
                : `Local · Bates (${previewBates})`
        }
        onReset={() => {
          setFile(null);
          setPdfBytes(null);
          setSummary(null);
          setLastOut(null);
          setExportNotice(null);
          setError(null);
        }}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {summary && <AlertBanner tone="info">{summary}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="rounded-xl border border-line bg-surface p-5 text-xs">
        <div class="mb-5 grid grid-cols-3 gap-1.5 rounded-lg border border-line bg-surface-subtle p-1">
          {(
            [
              ['nup', 'N-Up Sheet Grid'],
              ['booklet', 'Booklet Fold (Duplex)'],
              ['bates', 'Legal Bates Numbering'],
            ] as Array<[ImposeMode, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              class={`min-h-10 cursor-pointer rounded-md px-3 py-1.5 font-semibold transition-colors ${
                mode === id ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'nup' && (
          <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <p class="mb-1.5 font-semibold text-ink">Pages Per Sheet</p>
              <div class="grid grid-cols-4 gap-1.5">
                {([2, 4, 6, 9] as NupLayout[]).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPagesPerSheet(n)}
                    class={`min-h-10 cursor-pointer rounded-lg border font-mono font-bold ${
                      pagesPerSheet === n ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    {n}-Up
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p class="mb-1.5 font-semibold text-ink">Paper Size</p>
              <div class="grid grid-cols-2 gap-1.5">
                {(['A4', 'Letter'] as SheetSizeId[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSheetSize(s)}
                    class={`min-h-10 cursor-pointer rounded-lg border font-semibold ${
                      sheetSize === s ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div class="flex items-end">
              <label class="flex min-h-10 cursor-pointer items-center gap-2 text-ink-2">
                <input type="checkbox" checked={drawBorders} onChange={(e) => setDrawBorders((e.currentTarget as HTMLInputElement).checked)} class="h-4 w-4 accent-accent" />
                Draw hairline trim frames around each page
              </label>
            </div>
          </div>
        )}

        {mode === 'booklet' && (
          <div class="space-y-3">
            <p class="text-ink-2">
              Automatically pads page count to a multiple of 4 and pairs spreads in true saddle-stitch duplex order (<code>[N, 1]</code>, <code>[2, N-1]</code>…) so printing double-sided (short-edge flip) and folding in half creates a ready-to-staple booklet.
            </p>
            <div class="flex flex-wrap items-center gap-4">
              <div class="inline-flex gap-1.5">
                {(['A4', 'Letter'] as SheetSizeId[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSheetSize(s)}
                    class={`min-h-9 cursor-pointer rounded-lg border px-4 font-semibold ${
                      sheetSize === s ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    {s} Landscape
                  </button>
                ))}
              </div>
              <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                <input type="checkbox" checked={drawBorders} onChange={(e) => setDrawBorders((e.currentTarget as HTMLInputElement).checked)} class="h-4 w-4 accent-accent" />
                Include dashed center fold guide
              </label>
            </div>
          </div>
        )}

        {mode === 'bates' && (
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label for="bates-prefix" class="mb-1 block font-semibold text-ink">Bates Prefix</label>
              <input
                id="bates-prefix"
                type="text"
                value={batesPrefix}
                onInput={(e) => setBatesPrefix((e.currentTarget as HTMLInputElement).value)}
                class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-xs text-ink"
              />
            </div>
            <div>
              <label for="bates-start" class="mb-1 block font-semibold text-ink">Start Number</label>
              <input
                id="bates-start"
                type="number"
                min={0}
                value={batesStart}
                onInput={(e) => setBatesStart(Math.max(0, Number((e.currentTarget as HTMLInputElement).value) || 0))}
                class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-xs text-ink"
              />
            </div>
            <div>
              <label for="bates-digits" class="mb-1 block font-semibold text-ink">Zero-Pad Digits</label>
              <input
                id="bates-digits"
                type="number"
                min={2}
                max={8}
                value={batesDigits}
                onInput={(e) => setBatesDigits(Math.max(2, Math.min(8, Number((e.currentTarget as HTMLInputElement).value) || 4)))}
                class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-xs text-ink"
              />
            </div>
            <div>
              <label for="bates-corner" class="mb-1 block font-semibold text-ink">Stamp Position</label>
              <select
                id="bates-corner"
                value={batesCorner}
                onChange={(e) => setBatesCorner((e.currentTarget as HTMLSelectElement).value as BatesCorner)}
                class="h-10 w-full rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
              >
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="bottom-center">Bottom Center</option>
                <option value="top-right">Top Right</option>
                <option value="top-left">Top Left</option>
              </select>
            </div>
          </div>
        )}

        <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <span class="font-mono text-[11px] text-ink-muted">
            {mode === 'bates' ? `Preview Stamp: ${previewBates}` : `Vector output · 0 raster quality loss`}
          </span>
          <button
            type="button"
            data-testid="pdf-impose-export-btn"
            disabled={busy}
            onClick={() => void runProduction()}
            class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-action px-6 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-50"
          >
            <IconDownload size={16} />
            {busy
              ? 'Generating PDF…'
              : mode === 'nup'
                ? `Create ${pagesPerSheet}-Up PDF`
                : mode === 'booklet'
                  ? 'Create Booklet PDF'
                  : `Apply Bates (${previewBates}) & Download`}
          </button>
        </div>
      </div>

      {lastOut && (
        <ChainBar
          sourceTool="pdf-impose-nup"
          targetSlugs={toolLite.chainTargets}
          getFiles={async () => [new File([lastOut.bytes as BlobPart], lastOut.name, { type: 'application/pdf' })]}
        />
      )}
    </div>
  );
}
