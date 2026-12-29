import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { IconChevronDown } from './icons';

export interface CollapsibleSectionProps {
  title: string;
  badge?: string;
  defaultOpen?: boolean;
  children: ComponentChildren;
}

export function CollapsibleSection({ title, badge, defaultOpen = false, children }: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div class="border-t border-slate-200 dark:border-slate-800">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        class="flex w-full cursor-pointer items-center justify-between py-3 text-left text-xs font-semibold tracking-wide text-slate-800 uppercase transition hover:text-teal-700 dark:text-slate-200 dark:hover:text-teal-400"
      >
        <span class="flex items-center gap-2">
          {title}
          {badge && (
            <span class="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium tracking-normal text-slate-600 normal-case dark:bg-slate-800 dark:text-slate-300">
              {badge}
            </span>
          )}
        </span>
        <IconChevronDown size={15} class={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div class="pb-4 space-y-3">{children}</div>}
    </div>
  );
}
