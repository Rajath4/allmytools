import { useEffect, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';
import { DropzoneLabelsProvider, type DropzoneLabels } from '@allmytools/ui-primitives/Dropzone';
import { EN_DROPZONE_CAPTIONS, type DropzoneCaptions } from '../i18n/dropzone-en';

export interface DropzoneOverrides {
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  sampleLabel?: string;
}

export interface ToolStudioRouterProps {
  toolId: string;
  initialConfig?: Record<string, unknown>;
  captions?: DropzoneCaptions;
  dropzoneOverrides?: DropzoneOverrides;
}

const LOADERS: Record<string, () => Promise<{ default: ComponentType<{ initialConfig?: Record<string, unknown>; captions?: DropzoneCaptions }> }>> = {
  'bg-remover': () => import('@allmytools/bg-remover'),
  'image-compress': () => import('@allmytools/image-compress'),
  'image-convert': () => import('@allmytools/image-convert'),
  'image-resize': () => import('@allmytools/image-resize'),
  'image-crop': () => import('@allmytools/image-crop'),
  'image-exif': () => import('@allmytools/image-exif'),
  'favicon-icon-generator': () => import('@allmytools/favicon-icon-generator'),
  'image-watermark-collage': () => import('@allmytools/image-watermark-collage'),
  'image-privacy-blur': () => import('@allmytools/image-privacy-blur'),
  'image-to-text': () => import('@allmytools/image-to-text'),
  'image-to-svg': () => import('@allmytools/image-to-svg'),
  'image-upscale': () => import('@allmytools/image-upscale'),
  'magic-eraser': () => import('@allmytools/magic-eraser'),
  'pdf-merge': () => import('@allmytools/pdf-merge'),
  'pdf-split': () => import('@allmytools/pdf-split'),
  'pdf-compress': () => import('@allmytools/pdf-compress'),
  'pdf-organize': () => import('@allmytools/pdf-organize'),
  'pdf-to-jpg': () => import('@allmytools/pdf-to-jpg'),
  'jpg-to-pdf': () => import('@allmytools/jpg-to-pdf'),
  'pdf-protect': () => import('@allmytools/pdf-protect'),
  'pdf-unlock': () => import('@allmytools/pdf-unlock'),
  'pdf-watermark': () => import('@allmytools/pdf-watermark'),
  'pdf-sign': () => import('@allmytools/pdf-sign'),
  'pdf-edit': () => import('@allmytools/pdf-edit'),
  'pdf-crop': () => import('@allmytools/pdf-crop'),
  'pdf-redact': () => import('@allmytools/pdf-redact'),
  'pdf-to-markdown': () => import('@allmytools/pdf-to-markdown'),
  'pdf-compare': () => import('@allmytools/pdf-compare'),
  'pdf-repair': () => import('@allmytools/pdf-repair'),
  'scan-to-pdf': () => import('@allmytools/scan-to-pdf'),
  'pdf-forms': () => import('@allmytools/pdf-forms'),
  'ocr-pdf': () => import('@allmytools/ocr-pdf'),
  'pdf-impose-nup': () => import('@allmytools/pdf-impose-nup'),
  'json-yaml-workbench': () => import('@allmytools/json-yaml-workbench'),
  'jwt-auth-inspector': () => import('@allmytools/jwt-auth-inspector'),
  'text-diff': () => import('@allmytools/text-diff'),
  'password-crypto-vault': () => import('@allmytools/password-crypto-vault'),
  'regex-workbench': () => import('@allmytools/regex-workbench'),
  'encode-transform-lab': () => import('@allmytools/encode-transform-lab'),
  'data-explorer': () => import('@allmytools/data-explorer'),
  'archive-studio': () => import('@allmytools/archive-studio'),
  'qr-barcode-studio': () => import('@allmytools/qr-barcode-studio'),
  'markdown-to-pdf': () => import('@allmytools/markdown-to-pdf'),
  'epub-ebook-converter': () => import('@allmytools/epub-ebook-converter'),
  'video-compress': () => import('@allmytools/video-compress'),
  'video-convert': () => import('@allmytools/video-convert'),
  'video-trim-merge': () => import('@allmytools/video-trim-merge'),
  'video-to-gif': () => import('@allmytools/video-to-gif'),
  'video-to-audio': () => import('@allmytools/video-to-audio'),
  'screen-recorder': () => import('@allmytools/screen-recorder'),
  'audio-convert-trim': () => import('@allmytools/audio-convert-trim'),
  'audio-enhance': () => import('@allmytools/audio-enhance'),
  'vocal-remover': () => import('@allmytools/vocal-remover'),
  'ai-transcribe': () => import('@allmytools/ai-transcribe'),
  'ai-tts': () => import('@allmytools/ai-tts'),
  'workflow-builder': () => import('@allmytools/workflow-builder'),
};

function labelsFromCaptions(captions: DropzoneCaptions, overrides?: DropzoneOverrides): DropzoneLabels {
  return {
    maxFile: captions.maxFile,
    maxBatch: captions.maxBatch,
    offlineReady: captions.offlineReady,
    loadingSample: captions.loadingSample,
    titleOverride: overrides?.title,
    subtitleOverride: overrides?.subtitle,
    ctaOverride: overrides?.ctaLabel,
    sampleOverride: overrides?.sampleLabel,
  };
}

export default function ToolStudioRouter({
  toolId,
  initialConfig,
  captions = EN_DROPZONE_CAPTIONS,
  dropzoneOverrides,
}: ToolStudioRouterProps) {
  const [Comp, setComp] = useState<ComponentType<{ initialConfig?: Record<string, unknown>; captions?: DropzoneCaptions }> | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const loader = LOADERS[toolId];
    if (!loader) {
      setErr(`Unknown tool module: ${toolId}`);
      return;
    }
    let active = true;
    loader()
      .then((mod) => {
        if (active) setComp(() => mod.default);
      })
      .catch((e) => {
        if (active) setErr(e instanceof Error ? e.message : 'Failed to load tool studio.');
      });
    return () => {
      active = false;
    };
  }, [toolId]);

  if (err) {
    return (
      <div role="alert" class="rounded-lg border border-danger/30 bg-danger-soft p-4 text-xs font-medium text-danger-text">
        {err}
      </div>
    );
  }

  // Pixel-matched static SSR shell for BG Remover: instant sub-500ms LCP & CLS = 0.000 on hydration
  if (!Comp && toolId === 'bg-remover') {
    const isProduct = initialConfig?.cropPreset === 'amazon';
    const specBefore = isProduct ? '/samples/specimen-product-before.webp' : '/samples/specimen-portrait-before.webp';
    const specAfter = isProduct ? '/samples/specimen-product-after.webp' : '/samples/specimen-portrait-after.webp';
    return (
      <div class="shadow-workbench grid grid-cols-1 overflow-hidden rounded-2xl border border-line bg-surface lg:grid-cols-12">
        <div class="bg-workbench-grid flex min-h-[256px] flex-col items-center justify-center p-6 text-center sm:p-9 lg:col-span-7">
          <div class="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface-subtle text-ink">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <p class="text-base font-semibold tracking-tight text-ink sm:text-lg">
            {captions.dropImages}
          </p>
          <p class="mt-1.5 max-w-md text-xs text-ink-2 sm:text-[13px]">
            {captions.imageFormats}
          </p>
          <div class="mt-6">
            <span class="inline-flex min-h-[44px] items-center rounded-xl bg-action px-6 py-2.5 text-sm font-semibold text-action-ink">
              {captions.selectImages}
            </span>
          </div>
          <div class="mt-5 flex min-h-[34px] items-center justify-center gap-2 text-xs text-ink-muted">
            <span class="font-medium">{captions.trySample}</span>
          </div>
          <p class="mt-4 font-mono text-[11px] text-ink-muted tabular-nums">
            {captions.offlineReady}
          </p>
        </div>
        <div class="flex flex-col justify-between border-t border-line bg-surface lg:col-span-5 lg:border-t-0 lg:border-s">
          <div class="flex min-h-[45px] items-center justify-between gap-2 border-b border-line px-4 py-2">
            <span class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">{captions.realLocalOutput}</span>
            <span class="inline-flex rounded-md border border-line bg-surface-subtle p-0.5 text-[11px] font-medium">
              <span class="rounded bg-surface px-2.5 py-0.5 font-semibold text-ink shadow-xs">{isProduct ? captions.product : captions.portrait}</span>
            </span>
          </div>
          <div class="bg-checkerboard relative aspect-[4/3] w-full overflow-hidden">
            <img src={specAfter} alt={captions.cutoutPreview} width="640" height="480" class="absolute inset-0 h-full w-full object-cover" fetchpriority="high" decoding="async" />
            <div class="absolute inset-0 overflow-hidden" style={{ clipPath: 'inset(0 48% 0 0)' }}>
              <img src={specBefore} alt={captions.originalPreview} width="640" height="480" class="h-full w-full object-cover" fetchpriority="high" decoding="async" />
            </div>
            <div class="pointer-events-none absolute top-0 bottom-0 left-[52%] w-0.5 -translate-x-1/2 bg-accent" />
          </div>
          <div class="flex min-h-[44px] items-center justify-between border-t border-line px-4 py-2 text-[11px] text-ink-muted">
            <span>{isProduct ? captions.studioContour : captions.hairEdges}</span>
            <span class="font-mono text-verified-text">{captions.localEngine}</span>
          </div>
        </div>
      </div>
    );
  }

  if (!Comp) {
    return (
      <div class="bg-workbench-grid shadow-workbench flex min-h-[256px] flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface p-6 text-center sm:min-h-[340px] sm:p-9">
        <div class="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface-subtle text-ink">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
        <p class="text-base font-semibold tracking-tight text-ink sm:text-lg">
          {dropzoneOverrides?.title || captions.dropFiles}
        </p>
        <p class="mt-1.5 max-w-md text-xs text-ink-2">
          {dropzoneOverrides?.subtitle || captions.processedLocally}
        </p>
      </div>
    );
  }

  return (
    <DropzoneLabelsProvider labels={labelsFromCaptions(captions, dropzoneOverrides)}>
      <Comp initialConfig={initialConfig} captions={captions} />
    </DropzoneLabelsProvider>
  );
}
