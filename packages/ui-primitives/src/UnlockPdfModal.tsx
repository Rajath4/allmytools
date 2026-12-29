import { useState } from 'preact/hooks';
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

  return (
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-modal-title"
    >
      <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-400">
              <ToolIcon name="lock" size={18} />
            </div>
            <div>
              <h2 id="unlock-modal-title" class="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Password-Protected PDF
              </h2>
              <p class="truncate text-xs text-slate-600 dark:text-slate-400">{fileName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            class="cursor-pointer rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <IconClose size={16} />
          </button>
        </div>

        <p class="mt-3 text-xs text-slate-600 dark:text-slate-300">
          Enter the document password to unlock it <strong>100% locally in RAM</strong> via QPDF 12.4.4 WASM. Your password never leaves this device.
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
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          {error && <p class="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
          <div class="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onCancel}
              class="cursor-pointer rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!password || busy}
              class="cursor-pointer rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950"
            >
              {busy ? 'Decrypting…' : 'Unlock & Continue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
