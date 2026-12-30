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
  CollapsibleSection,
  triggerBlobDownload,
  stripExt,
  getEarlyDroppedFiles,
  IconDownload,
  IconCopy,
  IconCheck,
  IconEye,
} from '@allmytools/ui-primitives';
import type { OcrDocumentAnalysis, OcrPageResult } from './ocr-engine';

const manifest = getToolLiteById('ocr-pdf')!;

const LANGUAGES = [
  { code: 'eng', label: 'English' },
  { code: 'spa', label: 'Spanish (Español)' },
  { code: 'deu', label: 'German (Deutsch)' },
  { code: 'fra', label: 'French (Français)' },
  { code: 'por', label: 'Portuguese (Português)' },
  { code: 'hin', label: 'Hindi (हिन्दी)' },
  { code: 'jpn', label: 'Japanese (日本語)' },
];

type ViewTab = 'split' | 'text' | 'pages';

export default function OcrPdfStudio({ initialConfig }: { initialConfig?: Record<string, unknown> }) {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [analysis, setAnalysis] = useState<OcrDocumentAnalysis | null>(null);
  const [activePage, setActivePage] = useState(1);
  const [pageUrl, setPageUrl] = useState<string | null>(null);

  const [lang, setLang] = useState((initialConfig?.lang as string) || 'eng');
  const [secondaryLang, setSecondaryLang] = useState('');
  const [forceOcr, setForceOcr] = useState(Boolean(initialConfig?.forceOcr));
  const [enhanceScan, setEnhanceScan] = useState(true);
  const [dpi, setDpi] = useState(Number(initialConfig?.dpi) || 220);
  const [minConfidence, setMinConfidence] = useState(30);
  const [pageRange, setPageRange] = useState('');

  const [viewTab, setViewTab] = useState<ViewTab>('split');
  const [showOverlay, setShowOverlay] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [text, setText] = useState('');
  const [pageResults, setPageResults] = useState<OcrPageResult[]>([]);
  const [summary, setSummary] = useState<{ totalWords: number; avgConfidence: number } | null>(null);
  const [copied, setCopied] = useState(false);

  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number; detail?: string } | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);
  const [output, setOutput] = useState<Uint8Array | null>(null);

  const poolRef = useRef<{ renderThumbnail: (p: number, w?: number) => Promise<string>; dispose: () => void } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(manifest), []);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early[0]) loadFile(early[0]);
    const id = new URLSearchParams(location.search).get('handoff');
    if (id) readAndPurgeHandoff(id).then((r) => { if (r?.files?.[0]) loadFile(r.files[0]); });
    return () => {
      abortRef.current?.abort();
      poolRef.current?.dispose();
    };
  }, []);

  const renderPage = async (p: number) => {
    if (!poolRef.current) return;
    const url = await poolRef.current.renderThumbnail(p, 760);
    setPageUrl(url);
  };

  const loadFile = async (f: File, password?: string) => {
    abortRef.current?.abort();
    poolRef.current?.dispose();
    poolRef.current = null;
    setError(null);
    setOutput(null);
    setText('');
    setPageResults([]);
    setSummary(null);
    setLastExport(null);
    setAnalysis(null);
    setPageUrl(null);
    setProgress({ percent: 15, message: `Inspecting ${f.name} locally…` });
    try {
      const [{ loadPdfResilient }, { PdfThumbnailPool }, { analyzePdfForOcr }] = await Promise.all([
        import('@allmytools/pdf-shared-engine'),
        import('@allmytools/pdf-shared-engine/thumbnails'),
        import('./ocr-engine'),
      ]);
      const raw = new Uint8Array(await f.arrayBuffer());
      const { normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      const pool = new PdfThumbnailPool();
      poolRef.current = pool;
      await pool.load(normalizedBytes);
      const [firstUrl, docAnalysis] = await Promise.all([
        pool.renderThumbnail(1, 760),
        analyzePdfForOcr(normalizedBytes),
      ]);
      setFile(f);
      setBytes(normalizedBytes);
      setAnalysis(docAnalysis);
      setActivePage(1);
      setPageUrl(firstUrl);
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

  const handleReset = () => {
    abortRef.current?.abort();
    poolRef.current?.dispose();
    poolRef.current = null;
    setFile(null);
    setBytes(null);
    setAnalysis(null);
    setPageUrl(null);
    setOutput(null);
    setText('');
    setPageResults([]);
    setSummary(null);
    setLastExport(null);
    setError(null);
    setProgress(null);
  };

  const runOcr = async () => {
    if (!bytes || !file) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setError(null);
    setProgress({ percent: 8, message: 'Preparing local OCR engine…' });
    try {
      const { ocrPdfToSearchable } = await import('./ocr-engine');
      const result = await ocrPdfToSearchable(bytes, {
        lang,
        secondaryLang: secondaryLang || undefined,
        forceOcr,
        enhanceScan,
        dpi,
        minConfidence,
        pageRange: pageRange.trim() || undefined,
        signal: ctrl.signal,
        onProgress: (percent, message) => setProgress({ percent, message }),
      });
      setText(result.plainText);
      setPageResults(result.pages);
      setSummary({ totalWords: result.totalWords, avgConfidence: result.avgConfidence });
      setOutput(result.pdf);
      const name = `${stripExt(file.name)}-ocr.pdf`;
      const ocrCount = result.pages.filter((p) => p.source === 'ocr').length;
      const detail =
        ocrCount > 0
          ? `${ocrCount} page(s) recognized · ${result.totalWords} words · ${result.avgConfidence}% avg confidence`
          : 'All pages retained native selectable text';
      setLastExport({ fileName: name, sizeBytes: result.pdf.byteLength, detail });
      triggerBlobDownload(result.pdf, name, 'application/pdf');
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : 'OCR failed.';
      if (!msg.toLowerCase().includes('cancel')) setError(msg);
    } finally {
      abortRef.current = null;
    }
  };

  const handleCopyText = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Clipboard copy failed in this browser context.');
    }
  };

  const handleDownloadTxt = () => {
    if (!text || !file) return;
    const outBytes = new TextEncoder().encode(text);
    const outName = `${stripExt(file.name)}-ocr.txt`;
    triggerBlobDownload(outBytes, outName, 'text/plain;charset=utf-8');
  };

  const activePageResult = pageResults.find((p) => p.pageNumber === activePage) || null;
  const pageCount = analysis?.pageCount || 1;
  const searchLower = searchTerm.trim().toLowerCase();
  const matchCount = useMemo(() => {
    if (!searchLower || !text) return 0;
    const re = new RegExp(searchLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    return (text.match(re) || []).length;
  }, [searchLower, text]);

  const langBadge = secondaryLang ? `${lang.toUpperCase()} + ${secondaryLang.toUpperCase()}` : lang.toUpperCase();

  return (
    <div class="space-y-4">
      {file && (
        <StudioHeader
          meta={`${file.name} · ${pageCount} page(s)${analysis ? ` · ${analysis.scannedPages.length} scanned / ${analysis.nativePages.length} native` : ''} · ${formatBytes(file.size)}`}
          telemetryLabel={progress ? `Local · OCR ${langBadge}` : `Local · OCR Ready (${langBadge})`}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={handleReset}
        />
      )}

      {progress && (
        <ProgressBanner
          percent={progress.percent}
          message={progress.message}
          onCancel={() => {
            abortRef.current?.abort();
            setProgress(null);
          }}
        />
      )}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a scanned PDF to make it searchable, or paste (Ctrl+V)"
          subtitle="Word-aligned invisible text layer, dual-language packs, visual word overlay, and zero uploads."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Scan"
          sampleUrl="/samples/sample-scanned.pdf"
          sampleName="sample-scanned.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF to OCR locally" />
          {lastExport && (
            <ExportNotice
              fileName={lastExport.fileName}
              sizeBytes={lastExport.sizeBytes}
              detail={lastExport.detail}
            />
          )}

          {analysis && analysis.scannedPages.length === 0 && !forceOcr && (
            <AlertBanner tone="info">
              All {analysis.pageCount} page(s) already contain native selectable text. Enable <strong>Force OCR on text pages</strong> in Pro options if you want to re-recognize scanned overlays.
            </AlertBanner>
          )}

          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Primary Workspace */}
            <div class="space-y-3 lg:col-span-8">
              {/* Toolbar: View Switch + Page Nav + Text Actions */}
              <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2">
                <div class="flex flex-wrap items-center gap-1 text-xs">
                  {(
                    [
                      { id: 'split', label: 'Preview + Text' },
                      { id: 'text', label: 'Extracted Text' },
                      { id: 'pages', label: `Pages (${pageCount})` },
                    ] as Array<{ id: ViewTab; label: string }>
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setViewTab(t.id)}
                      class={`min-h-[34px] cursor-pointer rounded-lg border px-2.5 py-1 font-semibold transition-colors ${
                        viewTab === t.id
                          ? 'border-accent bg-accent-soft text-accent-text'
                          : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div class="flex flex-wrap items-center gap-1.5 text-xs">
                  {activePageResult?.words.length ? (
                    <button
                      type="button"
                      onClick={() => setShowOverlay((s) => !s)}
                      class={`inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 font-medium ${
                        showOverlay
                          ? 'border-verified/40 bg-verified-soft text-verified-text'
                          : 'border-line bg-surface-subtle text-ink-2'
                      }`}
                    >
                      <IconEye size={13} />
                      Word Boxes ({activePageResult.words.length})
                    </button>
                  ) : null}
                  {text && (
                    <>
                      <button
                        type="button"
                        onClick={handleCopyText}
                        class="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface-subtle px-2.5 py-1 font-medium text-ink-2 hover:border-ink/40 hover:text-ink"
                      >
                        {copied ? <IconCheck size={13} /> : <IconCopy size={13} />}
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadTxt}
                        class="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface-subtle px-2.5 py-1 font-medium text-ink-2 hover:border-ink/40 hover:text-ink"
                      >
                        <IconDownload size={13} />
                        .TXT
                      </button>
                    </>
                  )}
                </div>
              </div>

              {viewTab === 'pages' ? (
                <div class="overflow-x-auto rounded-xl border border-line bg-surface">
                  <table class="w-full text-left text-xs">
                    <thead class="bg-surface-subtle text-ink-muted">
                      <tr>
                        <th class="px-3.5 py-2.5 font-semibold">Page</th>
                        <th class="px-3.5 py-2.5 font-semibold">Status</th>
                        <th class="px-3.5 py-2.5 font-semibold">Words</th>
                        <th class="px-3.5 py-2.5 font-semibold">Confidence</th>
                        <th class="px-3.5 py-2.5 font-semibold">Preview</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-line">
                      {Array.from({ length: pageCount }, (_, i) => i + 1).map((pNum) => {
                        const res = pageResults.find((r) => r.pageNumber === pNum);
                        const isScanned = analysis?.scannedPages.includes(pNum);
                        return (
                          <tr key={pNum} class="text-ink-2 hover:bg-surface-subtle/60">
                            <td class="px-3.5 py-2.5 font-mono font-semibold text-ink tabular-nums">Page {pNum}</td>
                            <td class="px-3.5 py-2.5">
                              {res ? (
                                <span
                                  class={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                                    res.source === 'ocr'
                                      ? 'bg-verified-soft text-verified-text'
                                      : 'bg-surface-subtle text-ink-muted'
                                  }`}
                                >
                                  {res.source}
                                </span>
                              ) : (
                                <span
                                  class={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                    isScanned
                                      ? 'bg-accent-soft text-accent-text'
                                      : 'bg-surface-subtle text-ink-muted'
                                  }`}
                                >
                                  {isScanned ? 'Needs OCR' : 'Native Text'}
                                </span>
                              )}
                            </td>
                            <td class="px-3.5 py-2.5 font-mono tabular-nums">{res ? res.words.length : '—'}</td>
                            <td class="px-3.5 py-2.5 font-mono tabular-nums">
                              {res && res.source === 'ocr' ? `${res.avgConfidence}%` : res ? '100%' : '—'}
                            </td>
                            <td class="px-3.5 py-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setActivePage(pNum);
                                  setViewTab('split');
                                  void renderPage(pNum);
                                }}
                                class="cursor-pointer font-semibold text-accent-text hover:underline"
                              >
                                Inspect →
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div class={`grid grid-cols-1 gap-4 ${viewTab === 'split' ? 'md:grid-cols-2' : ''}`}>
                  {viewTab === 'split' && (
                    <div class="flex flex-col items-center rounded-xl border border-line bg-surface-subtle p-3">
                      <div class="mb-2.5 flex w-full items-center justify-between rounded-lg border border-line bg-surface px-2.5 py-1 text-xs">
                        <button
                          type="button"
                          disabled={activePage <= 1}
                          onClick={() => {
                            const n = activePage - 1;
                            setActivePage(n);
                            void renderPage(n);
                          }}
                          class="min-h-[30px] cursor-pointer rounded px-2 font-semibold text-ink-2 hover:bg-surface-subtle disabled:opacity-35"
                        >
                          ← Prev
                        </button>
                        <span class="font-mono text-[11px] font-semibold text-ink tabular-nums">
                          Page {activePage} / {pageCount}
                        </span>
                        <button
                          type="button"
                          disabled={activePage >= pageCount}
                          onClick={() => {
                            const n = activePage + 1;
                            setActivePage(n);
                            void renderPage(n);
                          }}
                          class="min-h-[30px] cursor-pointer rounded px-2 font-semibold text-ink-2 hover:bg-surface-subtle disabled:opacity-35"
                        >
                          Next →
                        </button>
                      </div>

                      <div class="relative inline-block max-w-full overflow-hidden rounded-lg bg-white shadow-sm">
                        {pageUrl && (
                          <img
                            src={pageUrl}
                            alt={`Page ${activePage}`}
                            class="block h-auto max-h-[58vh] max-w-full"
                            draggable={false}
                          />
                        )}
                        {showOverlay &&
                          activePageResult?.imageWidth &&
                          activePageResult?.imageHeight &&
                          activePageResult.words.map((w, idx) => {
                            const left = (w.x0 / activePageResult.imageWidth!) * 100;
                            const top = (w.y0 / activePageResult.imageHeight!) * 100;
                            const width = ((w.x1 - w.x0) / activePageResult.imageWidth!) * 100;
                            const height = ((w.y1 - w.y0) / activePageResult.imageHeight!) * 100;
                            const isMatch = searchLower && w.text.toLowerCase().includes(searchLower);
                            const highConf = w.confidence >= 70;
                            return (
                              <span
                                key={`${idx}-${w.x0}-${w.y0}`}
                                title={`${w.text} (${Math.round(w.confidence)}%)`}
                                style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
                                class={`absolute rounded-[2px] border ${
                                  isMatch
                                    ? 'border-accent bg-accent/35'
                                    : highConf
                                      ? 'border-verified/55 bg-verified/15'
                                      : 'border-warn/65 bg-warn/20'
                                }`}
                              />
                            );
                          })}
                      </div>
                      {activePageResult && (
                        <p class="mt-2 font-mono text-[11px] text-ink-muted tabular-nums">
                          {activePageResult.source === 'ocr'
                            ? `${activePageResult.words.length} aligned words · ${activePageResult.avgConfidence}% confidence`
                            : activePageResult.source === 'native'
                              ? 'Native vector text preserved'
                              : 'Outside selected page range'}
                        </p>
                      )}
                    </div>
                  )}

                  <div class="flex flex-col rounded-xl border border-line bg-surface p-3">
                    <div class="mb-2 flex items-center justify-between gap-2">
                      <span class="font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                        Recognized Text
                      </span>
                      {text && (
                        <div class="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={searchTerm}
                            onInput={(e) => setSearchTerm(e.currentTarget.value)}
                            placeholder="Search text…"
                            class="w-32 rounded-md border border-line-strong bg-canvas px-2 py-1 text-[11px] text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none sm:w-40"
                          />
                          {searchLower && (
                            <span class="font-mono text-[10px] font-semibold text-accent-text tabular-nums">
                              {matchCount} hit(s)
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <textarea
                      readOnly
                      value={text}
                      rows={viewTab === 'text' ? 22 : 17}
                      placeholder="Click 'Run OCR & Download PDF' to recognize scanned pages and embed a word-aligned searchable text layer."
                      class="w-full flex-1 resize-y rounded-lg border border-line bg-canvas p-3 font-mono text-xs leading-relaxed text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Right Sticky Inspector */}
            <aside class="shadow-workbench h-fit space-y-3.5 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-4">
              {summary && (
                <div class="grid grid-cols-2 gap-2">
                  <div class="rounded-lg border border-verified/25 bg-verified-soft p-2.5">
                    <p class="font-mono text-[10px] font-semibold text-verified-text uppercase">Words Aligned</p>
                    <p class="mt-0.5 font-mono text-base font-bold text-verified-text tabular-nums">{summary.totalWords}</p>
                  </div>
                  <div class="rounded-lg border border-line bg-surface-subtle p-2.5">
                    <p class="font-mono text-[10px] font-semibold text-ink-muted uppercase">Avg Confidence</p>
                    <p class="mt-0.5 font-mono text-base font-bold text-ink tabular-nums">{summary.avgConfidence}%</p>
                  </div>
                </div>
              )}

              <label class="block text-xs font-medium text-ink-2">
                Primary Language
                <select
                  class="mt-1 min-h-10 w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                  value={lang}
                  onChange={(e) => setLang(e.currentTarget.value)}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>

              <label class="block text-xs font-medium text-ink-2">
                Secondary Language (Optional · Bilingual)
                <select
                  class="mt-1 min-h-10 w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                  value={secondaryLang}
                  onChange={(e) => setSecondaryLang(e.currentTarget.value)}
                >
                  <option value="">None (Single language)</option>
                  {LANGUAGES.filter((l) => l.code !== lang).map((l) => (
                    <option key={l.code} value={l.code}>
                      + {l.label}
                    </option>
                  ))}
                </select>
              </label>

              <CollapsibleSection title="Pro options">
                <label class="block text-xs text-ink-2">
                  Page Range (blank = all pages)
                  <input
                    type="text"
                    value={pageRange}
                    onInput={(e) => setPageRange(e.currentTarget.value)}
                    placeholder={`e.g. 1-${Math.min(3, pageCount)}`}
                    class="mt-1 min-h-[38px] w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                  />
                </label>

                <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                  <span>Enhance scan contrast before OCR</span>
                  <input
                    type="checkbox"
                    class="h-4 w-4 accent-accent"
                    checked={enhanceScan}
                    onChange={(e) => setEnhanceScan(e.currentTarget.checked)}
                  />
                </label>

                <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                  <span>Force OCR on native text pages</span>
                  <input
                    type="checkbox"
                    class="h-4 w-4 accent-accent"
                    checked={forceOcr}
                    onChange={(e) => setForceOcr(e.currentTarget.checked)}
                  />
                </label>

                <label class="block text-xs text-ink-2">
                  Recognition DPI
                  <select
                    class="mt-1 min-h-[38px] w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                    value={dpi}
                    onChange={(e) => setDpi(Number(e.currentTarget.value))}
                  >
                    <option value={160}>160 DPI — Fast</option>
                    <option value={220}>220 DPI — Balanced (Recommended)</option>
                    <option value={300}>300 DPI — Small Print / Fine Serif</option>
                  </select>
                </label>

                <label class="block text-xs text-ink-2">
                  <span class="flex justify-between">
                    <span>Min Word Confidence</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{minConfidence}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    step={5}
                    value={minConfidence}
                    onInput={(e) => setMinConfidence(Number(e.currentTarget.value))}
                    class="mt-1 w-full accent-accent"
                  />
                </label>
              </CollapsibleSection>

              <button
                type="button"
                disabled={Boolean(progress)}
                data-testid="ocr-pdf-download-btn"
                onClick={runOcr}
                class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                {progress ? 'Recognizing…' : output ? 'Re-Run OCR & Download PDF' : 'OCR & Download PDF'}
              </button>

              {output && file && (
                <button
                  type="button"
                  onClick={() => triggerBlobDownload(output, `${stripExt(file.name)}-ocr.pdf`, 'application/pdf')}
                  class="flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink/40"
                >
                  <IconDownload size={14} />
                  Download Last OCR PDF ({formatBytes(output.byteLength)})
                </button>
              )}
            </aside>
          </div>

          {output && file && (
            <ChainBar
              sourceTool={manifest.id}
              targetSlugs={manifest.chainTargets}
              getFiles={async () => [
                new File([output as BlobPart], `${stripExt(file.name)}-ocr.pdf`, { type: 'application/pdf' }),
              ]}
            />
          )}
        </div>
      )}

      {pendingLocked && (
        <UnlockPdfModal
          fileName={pendingLocked.file.name}
          error={pendingLocked.error}
          onCancel={() => setPendingLocked(null)}
          onSubmit={(pw) => loadFile(pendingLocked.file, pw)}
        />
      )}
    </div>
  );
}
