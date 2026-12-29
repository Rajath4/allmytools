export interface TelemetryPillProps {
  label: string;
  tone?: 'ready' | 'compute' | 'warn';
}

export function TelemetryPill({ label, tone = 'ready' }: TelemetryPillProps) {
  const palette =
    tone === 'compute'
      ? 'border-indigo-500/30 bg-indigo-50 text-indigo-800 dark:border-indigo-400/30 dark:bg-indigo-950/50 dark:text-indigo-300'
      : tone === 'warn'
        ? 'border-amber-500/30 bg-amber-50 text-amber-800 dark:border-amber-400/30 dark:bg-amber-950/50 dark:text-amber-300'
        : 'border-teal-600/25 bg-teal-50 text-teal-800 dark:border-teal-500/30 dark:bg-teal-950/50 dark:text-teal-300';

  const dot =
    tone === 'compute'
      ? 'bg-indigo-500 animate-pulse'
      : tone === 'warn'
        ? 'bg-amber-500'
        : 'bg-teal-500';

  return (
    <span class={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tabular-nums ${palette}`}>
      <span class={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
