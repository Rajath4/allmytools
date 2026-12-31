import { useMemo, useState } from 'preact/hooks';
import {
  AlertBanner,
  CodeWorkbench,
  StudioHeader,
  IconCheck,
  IconCopy,
} from '@allmytools/ui-primitives';
import {
  parseHexColor,
  rgbToHsl,
  rgbToOklch,
  runTransformPipeline,
  wcagContrastRatio,
  type TransformOpId,
} from './engine';

export interface EncodeTransformLabProps {
  initialConfig?: Record<string, unknown>;
}

const OP_CATALOG: Array<{ id: TransformOpId; label: string }> = [
  { id: 'base64-encode', label: 'Base64 Encode' },
  { id: 'base64-decode', label: 'Base64 Decode' },
  { id: 'base64url-encode', label: 'Base64URL Encode' },
  { id: 'base64url-decode', label: 'Base64URL Decode' },
  { id: 'url-encode', label: 'URL Encode' },
  { id: 'url-decode', label: 'URL Decode' },
  { id: 'html-encode', label: 'HTML Escape' },
  { id: 'html-decode', label: 'HTML Unescape' },
  { id: 'hex-encode', label: 'Hex Encode' },
  { id: 'hex-decode', label: 'Hex Decode' },
  { id: 'gzip-b64', label: 'Gzip → Base64' },
  { id: 'gunzip-b64', label: 'Base64 → Gunzip' },
  { id: 'rot13', label: 'ROT13' },
  { id: 'camel-case', label: 'camelCase' },
  { id: 'snake-case', label: 'snake_case' },
  { id: 'kebab-case', label: 'kebab-case' },
];

export default function EncodeTransformLabStudio({ initialConfig }: EncodeTransformLabProps) {
  const [tab, setTab] = useState<'pipeline' | 'color'>(initialConfig?.tab === 'color' ? 'color' : 'pipeline');
  const [input, setInput] = useState('https://allmytools.app/dev-tools?mode=local&uploads=0');
  const [recipe, setRecipe] = useState<TransformOpId[]>(
    (initialConfig?.ops as TransformOpId[]) || ['base64-encode']
  );

  // Color & WCAG Contrast state
  const [fgHex, setFgHex] = useState('#141413');
  const [bgHex, setBgHex] = useState('#f6f6f3');
  const [accentHex, setAccentHex] = useState('#e24a2b');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const pipelineRes = useMemo(() => {
    try {
      return { ok: true as const, text: runTransformPipeline(input, recipe) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Transform error.' };
    }
  }, [input, recipe]);

  const colorInfo = useMemo(() => {
    try {
      const [r, g, b] = parseHexColor(accentHex);
      const oklch = rgbToOklch(r, g, b);
      const hsl = rgbToHsl(r, g, b);
      const contrast = wcagContrastRatio(fgHex, bgHex);
      const accentContrast = wcagContrastRatio(accentHex, bgHex);
      return { ok: true as const, rgb: `rgb(${r} ${g} ${b})`, hsl, oklch: oklch.css, contrast, accentContrast };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Invalid hex color.' };
    }
  }, [fgHex, bgHex, accentHex]);

  const copyStr = async (id: string, val: string) => {
    await navigator.clipboard.writeText(val);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          tab === 'pipeline'
            ? `Pipeline: ${recipe.length ? recipe.join(' → ') : 'Passthrough'} · 0 B uploaded`
            : colorInfo.ok
              ? `WCAG Ratio ${colorInfo.contrast}:1 · ${colorInfo.oklch}`
              : 'Color converter'
        }
        telemetryTone={(tab === 'pipeline' ? pipelineRes.ok : colorInfo.ok) ? 'ready' : 'warn'}
        telemetryLabel={tab === 'pipeline' ? `Local · ${recipe.length} Step${recipe.length === 1 ? '' : 's'}` : 'Local · OKLCH & WCAG 2.2'}
      />

      <div class="flex flex-wrap gap-1.5 rounded-xl border border-line bg-surface p-2 text-xs">
        <button
          type="button"
          data-testid="lab-tab-pipeline"
          onClick={() => setTab('pipeline')}
          class={`min-h-9 cursor-pointer rounded-lg px-3.5 py-1.5 font-semibold ${
            tab === 'pipeline' ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
          }`}
        >
          Chainable Encoder &amp; Base64 Lab
        </button>
        <button
          type="button"
          data-testid="lab-tab-color"
          onClick={() => setTab('color')}
          class={`min-h-9 cursor-pointer rounded-lg px-3.5 py-1.5 font-semibold ${
            tab === 'color' ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
          }`}
        >
          OKLCH &amp; WCAG Color Studio
        </button>
      </div>

      {tab === 'pipeline' ? (
        <div class="space-y-4">
          <div class="space-y-3 rounded-xl border border-line bg-surface p-4 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="font-mono text-[11px] font-semibold text-ink uppercase">Active Recipe Chain</span>
              <div class="flex flex-wrap items-center gap-1.5">
                {recipe.length === 0 && <span class="text-ink-muted">No steps — click an operation below to chain</span>}
                {recipe.map((op, idx) => (
                  <span
                    key={`${op}-${idx}`}
                    class="inline-flex items-center gap-1 rounded-md border border-accent bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-accent-text"
                  >
                    {idx + 1}. {OP_CATALOG.find((o) => o.id === op)?.label || op}
                    <button
                      type="button"
                      aria-label={`Remove ${op}`}
                      onClick={() => setRecipe((prev) => prev.filter((_, i) => i !== idx))}
                      class="ml-1 cursor-pointer hover:text-ink"
                    >
                      ×
                    </button>
                  </span>
                ))}
                {recipe.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRecipe([])}
                    class="ml-1 cursor-pointer text-[11px] text-ink-muted hover:text-ink"
                  >
                    Clear Chain
                  </button>
                )}
              </div>
            </div>

            <div class="flex flex-wrap gap-1.5 border-t border-line pt-3">
              {OP_CATALOG.map((op) => (
                <button
                  key={op.id}
                  type="button"
                  data-testid={`op-${op.id}`}
                  onClick={() => setRecipe((prev) => [...prev, op.id])}
                  class="min-h-8 cursor-pointer rounded-md border border-line bg-surface-subtle px-2.5 py-1 font-mono text-[11px] text-ink-2 transition-colors hover:border-accent hover:text-accent-text"
                >
                  + {op.label}
                </button>
              ))}
            </div>
          </div>

          {!pipelineRes.ok && <AlertBanner tone="error">{pipelineRes.error}</AlertBanner>}

          <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <CodeWorkbench
              label="Input Payload"
              value={input}
              onChange={setInput}
              minHeightClass="min-h-[300px]"
              onFileDropText={(text) => setInput(text)}
            />
            <CodeWorkbench
              label="Transformed Output"
              value={pipelineRes.ok ? pipelineRes.text : ''}
              readOnly
              statusText={pipelineRes.ok ? `${pipelineRes.text.length} chars` : 'Decode Error'}
              downloadName="transformed.txt"
              minHeightClass="min-h-[300px]"
            />
          </div>
        </div>
      ) : (
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="space-y-4 lg:col-span-7">
            {/* Live Contrast Preview Card */}
            <div
              class="rounded-xl border border-line p-6 transition-colors"
              style={{ backgroundColor: bgHex, color: fgHex }}
            >
              <p class="font-mono text-[11px] font-semibold tracking-wider uppercase opacity-75">
                Live WCAG 2.2 Optical Preview
              </p>
              <h3 class="mt-2 text-2xl font-bold tracking-tight">
                Enterprise typography contrast check
              </h3>
              <p class="mt-2 text-sm leading-relaxed opacity-90">
                Body text at 14px requires at least 4.5:1 contrast for WCAG AA and 7.0:1 for WCAG AAA accessibility compliance.
              </p>
              <span
                class="mt-4 inline-flex rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white"
                style={{ backgroundColor: accentHex }}
              >
                Primary Signal Accent
              </span>
            </div>

            {colorInfo.ok && (
              <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {[
                  { id: 'hex', label: 'HEX (Accent)', val: accentHex.toUpperCase() },
                  { id: 'oklch', label: 'OKLCH (Tailwind v4)', val: colorInfo.oklch },
                  { id: 'rgb', label: 'RGB', val: colorInfo.rgb },
                  { id: 'hsl', label: 'HSL', val: colorInfo.hsl },
                ].map((row) => (
                  <div key={row.id} class="flex items-center justify-between rounded-xl border border-line bg-surface p-3.5">
                    <div>
                      <p class="font-mono text-[10px] font-semibold text-ink-muted uppercase">{row.label}</p>
                      <p data-testid={`color-${row.id}`} class="mt-0.5 font-mono text-xs font-bold text-ink">
                        {row.val}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyStr(row.id, row.val)}
                      class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-line bg-surface-subtle text-ink-2 hover:text-ink"
                      aria-label={`Copy ${row.label}`}
                    >
                      {copiedId === row.id ? <IconCheck size={13} /> : <IconCopy size={13} />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside class="lg:col-span-5">
            <div class="space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
              {[
                ['Foreground Text', fgHex, setFgHex],
                ['Background Surface', bgHex, setBgHex],
                ['Accent / Brand Token', accentHex, setAccentHex],
              ].map(([label, val, setter]) => (
                <div key={label as string} class="flex items-center justify-between gap-3">
                  <span class="font-semibold text-ink">{label as string}</span>
                  <div class="flex items-center gap-2">
                    <input
                      type="color"
                      value={val as string}
                      onInput={(e) => (setter as (v: string) => void)((e.currentTarget as HTMLInputElement).value)}
                      class="h-8 w-10 cursor-pointer rounded border border-line bg-surface p-0.5"
                    />
                    <input
                      type="text"
                      value={val as string}
                      onInput={(e) => (setter as (v: string) => void)((e.currentTarget as HTMLInputElement).value)}
                      class="h-8 w-24 rounded border border-line-strong bg-surface-subtle px-2 font-mono text-xs text-ink uppercase"
                    />
                  </div>
                </div>
              ))}

              {colorInfo.ok && (
                <div class="space-y-2 border-t border-line pt-4">
                  <div class="flex items-center justify-between">
                    <span class="font-semibold text-ink">Text Contrast Ratio</span>
                    <span data-testid="wcag-ratio" class="font-mono text-base font-bold text-ink tabular-nums">
                      {colorInfo.contrast}:1
                    </span>
                  </div>
                  <div class="grid grid-cols-3 gap-1.5 text-center font-mono text-[11px] font-semibold">
                    {[
                      ['AA Large (>=3:1)', colorInfo.contrast >= 3],
                      ['AA Body (>=4.5:1)', colorInfo.contrast >= 4.5],
                      ['AAA (>=7:1)', colorInfo.contrast >= 7],
                    ].map(([lbl, pass]) => (
                      <div
                        key={lbl as string}
                        class={`rounded-lg border px-2 py-2 ${
                          pass
                            ? 'border-verified/30 bg-verified-soft text-verified-text'
                            : 'border-danger/30 bg-danger-soft text-danger-text'
                        }`}
                      >
                        {pass ? 'PASS' : 'FAIL'}
                        <div class="mt-0.5 text-[9px] font-normal opacity-80">{lbl as string}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
