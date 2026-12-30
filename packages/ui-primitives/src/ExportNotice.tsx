import { formatBytes } from '@allmytools/core-shell/client';

export interface ExportNoticeProps {
  fileName: string;
  sizeBytes?: number;
  detail?: string;
}

/**
 * Calm, verified post-export confirmation bar with exact filename and byte telemetry.
 */
export function ExportNotice({ fileName, sizeBytes, detail }: ExportNoticeProps) {
  const savedLabel = (typeof document !== 'undefined' ? document.body?.dataset.amtSaved : '') || 'Saved';
  const uploadedLabel = (typeof document !== 'undefined' ? document.body?.dataset.amtUploaded : '') || '0 B uploaded';
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="export-notice"
      class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-verified/30 bg-verified-soft px-3.5 py-2.5 text-xs text-verified-text"
    >
      <div class="flex min-w-0 items-center gap-2">
        <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-verified" />
        <span class="truncate font-medium">
          {savedLabel} <strong class="font-mono">{fileName}</strong>
          {sizeBytes !== undefined ? <span class="font-mono tabular-nums"> ({formatBytes(sizeBytes)})</span> : null}
          {detail ? ` · ${detail}` : ''}
        </span>
      </div>
      <span class="shrink-0 font-mono text-[11px] font-semibold">{uploadedLabel}</span>
    </div>
  );
}
