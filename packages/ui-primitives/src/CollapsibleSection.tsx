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
    <div class="border-t border-line">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        class="flex min-h-[40px] w-full cursor-pointer items-center justify-between py-2.5 text-left text-[11px] font-semibold tracking-wider text-ink-2 uppercase transition-colors duration-100 hover:text-ink"
      >
        <span class="flex items-center gap-2">
          {title}
          {badge && (
            <span class="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-normal text-ink-muted normal-case">
              {badge}
            </span>
          )}
        </span>
        <IconChevronDown size={15} class={`text-ink-muted transition-transform duration-100 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div class="space-y-3 pb-4">{children}</div>}
    </div>
  );
}
