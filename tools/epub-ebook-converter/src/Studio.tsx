import { useState } from 'preact/hooks';
import {
  AlertBanner,
  ChainBar,
  Dropzone,
  ExportNotice,
  StudioHeader,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import {
  buildSampleEpubBytes,
  exportEpubToMarkdown,
  parseEpubBytes,
  renderEpubToVectorPdf,
  type ParsedEpubBook,
} from './engine';

export interface EpubConverterStudioProps {
  initialConfig?: Record<string, unknown>;
}

export default function EpubConverterStudio({ initialConfig }: EpubConverterStudioProps) {
  const [book, setBook] = useState<ParsedEpubBook | null>(null);
  const [fileName, setFileName] = useState('');
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'ebook'>(
    initialConfig?.pageSize === 'ebook' ? 'ebook' : initialConfig?.pageSize === 'letter' ? 'letter' : 'a4'
  );
  const [fontSize, setFontSize] = useState(11);
  const [marginPt, setMarginPt] = useState(48);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPdf, setLastPdf] = useState<{ bytes: Uint8Array; name: string; pages: number } | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const loadEpubFile = async (file: File) => {
    setError(null);
    setExportNotice(null);
    setLastPdf(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const parsed = parseEpubBytes(bytes, file.name);
      setBook(parsed);
      setFileName(file.name);
      setActiveChapterIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read EPUB archive.');
    }
  };

  const loadSample = () => {
    const bytes = buildSampleEpubBytes();
    const f = new File([bytes as BlobPart], 'local-first-handbook.epub', { type: 'application/epub+zip' });
    void loadEpubFile(f);
  };

  const convertToPdf = async () => {
    if (!book) return;
    setBusy(true);
    setError(null);
    try {
      const { pdfBytes, pageCount } = await renderEpubToVectorPdf(book, {
        pageSize,
        fontSize,
        marginPt,
      });
      const base = (fileName || book.title).replace(/\.epub$/i, '').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() || 'ebook';
      const name = `${base}.pdf`;
      triggerBlobDownload(new Blob([pdfBytes as BlobPart], { type: 'application/pdf' }), name);
      setLastPdf({ bytes: pdfBytes, name, pages: pageCount });
      setExportNotice({ name, bytes: pdfBytes.byteLength });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert EPUB to PDF.');
    } finally {
      setBusy(false);
    }
  };

  const exportMarkdown = () => {
    if (!book) return;
    const md = exportEpubToMarkdown(book);
    const base = (fileName || book.title).replace(/\.epub$/i, '').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() || 'ebook';
    const name = `${base}.md`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  const activeChapter = book?.chapters[activeChapterIdx] || null;

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          book
            ? `${book.title} — ${book.author} · ${book.chapters.length} chapters · ${book.totalWords.toLocaleString()} words`
            : 'Convert DRM-free .EPUB e-books into paginated Vector PDF or Markdown locally'
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? 'Typesetting Vector PDF…' : 'Local Reader & Publisher · 0 B Uploaded'}
        onReset={
          book
            ? () => {
                setBook(null);
                setFileName('');
                setLastPdf(null);
                setExportNotice(null);
                setError(null);
              }
            : undefined
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {!book ? (
        <Dropzone
          accept=".epub,application/epub+zip"
          multiple={false}
          maxFileSizeMB={150}
          maxBatchCount={1}
          title="Drop a DRM-free .EPUB e-book to read or convert to Vector PDF"
          subtitle="Parses OPF spine chapters cleanly inside browser RAM — zero uploads, zero watermarks."
          ctaLabel="Select .EPUB File"
          onFiles={(f) => f[0] && void loadEpubFile(f[0])}
          onError={setError}
          testId="epub-dropzone"
          footerSlot={
            <button
              type="button"
              data-testid="epub-sample-btn"
              onClick={loadSample}
              class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
            >
              Try Sample E-Book (3 Chapters)
            </button>
          }
        />
      ) : (
        <div class="space-y-4">
          {/* Export Controls */}
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 text-xs">
            <div class="flex flex-wrap items-center gap-2">
              <select
                aria-label="Output page format"
                value={pageSize}
                onChange={(e) => setPageSize((e.currentTarget as HTMLSelectElement).value as 'a4' | 'letter' | 'ebook')}
                class="h-9 rounded-lg border border-line bg-surface-subtle px-2.5 font-mono text-xs text-ink"
              >
                <option value="a4">A4 Print (210×297mm)</option>
                <option value="letter">US Letter (8.5×11")</option>
                <option value="ebook">6×9" E-Ink / Paperback</option>
              </select>
              <select
                aria-label="Body font size"
                value={fontSize}
                onChange={(e) => setFontSize(Number((e.currentTarget as HTMLSelectElement).value))}
                class="h-9 rounded-lg border border-line bg-surface-subtle px-2.5 font-mono text-xs text-ink"
              >
                <option value={10}>10 pt Serif</option>
                <option value={11}>11 pt Serif</option>
                <option value={12.5}>12.5 pt Large</option>
              </select>
              <select
                aria-label="Page margins"
                value={marginPt}
                onChange={(e) => setMarginPt(Number((e.currentTarget as HTMLSelectElement).value))}
                class="h-9 rounded-lg border border-line bg-surface-subtle px-2.5 font-mono text-xs text-ink"
              >
                <option value={38}>Narrow Margin</option>
                <option value={48}>Standard Margin</option>
                <option value={64}>Book Margin</option>
              </select>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="epub-export-md-btn"
                onClick={exportMarkdown}
                class="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 font-semibold text-ink hover:border-accent hover:text-accent-text"
              >
                <IconDownload size={13} />
                Export .MD
              </button>
              <button
                type="button"
                data-testid="epub-export-pdf-btn"
                disabled={busy}
                onClick={() => void convertToPdf()}
                class="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-action px-4 font-semibold text-action-ink hover:bg-action-hover disabled:opacity-40"
              >
                <IconDownload size={14} />
                {busy ? 'Typesetting PDF…' : 'Convert to Vector .PDF'}
              </button>
            </div>
          </div>

          {/* Chapter TOC + Reader */}
          <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <aside class="overflow-hidden rounded-xl border border-line bg-surface lg:col-span-4">
              <div class="border-b border-line bg-surface-subtle px-4 py-2 font-mono text-[11px] font-semibold text-ink uppercase">
                Table of Contents ({book.chapters.length})
              </div>
              <div data-testid="epub-chapter-list" class="max-h-[420px] divide-y divide-line overflow-auto text-xs">
                {book.chapters.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setActiveChapterIdx(idx)}
                    class={`flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors ${
                      idx === activeChapterIdx ? 'bg-accent-soft font-semibold text-accent-text' : 'text-ink-2 hover:bg-surface-subtle hover:text-ink'
                    }`}
                  >
                    <span class="truncate">{ch.title}</span>
                    <span class="shrink-0 font-mono text-[10px] text-ink-muted tabular-nums">{ch.wordCount}w</span>
                  </button>
                ))}
              </div>
            </aside>

            <section class="overflow-hidden rounded-xl border border-line bg-surface lg:col-span-8">
              <div class="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-2 font-mono text-[11px] font-semibold text-ink uppercase">
                <span class="truncate">{activeChapter?.title || 'Reader'}</span>
                {lastPdf && <span class="text-verified-text">{lastPdf.pages} pages exported</span>}
              </div>
              <article data-testid="epub-reader-body" class="max-h-[420px] space-y-3 overflow-auto p-6 text-sm leading-relaxed text-ink-2">
                {activeChapter?.paragraphs.map((p, idx) => (
                  <p key={idx} class={idx === 0 && p === activeChapter.title ? 'text-lg font-bold text-ink' : ''}>
                    {p}
                  </p>
                ))}
              </article>
            </section>
          </div>

          {lastPdf && (
            <ChainBar
              sourceTool="epub-ebook-converter"
              targetSlugs={['compress-pdf', 'nup-pdf', 'protect-pdf']}
              getFiles={async () => [
                new File([lastPdf.bytes as BlobPart], lastPdf.name, { type: 'application/pdf' }),
              ]}
            />
          )}
        </div>
      )}
    </div>
  );
}
