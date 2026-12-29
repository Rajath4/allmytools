import { useState } from 'preact/hooks';
import { chainToTool } from '@allmytools/storage-opfs';
import { AlertBanner, Dropzone } from '@allmytools/ui-primitives';

export interface UniversalDropzoneIslandProps {
  title: string;
  subtitle: string;
  ctaLabel: string;
  sampleImageLabel: string;
  samplePdfLabel: string;
  langPrefix?: string;
}

/**
 * Homepage universal smart dropzone with instant auto-MIME routing:
 * - Image files (JPG/PNG/WebP/AVIF/BMP) -> /remove-background via OPFS zero-copy handoff
 * - PDF files -> /merge-pdf (multiple) or studio selector (single PDF)
 */
export default function UniversalDropzoneIsland({
  title,
  subtitle,
  ctaLabel,
  sampleImageLabel,
  samplePdfLabel,
  langPrefix = '',
}: UniversalDropzoneIslandProps) {
  const [error, setError] = useState<string | null>(null);
  const [routingMsg, setRoutingMsg] = useState<string | null>(null);
  const [pendingPdf, setPendingPdf] = useState<File | null>(null);

  const handleFiles = async (files: File[]) => {
    setError(null);
    if (!files.length) return;
    const allImages = files.every((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|bmp)$/i.test(f.name));
    const allPdfs = files.every((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));

    try {
      if (allImages) {
        setRoutingMsg('Opening Background Remover…');
        await chainToTool('remove-background', files, 'home', langPrefix);
        return;
      }
      if (allPdfs && files.length > 1) {
        setRoutingMsg('Opening Merge PDF…');
        await chainToTool('merge-pdf', files, 'home', langPrefix);
        return;
      }
      if (allPdfs && files.length === 1) {
        setPendingPdf(files[0]);
        return;
      }
      setRoutingMsg('Opening Merge PDF…');
      await chainToTool('merge-pdf', files, 'home', langPrefix);
    } catch (err) {
      setRoutingMsg(null);
      setError(err instanceof Error ? err.message : 'Unable to route file.');
    }
  };

  if (pendingPdf) {
    return (
      <div class="rounded-xl border border-accent/40 bg-surface p-6 text-center">
        <p class="text-sm font-semibold text-ink">
          Open <span class="font-mono text-accent-text">{pendingPdf.name}</span>
        </p>
        <p class="mt-1 text-xs text-ink-muted">Select a workspace — processed locally in your browser.</p>
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          {[
            { slug: 'compress-pdf', label: 'Compress PDF' },
            { slug: 'merge-pdf', label: 'Merge / Reorder' },
            { slug: 'split-pdf', label: 'Split PDF' },
            { slug: 'protect-pdf', label: 'Protect AES-256' },
            { slug: 'watermark-pdf', label: 'Watermark & Numbers' },
            { slug: 'pdf-to-jpg', label: 'PDF to Image' },
          ].map((dest) => (
            <button
              key={dest.slug}
              type="button"
              onClick={async () => {
                setRoutingMsg(`Opening ${dest.label}…`);
                await chainToTool(dest.slug, [pendingPdf], 'home', langPrefix);
              }}
              class="min-h-[38px] cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-ink transition-colors duration-100 hover:border-accent hover:text-accent-text"
            >
              {dest.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setPendingPdf(null)} class="mt-3 cursor-pointer text-xs text-ink-muted hover:text-ink hover:underline">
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
        sampleLabel={sampleImageLabel}
        sampleUrl="/samples/sample-portrait.jpg"
        sampleName="sample-portrait.jpg"
        secondarySampleLabel={samplePdfLabel}
        secondarySampleUrl="/samples/sample-document.pdf"
        secondarySampleName="sample-document.pdf"
        onFiles={handleFiles}
        onError={setError}
        testId="universal-dropzone"
      />
    </div>
  );
}
