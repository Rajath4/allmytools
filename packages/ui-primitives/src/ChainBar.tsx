import { useState } from 'preact/hooks';
import { getToolLiteBySlug } from '@allmytools/core-shell/client';
import { chainToTool } from '@allmytools/storage-opfs';
import { IconArrowRight, ToolIcon } from './icons';

export interface ChainBarProps {
  sourceTool: string;
  targetSlugs: string[];
  getFiles: () => File[] | Promise<File[]>;
  label?: string;
}

function readMap(attr: 'amtPaths' | 'amtNames'): Record<string, string> {
  try {
    const raw = document.body?.dataset[attr];
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function localizedChainPath(slug: string): string {
  return readMap('amtPaths')[slug] || `/${slug}`;
}

function localizedChainName(slug: string, fallback: string): string {
  return readMap('amtNames')[slug] || fallback;
}

export function ChainBar({ sourceTool, targetSlugs, getFiles, label }: ChainBarProps) {
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const continueLabel = label || (typeof document !== 'undefined' ? document.body?.dataset.amtContinue : '') || 'Continue in:';
  const openingLabel = (typeof document !== 'undefined' ? document.body?.dataset.amtOpening : '') || 'Opening…';

  if (!targetSlugs.length) return null;

  const handleChain = async (slug: string) => {
    setBusySlug(slug);
    try {
      const files = await getFiles();
      if (!files.length) return;
      await chainToTool(slug, files, sourceTool, localizedChainPath(slug));
    } finally {
      setBusySlug(null);
    }
  };

  return (
    <div class="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5">
      <span class="text-xs font-semibold text-ink-muted">{continueLabel}</span>
      {targetSlugs.map((slug) => {
        const target = getToolLiteBySlug(slug);
        if (!target) return null;
        return (
          <button
            key={slug}
            type="button"
            disabled={busySlug !== null}
            onClick={() => handleChain(slug)}
            data-testid={`chain-to-${slug}`}
            class="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink transition-colors duration-100 hover:border-accent hover:text-accent-text disabled:opacity-50"
          >
            <ToolIcon name={target.icon} size={13} class="text-ink-muted" />
            <span>{busySlug === slug ? openingLabel : localizedChainName(slug, target.shortName)}</span>
            <IconArrowRight size={12} class="text-ink-muted rtl:rotate-180" />
          </button>
        );
      })}
    </div>
  );
}
