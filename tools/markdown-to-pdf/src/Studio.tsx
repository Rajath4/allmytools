import { useMemo, useState } from 'preact/hooks';
import {
  AlertBanner,
  ChainBar,
  ExportNotice,
  StudioHeader,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import {
  MARKDOWN_TEMPLATES,
  renderMarkdownToHtmlFragment,
  renderMarkdownToVectorPdf,
  renderStandaloneHtmlDocument,
  type MarkdownTemplateId,
} from './engine';

export interface MarkdownToPdfStudioProps {
  initialConfig?: Record<string, unknown>;
}

export default function MarkdownToPdfStudio({ initialConfig }: MarkdownToPdfStudioProps) {
  const initialTemplate: MarkdownTemplateId =
    initialConfig?.template === 'resume'
      ? 'resume'
      : initialConfig?.template === 'invoice'
        ? 'invoice'
        : 'spec';

  const [template, setTemplate] = useState<MarkdownTemplateId>(initialTemplate);
  const [markdown, setMarkdown] = useState<string>(MARKDOWN_TEMPLATES[initialTemplate].content);
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>(
    initialConfig?.pageSize === 'letter' ? 'letter' : 'a4'
  );
  const [marginPt, setMarginPt] = useState<number>(48);
  const [baseFontSize, setBaseFontSize] = useState<number>(10.5);
  const [includePageNumbers, setIncludePageNumbers] = useState<boolean>(initialTemplate !== 'resume');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPdf, setLastPdf] = useState<{ bytes: Uint8Array; name: string; pages: number } | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const previewHtml = useMemo(() => renderMarkdownToHtmlFragment(markdown), [markdown]);
  const stats = useMemo(() => {
    const words = markdown.trim() ? markdown.trim().split(/\s+/).length : 0;
    return { words, lines: markdown.split('\n').length };
  }, [markdown]);

  const applyTemplate = (id: MarkdownTemplateId) => {
    setTemplate(id);
    setMarkdown(MARKDOWN_TEMPLATES[id].content);
    setIncludePageNumbers(id !== 'resume');
    setExportNotice(null);
    setLastPdf(null);
  };

  const exportPdf = async () => {
    setBusy(true);
    setError(null);
    try {
      const { pdfBytes, pageCount } = await renderMarkdownToVectorPdf(markdown, {
        pageSize,
        marginPt,
        baseFontSize,
        includePageNumbers,
        docTitle: MARKDOWN_TEMPLATES[template].label,
      });
      const name = MARKDOWN_TEMPLATES[template].fileName;
      triggerBlobDownload(new Blob([pdfBytes as BlobPart], { type: 'application/pdf' }), name);
      setLastPdf({ bytes: pdfBytes, name, pages: pageCount });
      setExportNotice({ name, bytes: pdfBytes.byteLength });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build vector PDF.');
    } finally {
      setBusy(false);
    }
  };

  const exportHtml = () => {
    const html = renderStandaloneHtmlDocument(markdown, MARKDOWN_TEMPLATES[template].label);
    const name = MARKDOWN_TEMPLATES[template].fileName.replace(/\.pdf$/, '.html');
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={`${stats.words} words · ${stats.lines} lines · ${pageSize.toUpperCase()} Vector PDF`}
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? 'Publishing Vector PDF…' : 'True Vector PDF · 0 B Uploaded'}
        onReset={() => applyTemplate(initialTemplate)}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {/* Top Controls Bar */}
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3.5 text-xs">
        <div class="flex flex-wrap items-center gap-1.5">
          {(['spec', 'resume', 'invoice'] as MarkdownTemplateId[]).map((id) => (
            <button
              key={id}
              type="button"
              data-testid={`md-template-${id}`}
              onClick={() => applyTemplate(id)}
              class={`min-h-8 cursor-pointer rounded-lg px-3 py-1 font-semibold ${
                template === id ? 'bg-action text-action-ink' : 'border border-line bg-surface-subtle text-ink-2 hover:text-ink'
              }`}
            >
              {MARKDOWN_TEMPLATES[id].label}
            </button>
          ))}
          <label class="inline-flex min-h-8 cursor-pointer items-center rounded-lg border border-line-strong bg-surface px-3 font-medium text-ink-2 hover:border-accent hover:text-ink">
            Open .MD
            <input
              type="file"
              accept=".md,.markdown,.txt"
              class="sr-only"
              onChange={async (e) => {
                const f = (e.currentTarget as HTMLInputElement).files?.[0];
                if (!f) return;
                setMarkdown(await f.text());
                (e.currentTarget as HTMLInputElement).value = '';
              }}
            />
          </label>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select
            aria-label="Paper size"
            value={pageSize}
            onChange={(e) => setPageSize((e.currentTarget as HTMLSelectElement).value as 'a4' | 'letter')}
            class="h-8 rounded-lg border border-line bg-surface-subtle px-2 font-mono text-[11px] text-ink"
          >
            <option value="a4">A4 (210×297mm)</option>
            <option value="letter">US Letter (8.5×11")</option>
          </select>
          <select
            aria-label="Margin size"
            value={marginPt}
            onChange={(e) => setMarginPt(Number((e.currentTarget as HTMLSelectElement).value))}
            class="h-8 rounded-lg border border-line bg-surface-subtle px-2 font-mono text-[11px] text-ink"
          >
            <option value={36}>Compact Margin</option>
            <option value={48}>Balanced Margin</option>
            <option value={68}>Wide Margin</option>
          </select>
          <select
            aria-label="Font size"
            value={baseFontSize}
            onChange={(e) => setBaseFontSize(Number((e.currentTarget as HTMLSelectElement).value))}
            class="h-8 rounded-lg border border-line bg-surface-subtle px-2 font-mono text-[11px] text-ink"
          >
            <option value={9.5}>9.5 pt</option>
            <option value={10.5}>10.5 pt</option>
            <option value={12}>12 pt</option>
          </select>
          <label class="flex cursor-pointer items-center gap-1.5 text-[11px] text-ink-2">
            <input
              type="checkbox"
              checked={includePageNumbers}
              onChange={(e) => setIncludePageNumbers((e.currentTarget as HTMLInputElement).checked)}
              class="h-3.5 w-3.5 accent-accent"
            />
            Page #
          </label>
          <button
            type="button"
            data-testid="md-export-html-btn"
            onClick={exportHtml}
            class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 font-semibold text-ink hover:border-accent hover:text-accent-text"
          >
            <IconDownload size={12} />
            .HTML
          </button>
          <button
            type="button"
            data-testid="md-export-pdf-btn"
            disabled={busy || !markdown.trim()}
            onClick={() => void exportPdf()}
            class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-action px-4 font-semibold text-action-ink hover:bg-action-hover disabled:opacity-40"
          >
            <IconDownload size={13} />
            {busy ? 'Generating…' : 'Download Vector .PDF'}
          </button>
        </div>
      </div>

      {/* Split Editor + Live Paper Preview */}
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div class="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
          <div class="border-b border-line bg-surface-subtle px-4 py-2 font-mono text-[11px] font-semibold text-ink uppercase">
            Markdown Source (GFM Tables, Code &amp; Lists)
          </div>
          <textarea
            data-testid="md-editor-input"
            value={markdown}
            onInput={(e) => setMarkdown((e.currentTarget as HTMLTextAreaElement).value)}
            spellcheck={false}
            class="min-h-[440px] w-full flex-1 resize-y bg-surface p-4 font-mono text-xs leading-relaxed text-ink outline-none"
          />
        </div>

        <div class="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
          <div class="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-2 font-mono text-[11px] font-semibold text-ink uppercase">
            <span>Live Document Preview</span>
            {lastPdf && <span class="text-verified-text">{lastPdf.pages} vector page{lastPdf.pages === 1 ? '' : 's'}</span>}
          </div>
          <div
            data-testid="md-live-preview"
            class="max-h-[480px] flex-1 overflow-auto bg-canvas p-5"
          >
            <article
              class="mx-auto max-w-[660px] rounded-lg border border-line bg-surface p-6 text-xs leading-relaxed text-ink shadow-xs [&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:bg-surface-subtle [&_blockquote]:px-3 [&_blockquote]:py-2 [&_blockquote]:text-ink-2 [&_code]:rounded [&_code]:bg-surface-subtle [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11px] [&_h1]:mb-3 [&_h1]:border-b [&_h1]:border-line-strong [&_h1]:pb-2 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:text-sm [&_h2]:font-bold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:text-xs [&_h3]:font-semibold [&_hr]:my-4 [&_hr]:border-line [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-line [&_pre]:bg-surface-subtle [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-line [&_td]:px-2.5 [&_td]:py-1.5 [&_th]:border [&_th]:border-line [&_th]:bg-surface-subtle [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </div>
        </div>
      </div>

      {lastPdf && (
        <ChainBar
          sourceTool="markdown-to-pdf"
          targetSlugs={['compress-pdf', 'protect-pdf', 'sign-pdf']}
          getFiles={async () => [
            new File([lastPdf.bytes as BlobPart], lastPdf.name, { type: 'application/pdf' }),
          ]}
        />
      )}
    </div>
  );
}
