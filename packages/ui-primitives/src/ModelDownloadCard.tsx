import { formatBytes } from '@allmytools/core-shell/client';
import { IconCheck, IconShield } from './icons';

export interface ModelDownloadCardProps {
  modelName: string;
  sizeBytes: number;
  hardwareLabel: string;
  status: 'idle' | 'downloading' | 'verifying' | 'cached' | 'error';
  loadedBytes?: number;
  error?: string;
  onStart?: () => void;
  onCancel?: () => void;
}

export function ModelDownloadCard({
  modelName,
  sizeBytes,
  hardwareLabel,
  status,
  loadedBytes = 0,
  error,
  onStart,
  onCancel,
}: ModelDownloadCardProps) {
  const pct = sizeBytes > 0 ? Math.min(100, Math.round((loadedBytes / sizeBytes) * 100)) : 0;

  return (
    <div class="rounded-xl border border-line bg-surface p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
          <span class="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink">
            <IconShield size={15} />
          </span>
          <div>
            <p class="text-xs font-semibold text-ink">{modelName}</p>
            <p class="font-mono text-[11px] text-ink-muted tabular-nums">
              {formatBytes(sizeBytes)} · SHA-256 Verified · {hardwareLabel}
            </p>
          </div>
        </div>

        {status === 'cached' && (
          <span class="inline-flex items-center gap-1 rounded-md border border-verified/30 bg-verified-soft px-2 py-1 font-mono text-[11px] font-semibold text-verified-text">
            <IconCheck size={12} />
            Cached Offline
          </span>
        )}

        {status === 'idle' && onStart && (
          <button
            type="button"
            onClick={onStart}
            class="min-h-9 cursor-pointer rounded-lg bg-action px-3.5 py-1.5 text-xs font-semibold text-action-ink transition-colors hover:bg-action-hover"
          >
            Load Model ({formatBytes(sizeBytes)})
          </button>
        )}

        {(status === 'downloading' || status === 'verifying') && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-2 hover:border-danger hover:text-danger-text"
          >
            Cancel
          </button>
        )}
      </div>

      {(status === 'downloading' || status === 'verifying') && (
        <div class="mt-3 space-y-1.5" aria-live="polite">
          <div class="flex items-center justify-between font-mono text-[11px] text-ink-muted tabular-nums">
            <span>{status === 'verifying' ? 'Verifying SHA-256 digest…' : 'Caching locally to OPFS…'}</span>
            <span>
              {formatBytes(loadedBytes)} / {formatBytes(sizeBytes)} ({pct}%)
            </span>
          </div>
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
            <div class="h-full bg-accent transition-[width] duration-150" style={{ width: `${status === 'verifying' ? 100 : pct}%` }} />
          </div>
        </div>
      )}

      {status === 'error' && error && (
        <p role="alert" class="mt-2.5 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}
