import { useLayoutEffect, useState } from 'preact/hooks';
import { ToolIcon, IconClose } from './icons';

export interface UnlockPdfModalProps {
  fileName: string;
  error?: string | null;
  busy?: boolean;
  onSubmit: (password: string) => void;
  onCancel: () => void;
}

export function UnlockPdfModal({ fileName, error, busy = false, onSubmit, onCancel }: UnlockPdfModalProps) {
  const [password, setPassword] = useState('');

  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [busy, onCancel]);

  return (
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-modal-title"
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        class="w-full max-w-md rounded-xl border border-line-strong bg-surface p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <div class="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink">
              <ToolIcon name="lock" size={17} />
            </div>
            <div class="min-w-0">
              <h2 id="unlock-modal-title" class="text-sm font-semibold text-ink">
                Password-Protected PDF
              </h2>
              <p class="truncate font-mono text-xs text-ink-muted">{fileName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            class="cursor-pointer rounded-md p-1 text-ink-muted hover:bg-surface-subtle hover:text-ink"
          >
            <IconClose size={16} />
          </button>
        </div>

        <p class="mt-3 text-xs leading-relaxed text-ink-2">
          Enter the document password to decrypt locally in memory via QPDF. Your password never leaves this device.
        </p>

        <form
          class="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (password) onSubmit(password);
          }}
        >
          <input
            type="password"
            value={password}
            onInput={(e) => setPassword(e.currentTarget.value)}
            placeholder="Document password"
            autoFocus
            class="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
          {error && <p class="text-xs font-medium text-danger-text">{error}</p>}
          <div class="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onCancel}
              class="min-h-[38px] cursor-pointer rounded-lg border border-line-strong px-3.5 py-2 text-xs font-medium text-ink-2 hover:bg-surface-subtle hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!password || busy}
              class="min-h-[38px] cursor-pointer rounded-lg bg-action px-4 py-2 text-xs font-semibold text-action-ink hover:bg-action-hover disabled:opacity-50"
            >
              {busy ? 'Decrypting…' : 'Unlock & Continue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
