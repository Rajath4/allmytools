import { useMemo, useState } from 'preact/hooks';
import {
  AlertBanner,
  ExportNotice,
  StudioHeader,
  triggerBlobDownload,
  IconCheck,
  IconCopy,
  IconDownload,
} from '@allmytools/ui-primitives';
import { canonicalizeJson, computeLineDiff } from './engine';

export interface TextDiffStudioProps {
  initialConfig?: Record<string, unknown>;
}

const SAMPLE_LEFT = `{
  "app": "allmytools.app",
  "mode": "cloud-legacy",
  "maxUploadMB": 10,
  "features": ["compress", "convert"]
}`;

const SAMPLE_RIGHT = `{
  "features": ["compress", "convert", "diff"],
  "app": "allmytools.app",
  "mode": "local-first",
  "zeroUploads": true
}`;

export default function TextDiffStudio({ initialConfig }: TextDiffStudioProps) {
  const [left, setLeft] = useState(SAMPLE_LEFT);
  const [right, setRight] = useState(SAMPLE_RIGHT);
  const [semanticJson, setSemanticJson] = useState(Boolean(initialConfig?.semanticJson));
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [viewMode, setViewMode] = useState<'unified' | 'split'>('split');
  const [copied, setCopied] = useState(false);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const computed = useMemo(() => {
    let a = left;
    let b = right;
    let jsonErr: string | null = null;
    if (semanticJson) {
      try {
        a = canonicalizeJson(left);
        b = canonicalizeJson(right);
      } catch (err) {
        jsonErr = `Semantic JSON Diff requires valid JSON on both sides (${err instanceof Error ? err.message : 'parse error'}). Showing raw text diff.`;
      }
    }
    return { diff: computeLineDiff(a, b, { ignoreWhitespace, ignoreCase }), jsonErr };
  }, [left, right, semanticJson, ignoreWhitespace, ignoreCase]);

  const downloadPatch = () => {
    const blob = new Blob([computed.diff.unifiedPatch], { type: 'text/plain;charset=utf-8' });
    const name = 'changes.patch';
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={`+${computed.diff.added} added · −${computed.diff.removed} removed · ${computed.diff.unchanged} unchanged`}
        telemetryTone={computed.diff.added || computed.diff.removed ? 'compute' : 'ready'}
        telemetryLabel={
          computed.diff.added || computed.diff.removed
            ? `Local · ${computed.diff.added + computed.diff.removed} Changed Line${computed.diff.added + computed.diff.removed > 1 ? 's' : ''}`
            : 'Identical · 0 B Uploaded'
        }
        onReset={() => {
          setLeft('');
          setRight('');
          setExportNotice(null);
        }}
      />

      {computed.jsonErr && <AlertBanner tone="warn">{computed.jsonErr}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {/* Toolbar */}
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3.5 text-xs">
        <div class="flex flex-wrap items-center gap-3">
          <div class="inline-flex rounded-lg border border-line bg-surface-subtle p-0.5">
            {(
              [
                ['split', 'Side-by-Side'],
                ['unified', 'Unified Patch'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                class={`min-h-8 cursor-pointer rounded-md px-3 py-1 font-semibold ${
                  viewMode === id ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label class="flex cursor-pointer items-center gap-1.5 font-medium text-ink-2">
            <input type="checkbox" checked={semanticJson} onChange={(e) => setSemanticJson((e.currentTarget as HTMLInputElement).checked)} class="h-3.5 w-3.5 accent-accent" />
            Semantic JSON (Ignore Key Order)
          </label>
          <label class="flex cursor-pointer items-center gap-1.5 text-ink-2">
            <input type="checkbox" checked={ignoreWhitespace} onChange={(e) => setIgnoreWhitespace((e.currentTarget as HTMLInputElement).checked)} class="h-3.5 w-3.5 accent-accent" />
            Ignore Whitespace
          </label>
          <label class="flex cursor-pointer items-center gap-1.5 text-ink-2">
            <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase((e.currentTarget as HTMLInputElement).checked)} class="h-3.5 w-3.5 accent-accent" />
            Ignore Case
          </label>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(computed.diff.unifiedPatch);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-line bg-surface-subtle px-2.5 text-[11px] font-medium text-ink-2 hover:text-ink"
          >
            {copied ? <IconCheck size={12} /> : <IconCopy size={12} />}
            {copied ? 'Copied' : 'Copy Patch'}
          </button>
          <button
            type="button"
            data-testid="diff-download-patch-btn"
            onClick={downloadPatch}
            class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md bg-action px-3 text-[11px] font-semibold text-action-ink hover:bg-action-hover"
          >
            <IconDownload size={12} />
            Download .PATCH
          </button>
        </div>
      </div>

      {/* Editable Source Inputs */}
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[
          { label: 'Original (Left)', value: left, set: setLeft, testId: 'diff-input-left' },
          { label: 'Modified (Right)', value: right, set: setRight, testId: 'diff-input-right' },
        ].map((pane) => (
          <div key={pane.label} class="overflow-hidden rounded-xl border border-line bg-surface">
            <div class="flex items-center justify-between border-b border-line bg-surface-subtle px-3.5 py-2">
              <span class="font-mono text-[11px] font-semibold text-ink uppercase">{pane.label}</span>
              <label class="cursor-pointer font-mono text-[10px] font-medium text-ink-2 hover:text-accent-text">
                Load File
                <input
                  type="file"
                  class="sr-only"
                  onChange={async (e) => {
                    const f = (e.currentTarget as HTMLInputElement).files?.[0];
                    if (f) pane.set(await f.text());
                    (e.currentTarget as HTMLInputElement).value = '';
                  }}
                />
              </label>
            </div>
            <textarea
              data-testid={pane.testId}
              value={pane.value}
              onInput={(e) => pane.set((e.currentTarget as HTMLTextAreaElement).value)}
              rows={8}
              spellcheck={false}
              class="w-full resize-y bg-surface p-3.5 font-mono text-xs leading-relaxed text-ink outline-none"
            />
          </div>
        ))}
      </div>

      {/* Diff Output Table */}
      <div data-testid="diff-output-view" class="overflow-hidden rounded-xl border border-line bg-surface">
        <div class="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-2 font-mono text-[11px]">
          <span class="font-semibold text-ink uppercase">Comparison Output</span>
          <div class="flex gap-3 tabular-nums">
            <span class="text-verified-text">+{computed.diff.added}</span>
            <span class="text-danger-text">−{computed.diff.removed}</span>
          </div>
        </div>
        <div class="max-h-[460px] overflow-auto font-mono text-xs">
          {viewMode === 'unified' ? (
            <table class="w-full border-collapse">
              <tbody>
                {computed.diff.rows.map((r, idx) => (
                  <tr
                    key={idx}
                    class={
                      r.type === 'insert'
                        ? 'bg-verified-soft/75 text-verified-text'
                        : r.type === 'delete'
                          ? 'bg-danger-soft/75 text-danger-text'
                          : 'text-ink-2'
                    }
                  >
                    <td class="w-10 border-r border-line px-2 py-0.5 text-right text-[10px] opacity-60 select-none">
                      {r.leftNum ?? ''}
                    </td>
                    <td class="w-10 border-r border-line px-2 py-0.5 text-right text-[10px] opacity-60 select-none">
                      {r.rightNum ?? ''}
                    </td>
                    <td class="w-5 px-1.5 py-0.5 font-bold select-none">
                      {r.type === 'insert' ? '+' : r.type === 'delete' ? '−' : ' '}
                    </td>
                    <td class="px-2 py-0.5 whitespace-pre">{r.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div class="grid grid-cols-1 divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
              <div class="overflow-x-auto">
                {computed.diff.rows
                  .filter((r) => r.type !== 'insert')
                  .map((r, idx) => (
                    <div
                      key={idx}
                      class={`flex gap-2 px-3 py-0.5 ${
                        r.type === 'delete' ? 'bg-danger-soft/80 text-danger-text' : 'text-ink-2'
                      }`}
                    >
                      <span class="w-8 shrink-0 text-right text-[10px] opacity-60 select-none">{r.leftNum}</span>
                      <span class="whitespace-pre">{r.text}</span>
                    </div>
                  ))}
              </div>
              <div class="overflow-x-auto">
                {computed.diff.rows
                  .filter((r) => r.type !== 'delete')
                  .map((r, idx) => (
                    <div
                      key={idx}
                      class={`flex gap-2 px-3 py-0.5 ${
                        r.type === 'insert' ? 'bg-verified-soft/80 text-verified-text' : 'text-ink-2'
                      }`}
                    >
                      <span class="w-8 shrink-0 text-right text-[10px] opacity-60 select-none">{r.rightNum}</span>
                      <span class="whitespace-pre">{r.text}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
