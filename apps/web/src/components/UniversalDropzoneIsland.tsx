import { useState } from 'preact/hooks';
import { chainToTool } from '@allmytools/storage-opfs';
import { Dropzone } from '@allmytools/ui-primitives';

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
 * - PDF files -> /merge-pdf (multiple) or /compress-pdf (single PDF chooser)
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
        setRoutingMsg('Routing to AI Background Remover locally…');
        await chainToTool('remove-background', files, 'home', langPrefix);
        return;
      }
      if (allPdfs && files.length > 1) {
        setRoutingMsg('Routing to Merge PDF studio locally…');
        await chainToTool('merge-pdf', files, 'home', langPrefix);
        return;
      }
      if (allPdfs && files.length === 1) {
        setPendingPdf(files[0]);
        return;
      }
      // Mixed PDF + images -> Merge PDF accepts both!
      setRoutingMsg('Routing mixed batch to Merge PDF studio…');
      await chainToTool('merge-pdf', files, 'home', langPrefix);
    } catch (err) {
      setRoutingMsg(null);
      setError(err instanceof Error ? err.message : 'Unable to route file.');
    }
  };

  if (pendingPdf) {
    return (
      <div class="rounded-2xl border-2 border-teal-500/60 bg-teal-50/40 p-6 text-center dark:border-teal-500/40 dark:bg-teal-950/20">
        <p class="text-sm font-semibold text-slate-900 dark:text-slate-50">
          Ready to open <span class="text-teal-700 dark:text-teal-400">{pendingPdf.name}</span> locally
        </p>
        <p class="mt-1 text-xs text-slate-600 dark:text-slate-300">Pick a studio — zero bytes leave your browser:</p>
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          {[
            { slug: 'compress-pdf', label: 'Compress (Target KB)' },
            { slug: 'merge-pdf', label: 'Merge / Reorder' },
            { slug: 'split-pdf', label: 'Split Pages' },
            { slug: 'protect-pdf', label: 'Protect AES-256' },
            { slug: 'watermark-pdf', label: 'Watermark & Numbers' },
            { slug: 'pdf-to-jpg', label: 'Convert to Image' },
          ].map((dest) => (
            <button
              key={dest.slug}
              type="button"
              onClick={async () => {
                setRoutingMsg(`Opening ${dest.label}…`);
                await chainToTool(dest.slug, [pendingPdf], 'home', langPrefix);
              }}
              class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-teal-400"
            >
              {dest.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setPendingPdf(null)} class="mt-3 cursor-pointer text-[11px] text-slate-500 hover:underline">
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div class="space-y-2">
      {routingMsg && (
        <p class="text-center text-xs font-semibold text-teal-700 dark:text-teal-400">{routingMsg}</p>
      )}
      {error && (
        <p role="alert" class="text-center text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
      )}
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
