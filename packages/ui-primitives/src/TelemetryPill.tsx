export type TelemetryTone = 'ready' | 'compute' | 'warn';

export interface TelemetryPillProps {
  label: string;
  tone?: TelemetryTone;
}

export function TelemetryPill({ label, tone = 'ready' }: TelemetryPillProps) {
  const palette =
    tone === 'compute'
      ? 'border-accent/30 bg-accent-soft text-accent-text'
      : tone === 'warn'
        ? 'border-warn/30 bg-warn-soft text-warn-text'
        : 'border-verified/25 bg-verified-soft text-verified-text';

  const dot =
    tone === 'compute'
      ? 'bg-accent animate-pulse'
      : tone === 'warn'
        ? 'bg-warn'
        : 'bg-verified';

  return (
    <span class={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums ${palette}`}>
      <span class={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
      <span>{label}</span>
    </span>
  );
}
