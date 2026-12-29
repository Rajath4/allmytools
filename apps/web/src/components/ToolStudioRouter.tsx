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
      <div class="rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
        {err}
      </div>
    );
  }

  if (!Comp) {
    return (
      <div class="space-y-4">
        <div class="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Zero-upload local browser workspace</span>
          <span class="inline-flex items-center gap-1.5 rounded-full border border-teal-600/20 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 dark:border-teal-500/30 dark:bg-teal-950/60 dark:text-teal-300">
            <span class="h-1.5 w-1.5 rounded-full bg-teal-500" />
            Ready Locally
          </span>
        </div>
        <div class="flex min-h-[256px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-teal-600/40 bg-slate-50/75 p-6 text-center sm:min-h-[276px] sm:p-8 dark:border-teal-500/35 dark:bg-slate-900/60">
          <div class="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-teal-600 shadow-xs dark:border-slate-700 dark:bg-slate-800 dark:text-teal-400">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <p class="text-base font-semibold text-slate-900 sm:text-lg dark:text-slate-100">
            Drop files here — or click to choose locally
          </p>
          <p class="mt-1 max-w-md text-xs text-slate-600 dark:text-slate-400">
            100% browser-side WebGPU & WASM execution · 0 bytes uploaded
          </p>
        </div>
      </div>
    );
  }

  return <Comp initialConfig={initialConfig} />;
}
