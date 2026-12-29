import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { CommandPaletteItem } from '@allmytools/core-shell/manifest';
import { IconSearch, ToolIcon, IconClose } from './icons';

let cachedIndexBuilder: ((localePrefix?: string) => CommandPaletteItem[]) | null = null;

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenPrivacyAudit?: () => void;
  onToggleTheme?: () => void;
  localePrefix?: string;
  initialQuery?: string;
}

export function CommandPalette(props: CommandPaletteProps) {
  if (!props.open) return null;
  return <CommandPaletteDialog {...props} />;
}

function CommandPaletteDialog({ onClose, onOpenPrivacyAudit, onToggleTheme, localePrefix = '', initialQuery = '' }: CommandPaletteProps) {
  const [query, setQuery] = useState(initialQuery);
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
        title: 'Privacy Audit',
        subtitle: 'Inspect live network log, OPFS cache, and SHA-256 digests',
        href: '#privacy-audit',
        group: 'Actions',
        keywords: ['audit', 'privacy', 'network', 'sha256', 'opfs'],
        icon: 'lock',
      },
      {
        id: 'action:theme',
        title: 'Switch Theme (Light / Dark)',
        subtitle: 'Toggle Daylight Studio and Precision Obsidian appearance',
        href: '#toggle-theme',
        group: 'Actions',
        keywords: ['dark', 'light', 'theme', 'appearance'],
        icon: 'organize',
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

  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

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
      class="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-[12vh] backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        data-testid="command-palette"
        onClick={(e) => e.stopPropagation()}
        class="w-full max-w-xl overflow-hidden rounded-xl border border-line-strong bg-surface shadow-2xl"
      >
        <div class="flex items-center gap-3 border-b border-line px-4 py-3">
          <IconSearch size={17} class="shrink-0 text-ink-muted" />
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
            placeholder="Search tools, presets (200kb, amazon, passport), or actions…"
            class="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            class="cursor-pointer rounded p-1 text-ink-muted hover:bg-surface-subtle hover:text-ink"
          >
            <IconClose size={15} />
          </button>
        </div>

        <ul class="max-h-[55vh] overflow-y-auto p-1.5">
          {filtered.length === 0 && (
            <li class="px-4 py-8 text-center text-xs text-ink-muted">No matching tools or presets for “{query}”.</li>
          )}
          {filtered.map((item, idx) => (
            <li key={item.id}>
              <button
                type="button"
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => selectItem(item)}
                class={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors duration-75 ${
                  idx === activeIdx
                    ? 'bg-accent-soft text-ink'
                    : 'text-ink hover:bg-surface-subtle'
                }`}
              >
                <div class="flex min-w-0 items-center gap-3">
                  <div
                    class={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${
                      idx === activeIdx
                        ? 'border-accent/40 bg-surface text-accent-text'
                        : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    <ToolIcon name={item.icon} size={15} />
                  </div>
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium">{item.title}</p>
                    <p class="truncate text-[11px] text-ink-muted">{item.subtitle}</p>
                  </div>
                </div>
                <span class="shrink-0 rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-muted">
                  {item.group}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div class="flex items-center justify-between border-t border-line bg-surface-subtle px-4 py-2 font-mono text-[10px] text-ink-muted">
          <span>↑↓ Navigate · ↵ Open · Esc Close</span>
          <span class="inline-flex items-center gap-1.5 font-medium text-verified-text">
            <span class="h-1.5 w-1.5 rounded-full bg-verified" />
            0 B Uploaded
          </span>
        </div>
      </div>
    </div>
  );
}
