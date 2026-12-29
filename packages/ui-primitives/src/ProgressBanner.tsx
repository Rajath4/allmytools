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
      class="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 dark:border-indigo-800/70 dark:bg-indigo-950/40"
    >
      <div class="mb-2 flex items-center justify-between gap-2 text-xs font-medium text-indigo-900 dark:text-indigo-200">
        <span class="truncate">{message}</span>
        <div class="flex shrink-0 items-center gap-2">
          {telemetry && <span class="text-[11px] text-indigo-700 tabular-nums dark:text-indigo-300">{telemetry}</span>}
          <span class="font-semibold tabular-nums">{clamped}%</span>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              class="cursor-pointer rounded border border-indigo-300 px-1.5 py-0.5 text-[10px] font-semibold hover:bg-indigo-100 dark:border-indigo-700 dark:hover:bg-indigo-900"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
      <div class="h-1.5 w-full overflow-hidden rounded-full bg-indigo-200/80 dark:bg-indigo-900">
        <div
          class="h-full rounded-full bg-indigo-600 transition-all duration-150 dark:bg-indigo-400"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
