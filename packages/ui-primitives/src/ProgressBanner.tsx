export interface ProgressBannerProps {
  percent: number;
  message: string;
  telemetry?: string;
  onCancel?: () => void;
}

export function ProgressBanner({ percent, message, telemetry, onCancel }: ProgressBannerProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      role="status"
      aria-live="polite"
      class="rounded-lg border border-line-strong bg-surface p-3.5"
    >
      <div class="mb-2 flex items-center justify-between gap-2 text-xs font-medium text-ink">
        <span class="truncate">{message}</span>
        <div class="flex shrink-0 items-center gap-2 font-mono">
          {telemetry && <span class="text-[11px] text-ink-muted tabular-nums">{telemetry}</span>}
          <span class="font-semibold text-accent-text tabular-nums">{clamped}%</span>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              class="cursor-pointer rounded border border-line-strong px-1.5 py-0.5 font-sans text-[10px] font-semibold text-ink-2 hover:border-ink/40 hover:text-ink"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
      <div class="h-1 w-full overflow-hidden rounded-full bg-surface-muted">
        <div
          class="h-full rounded-full bg-accent transition-all duration-100"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
