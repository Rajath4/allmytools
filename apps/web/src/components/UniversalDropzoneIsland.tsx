import { useState } from 'preact/hooks';
import { TOOL_LITE_LIST, type ToolLiteMeta } from '@allmytools/core-shell/client';
import { AlertBanner } from '@allmytools/ui-primitives/AlertBanner';
import { Dropzone, DropzoneLabelsProvider, type DropzoneLabels } from '@allmytools/ui-primitives/Dropzone';

export interface DropzoneCopy {
  twoPdfsReady: string;
  chooseAction: string;
  processedLocally: string;
  openFile: string;
  cancel: string;
  mergeIntoOne: string;
  compareSideBySide: string;
  batchCompress: string;
  batchEncrypt: string;
  openingBackground: string;
  openingImageToPdf: string;
  openingPdfToImage: string;
  openingMerge: string;
  unableToRoute: string;
}

export interface UniversalDropzoneIslandProps {
  title: string;
  subtitle: string;
  ctaLabel: string;
  sampleImageLabel?: string;
  samplePdfLabel: string;
  langPrefix?: string;
  pdfOnly?: boolean;
  imageOnly?: boolean;
  toolPaths?: Record<string, string>;
  destLabels?: Record<string, string>;
  copy?: DropzoneCopy;
  labels?: DropzoneLabels;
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

const DEFAULT_COPY: DropzoneCopy = {
  twoPdfsReady: '2 PDFs ready',
  chooseAction: 'Choose an action — processed 100% locally in your browser.',
  processedLocally: 'Select any local studio — 0 bytes leave your device.',
  openFile: 'Open',
  cancel: 'Cancel',
  mergeIntoOne: 'Merge into 1 PDF',
  compareSideBySide: 'Compare Side-by-Side Diff',
  batchCompress: 'Batch Compress Both',
  batchEncrypt: 'Batch Encrypt AES-256',
  openingBackground: 'Opening Background Remover…',
  openingImageToPdf: 'Opening Image to PDF…',
  openingPdfToImage: 'Opening PDF to Image…',
  openingMerge: 'Opening Merge PDF…',
  unableToRoute: 'Unable to route file.',
};

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|avif|bmp|gif|heic|heif|svg|tiff?|ico)$/i;
const PDF_EXT_RE = /\.pdf$/i;
const VIDEO_EXT_RE = /\.(mp4|mov|webm|mkv|avi|m4v)$/i;
const AUDIO_EXT_RE = /\.(mp3|wav|flac|m4a|ogg|opus|aac|aiff?)$/i;
const DATA_EXT_RE = /\.(csv|tsv|parquet|json|ndjson|jsonl|xlsx?|ya?ml|toml|xml|sql)$/i;
const ARCHIVE_EXT_RE = /\.(zip|7z|tar|gz|tgz|bz2|xz|rar|iso)$/i;

function getExt(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

function matchingToolsForCategory(category: ToolLiteMeta['category'], files: File[]): ToolLiteMeta[] {
  const exts = files.map((f) => getExt(f.name)).filter(Boolean);
  return TOOL_LITE_LIST.filter((t) => {
    if (t.category !== category) return false;
    if (!exts.length) return true;
    return exts.every((ext) => t.acceptsExt.includes(ext));
  });
}

function readBodyJson(attr: 'amtPaths' | 'amtNames'): Record<string, string> {
  if (typeof document === 'undefined') return {};
  try {
    const raw = document.body?.dataset[attr];
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function destPath(slug: string, toolPaths: Record<string, string> | undefined, langPrefix: string): string {
  const resolved = toolPaths?.[slug] || readBodyJson('amtPaths')[slug];
  if (resolved) return resolved;
  return langPrefix ? `/${langPrefix}/${slug}` : `/${slug}`;
}

interface PendingSelection {
  files: File[];
  heading: string;
  options: Array<{ slug: string; label: string }>;
}

export default function UniversalDropzoneIsland({
  title,
  subtitle,
  ctaLabel,
  sampleImageLabel,
  samplePdfLabel,
  langPrefix = '',
  pdfOnly = false,
  imageOnly = false,
  toolPaths,
  destLabels,
  copy = DEFAULT_COPY,
  labels,
}: UniversalDropzoneIslandProps) {
  const [error, setError] = useState<string | null>(null);
  const [routingMsg, setRoutingMsg] = useState<string | null>(null);
  const [pendingPdfs, setPendingPdfs] = useState<File[] | null>(null);
  const [pendingCustom, setPendingCustom] = useState<PendingSelection | null>(null);
  const resolvedDestLabels = destLabels || readBodyJson('amtNames');

  const go = async (slug: string, files: File[], source: string) => {
    const { chainToTool } = await import('@allmytools/storage-opfs');
    await chainToTool(slug, files, source, destPath(slug, toolPaths, langPrefix));
  };

  const handleFiles = async (files: File[]) => {
    setError(null);
    setPendingCustom(null);
    if (!files.length) return;

    const allImages = files.every((f) => f.type.startsWith('image/') || IMAGE_EXT_RE.test(f.name));
    const allPdfs = files.every((f) => f.type === 'application/pdf' || PDF_EXT_RE.test(f.name));
    const allVideo = files.every((f) => f.type.startsWith('video/') || VIDEO_EXT_RE.test(f.name));
    const allAudio = files.every((f) => f.type.startsWith('audio/') || AUDIO_EXT_RE.test(f.name));
    const allData = files.every((f) => DATA_EXT_RE.test(f.name));
    const allArchive = files.every((f) => ARCHIVE_EXT_RE.test(f.name));

    try {
      if (allImages) {
        if (pdfOnly) {
          setRoutingMsg(copy.openingImageToPdf);
          await go('jpg-to-pdf', files, 'pdf-tools');
          return;
        }
        const imageTools = matchingToolsForCategory('image', files);
        // When only 1 image studio exists (Phase 1), jump directly to it for 1-click flow.
        // Once Wave 2A adds multiple image studios, present crisp multi-studio routing chips.
        if (imageTools.length <= 1) {
          setRoutingMsg(copy.openingBackground);
          await go(imageTools[0]?.slug || 'remove-background', files, imageOnly ? 'image-tools' : 'home');
          return;
        }
        const opts = [
          ...imageTools.map((t) => ({ slug: t.slug, label: resolvedDestLabels[t.slug] || t.shortName })),
          ...(!imageOnly ? [{ slug: 'jpg-to-pdf', label: resolvedDestLabels['jpg-to-pdf'] || 'Image to PDF' }] : []),
        ];
        setPendingCustom({
          files,
          heading: files.length === 1 ? `${copy.openFile} ${files[0].name}` : `${files.length} images ready`,
          options: opts,
        });
        return;
      }

      if (allPdfs && imageOnly) {
        setRoutingMsg(copy.openingPdfToImage);
        await go('pdf-to-jpg', files, 'image-tools');
        return;
      }
      if (allPdfs && files.length === 2) {
        setPendingPdfs(files);
        return;
      }
      if (allPdfs && files.length > 2) {
        setRoutingMsg(copy.openingMerge);
        await go('merge-pdf', files, pdfOnly ? 'pdf-tools' : 'home');
        return;
      }
      if (allPdfs && files.length === 1) {
        setPendingPdfs(files);
        return;
      }

      // Phase 2 multi-vertical automatic smart routing (Video, Audio, Data, Archives)
      const dynamicGroups: Array<[boolean, ToolLiteMeta['category'], string]> = [
        [allVideo, 'video', 'video'],
        [allAudio, 'audio', 'audio'],
        [allArchive, 'data', 'archive'],
        [allData, 'data', 'data'],
      ];
      for (const [matched, cat, kind] of dynamicGroups) {
        if (!matched) continue;
        const candidates = matchingToolsForCategory(cat, files);
        if (candidates.length === 1) {
          setRoutingMsg(`Opening ${candidates[0].shortName}…`);
          await go(candidates[0].slug, files, 'home');
          return;
        }
        if (candidates.length > 1) {
          setPendingCustom({
            files,
            heading: files.length === 1 ? `${copy.openFile} ${files[0].name}` : `${files.length} ${kind} files ready`,
            options: candidates.map((t) => ({ slug: t.slug, label: resolvedDestLabels[t.slug] || t.shortName })),
          });
          return;
        }
      }

      setRoutingMsg(copy.openingMerge);
      await go('merge-pdf', files, pdfOnly ? 'pdf-tools' : 'home');
    } catch (err) {
      setRoutingMsg(null);
      setError(err instanceof Error ? err.message : copy.unableToRoute);
    }
  };

  if (pendingCustom) {
    return (
      <div class="rounded-xl border border-accent/40 bg-surface p-6 text-center">
        <p class="text-sm font-semibold text-ink">{pendingCustom.heading}</p>
        <p class="mt-1 text-xs text-ink-muted">{copy.chooseAction}</p>
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          {pendingCustom.options.map((dest) => (
            <button
              key={dest.slug}
              type="button"
              onClick={async () => {
                setRoutingMsg(`Opening ${dest.label}…`);
                await go(dest.slug, pendingCustom.files, imageOnly ? 'image-tools' : 'home');
              }}
              class="min-h-10 cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-ink transition-colors duration-100 hover:border-accent hover:text-accent-text"
            >
              {dest.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPendingCustom(null)}
          class="mt-3 cursor-pointer text-xs text-ink-muted hover:text-ink hover:underline"
        >
          {copy.cancel}
        </button>
      </div>
    );
  }

  if (pendingPdfs && pendingPdfs.length === 2) {
    return (
      <div class="rounded-xl border border-accent/40 bg-surface p-6 text-center">
        <p class="text-sm font-semibold text-ink">
          {copy.twoPdfsReady}: <span class="font-mono text-accent-text">{pendingPdfs[0].name}</span> &amp;{' '}
          <span class="font-mono text-accent-text">{pendingPdfs[1].name}</span>
        </p>
        <p class="mt-1 text-xs text-ink-muted">{copy.chooseAction}</p>
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          {[
            { slug: 'merge-pdf', label: copy.mergeIntoOne },
            { slug: 'compare-pdf', label: copy.compareSideBySide },
            { slug: 'compress-pdf', label: copy.batchCompress },
            { slug: 'protect-pdf', label: copy.batchEncrypt },
          ].map((dest) => (
            <button
              key={dest.slug}
              type="button"
              onClick={async () => {
                setRoutingMsg(dest.label);
                await go(dest.slug, pendingPdfs, pdfOnly ? 'pdf-tools' : 'home');
              }}
              class="min-h-10 cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-ink transition-colors duration-100 hover:border-accent hover:text-accent-text"
            >
              {dest.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setPendingPdfs(null)} class="mt-3 cursor-pointer text-xs text-ink-muted hover:text-ink hover:underline">
          {copy.cancel}
        </button>
      </div>
    );
  }

  if (pendingPdfs && pendingPdfs.length === 1) {
    const single = pendingPdfs[0];
    return (
      <div class="rounded-xl border border-accent/40 bg-surface p-6 text-center">
        <p class="text-sm font-semibold text-ink">
          {copy.openFile} <span class="font-mono text-accent-text">{single.name}</span>
        </p>
        <p class="mt-1 text-xs text-ink-muted">{copy.processedLocally}</p>
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          {SINGLE_PDF_DESTS.map((dest) => (
            <button
              key={dest.slug}
              type="button"
              onClick={async () => {
                const label = resolvedDestLabels[dest.slug] || dest.label;
                setRoutingMsg(label);
                await go(dest.slug, [single], pdfOnly ? 'pdf-tools' : 'home');
              }}
              class="min-h-10 cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-ink transition-colors duration-100 hover:border-accent hover:text-accent-text"
            >
              {resolvedDestLabels[dest.slug] || dest.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setPendingPdfs(null)} class="mt-3 cursor-pointer text-xs text-ink-muted hover:text-ink hover:underline">
          {copy.cancel}
        </button>
      </div>
    );
  }

  const acceptList = pdfOnly
    ? 'application/pdf,image/jpeg,image/png,image/webp,image/avif'
    : imageOnly
      ? 'image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif,image/svg+xml,image/heic,image/heif,.heic,.heif,.svg,.ico,application/pdf'
      : 'image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif,image/svg+xml,image/heic,image/heif,.heic,.heif,.svg,application/pdf';

  const dropzone = (
    <div class="space-y-2.5">
      {routingMsg && (
        <p class="text-center font-mono text-xs font-medium text-accent-text">{routingMsg}</p>
      )}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      <Dropzone
        accept={acceptList}
        multiple
        maxFileSizeMB={250}
        maxBatchCount={100}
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

  return labels ? <DropzoneLabelsProvider labels={labels}>{dropzone}</DropzoneLabelsProvider> : dropzone;
}
