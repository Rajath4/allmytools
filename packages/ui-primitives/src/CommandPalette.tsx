import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { CommandPaletteItem } from '@allmytools/core-shell/manifest';
import { IconSearch, ToolIcon, IconClose } from './icons';

let cachedIndexBuilder: ((localePrefix?: string) => CommandPaletteItem[]) | null = null;

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenPrivacyAudit?: () => void;
  onToggleTheme?: () => void;
  localePrefix?: string;
}

export function CommandPalette(props: CommandPaletteProps) {
  if (!props.open) return null;
  return <CommandPaletteDialog {...props} />;
}

function CommandPaletteDialog({ onClose, onOpenPrivacyAudit, onToggleTheme, localePrefix = '' }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [baseItems, setBaseItems] = useState<CommandPaletteItem[]>(() =>
    cachedIndexBuilder ? cachedIndexBuilder(localePrefix) : []
  );
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cachedIndexBuilder) {
      setBaseItems(cachedIndexBuilder(localePrefix));
      return;
    }
    let alive = true;
    import('@allmytools/core-shell').then((mod) => {
      cachedIndexBuilder = mod.buildCommandPaletteIndex;
      if (alive) setBaseItems(mod.buildCommandPaletteIndex(localePrefix));
    });
    return () => {
      alive = false;
    };
  }, [localePrefix]);

  const items = useMemo(() => {
    const actions: CommandPaletteItem[] = [
      {
        id: 'action:privacy',
        title: 'Open Privacy Audit Drawer',
        subtitle: 'Inspect live 0-upload network log & SHA-256 checksums',
        href: '#privacy-audit',
        group: 'Actions',
        keywords: ['audit', 'privacy', 'network', 'sha256', 'opfs'],
        icon: 'lock',
      },
      {
        id: 'action:theme',
        title: 'Toggle Light / Dark Theme',
        subtitle: 'Switch display appearance immediately',
        href: '#toggle-theme',
        group: 'Actions',
        keywords: ['dark', 'light', 'theme', 'appearance'],
        icon: 'sparkles',
      },
    ];
    return [...baseItems, ...actions];
  }, [baseItems]);

  const filterItems = (rawQuery: string) => {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter((it) => {
        const hay = `${it.title} ${it.subtitle} ${it.group} ${it.keywords.join(' ')}`.toLowerCase();
        return q.split(/\s+/).every((term) => hay.includes(term));
      })
      .slice(0, 16);
  };

  const filtered = useMemo(() => filterItems(query), [query, items]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const selectItem = (item: CommandPaletteItem) => {
    if (item.id === 'action:privacy') {
      onClose();
      onOpenPrivacyAudit?.();
      return;
    }
    if (item.id === 'action:theme') {
      onToggleTheme?.();
      onClose();
      return;
    }
    window.location.href = item.href;
  };

  return (
    <div
      class="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-[12vh] backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        data-testid="command-palette"
        onClick={(e) => e.stopPropagation()}
        class="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div class="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <IconSearch size={18} class="shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onInput={(e) => {
              setQuery(e.currentTarget.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                const currentMatches = filterItems(e.currentTarget.value);
                const chosen =
                  e.currentTarget.value === query
                    ? currentMatches[activeIdx] || currentMatches[0]
                    : currentMatches[0];
                if (chosen) selectItem(chosen);
              }
            }}
            placeholder="Search tools, presets (e.g. 200kb, amazon, passport), or actions…"
            class="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            class="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <IconClose size={15} />
          </button>
        </div>

        <ul class="max-h-[55vh] overflow-y-auto p-2">
          {filtered.length === 0 && (
            <li class="px-4 py-8 text-center text-xs text-slate-500">No matching tools or presets for “{query}”.</li>
          )}
          {filtered.map((item, idx) => (
            <li key={item.id}>
              <button
                type="button"
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => selectItem(item)}
                class={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  idx === activeIdx
                    ? 'bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200'
                    : 'text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60'
                }`}
              >
                <div class="flex min-w-0 items-center gap-3">
                  <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-400">
                    <ToolIcon name={item.icon} size={15} />
                  </div>
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium">{item.title}</p>
                    <p class="truncate text-[11px] text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                  </div>
                </div>
                <span class="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {item.group}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div class="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
          <span class="font-medium text-teal-700 dark:text-teal-400">0 Bytes Uploaded</span>
        </div>
      </div>
    </div>
  );
}
