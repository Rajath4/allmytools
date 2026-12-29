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

  if (!Comp) {
    return (
      <div class="space-y-4">
        <div class="flex items-center justify-between gap-2 border-b border-line pb-3 text-xs text-ink-muted">
          <span>Local browser workspace</span>
          <span class="inline-flex items-center gap-1.5 rounded-md border border-verified/25 bg-verified-soft px-2.5 py-1 font-mono text-[11px] font-medium text-verified-text">
            <span class="h-1.5 w-1.5 rounded-full bg-verified" />
            Local · Ready
          </span>
        </div>
        <div class="bg-workbench-grid flex min-h-[256px] flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface p-6 text-center sm:min-h-[276px] sm:p-8">
          <div class="mb-3.5 flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <p class="text-base font-semibold tracking-tight text-ink sm:text-[17px]">
            Drop files here, or paste (Ctrl+V)
          </p>
          <p class="mt-1.5 max-w-md text-xs text-ink-2">
            Processed locally in your browser. Zero uploads.
          </p>
        </div>
      </div>
    );
  }

  return <Comp initialConfig={initialConfig} />;
}
