import { useRef, useState, useEffect } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { formatBytes } from '@allmytools/core-shell/client';
import { IconUpload } from './icons';
import { WindowDropOverlay } from './WindowDropOverlay';

export interface DropzoneProps {
  accept: string;
  multiple?: boolean;
  maxFileSizeMB?: number;
  maxBatchCount?: number;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  sampleLabel?: string;
  sampleUrl?: string;
  sampleName?: string;
  secondarySampleLabel?: string;
  secondarySampleUrl?: string;
  secondarySampleName?: string;
  onFiles: (files: File[]) => void;
  onError?: (msg: string) => void;
  compact?: boolean;
  fullHeight?: boolean;
  embedded?: boolean;
  footerSlot?: ComponentChildren;
  testId?: string;
}

export function Dropzone({
  accept,
  multiple = false,
  maxFileSizeMB = 250,
  maxBatchCount = 50,
  title = 'Drop files here, or paste (Ctrl+V)',
  subtitle = 'Processed locally in your browser. Zero uploads.',
  ctaLabel = 'Select Files',
  sampleLabel,
  sampleUrl,
  sampleName,
  secondarySampleLabel,
  secondarySampleUrl,
  secondarySampleName,
  onFiles,
  onError,
  compact = false,
  fullHeight = false,
  embedded = false,
  footerSlot,
  testId = 'smart-dropzone',
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [pasteKey, setPasteKey] = useState('Ctrl+V');

  useEffect(() => {
    const apple = /Mac|iPhone|iPad|iPod/.test(navigator.platform) || /Mac OS X/.test(navigator.userAgent);
    if (apple) setPasteKey('⌘V');
  }, []);

  const displayTitle = title.replace(/Ctrl\+V/g, pasteKey);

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
          onError?.(`Loaded the first ${maxBatchCount} files (batch limit).`);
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
      const fileName = name || url.split('/').pop() || 'sample';
      const lower = fileName.toLowerCase();
      const fallbackType = lower.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg';
      const file = new File([blob], fileName, {
        type: blob.type && blob.type !== 'application/octet-stream' ? blob.type : fallbackType,
      });
      onFiles([file]);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Unable to load sample file.');
    } finally {
      setLoadingSample(false);
    }
  };

  return (
    <>
      <WindowDropOverlay onFiles={validateAndEmit} label={displayTitle} />
      <div
        data-testid={testId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          (e as unknown as { __amtHandled?: boolean }).__amtHandled = true;
          setDragActive(false);
          if (e.dataTransfer?.files?.length) validateAndEmit(e.dataTransfer.files);
        }}
        class={`bg-workbench-grid relative flex flex-col items-center justify-center text-center transition-colors duration-100 ${
          fullHeight ? 'h-full flex-1 ' : ''
        }${
          compact ? 'min-h-[168px] px-5 py-6' : 'min-h-[256px] px-6 py-9 sm:min-h-[276px] sm:px-9'
        } ${
          embedded
            ? dragActive
              ? 'bg-accent-soft/70'
              : 'bg-surface'
            : dragActive
              ? 'shadow-workbench rounded-2xl border border-dashed border-accent bg-accent-soft/70'
              : 'shadow-workbench rounded-2xl border border-dashed border-line-strong bg-surface hover:border-ink/40'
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

        <div
          class={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl border transition-colors duration-100 ${
            dragActive
              ? 'border-accent bg-accent text-accent-ink'
              : 'border-line bg-surface-subtle text-ink'
          }`}
        >
          <IconUpload size={20} />
        </div>

        <p class="max-w-lg text-base font-semibold tracking-tight text-ink sm:text-lg">
          {displayTitle}
        </p>
        <p class="mt-1.5 max-w-md text-xs leading-relaxed text-ink-2 sm:text-[13px]">{subtitle}</p>

        <div class="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            class="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-action px-6 py-2.5 text-sm font-semibold text-action-ink shadow-[0_1px_0_rgba(255,255,255,0.12)_inset,0_2px_6px_rgba(0,0,0,0.14)] transition-all duration-100 hover:bg-action-hover active:scale-[0.99]"
          >
            <IconUpload size={15} />
            <span>{ctaLabel}</span>
          </button>

          {sampleUrl && (
            <button
              type="button"
              disabled={loadingSample}
              onClick={() => handleSample(sampleUrl, sampleName)}
              class="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors duration-100 hover:border-ink/40 hover:bg-surface-subtle disabled:opacity-50"
            >
              {loadingSample ? 'Loading sample…' : sampleLabel || 'Try Sample'}
            </button>
          )}

          {secondarySampleUrl && (
            <button
              type="button"
              disabled={loadingSample}
              onClick={() => handleSample(secondarySampleUrl, secondarySampleName)}
              class="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-sm font-medium text-ink-2 transition-colors duration-100 hover:border-ink/40 hover:text-ink disabled:opacity-50"
            >
              {secondarySampleLabel || 'Add Sample'}
            </button>
          )}
        </div>

        <p class="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
          <span class="whitespace-nowrap">Max {maxFileSizeMB} MB/file</span>
          {multiple && (
            <>
              <span aria-hidden="true">·</span>
              <span class="whitespace-nowrap">Up to {maxBatchCount} files</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span class="whitespace-nowrap">Offline-ready</span>
        </p>

        {footerSlot && (
          <div class="mt-5 w-full border-t border-line pt-4">
            {footerSlot}
          </div>
        )}
      </div>
    </>
  );
}
