import { useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import {
  AlertBanner,
  ExportNotice,
  ProgressBanner,
  StudioHeader,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import {
  BUILTIN_RECIPES,
  STEP_CATALOG,
  packageWorkflowOutputs,
  parseRecipeJson,
  runWorkflowPipeline,
  serializeRecipeJson,
  type PipelineArtifact,
  type WorkflowRecipe,
  type WorkflowRunResult,
  type WorkflowStepKind,
} from './engine';

export default function WorkflowBuilderStudio() {
  const [recipe, setRecipe] = useState<WorkflowRecipe>(BUILTIN_RECIPES[0]);
  const [files, setFiles] = useState<File[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeStepLabel, setActiveStepLabel] = useState('');
  const [result, setResult] = useState<WorkflowRunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const selectRecipe = (r: WorkflowRecipe) => {
    setRecipe({ ...r, steps: r.steps.map((s) => ({ ...s, config: { ...s.config } })) });
    setFiles([]);
    setResult(null);
    setError(null);
    setExportNotice(null);
  };

  const domainStepKinds = (Object.keys(STEP_CATALOG) as WorkflowStepKind[]).filter(
    (k) => STEP_CATALOG[k].domain === recipe.domain
  );

  const addStep = (kind: WorkflowStepKind) => {
    setRecipe((prev) => ({
      ...prev,
      steps: [
        ...prev.steps,
        {
          id: `step-${Date.now()}-${prev.steps.length}`,
          kind,
          enabled: true,
          config: { ...STEP_CATALOG[kind].defaultConfig },
        },
      ],
    }));
  };

  const moveStep = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= recipe.steps.length) return;
    setRecipe((prev) => {
      const arr = [...prev.steps];
      [arr[index], arr[nextIdx]] = [arr[nextIdx], arr[index]];
      return { ...prev, steps: arr };
    });
  };

  const updateStepConfig = (id: string, key: string, value: string | number | boolean) => {
    setRecipe((prev) => ({
      ...prev,
      steps: prev.steps.map((s) => (s.id === id ? { ...s, config: { ...s.config, [key]: value } } : s)),
    }));
  };

  const loadSamples = async () => {
    setError(null);
    try {
      if (recipe.domain === 'image') {
        const urls = [
          ['/samples/sample-portrait.jpg', 'sample-portrait.jpg', 'image/jpeg'],
          ['/samples/sample-product.jpg', 'sample-product.jpg', 'image/jpeg'],
        ];
        const loaded = await Promise.all(
          urls.map(async ([url, name, mime]) => {
            const resp = await fetch(url);
            const buf = await resp.arrayBuffer();
            return new File([buf], name, { type: mime });
          })
        );
        setFiles(loaded);
      } else {
        const resp = await fetch('/samples/sample-document.pdf');
        const buf = await resp.arrayBuffer();
        setFiles([
          new File([buf], 'exhibit-a.pdf', { type: 'application/pdf' }),
          new File([buf], 'exhibit-b.pdf', { type: 'application/pdf' }),
        ]);
      }
      setResult(null);
    } catch {
      setError('Could not load local sample batch.');
    }
  };

  const executePipeline = async () => {
    if (!files.length) return;
    setRunning(true);
    setProgress(0);
    setError(null);
    setExportNotice(null);
    try {
      const artifacts: PipelineArtifact[] = await Promise.all(
        files.map(async (f) => ({
          name: f.name,
          mimeType: f.type || (recipe.domain === 'pdf' ? 'application/pdf' : 'image/jpeg'),
          bytes: new Uint8Array(await f.arrayBuffer()),
        }))
      );
      const runRes = await runWorkflowPipeline(artifacts, recipe, (pct, lbl) => {
        setProgress(pct);
        setActiveStepLabel(lbl);
      });
      setResult(runRes);
      const pkg = await packageWorkflowOutputs(runRes.outputs);
      triggerBlobDownload(pkg.blob, pkg.fileName);
      setExportNotice({ name: pkg.fileName, bytes: pkg.blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workflow pipeline execution failed.');
    } finally {
      setRunning(false);
    }
  };

  const exportRecipeFile = () => {
    const json = serializeRecipeJson(recipe);
    const slug = recipe.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'recipe';
    const name = `${slug}.amt-workflow.json`;
    const blob = new Blob([json], { type: 'application/json' });
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={`${recipe.name} · ${recipe.steps.filter((s) => s.enabled).length} active steps · ${files.length} input file${files.length === 1 ? '' : 's'} queued`}
        telemetryTone={running ? 'compute' : 'ready'}
        telemetryLabel={running ? `Running: ${activeStepLabel}` : 'Local DAG Engine · 0 B Uploaded'}
        onReset={() => selectRecipe(BUILTIN_RECIPES[0])}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {running && <ProgressBanner label={`Executing ${activeStepLabel}…`} percent={progress} />}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {/* Built-in Recipe Selector */}
      <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {BUILTIN_RECIPES.map((r, idx) => (
          <button
            key={r.name}
            type="button"
            data-testid={`workflow-recipe-${idx}`}
            onClick={() => selectRecipe(r)}
            class={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
              recipe.name === r.name
                ? 'border-accent bg-accent-soft/40'
                : 'border-line bg-surface hover:border-line-strong'
            }`}
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-[10px] font-bold text-accent-text uppercase">{r.domain} recipe</span>
              <span class="font-mono text-[10px] text-ink-muted">{r.steps.length} steps</span>
            </div>
            <p class="mt-1 text-xs font-semibold text-ink">{r.name}</p>
            <p class="mt-0.5 text-[11px] leading-snug text-ink-2">{r.description}</p>
          </button>
        ))}
      </div>

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Visual Step DAG */}
        <div class="space-y-3 lg:col-span-7">
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-xs">
            <span class="font-mono text-[11px] font-semibold text-ink uppercase">Visual Pipeline Steps</span>
            <div class="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="workflow-export-recipe-btn"
                onClick={exportRecipeFile}
                class="min-h-8 cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 font-mono text-[11px] font-semibold text-ink-2 hover:text-ink"
              >
                Export Recipe .JSON
              </button>
              <label class="inline-flex min-h-8 cursor-pointer items-center rounded-lg border border-line bg-surface-subtle px-2.5 font-mono text-[11px] font-semibold text-ink-2 hover:text-ink">
                Import .JSON
                <input
                  type="file"
                  accept=".json"
                  class="sr-only"
                  onChange={async (e) => {
                    const f = (e.currentTarget as HTMLInputElement).files?.[0];
                    if (!f) return;
                    try {
                      selectRecipe(parseRecipeJson(await f.text()));
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Invalid recipe JSON.');
                    }
                    (e.currentTarget as HTMLInputElement).value = '';
                  }}
                />
              </label>
            </div>
          </div>

          <div data-testid="workflow-steps-list" class="space-y-2.5">
            {recipe.steps.map((step, idx) => {
              const meta = STEP_CATALOG[step.kind];
              return (
                <div
                  key={step.id}
                  class={`rounded-xl border p-4 text-xs transition-opacity ${
                    step.enabled ? 'border-line bg-surface' : 'border-line bg-surface-subtle opacity-60'
                  }`}
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5">
                      <span class="flex h-6 w-6 items-center justify-center rounded-md bg-action font-mono text-[11px] font-bold text-action-ink">
                        {idx + 1}
                      </span>
                      <div>
                        <p class="font-semibold text-ink">{meta.label}</p>
                        <p class="text-[11px] text-ink-muted">{meta.summary}</p>
                      </div>
                    </div>
                    <div class="flex items-center gap-1.5 font-mono text-[11px]">
                      <button type="button" onClick={() => moveStep(idx, -1)} disabled={idx === 0} class="cursor-pointer rounded border border-line px-1.5 py-0.5 text-ink-2 hover:text-ink disabled:opacity-30">↑</button>
                      <button type="button" onClick={() => moveStep(idx, 1)} disabled={idx === recipe.steps.length - 1} class="cursor-pointer rounded border border-line px-1.5 py-0.5 text-ink-2 hover:text-ink disabled:opacity-30">↓</button>
                      <button
                        type="button"
                        onClick={() =>
                          setRecipe((prev) => ({
                            ...prev,
                            steps: prev.steps.map((s) => (s.id === step.id ? { ...s, enabled: !s.enabled } : s)),
                          }))
                        }
                        class="cursor-pointer rounded border border-line px-2 py-0.5 text-ink-2 hover:text-ink"
                      >
                        {step.enabled ? 'On' : 'Off'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRecipe((prev) => ({ ...prev, steps: prev.steps.filter((s) => s.id !== step.id) }))
                        }
                        class="cursor-pointer rounded border border-line px-2 py-0.5 text-danger-text hover:border-danger"
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  {/* Inline Parameters */}
                  {Object.keys(step.config).length > 0 && (
                    <div class="mt-3 flex flex-wrap gap-3 border-t border-line pt-3">
                      {Object.entries(step.config).map(([k, v]) => (
                        <label key={k} class="flex items-center gap-1.5 font-mono text-[11px] text-ink-2">
                          <span class="uppercase">{k}:</span>
                          {k === 'format' ? (
                            <select
                              value={String(v)}
                              onChange={(e) => updateStepConfig(step.id, k, (e.currentTarget as HTMLSelectElement).value)}
                              class="h-7 rounded border border-line bg-surface-subtle px-2 text-ink"
                            >
                              <option value="webp">webp</option>
                              <option value="jpeg">jpeg</option>
                            </select>
                          ) : k === 'pageSize' ? (
                            <select
                              value={String(v)}
                              onChange={(e) => updateStepConfig(step.id, k, (e.currentTarget as HTMLSelectElement).value)}
                              class="h-7 rounded border border-line bg-surface-subtle px-2 text-ink"
                            >
                              <option value="a4">a4</option>
                              <option value="letter">letter</option>
                            </select>
                          ) : k === 'nup' ? (
                            <select
                              value={Number(v)}
                              onChange={(e) => updateStepConfig(step.id, k, Number((e.currentTarget as HTMLSelectElement).value))}
                              class="h-7 rounded border border-line bg-surface-subtle px-2 text-ink"
                            >
                              <option value={2}>2-Up</option>
                              <option value={4}>4-Up</option>
                            </select>
                          ) : (
                            <input
                              type={typeof v === 'number' ? 'number' : 'text'}
                              value={String(v)}
                              onInput={(e) => {
                                const raw = (e.currentTarget as HTMLInputElement).value;
                                updateStepConfig(step.id, k, typeof v === 'number' ? Number(raw) : raw);
                              }}
                              class="h-7 w-28 rounded border border-line-strong bg-surface-subtle px-2 text-ink"
                            />
                          )}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add Step Chips */}
          <div class="flex flex-wrap items-center gap-1.5 rounded-xl border border-dashed border-line-strong bg-surface-subtle p-3 text-xs">
            <span class="mr-1 font-mono text-[10px] font-semibold text-ink-muted uppercase">+ Add Node:</span>
            {domainStepKinds.map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => addStep(kind)}
                class="min-h-7 cursor-pointer rounded-md border border-line bg-surface px-2.5 text-[11px] font-medium text-ink-2 hover:border-accent hover:text-accent-text"
              >
                + {STEP_CATALOG[kind].label}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Batch Input + Run + Execution Telemetry */}
        <aside class="space-y-4 lg:col-span-5">
          <div class="shadow-workbench space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
            <p class="font-mono text-[10px] font-semibold text-ink-muted uppercase">
              Batch Inputs ({recipe.domain === 'image' ? 'JPG / PNG / WebP' : 'PDF Documents'})
            </p>

            <div class="flex flex-wrap gap-2">
              <label class="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface-subtle px-3 font-semibold text-ink hover:border-accent">
                + Select {recipe.domain === 'image' ? 'Images' : 'PDFs'}
                <input
                  type="file"
                  multiple
                  accept={recipe.domain === 'image' ? 'image/*' : '.pdf,application/pdf'}
                  class="sr-only"
                  onChange={(e) => {
                    const list = [...((e.currentTarget as HTMLInputElement).files || [])];
                    if (list.length) {
                      setFiles((prev) => [...prev, ...list]);
                      setResult(null);
                    }
                    (e.currentTarget as HTMLInputElement).value = '';
                  }}
                />
              </label>
              <button
                type="button"
                data-testid="workflow-sample-btn"
                onClick={() => void loadSamples()}
                class="min-h-10 cursor-pointer rounded-xl border border-line-strong bg-surface px-3.5 font-semibold text-ink hover:border-accent hover:text-accent-text"
              >
                Load Sample Batch
              </button>
            </div>

            {files.length > 0 && (
              <div class="max-h-40 divide-y divide-line overflow-auto rounded-lg border border-line">
                {files.map((f, idx) => (
                  <div key={`${f.name}-${idx}`} class="flex items-center justify-between gap-2 px-3 py-1.5 font-mono text-[11px]">
                    <span class="truncate text-ink">{f.name}</span>
                    <span class="shrink-0 text-ink-muted">{formatBytes(f.size)}</span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              data-testid="workflow-run-btn"
              disabled={running || !files.length}
              onClick={() => void executePipeline()}
              class="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-40"
            >
              <IconDownload size={15} />
              {running ? `Executing (${progress}%)…` : `Run ${recipe.steps.filter((s) => s.enabled).length}-Step Local Pipeline`}
            </button>

            {result && (
              <div data-testid="workflow-run-log" class="space-y-2 border-t border-line pt-4">
                <div class="flex items-center justify-between font-mono text-[11px]">
                  <span class="font-semibold text-verified-text">
                    ✓ Finished in {result.totalElapsedMs} ms
                  </span>
                  <span class="text-ink-2">
                    {formatBytes(result.totalInputBytes)} → <strong>{formatBytes(result.totalOutputBytes)}</strong>
                  </span>
                </div>
                <div class="space-y-1.5">
                  {result.logs.map((log, i) => (
                    <div key={`${log.stepId}-${i}`} class="rounded-lg border border-line bg-surface-subtle px-3 py-2 font-mono text-[11px]">
                      <div class="flex justify-between">
                        <span class="font-semibold text-ink">{i + 1}. {log.label}</span>
                        <span class="text-ink-muted">{log.elapsedMs} ms</span>
                      </div>
                      <p class="mt-0.5 text-[10px] text-ink-2">{log.detail} · {formatBytes(log.totalBytes)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
