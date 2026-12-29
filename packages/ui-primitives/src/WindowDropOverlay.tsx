import { useEffect, useRef, useState } from 'preact/hooks';
import { IconUpload } from './icons';

export interface WindowDropOverlayProps {
  onFiles: (files: File[]) => void;
  label?: string;
  disabled?: boolean;
}

function hasOsFiles(dt: DataTransfer | null): boolean {
  if (!dt) return false;
  if (dt.types && Array.from(dt.types).includes('Files')) return true;
  return Boolean(dt.files && dt.files.length > 0);
}

/**
 * Full-viewport OS file drag-and-drop listener.
 * Prevents accidental browser file navigation when dropping anywhere on the page
 * while ignoring internal DOM drags (such as PDF page reordering).
 */
export function WindowDropOverlay({
  onFiles,
  label = 'Drop files anywhere to process locally',
  disabled = false,
}: WindowDropOverlayProps) {
  const [active, setActive] = useState(false);
  const depthRef = useRef(0);
  const onFilesRef = useRef(onFiles);
  onFilesRef.current = onFiles;

  useEffect(() => {
    if (disabled) return;

    const onDragEnter = (e: DragEvent) => {
      if (!hasOsFiles(e.dataTransfer)) return;
      e.preventDefault();
      depthRef.current += 1;
      setActive(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasOsFiles(e.dataTransfer)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    };

    const onDragLeave = (e: DragEvent) => {
      if (depthRef.current <= 0) return;
      e.preventDefault();
      depthRef.current = Math.max(0, depthRef.current - 1);
      if (depthRef.current === 0) setActive(false);
    };

    const onDrop = (e: DragEvent) => {
      if (!hasOsFiles(e.dataTransfer)) return;
      e.preventDefault();
      depthRef.current = 0;
      setActive(false);
      // If a child dropzone already consumed this drop, respect defaultPrevented marker
      if ((e as unknown as { __amtHandled?: boolean }).__amtHandled) return;
      const files = Array.from(e.dataTransfer?.files || []);
      if (files.length > 0) onFilesRef.current(files);
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);

    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [disabled]);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-3 z-50 flex items-center justify-center rounded-xl border-2 border-dashed border-accent bg-canvas/90 backdrop-blur-xs"
    >
      <div class="flex flex-col items-center gap-2.5 rounded-xl border border-line bg-surface px-8 py-6 shadow-xl">
        <div class="flex h-11 w-11 items-center justify-center rounded-lg bg-accent text-accent-ink">
          <IconUpload size={20} />
        </div>
        <p class="text-sm font-semibold text-ink">{label}</p>
        <p class="font-mono text-[11px] text-verified-text">0 B Uploaded · Local execution</p>
      </div>
    </div>
  );
}
