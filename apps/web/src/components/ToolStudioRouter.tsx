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
      <div class="flex min-h-[276px] items-center justify-center rounded-2xl border-2 border-dashed border-teal-600/35 bg-slate-50/70 p-8 text-center dark:border-teal-500/30 dark:bg-slate-900/50">
        <div class="space-y-2">
          <div class="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
          <p class="text-xs font-medium text-slate-600 dark:text-slate-300">Loading local studio module…</p>
        </div>
      </div>
    );
  }

  return <Comp initialConfig={initialConfig} />;
}
