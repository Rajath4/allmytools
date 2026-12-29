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

export function ChainBar({ sourceTool, targetSlugs, getFiles, label = 'Continue with (zero-copy local handoff):' }: ChainBarProps) {
  const [busySlug, setBusySlug] = useState<string | null>(null);

  if (!targetSlugs.length) return null;

  const handleChain = async (slug: string) => {
    setBusySlug(slug);
    try {
      const files = await getFiles();
      if (!files.length) return;
      await chainToTool(slug, files, sourceTool);
    } finally {
      setBusySlug(null);
    }
  };

  return (
    <div class="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
      <span class="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{label}</span>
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
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 transition hover:border-teal-500 hover:text-teal-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-teal-400 dark:hover:text-teal-300"
          >
            <ToolIcon name={target.icon} size={13} />
            <span>{busySlug === slug ? 'Handing off…' : target.shortName}</span>
            <IconArrowRight size={12} />
          </button>
        );
      })}
    </div>
  );
}
