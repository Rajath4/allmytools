import { useEffect, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';

export interface ToolStudioRouterProps {
  toolId: string;
  initialConfig?: Record<string, unknown>;
}

const LOADERS: Record<string, () => Promise<{ default: ComponentType<{ initialConfig?: Record<string, unknown> }> }>> = {
  'bg-remover': () => import('@allmytools/bg-remover'),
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
};

export default function ToolStudioRouter({ toolId, initialConfig }: ToolStudioRouterProps) {
  const [Comp, setComp] = useState<ComponentType<{ initialConfig?: Record<string, unknown> }> | null>(null);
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
        <div class="bg-workbench-grid flex min-h-[276px] flex-col items-center justify-center px-6 py-9 text-center sm:px-9 lg:col-span-7">
          <div class="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface-subtle text-ink">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <p class="text-base font-semibold tracking-tight text-ink sm:text-lg">
            Drop images here, or paste (Ctrl+V)
          </p>
          <p class="mt-1.5 max-w-md text-xs text-ink-2 sm:text-[13px]">
            JPG, PNG, WebP, AVIF, BMP · Full native resolution with hair &amp; edge matting
          </p>
          <div class="mt-6">
            <span class="inline-flex min-h-[44px] items-center rounded-xl bg-action px-6 py-2.5 text-sm font-semibold text-action-ink">
              Select Images
            </span>
          </div>
        </div>
        <div class="flex flex-col justify-between border-t border-line bg-surface lg:col-span-5 lg:border-t-0 lg:border-l">
          <div class="flex items-center justify-between border-b border-line px-4 py-2.5">
            <span class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">Real Local Output</span>
            <span class="font-mono text-[11px] text-ink-muted">{isProduct ? 'Product' : 'Portrait'}</span>
          </div>
          <div class="bg-checkerboard relative aspect-[4/3] w-full overflow-hidden">
            <img src={specAfter} alt="Cutout preview" width="640" height="480" class="absolute inset-0 h-full w-full object-cover" fetchpriority="high" decoding="async" />
            <div class="absolute inset-0 overflow-hidden" style={{ clipPath: 'inset(0 48% 0 0)' }}>
              <img src={specBefore} alt="Original preview" width="640" height="480" class="h-full w-full object-cover" fetchpriority="high" decoding="async" />
            </div>
            <div class="pointer-events-none absolute top-0 bottom-0 left-[52%] w-0.5 -translate-x-1/2 bg-accent" />
          </div>
          <div class="flex items-center justify-between border-t border-line px-4 py-2.5 text-[11px] text-ink-muted">
            <span>{isProduct ? 'Studio contour isolation' : 'Hair strands & edge decontamination'}</span>
            <span class="font-mono text-verified-text">Local Engine</span>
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
          Drop files here, or paste (Ctrl+V)
        </p>
        <p class="mt-1.5 max-w-md text-xs text-ink-2">
          Processed locally in your browser. Zero uploads.
        </p>
      </div>
    );
  }

  return <Comp initialConfig={initialConfig} />;
}
