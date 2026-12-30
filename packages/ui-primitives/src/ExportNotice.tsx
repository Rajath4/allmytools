import { useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';

export interface ExportNoticeProps {
  fileName: string;
  sizeBytes?: number;
  detail?: string;
}

/**
 * Calm, verified post-export confirmation bar with exact filename, byte telemetry,
 * and a zero-tracking native share / clean canonical URL copy button.
 */
export function ExportNotice({ fileName, sizeBytes, detail }: ExportNoticeProps) {
  const [copied, setCopied] = useState(false);
  const savedLabel = (typeof document !== 'undefined' ? document.body?.dataset.amtSaved : '') || 'Saved';
  const uploadedLabel = (typeof document !== 'undefined' ? document.body?.dataset.amtUploaded : '') || '0 B uploaded';

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    const cleanUrl = `${window.location.origin}${window.location.pathname}`;
    const title = document.title.split('|')[0]?.trim() || 'allmytools.app';
    try {
      if (typeof navigator.share === 'function' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
        await navigator.share({ title, url: cleanUrl });
        return;
      }
      await navigator.clipboard.writeText(cleanUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore user-cancelled share sheet or denied clipboard
    }
  };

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
      <div class="flex shrink-0 items-center gap-2.5">
        <span class="font-mono text-[11px] font-semibold">{uploadedLabel}</span>
        <button
          type="button"
          onClick={handleShare}
          aria-label="Share tool link"
          class="inline-flex cursor-pointer items-center gap-1 rounded border border-verified/30 bg-surface/70 px-2 py-0.5 font-mono text-[10px] font-semibold text-verified-text transition-colors duration-100 hover:border-verified hover:bg-surface"
        >
          {copied ? 'Copied' : 'Share'}
        </button>
      </div>
    </div>
  );
}
