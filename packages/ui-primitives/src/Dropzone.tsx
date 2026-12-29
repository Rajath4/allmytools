import { useRef, useState, useEffect } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import { IconUpload, IconSparklesFallback } from './dropzone-helpers';

export interface DropzoneProps {
  accept: string;
  multiple?: boolean;
  maxFileSizeMB?: number;
  maxBatchCount?: number;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  badgeText?: string;
  sampleLabel?: string;
  sampleUrl?: string;
  sampleName?: string;
  secondarySampleLabel?: string;
  secondarySampleUrl?: string;
  secondarySampleName?: string;
  onFiles: (files: File[]) => void;
  onError?: (msg: string) => void;
  compact?: boolean;
  testId?: string;
}

export function Dropzone({
  accept,
  multiple = false,
  maxFileSizeMB = 250,
  maxBatchCount = 50,
  title = 'Drop files here — or paste Ctrl+V',
  subtitle = 'Processed 100% locally in your browser · Zero uploads · Zero watermarks',
  ctaLabel = 'Choose Files Locally',
  badgeText,
  sampleLabel,
  sampleUrl,
  sampleName,
  secondarySampleLabel,
  secondarySampleUrl,
  secondarySampleName,
  onFiles,
  onError,
  compact = false,
  testId = 'smart-dropzone',
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);

  const validateAndEmit = (incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    if (arr.length === 0) return;

    const maxBytes = maxFileSizeMB * 1024 * 1024;
    const valid: File[] = [];
    for (const f of arr) {
      if (f.size > maxBytes) {
        onError?.(`${f.name} (${formatBytes(f.size)}) exceeds the ${maxFileSizeMB} MB safety limit for this device.`);
        continue;
      }
      valid.push(f);
      if (!multiple && valid.length >= 1) break;
      if (multiple && valid.length >= maxBatchCount) {
        if (arr.length > maxBatchCount) {
          onError?.(`Loaded the first ${maxBatchCount} files (batch cap).`);
        }
        break;
      }
    }
    if (valid.length > 0) onFiles(valid);
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.files;
      if (items && items.length > 0) {
        e.preventDefault();
        validateAndEmit(items);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  const handleSample = async (url?: string, name?: string) => {
    if (!url || loadingSample) return;
    setLoadingSample(true);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to load sample (${res.status})`);
      const blob = await res.blob();
      const file = new File([blob], name || url.split('/').pop() || 'sample', {
        type: blob.type || (url.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
      });
      onFiles([file]);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Unable to load sample file.');
    } finally {
      setLoadingSample(false);
    }
  };

  return (
    <div
      data-testid={testId}
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragActive(false);
        if (e.dataTransfer?.files?.length) validateAndEmit(e.dataTransfer.files);
      }}
      class={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-all duration-150 ${
        compact ? 'min-h-[168px] px-5 py-6' : 'min-h-[256px] px-6 py-10 sm:min-h-[276px]'
      } ${
        dragActive
          ? 'border-teal-500 bg-teal-50/70 shadow-sm dark:border-teal-400 dark:bg-teal-950/30'
          : 'border-teal-600/45 bg-slate-50/70 hover:border-teal-600 hover:bg-teal-50/35 dark:border-teal-500/40 dark:bg-slate-900/50 dark:hover:border-teal-400 dark:hover:bg-slate-900/80'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        class="sr-only"
        aria-label={ctaLabel}
        onChange={(e) => {
          const input = e.currentTarget;
          if (input.files?.length) validateAndEmit(input.files);
          input.value = '';
        }}
      />

      {badgeText && (
        <span class="mb-3 inline-flex items-center gap-1.5 rounded-full border border-teal-600/25 bg-teal-50 px-3 py-1 text-xs font-semibold tracking-wide text-teal-800 dark:border-teal-500/30 dark:bg-teal-950/60 dark:text-teal-300">
          <span class="h-1.5 w-1.5 rounded-full bg-teal-500" />
          {badgeText}
        </span>
      )}

      <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-teal-600/20 bg-white text-teal-700 shadow-xs dark:border-teal-500/30 dark:bg-slate-800 dark:text-teal-400">
        <IconUpload size={22} />
      </div>

      <p class="max-w-lg text-base font-semibold tracking-tight text-slate-900 sm:text-lg dark:text-slate-50">
        {title}
      </p>
      <p class="mt-1.5 max-w-md text-xs text-slate-600 sm:text-sm dark:text-slate-300">{subtitle}</p>

      <div class="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          class="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 active:scale-[0.98] dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
        >
          {ctaLabel}
        </button>

        {sampleUrl && (
          <button
            type="button"
            disabled={loadingSample}
            onClick={() => handleSample(sampleUrl, sampleName)}
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:border-teal-500 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-teal-400 dark:hover:text-teal-300"
          >
            <IconSparklesFallback size={14} />
            {loadingSample ? 'Loading sample…' : sampleLabel || 'Try with Sample'}
          </button>
        )}

        {secondarySampleUrl && (
          <button
            type="button"
            disabled={loadingSample}
            onClick={() => handleSample(secondarySampleUrl, secondarySampleName)}
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:border-teal-500 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:text-teal-300"
          >
            {secondarySampleLabel || 'Try Sample 2'}
          </button>
        )}
      </div>

      <p class="mt-4 text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
        Up to {maxFileSizeMB} MB/file{multiple ? ` · Max ${maxBatchCount} files` : ''} · Works offline after load
      </p>
    </div>
  );
}
