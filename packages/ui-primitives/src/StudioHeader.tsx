import { TelemetryPill, type TelemetryTone } from './TelemetryPill';

export interface StudioHeaderProps {
  meta: string;
  telemetryLabel: string;
  telemetryTone?: TelemetryTone;
  onReset?: () => void;
  resetLabel?: string;
}

/**
 * Unified top-of-studio status & action strip shared across every utility.
 * Keeps file telemetry, live compute indicator, and 1-click Reset consistent on all devices.
 */
export function StudioHeader({
  meta,
  telemetryLabel,
  telemetryTone = 'ready',
  onReset,
  resetLabel,
}: StudioHeaderProps) {
  const effectiveReset = resetLabel || (typeof document !== 'undefined' ? document.body?.dataset.amtReset : '') || 'Reset';
  return (
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
      <span class="min-w-0 text-xs font-medium text-ink-muted tabular-nums sm:truncate" title={meta}>
        {meta}
      </span>
      <div class="flex shrink-0 items-center gap-2">
        <TelemetryPill label={telemetryLabel} tone={telemetryTone} />
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            class="inline-flex min-h-[28px] cursor-pointer items-center rounded-md border border-line-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-2 transition-colors duration-100 hover:border-ink/40 hover:text-ink"
          >
            {effectiveReset}
          </button>
        )}
      </div>
    </div>
  );
}
