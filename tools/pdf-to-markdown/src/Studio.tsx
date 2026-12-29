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
  UnlockPdfModal,
  triggerBlobDownload,
  stripExt,
  getEarlyDroppedFiles,
  IconDownload,
  IconCopy,
  IconCheck,
} from '@allmytools/ui-primitives';
import type { ExtractedTextPage } from '@allmytools/pdf-shared-engine';
const pdfToMarkdownManifest = getToolLiteById('pdf-to-markdown')!;

export interface PdfToMarkdownStudioProps {
  initialConfig?: Record<string, unknown>;
}

type OutFormat = 'md' | 'txt' | 'html' | 'json';

export default function PdfToMarkdownStudio({ initialConfig }: PdfToMarkdownStudioProps) {
  const initFmt = ((initialConfig?.format as OutFormat) || 'md') as OutFormat;

  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<ExtractedTextPage[]>([]);
  const [format, setFormat] = useState<OutFormat>(initFmt);
  const [includePageHeaders, setIncludePageHeaders] = useState(true);
  const [detectHeadings, setDetectHeadings] = useState(true);
  const [detectTables, setDetectTables] = useState(true);
  const [joinWrappedLines, setJoinWrappedLines] = useState(true);

  const [rendered, setRendered] = useState<{
    markdown: string;
    plainText: string;
    html: string;
    json: string;
    tablesCsv: string[];
    wordCount: number;
    charCount: number;
    estimatedTokens: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number } | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);

  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfToMarkdownManifest), []);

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

  const recomputeOutputs = async (
    extracted: ExtractedTextPage[],
    fileName: string,
    opts: { includePageHeaders: boolean; detectHeadings: boolean; detectTables: boolean; joinWrappedLines: boolean }
  ) => {
    const {
      convertPagesToMarkdown,
      convertPagesToPlainText,
      convertMarkdownToSimpleHtml,
    } = await import('@allmytools/pdf-shared-engine');

    const mdRes = convertPagesToMarkdown(extracted, opts);
    const plainText = convertPagesToPlainText(extracted, opts.includePageHeaders);
    const html = convertMarkdownToSimpleHtml(mdRes.markdown, stripExt(fileName));
    const json = JSON.stringify(
      {
        source: fileName,
        pageCount: extracted.length,
        wordCount: mdRes.wordCount,
        estimatedTokens: mdRes.estimatedTokens,
        pages: extracted.map((p) => ({
          pageNumber: p.pageNumber,
          lines: p.lines.map((l) => ({ text: l.text, fontSize: Math.round(l.fontSize * 10) / 10 })),
        })),
      },
      null,
      2
    );
    setRendered({
      markdown: mdRes.markdown,
      plainText,
      html,
      json,
      tablesCsv: mdRes.tablesCsv,
      wordCount: mdRes.wordCount,
      charCount: mdRes.charCount,
      estimatedTokens: mdRes.estimatedTokens,
    });
  };

  useEffect(() => {
    if (pages.length && file) {
      recomputeOutputs(pages, file.name, { includePageHeaders, detectHeadings, detectTables, joinWrappedLines });
    }
  }, [includePageHeaders, detectHeadings, detectTables, joinWrappedLines]);

  const loadFile = async (f: File, password?: string) => {
    setError(null);
    setLastExport(null);
    setProgress({ percent: 15, message: `Extracting structured text layout from ${f.name}…` });
    try {
      const { loadPdfResilient, extractPdfTextPages } = await import('@allmytools/pdf-shared-engine');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      const extracted = await extractPdfTextPages(normalizedBytes, {
        onProgress: (percent, message) => setProgress({ percent, message }),
      });
      setFile(f);
      setPages(extracted);
      setPendingLocked(null);
      await recomputeOutputs(extracted, f.name, { includePageHeaders, detectHeadings, detectTables, joinWrappedLines });
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('PDF_ENCRYPTED')) return setPendingLocked({ file: f });
      if (msg.includes('WRONG_PASSWORD')) return setPendingLocked({ file: f, error: 'Incorrect password.' });
      setError(msg);
    }
  };

  const activeText = useMemo(() => {
    if (!rendered) return '';
    if (format === 'txt') return rendered.plainText;
    if (format === 'html') return rendered.html;
    if (format === 'json') return rendered.json;
    return rendered.markdown;
  }, [rendered, format]);

  const handleCopy = async () => {
    if (!activeText) return;
    try {
      await navigator.clipboard.writeText(activeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Clipboard copy was blocked by the browser.');
    }
  };

  const handleDownload = () => {
    if (!file || !activeText) return;
    const mimeMap: Record<OutFormat, string> = {
      md: 'text/markdown;charset=utf-8',
      txt: 'text/plain;charset=utf-8',
      html: 'text/html;charset=utf-8',
      json: 'application/json;charset=utf-8',
    };
    const outName = `${stripExt(file.name)}.${format}`;
    const bytes = new TextEncoder().encode(activeText);
    triggerBlobDownload(bytes, outName, mimeMap[format]);
    setLastExport({ fileName: outName, sizeBytes: bytes.byteLength });
  };

  const handleDownloadTables = () => {
    if (!file || !rendered?.tablesCsv.length) return;
    const combined = rendered.tablesCsv.join('\n\n');
    const outName = `${stripExt(file.name)}-tables.csv`;
    const bytes = new TextEncoder().encode(combined);
    triggerBlobDownload(bytes, outName, 'text/csv;charset=utf-8');
    setLastExport({ fileName: outName, sizeBytes: bytes.byteLength });
  };

  const handleReset = () => {
    setFile(null);
    setPages([]);
    setRendered(null);
    setLastExport(null);
    setError(null);
  };

  return (
    <div class="space-y-4">
      {file && rendered && (
        <StudioHeader
          meta={`${file.name} · ${pages.length} pages · ${rendered.wordCount.toLocaleString()} words · ~${rendered.estimatedTokens.toLocaleString()} LLM tokens`}
          telemetryLabel={progress ? 'Local · Extracting' : 'Local · Layout Text Engine'}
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
          title="Drop a PDF to convert to Markdown, Text, HTML, or CSV"
          subtitle="Infers headings, joins wrapped paragraphs, extracts tables, and estimates LLM token counts — 100% locally."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF to extract text locally" />
          {lastExport && <ExportNotice fileName={lastExport.fileName} sizeBytes={lastExport.sizeBytes} />}

          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Live Output Viewer */}
            <div class="space-y-3 lg:col-span-8">
              <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2">
                <div class="flex flex-wrap gap-1.5 text-xs">
                  {(
                    [
                      { id: 'md', label: 'Markdown (.md)' },
                      { id: 'txt', label: 'Plain Text (.txt)' },
                      { id: 'html', label: 'HTML (.html)' },
                      { id: 'json', label: 'JSON (.json)' },
                    ] as Array<{ id: OutFormat; label: string }>
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFormat(tab.id)}
                      class={`min-h-[32px] cursor-pointer rounded-lg border px-2.5 py-1 font-semibold ${format === tab.id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  data-testid="md-copy-btn"
                  class="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface-subtle px-3 py-1 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
                >
                  {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>

              <textarea
                readOnly
                value={activeText}
                data-testid="md-output-textarea"
                rows={22}
                class="w-full rounded-xl border border-line bg-surface p-4 font-mono text-xs leading-relaxed text-ink focus:border-accent focus:outline-none"
              />
            </div>

            {/* Right Controls & Telemetry */}
            <aside class="shadow-workbench h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-4">
              {rendered && (
                <div class="grid grid-cols-2 gap-2.5 rounded-lg border border-line bg-surface-subtle p-3 text-xs">
                  <div>
                    <p class="text-ink-muted">Words</p>
                    <p class="font-mono text-sm font-bold text-ink tabular-nums">{rendered.wordCount.toLocaleString()}</p>
                  </div>
                  <div>
                    <p class="text-ink-muted">LLM Tokens</p>
                    <p class="font-mono text-sm font-bold text-accent-text tabular-nums">~{rendered.estimatedTokens.toLocaleString()}</p>
                  </div>
                  <div>
                    <p class="text-ink-muted">Characters</p>
                    <p class="font-mono font-semibold text-ink tabular-nums">{rendered.charCount.toLocaleString()}</p>
                  </div>
                  <div>
                    <p class="text-ink-muted">Tables Found</p>
                    <p class="font-mono font-semibold text-ink tabular-nums">{rendered.tablesCsv.length}</p>
                  </div>
                </div>
              )}

              <div class="space-y-2.5 text-xs text-ink-2">
                <p class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">Layout Heuristics</p>
                <label class="flex cursor-pointer items-center justify-between">
                  <span>Infer Headings (# / ##)</span>
                  <input type="checkbox" checked={detectHeadings} onChange={(e) => setDetectHeadings(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                </label>
                <label class="flex cursor-pointer items-center justify-between">
                  <span>Detect Pipe Tables & CSV</span>
                  <input type="checkbox" checked={detectTables} onChange={(e) => setDetectTables(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                </label>
                <label class="flex cursor-pointer items-center justify-between">
                  <span>Join Wrapped Lines & Hyphens</span>
                  <input type="checkbox" checked={joinWrappedLines} onChange={(e) => setJoinWrappedLines(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                </label>
                <label class="flex cursor-pointer items-center justify-between">
                  <span>Include Page Separators</span>
                  <input type="checkbox" checked={includePageHeaders} onChange={(e) => setIncludePageHeaders(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                </label>
              </div>

              <button
                type="button"
                disabled={!activeText}
                data-testid="md-download-btn"
                onClick={handleDownload}
                class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                Download .{format.toUpperCase()}
              </button>

              {rendered && rendered.tablesCsv.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadTables}
                  class="min-h-[38px] w-full cursor-pointer rounded-lg border border-accent bg-accent-soft px-3 py-2 text-xs font-semibold text-accent-text hover:bg-accent hover:text-accent-ink"
                >
                  Download {rendered.tablesCsv.length} Table(s) as .CSV
                </button>
              )}
            </aside>
          </div>
        </div>
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
