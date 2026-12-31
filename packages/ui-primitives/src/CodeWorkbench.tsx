import { useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import { IconCheck, IconCopy, IconDownload, IconTrash } from './icons';

export interface CodeWorkbenchProps {
  label: string;
  value: string;
  onChange?: (next: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  downloadName?: string;
  downloadMime?: string;
  minHeightClass?: string;
  statusText?: string;
  onFileDropText?: (text: string, fileName: string) => void;
}

export function CodeWorkbench({
  label,
  value,
  onChange,
  readOnly = false,
  placeholder = '',
  downloadName,
  downloadMime = 'text/plain;charset=utf-8',
  minHeightClass = 'min-h-[320px]',
  statusText,
  onFileDropText,
}: CodeWorkbenchProps) {
  const [copied, setCopied] = useState(false);

  const lineCount = value ? value.split('\n').length : 0;
  const byteSize = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(value).byteLength : value.length;

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    if (!value || !downloadName) return;
    const blob = new Blob([value], { type: downloadMime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDrop = async (e: DragEvent) => {
    if (readOnly || !onFileDropText) return;
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    e.preventDefault();
    const text = await file.text();
    onFileDropText(text, file.name);
  };

  return (
    <div
      class="flex flex-col overflow-hidden rounded-xl border border-line bg-surface"
      onDragOver={(e) => {
        if (!readOnly && onFileDropText) e.preventDefault();
      }}
      onDrop={handleDrop}
    >
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-subtle px-3.5 py-2">
        <div class="flex items-center gap-2">
          <span class="font-mono text-[11px] font-semibold tracking-wider text-ink uppercase">{label}</span>
          <span class="font-mono text-[11px] text-ink-muted tabular-nums">
            {lineCount} lines · {formatBytes(byteSize)}
          </span>
          {statusText && <span class="font-mono text-[11px] text-verified-text">{statusText}</span>}
        </div>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!value}
            onClick={handleCopy}
            class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink disabled:opacity-40"
          >
            {copied ? <IconCheck size={12} /> : <IconCopy size={12} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          {downloadName && (
            <button
              type="button"
              disabled={!value}
              onClick={handleDownload}
              class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink disabled:opacity-40"
            >
              <IconDownload size={12} />
              Save
            </button>
          )}
          {!readOnly && onChange && value && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label={`Clear ${label}`}
              class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-muted transition-colors hover:border-danger hover:text-danger-text"
            >
              <IconTrash size={12} />
            </button>
          )}
        </div>
      </div>

      <textarea
        value={value}
        readOnly={readOnly}
        spellCheck={false}
        placeholder={placeholder}
        aria-label={label}
        onInput={(e) => onChange?.((e.currentTarget as HTMLTextAreaElement).value)}
        class={`${minHeightClass} w-full flex-1 resize-y bg-surface p-3.5 font-mono text-xs leading-relaxed text-ink outline-none placeholder:text-ink-muted`}
      />
    </div>
  );
}
