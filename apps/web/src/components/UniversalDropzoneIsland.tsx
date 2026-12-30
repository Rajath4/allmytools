import { useState } from 'preact/hooks';
import { chainToTool } from '@allmytools/storage-opfs';
import { AlertBanner, Dropzone } from '@allmytools/ui-primitives';

export interface UniversalDropzoneIslandProps {
  title: string;
  subtitle: string;
  ctaLabel: string;
  sampleImageLabel?: string;
  samplePdfLabel: string;
  langPrefix?: string;
  pdfOnly?: boolean;
  imageOnly?: boolean;
}

const SINGLE_PDF_DESTS = [
  { slug: 'compress-pdf', label: 'Compress PDF' },
  { slug: 'merge-pdf', label: 'Merge / Reorder' },
  { slug: 'split-pdf', label: 'Split / Extract' },
  { slug: 'edit-pdf', label: 'Edit & Forms' },
  { slug: 'sign-pdf', label: 'Sign PDF' },
  { slug: 'crop-pdf', label: 'Crop Margins' },
  { slug: 'redact-pdf', label: 'Redact Permanently' },
  { slug: 'watermark-pdf', label: 'Watermark & Numbers' },
  { slug: 'protect-pdf', label: 'Protect AES-256' },
  { slug: 'unlock-pdf', label: 'Unlock PDF' },
  { slug: 'pdf-to-jpg', label: 'PDF to Image' },
  { slug: 'pdf-to-markdown', label: 'PDF to Markdown' },
  { slug: 'ocr-pdf', label: 'OCR PDF' },
  { slug: 'pdf-forms', label: 'PDF Forms' },
  { slug: 'repair-pdf', label: 'Repair / Flatten' },
];

/**
 * Smart Dropzone with instant auto-MIME routing:
 * - Image files -> /remove-background (or /jpg-to-pdf on pdfOnly mode)
 * - 2+ PDF files -> Merge PDF or Compare PDF selector (when exactly 2)
 * - 1 PDF file -> Instant studio selector for all local PDF workspaces
 */
export default function UniversalDropzoneIsland({
  title,
  subtitle,
  ctaLabel,
  sampleImageLabel,
  samplePdfLabel,
  langPrefix = '',
  pdfOnly = false,
  imageOnly = false,
}: UniversalDropzoneIslandProps) {
  const [error, setError] = useState<string | null>(null);
  const [routingMsg, setRoutingMsg] = useState<string | null>(null);
  const [pendingPdfs, setPendingPdfs] = useState<File[] | null>(null);

  const handleFiles = async (files: File[]) => {
    setError(null);
    if (!files.length) return;
    const allImages = files.every((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|bmp)$/i.test(f.name));
    const allPdfs = files.every((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));

    try {
      if (allImages) {
        if (pdfOnly) {
          setRoutingMsg('Opening Image to PDF…');
          await chainToTool('jpg-to-pdf', files, 'pdf-tools', langPrefix);
        } else {
          setRoutingMsg('Opening Background Remover…');
          await chainToTool('remove-background', files, 'home', langPrefix);
        }
        return;
      }
      if (allPdfs && imageOnly) {
        setRoutingMsg('Opening PDF to Image…');
        await chainToTool('pdf-to-jpg', files, 'image-tools', langPrefix);
        return;
      }
      if (allPdfs && files.length === 2) {
        setPendingPdfs(files);
        return;
      }
      if (allPdfs && files.length > 2) {
        setRoutingMsg('Opening Merge PDF…');
        await chainToTool('merge-pdf', files, pdfOnly ? 'pdf-tools' : 'home', langPrefix);
        return;
      }
      if (allPdfs && files.length === 1) {
        setPendingPdfs(files);
        return;
      }
      setRoutingMsg('Opening Merge PDF…');
      await chainToTool('merge-pdf', files, pdfOnly ? 'pdf-tools' : 'home', langPrefix);
    } catch (err) {
      setRoutingMsg(null);
      setError(err instanceof Error ? err.message : 'Unable to route file.');
    }
  };

  if (pendingPdfs && pendingPdfs.length === 2) {
    return (
      <div class="rounded-xl border border-accent/40 bg-surface p-6 text-center">
        <p class="text-sm font-semibold text-ink">
          2 PDFs ready: <span class="font-mono text-accent-text">{pendingPdfs[0].name}</span> &amp;{' '}
          <span class="font-mono text-accent-text">{pendingPdfs[1].name}</span>
        </p>
        <p class="mt-1 text-xs text-ink-muted">Choose an action — processed 100% locally in your browser.</p>
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          {[
            { slug: 'merge-pdf', label: 'Merge into 1 PDF' },
            { slug: 'compare-pdf', label: 'Compare Side-by-Side Diff' },
            { slug: 'compress-pdf', label: 'Batch Compress Both' },
            { slug: 'protect-pdf', label: 'Batch Encrypt AES-256' },
          ].map((dest) => (
            <button
              key={dest.slug}
              type="button"
              onClick={async () => {
                setRoutingMsg(`Opening ${dest.label}…`);
                await chainToTool(dest.slug, pendingPdfs, pdfOnly ? 'pdf-tools' : 'home', langPrefix);
              }}
              class="min-h-10 cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-ink transition-colors duration-100 hover:border-accent hover:text-accent-text"
            >
              {dest.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setPendingPdfs(null)} class="mt-3 cursor-pointer text-xs text-ink-muted hover:text-ink hover:underline">
          Cancel
        </button>
      </div>
    );
  }

  if (pendingPdfs && pendingPdfs.length === 1) {
    const single = pendingPdfs[0];
    return (
      <div class="rounded-xl border border-accent/40 bg-surface p-6 text-center">
        <p class="text-sm font-semibold text-ink">
          Open <span class="font-mono text-accent-text">{single.name}</span>
        </p>
        <p class="mt-1 text-xs text-ink-muted">Select any local PDF studio — 0 bytes leave your device.</p>
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          {SINGLE_PDF_DESTS.map((dest) => (
            <button
              key={dest.slug}
              type="button"
              onClick={async () => {
                setRoutingMsg(`Opening ${dest.label}…`);
                await chainToTool(dest.slug, [single], pdfOnly ? 'pdf-tools' : 'home', langPrefix);
              }}
              class="min-h-10 cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-ink transition-colors duration-100 hover:border-accent hover:text-accent-text"
            >
              {dest.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setPendingPdfs(null)} class="mt-3 cursor-pointer text-xs text-ink-muted hover:text-ink hover:underline">
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div class="space-y-2.5">
      {routingMsg && (
        <p class="text-center font-mono text-xs font-medium text-accent-text">{routingMsg}</p>
      )}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      <Dropzone
        accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,application/pdf"
        multiple
        maxFileSizeMB={250}
        maxBatchCount={50}
        title={title}
        subtitle={subtitle}
        ctaLabel={ctaLabel}
        sampleLabel={pdfOnly ? samplePdfLabel : (sampleImageLabel || 'Try Sample Image')}
        sampleUrl={pdfOnly ? '/samples/sample-document.pdf' : '/samples/sample-portrait.jpg'}
        sampleName={pdfOnly ? 'sample-document.pdf' : 'sample-portrait.jpg'}
        secondarySampleLabel={pdfOnly ? undefined : samplePdfLabel}
        secondarySampleUrl={pdfOnly ? undefined : '/samples/sample-document.pdf'}
        secondarySampleName={pdfOnly ? undefined : 'sample-document.pdf'}
        onFiles={handleFiles}
        onError={setError}
        testId={pdfOnly ? 'pdf-hub-dropzone' : imageOnly ? 'image-hub-dropzone' : 'universal-dropzone'}
      />
    </div>
  );
}
