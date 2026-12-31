import { formatBytes } from '@allmytools/core-shell/client';
import { IconCheck, IconDownload, IconFolder, IconRefresh, IconTrash } from './icons';

export interface BatchQueueItem {
  id: string;
  name: string;
  outputName?: string;
  inputBytes: number;
  outputBytes?: number;
  dimensions?: string;
  previewUrl?: string;
  status: 'queued' | 'processing' | 'done' | 'error';
  progressPct?: number;
  detail?: string;
  error?: string;
}

export interface BatchQueueTableProps {
  items: BatchQueueItem[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onDownloadItem?: (id: string) => void;
  onRetryItem?: (id: string) => void;
  onRemoveItem?: (id: string) => void;
  onDownloadAllZip?: () => void;
  onSaveToFolder?: () => void;
  folderSupported?: boolean;
  savingFolder?: boolean;
  zipLabel?: string;
}

export function BatchQueueTable({
  items,
  selectedId,
  onSelect,
  onDownloadItem,
  onRetryItem,
  onRemoveItem,
  onDownloadAllZip,
  onSaveToFolder,
  folderSupported = false,
  savingFolder = false,
  zipLabel = 'Download All (.ZIP)',
}: BatchQueueTableProps) {
  if (items.length === 0) return null;

  const doneItems = items.filter((i) => i.status === 'done');
  const totalIn = doneItems.reduce((sum, i) => sum + i.inputBytes, 0);
  const totalOut = doneItems.reduce((sum, i) => sum + (i.outputBytes ?? i.inputBytes), 0);
  const savedPct = totalIn > 0 ? Math.round(((totalIn - totalOut) / totalIn) * 100) : 0;

  return (
    <div class="overflow-hidden rounded-xl border border-line bg-surface">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-subtle px-4 py-2.5">
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <span class="font-semibold text-ink">Batch Queue</span>
          <span class="font-mono text-[11px] text-ink-muted tabular-nums">
            {doneItems.length}/{items.length} ready
          </span>
          {doneItems.length > 0 && totalIn > 0 && (
            <span
              class={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                savedPct >= 0
                  ? 'bg-verified-soft text-verified-text'
                  : 'bg-surface-muted text-ink-2'
              }`}
            >
              {formatBytes(totalIn)} → {formatBytes(totalOut)} ({savedPct >= 0 ? `−${savedPct}%` : `+${Math.abs(savedPct)}%`})
            </span>
          )}
        </div>

        {doneItems.length > 0 && (
          <div class="flex flex-wrap items-center gap-2">
            {folderSupported && onSaveToFolder && (
              <button
                type="button"
                disabled={savingFolder}
                onClick={onSaveToFolder}
                class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink/40 hover:bg-surface-subtle disabled:opacity-50"
              >
                <IconFolder size={14} />
                {savingFolder ? 'Saving…' : 'Save to Folder'}
              </button>
            )}
            {onDownloadAllZip && doneItems.length > 1 && (
              <button
                type="button"
                onClick={onDownloadAllZip}
                class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-action px-3.5 py-1.5 text-xs font-semibold text-action-ink transition-colors hover:bg-action-hover"
              >
                <IconDownload size={14} />
                {zipLabel}
              </button>
            )}
          </div>
        )}
      </div>

      <ul class="max-h-[360px] divide-y divide-line overflow-y-auto">
        {items.map((item) => {
          const isSelected = selectedId === item.id;
          const deltaPct =
            item.outputBytes !== undefined && item.inputBytes > 0
              ? Math.round(((item.inputBytes - item.outputBytes) / item.inputBytes) * 100)
              : null;

          return (
            <li
              key={item.id}
              onClick={() => onSelect?.(item.id)}
              class={`flex items-center justify-between gap-3 px-4 py-2.5 transition-colors ${
                onSelect ? 'cursor-pointer' : ''
              } ${isSelected ? 'bg-accent-soft/60' : 'hover:bg-surface-subtle/70'}`}
            >
              <div class="flex min-w-0 items-center gap-3">
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt=""
                    class="h-10 w-10 shrink-0 rounded-md border border-line bg-checkerboard object-cover"
                  />
                ) : (
                  <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line bg-surface-subtle font-mono text-[10px] text-ink-muted uppercase">
                    {item.name.split('.').pop()?.slice(0, 4) || 'FILE'}
                  </div>
                )}

                <div class="min-w-0">
                  <p class="truncate text-xs font-semibold text-ink">{item.outputName || item.name}</p>
                  <div class="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-ink-muted tabular-nums">
                    <span>{formatBytes(item.inputBytes)}</span>
                    {item.outputBytes !== undefined && (
                      <>
                        <span>→</span>
                        <span class="font-semibold text-ink">{formatBytes(item.outputBytes)}</span>
                        {deltaPct !== null && (
                          <span class={deltaPct >= 0 ? 'font-semibold text-verified-text' : 'text-ink-muted'}>
                            ({deltaPct >= 0 ? `−${deltaPct}%` : `+${Math.abs(deltaPct)}%`})
                          </span>
                        )}
                      </>
                    )}
                    {item.dimensions && <span>· {item.dimensions}</span>}
                    {item.detail && <span>· {item.detail}</span>}
                  </div>
                  {item.error && <p class="mt-0.5 text-[11px] font-medium text-danger-text">{item.error}</p>}
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                {item.status === 'processing' && (
                  <span class="rounded bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-accent-text tabular-nums">
                    {item.progressPct !== undefined ? `${Math.round(item.progressPct)}%` : 'Working…'}
                  </span>
                )}
                {item.status === 'queued' && (
                  <span class="rounded bg-surface-subtle px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                    Queued
                  </span>
                )}
                {item.status === 'done' && (
                  <>
                    <span class="hidden items-center gap-1 rounded bg-verified-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-verified-text sm:inline-flex">
                      <IconCheck size={11} />
                      Ready
                    </span>
                    {onDownloadItem && (
                      <button
                        type="button"
                        onClick={() => onDownloadItem(item.id)}
                        aria-label={`Download ${item.outputName || item.name}`}
                        class="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent-text"
                      >
                        <IconDownload size={13} />
                        <span class="hidden sm:inline">Save</span>
                      </button>
                    )}
                  </>
                )}
                {item.status === 'error' && onRetryItem && (
                  <button
                    type="button"
                    onClick={() => onRetryItem(item.id)}
                    aria-label={`Retry ${item.name}`}
                    class="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-danger/40 bg-danger-soft px-2.5 py-1 text-xs font-medium text-danger-text"
                  >
                    <IconRefresh size={13} />
                    Retry
                  </button>
                )}
                {onRemoveItem && (
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Remove ${item.name}`}
                    class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger-text"
                  >
                    <IconTrash size={14} />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
