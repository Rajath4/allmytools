import type { ComponentChildren } from 'preact';

export type AlertTone = 'error' | 'warn' | 'info' | 'success';

export interface AlertBannerProps {
  tone?: AlertTone;
  children: ComponentChildren;
}

const TONE_CLASSES: Record<AlertTone, string> = {
  error: 'border-danger/30 bg-danger-soft text-danger-text',
  warn: 'border-warn/30 bg-warn-soft text-warn-text',
  info: 'border-line-strong bg-surface-subtle text-ink-2',
  success: 'border-verified/30 bg-verified-soft text-verified-text',
};

export function AlertBanner({ tone = 'error', children }: AlertBannerProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      class={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${TONE_CLASSES[tone]}`}
    >
      {children}
    </div>
  );
}
