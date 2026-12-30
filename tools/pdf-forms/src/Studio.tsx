import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB, getToolLiteById } from '@allmytools/core-shell/client';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  StudioHeader,
  AlertBanner,
  ExportNotice,
  WindowDropOverlay,
  ProgressBanner,
  ChainBar,
  UnlockPdfModal,
  CollapsibleSection,
  triggerBlobDownload,
  stripExt,
  getEarlyDroppedFiles,
  IconDownload,
  IconTrash,
  IconUndo,
  IconRedo,
} from '@allmytools/ui-primitives';
import type { PdfFormFieldInfo } from '@allmytools/pdf-shared-engine';
import type { FormFieldKind, NewFormField } from './forms-engine';

const manifest = getToolLiteById('pdf-forms')!;

interface DraftField extends NewFormField {
  id: string;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
}

const FIELD_KIND_META: Array<{ id: FormFieldKind; label: string; short: string }> = [
  { id: 'text', label: 'Text Input', short: 'Text' },
  { id: 'multiline', label: 'Multiline', short: 'Area' },
  { id: 'date', label: 'Date', short: 'Date' },
  { id: 'checkbox', label: 'Checkbox', short: 'Check' },
  { id: 'dropdown', label: 'Dropdown', short: 'Select' },
  { id: 'radio', label: 'Radio Group', short: 'Radio' },
  { id: 'list', label: 'Option List', short: 'List' },
];

export default function PdfFormsStudio({ initialConfig }: { initialConfig?: Record<string, unknown> }) {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [fields, setFields] = useState<PdfFormFieldInfo[]>([]);
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [mode, setMode] = useState<'fill' | 'create'>((initialConfig?.mode as 'fill' | 'create') || 'fill');
  const [flatten, setFlatten] = useState(false);

  // Add-Fields designer state
  const [kind, setKind] = useState<FormFieldKind>('text');
  const [fieldName, setFieldName] = useState('full_name');
  const [fieldOptions, setFieldOptions] = useState('Yes, No');
  const [fieldRequired, setFieldRequired] = useState(false);
  const [created, setCreated] = useState<DraftField[]>([]);
  const [history, setHistory] = useState<DraftField[][]>([[]]);
  const [histIdx, setHistIdx] = useState(0);
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(null);
  const [focusedFieldName, setFocusedFieldName] = useState<string | null>(null);

  // Page preview & direct manipulation state
  const [pageCount, setPageCount] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [pageUrl, setPageUrl] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState({ width: 612, height: 792 });
  const [draftBox, setDraftBox] = useState<{ startX: number; startY: number; currX: number; currY: number } | null>(null);
  const draftBoxRef = useRef<{ startX: number; startY: number; currX: number; currY: number } | null>(null);
  const [moveDrag, setMoveDrag] = useState<{
    id: string;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number; detail?: string } | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);
  const [output, setOutput] = useState<Uint8Array | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const jsonImportRef = useRef<HTMLInputElement>(null);
  const poolRef = useRef<{
    renderThumbnail: (p: number, w?: number) => Promise<string>;
    getPageSizePt: (p: number) => Promise<{ width: number; height: number }>;
    dispose: () => void;
  } | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(manifest), []);

  const commitCreated = (next: DraftField[]) => {
    setCreated(next);
    setOutput(null);
    setHistory((prev) => {
      const sliced = prev.slice(0, histIdx + 1);
      sliced.push(next);
      if (sliced.length > 30) sliced.shift();
      setHistIdx(sliced.length - 1);
      return sliced;
    });
  };

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early[0]) loadFile(early[0]);
    const id = new URLSearchParams(location.search).get('handoff');
    if (id) readAndPurgeHandoff(id).then((r) => { if (r?.files?.[0]) loadFile(r.files[0]); });
    return () => poolRef.current?.dispose();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey && histIdx < history.length - 1) {
          setHistIdx(histIdx + 1);
          setCreated(history[histIdx + 1]);
        } else if (!e.shiftKey && histIdx > 0) {
          setHistIdx(histIdx - 1);
          setCreated(history[histIdx - 1]);
        }
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedDraftId && mode === 'create') {
        e.preventDefault();
        commitCreated(created.filter((f) => f.id !== selectedDraftId));
        setSelectedDraftId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [histIdx, history, created, selectedDraftId, mode]);

  const relPct = (e: PointerEvent) => {
    const rect = stageRef.current!.getBoundingClientRect();
    return {
      xPct: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      yPct: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    };
  };

  const renderPage = async (p: number) => {
    if (!poolRef.current) return;
    const [url, size] = await Promise.all([
      poolRef.current.renderThumbnail(p, 820),
      poolRef.current.getPageSizePt(p),
    ]);
    setPageUrl(url);
    setPageSize(size);
  };

  const loadFile = async (f: File, password?: string) => {
    poolRef.current?.dispose();
    poolRef.current = null;
    setError(null);
    setNotice(null);
    setOutput(null);
    setLastExport(null);
    setCreated([]);
    setHistory([[]]);
    setHistIdx(0);
    setSelectedDraftId(null);
    setProgress({ percent: 20, message: `Inspecting form fields in ${f.name}…` });
    try {
      const { loadPdfResilient, inspectPdfDocument } = await import('@allmytools/pdf-shared-engine');
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      const diag = await inspectPdfDocument(normalizedBytes);
      const next: Record<string, string | boolean> = {};
      for (const field of diag.formFields) next[field.name] = field.value;
      setFile(f);
      setBytes(normalizedBytes);
      setFields(diag.formFields);
      setValues(next);
      setPageCount(diag.pageCount);
      setActivePage(1);
      setMode(diag.formFields.length ? 'fill' : 'create');
      setPendingLocked(null);
      const pool = new PdfThumbnailPool();
      poolRef.current = pool;
      await pool.load(normalizedBytes);
      await renderPage(1);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('PDF_ENCRYPTED')) return setPendingLocked({ file: f });
      if (msg.includes('WRONG_PASSWORD')) return setPendingLocked({ file: f, error: 'Incorrect password.' });
      setError(msg);
    }
  };

  const finishDraft = async () => {
    const box = draftBoxRef.current;
    if (!box) return;
    const xPct = Math.min(box.startX, box.currX);
    const yPct = Math.min(box.startY, box.currY);
    const wPct = Math.abs(box.currX - box.startX);
    const hPct = Math.abs(box.currY - box.startY);
    draftBoxRef.current = null;
    setDraftBox(null);
    if (wPct < 1.2 || hPct < 0.8) return;
    const { pctBoxToPdfRect, ensureUniqueFieldName } = await import('./forms-engine');
    const rect = pctBoxToPdfRect({ xPct, yPct, wPct, hPct }, pageSize.width, pageSize.height);
    const taken = new Set([...fields.map((f) => f.name), ...created.map((f) => f.name)]);
    const base = (fieldName || kind || 'field').trim();
    const candidate = `${base}_${created.length + 1}`;
    const name = ensureUniqueFieldName(taken.has(candidate) ? base : candidate, taken);
    const options = fieldOptions.split(',').map((s) => s.trim()).filter(Boolean);
    const id = crypto.randomUUID();
    const nextItem: DraftField = {
      id,
      name,
      kind,
      pageIndex: activePage - 1,
      ...rect,
      xPct,
      yPct,
      wPct,
      hPct,
      required: fieldRequired,
      options: options.length ? options : undefined,
      radioDirection: hPct > wPct ? 'vertical' : 'horizontal',
    };
    commitCreated([...created, nextItem]);
    setSelectedDraftId(id);
  };

  const syncDraftRect = async (draft: DraftField): Promise<DraftField> => {
    const { pctBoxToPdfRect } = await import('./forms-engine');
    const rect = pctBoxToPdfRect(
      { xPct: draft.xPct, yPct: draft.yPct, wPct: draft.wPct, hPct: draft.hPct },
      pageSize.width,
      pageSize.height
    );
    return { ...draft, ...rect };
  };

  const handleExportJson = () => {
    if (!file) return;
    const payload = JSON.stringify(values, null, 2);
    triggerBlobDownload(new TextEncoder().encode(payload), `${stripExt(file.name)}-form-data.json`, 'application/json');
    setNotice('Exported form entries as JSON locally.');
  };

  const handleImportJson = async (jsonFile: File) => {
    setError(null);
    try {
      const parsed = JSON.parse(await jsonFile.text());
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('JSON file must contain a key-value object of field names.');
      }
      let matched = 0;
      const next = { ...values };
      for (const [k, v] of Object.entries(parsed)) {
        if (fields.some((f) => f.name === k)) {
          next[k] = typeof v === 'boolean' ? v : String(v ?? '');
          matched++;
        }
      }
      setValues(next);
      setNotice(`Imported ${matched} matching form field value(s) from ${jsonFile.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid form JSON file.');
    }
  };

  const handleClearValues = () => {
    const cleared: Record<string, string | boolean> = {};
    for (const f of fields) cleared[f.name] = f.kind === 'checkbox' ? false : '';
    setValues(cleared);
    setNotice('Cleared all form field values.');
  };

  const exportPdf = async () => {
    if (!bytes || !file) return;
    setError(null);
    setProgress({ percent: 40, message: 'Writing PDF AcroForm locally…' });
    try {
      const engine = await import('./forms-engine');
      let out = bytes;
      if (created.length) {
        const synced = await Promise.all(created.map((d) => syncDraftRect(d)));
        out = await engine.addPdfFormFields(out, synced);
      }
      if (Object.keys(values).length || flatten) {
        out = await engine.fillPdfForm(out, values, flatten);
      }
      const name = `${stripExt(file.name)}-form.pdf`;
      setOutput(out);
      const detail = [
        created.length ? `${created.length} new field(s)` : null,
        flatten ? 'Flattened (locked)' : 'Interactive AcroForm',
      ]
        .filter(Boolean)
        .join(' · ');
      setLastExport({ fileName: name, sizeBytes: out.byteLength, detail });
      triggerBlobDownload(out, name, 'application/pdf');
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Form export failed.');
    }
  };

  const filledCount = useMemo(
    () =>
      fields.filter((f) => {
        const v = values[f.name];
        return typeof v === 'boolean' ? v : Boolean(String(v || '').trim());
      }).length,
    [fields, values]
  );

  const selectedDraft = created.find((d) => d.id === selectedDraftId) || null;
  const pageDrafts = created.filter((d) => d.pageIndex === activePage - 1);

  return (
    <div class="space-y-4">
      {file && (
        <StudioHeader
          meta={`${file.name} · ${fields.length} existing · ${created.length} added · ${formatBytes(file.size)}`}
          telemetryLabel={progress ? 'Local · Writing Form' : 'Local · Forms Ready'}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={() => {
            poolRef.current?.dispose();
            poolRef.current = null;
            setFile(null);
            setBytes(null);
            setOutput(null);
            setLastExport(null);
            setCreated([]);
            setHistory([[]]);
            setHistIdx(0);
            setPageUrl(null);
            setNotice(null);
            setError(null);
            draftBoxRef.current = null;
            setDraftBox(null);
          }}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {notice && <AlertBanner tone="success">{notice}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a PDF form to fill on-page or add interactive fields, or paste (Ctrl+V)"
          subtitle="Click directly on existing AcroForm fields to fill, or drag rectangles to design text, date, checkbox, radio, and dropdown controls."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Form"
          sampleUrl="/samples/sample-form.pdf"
          sampleName="sample-form.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF form" />
          {lastExport && (
            <ExportNotice
              fileName={lastExport.fileName}
              sizeBytes={lastExport.sizeBytes}
              detail={lastExport.detail}
            />
          )}

          {/* Mode, Page Nav & Form Data Toolbar */}
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2">
            <div class="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('fill')}
                class={`min-h-[36px] cursor-pointer rounded-lg border px-3 font-semibold transition-colors ${
                  mode === 'fill'
                    ? 'border-accent bg-accent-soft text-accent-text'
                    : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'
                }`}
              >
                Fill Form {fields.length > 0 ? `(${filledCount}/${fields.length})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setMode('create')}
                class={`min-h-[36px] cursor-pointer rounded-lg border px-3 font-semibold transition-colors ${
                  mode === 'create'
                    ? 'border-accent bg-accent-soft text-accent-text'
                    : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'
                }`}
              >
                Add Fields {created.length > 0 ? `(${created.length})` : ''}
              </button>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 text-xs">
              {mode === 'create' && (
                <>
                  <button
                    type="button"
                    disabled={histIdx <= 0}
                    onClick={() => {
                      setHistIdx(histIdx - 1);
                      setCreated(history[histIdx - 1]);
                    }}
                    aria-label="Undo"
                    class="min-h-[34px] cursor-pointer rounded-lg border border-line px-2 text-ink-2 hover:bg-surface-subtle disabled:opacity-35"
                  >
                    <IconUndo size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={histIdx >= history.length - 1}
                    onClick={() => {
                      setHistIdx(histIdx + 1);
                      setCreated(history[histIdx + 1]);
                    }}
                    aria-label="Redo"
                    class="min-h-[34px] cursor-pointer rounded-lg border border-line px-2 text-ink-2 hover:bg-surface-subtle disabled:opacity-35"
                  >
                    <IconRedo size={14} />
                  </button>
                </>
              )}
              {mode === 'fill' && fields.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 font-medium text-ink-2 hover:border-ink/40 hover:text-ink"
                  >
                    Export JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => jsonImportRef.current?.click()}
                    class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 font-medium text-ink-2 hover:border-ink/40 hover:text-ink"
                  >
                    Import JSON
                  </button>
                  <input
                    ref={jsonImportRef}
                    type="file"
                    accept="application/json,.json"
                    class="sr-only"
                    onChange={(e) => {
                      const f = e.currentTarget.files?.[0];
                      if (f) void handleImportJson(f);
                      e.currentTarget.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleClearValues}
                    class="min-h-[34px] cursor-pointer rounded-lg border border-line px-2.5 font-medium text-ink-muted hover:border-danger/40 hover:text-danger-text"
                  >
                    Clear
                  </button>
                </>
              )}
              <div class="flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-1.5 py-0.5">
                <button
                  type="button"
                  class="min-h-[30px] cursor-pointer rounded px-2 font-semibold text-ink-2 hover:bg-surface disabled:opacity-35"
                  disabled={activePage <= 1}
                  onClick={() => {
                    const p = activePage - 1;
                    setActivePage(p);
                    void renderPage(p);
                  }}
                >
                  ←
                </button>
                <span class="px-1.5 font-mono text-[11px] font-semibold text-ink tabular-nums">
                  {activePage} / {pageCount}
                </span>
                <button
                  type="button"
                  class="min-h-[30px] cursor-pointer rounded px-2 font-semibold text-ink-2 hover:bg-surface disabled:opacity-35"
                  disabled={activePage >= pageCount}
                  onClick={() => {
                    const p = activePage + 1;
                    setActivePage(p);
                    void renderPage(p);
                  }}
                >
                  →
                </button>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Interactive WYSIWYG Page Stage */}
            <div class="flex flex-col items-center rounded-xl border border-line bg-surface-subtle p-4 lg:col-span-8">
              <div
                ref={stageRef}
                data-testid="pdf-forms-stage"
                class={`relative inline-block max-w-full select-none overflow-hidden rounded-lg bg-white shadow-lg ${
                  mode === 'create' ? 'cursor-crosshair touch-none' : ''
                }`}
                onPointerDown={(e) => {
                  if (mode !== 'create') return;
                  setSelectedDraftId(null);
                  const p = relPct(e as unknown as PointerEvent);
                  const next = { startX: p.xPct, startY: p.yPct, currX: p.xPct, currY: p.yPct };
                  draftBoxRef.current = next;
                  setDraftBox(next);
                  try {
                    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                  } catch {
                    /* synthetic pointer */
                  }
                }}
                onPointerMove={(e) => {
                  if (moveDrag && stageRef.current) {
                    const rect = stageRef.current.getBoundingClientRect();
                    const dx = ((e.clientX - moveDrag.startX) / rect.width) * 100;
                    const dy = ((e.clientY - moveDrag.startY) / rect.height) * 100;
                    setCreated((prev) =>
                      prev.map((it) => {
                        if (it.id !== moveDrag.id) return it;
                        if (moveDrag.mode === 'move') {
                          return {
                            ...it,
                            xPct: Math.max(0, Math.min(100 - it.wPct, moveDrag.origX + dx)),
                            yPct: Math.max(0, Math.min(100 - it.hPct, moveDrag.origY + dy)),
                          };
                        }
                        return {
                          ...it,
                          wPct: Math.max(2, Math.min(100 - it.xPct, moveDrag.origW + dx)),
                          hPct: Math.max(1.5, Math.min(100 - it.yPct, moveDrag.origH + dy)),
                        };
                      })
                    );
                    return;
                  }
                  if (!draftBoxRef.current) return;
                  const p = relPct(e as unknown as PointerEvent);
                  const next = { ...draftBoxRef.current, currX: p.xPct, currY: p.yPct };
                  draftBoxRef.current = next;
                  setDraftBox(next);
                }}
                onPointerUp={() => {
                  if (moveDrag) {
                    commitCreated(created);
                    setMoveDrag(null);
                    return;
                  }
                  void finishDraft();
                }}
              >
                {pageUrl && (
                  <img
                    src={pageUrl}
                    alt={`Page ${activePage}`}
                    class="pointer-events-none block h-auto max-h-[72vh] max-w-full"
                    draggable={false}
                  />
                )}

                {/* Direct On-Page WYSIWYG Existing AcroForm Overlays in Fill Mode */}
                {mode === 'fill' &&
                  fields.map((field) =>
                    (field.widgets || [])
                      .filter((w) => w.pageIndex === activePage - 1)
                      .map((w, wIdx) => {
                        const isFocused = focusedFieldName === field.name;
                        const style = {
                          left: `${w.xPct}%`,
                          top: `${w.yPct}%`,
                          width: `${w.wPct}%`,
                          height: `${w.hPct}%`,
                        };
                        if (field.kind === 'checkbox') {
                          const checked = Boolean(values[field.name]);
                          return (
                            <button
                              key={`${field.name}-${wIdx}`}
                              type="button"
                              aria-label={field.name}
                              title={field.name}
                              onClick={() => {
                                setFocusedFieldName(field.name);
                                setValues((v) => ({ ...v, [field.name]: !checked }));
                              }}
                              style={style}
                              class={`absolute flex cursor-pointer items-center justify-center rounded-[2px] border text-[11px] font-bold transition-colors ${
                                checked
                                  ? 'border-accent bg-accent text-accent-ink'
                                  : isFocused
                                    ? 'border-accent bg-accent-soft/80 text-accent-text'
                                    : 'border-accent/60 bg-white/85 text-ink hover:border-accent'
                              }`}
                            >
                              {checked ? '✓' : ''}
                            </button>
                          );
                        }
                        if (field.kind === 'radio') {
                          const optVal = w.optionLabel || field.options?.[wIdx] || '';
                          const selected = String(values[field.name] || '') === optVal;
                          return (
                            <button
                              key={`${field.name}-${wIdx}`}
                              type="button"
                              aria-label={`${field.name}: ${optVal}`}
                              title={`${field.name}: ${optVal}`}
                              onClick={() => {
                                setFocusedFieldName(field.name);
                                setValues((v) => ({ ...v, [field.name]: optVal }));
                              }}
                              style={style}
                              class={`absolute flex cursor-pointer items-center justify-center rounded-full border transition-colors ${
                                selected
                                  ? 'border-accent bg-accent'
                                  : isFocused
                                    ? 'border-accent bg-accent-soft/80'
                                    : 'border-accent/60 bg-white/85 hover:border-accent'
                              }`}
                            >
                              {selected && <span class="h-1.5 w-1.5 rounded-full bg-white" />}
                            </button>
                          );
                        }
                        if ((field.kind === 'dropdown' || field.kind === 'list') && field.options?.length) {
                          return (
                            <select
                              key={`${field.name}-${wIdx}`}
                              aria-label={field.name}
                              value={String(values[field.name] || '')}
                              onFocus={() => setFocusedFieldName(field.name)}
                              onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.currentTarget.value }))}
                              style={style}
                              class={`absolute rounded-[2px] border bg-white/95 px-1 text-[11px] text-[#111110] focus:border-accent focus:outline-none ${
                                isFocused ? 'border-accent ring-1 ring-accent' : 'border-accent/55'
                              }`}
                            >
                              <option value="">Select…</option>
                              {field.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          );
                        }
                        if (field.multiline) {
                          return (
                            <textarea
                              key={`${field.name}-${wIdx}`}
                              aria-label={field.name}
                              value={String(values[field.name] || '')}
                              onFocus={() => setFocusedFieldName(field.name)}
                              onInput={(e) => setValues((v) => ({ ...v, [field.name]: e.currentTarget.value }))}
                              style={style}
                              class={`absolute resize-none rounded-[2px] border bg-white/92 px-1.5 py-0.5 text-[11px] leading-snug text-[#111110] focus:border-accent focus:outline-none ${
                                isFocused ? 'border-accent ring-1 ring-accent' : 'border-accent/55'
                              }`}
                            />
                          );
                        }
                        return (
                          <input
                            key={`${field.name}-${wIdx}`}
                            type="text"
                            aria-label={field.name}
                            value={String(values[field.name] || '')}
                            onFocus={() => setFocusedFieldName(field.name)}
                            onInput={(e) => setValues((v) => ({ ...v, [field.name]: e.currentTarget.value }))}
                            style={style}
                            class={`absolute rounded-[2px] border bg-white/92 px-1.5 text-[11px] text-[#111110] focus:border-accent focus:outline-none ${
                              isFocused ? 'border-accent ring-1 ring-accent' : 'border-accent/55'
                            }`}
                          />
                        );
                      })
                  )}

                {/* Placed Draft Fields (Selectable, Movable, Resizable in Add Fields Mode) */}
                {pageDrafts.map((f) => {
                  const isSel = f.id === selectedDraftId && mode === 'create';
                  return (
                    <div
                      key={f.id}
                      onPointerDown={(e) => {
                        if (mode !== 'create') return;
                        e.stopPropagation();
                        setSelectedDraftId(f.id);
                        try {
                          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                        } catch {
                          /* ignore */
                        }
                        setMoveDrag({
                          id: f.id,
                          mode: 'move',
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: f.xPct,
                          origY: f.yPct,
                          origW: f.wPct,
                          origH: f.hPct,
                        });
                      }}
                      style={{
                        left: `${f.xPct}%`,
                        top: `${f.yPct}%`,
                        width: `${f.wPct}%`,
                        height: `${f.hPct}%`,
                      }}
                      class={`absolute flex items-center justify-between overflow-hidden rounded-[2px] border px-1 text-[10px] font-mono ${
                        mode === 'create' ? 'cursor-move' : 'pointer-events-none'
                      } ${
                        isSel
                          ? 'border-accent bg-accent-soft/75 text-accent-text ring-1 ring-accent'
                          : 'border-accent/80 bg-accent-soft/45 text-accent-text'
                      }`}
                    >
                      <span class="truncate font-semibold">
                        {f.name}
                        {f.required ? ' *' : ''}
                      </span>
                      {isSel && (
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            try {
                              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                            } catch {
                              /* ignore */
                            }
                            setMoveDrag({
                              id: f.id,
                              mode: 'resize',
                              startX: e.clientX,
                              startY: e.clientY,
                              origX: f.xPct,
                              origY: f.yPct,
                              origW: f.wPct,
                              origH: f.hPct,
                            });
                          }}
                          class="absolute -right-1 -bottom-1 h-3 w-3 cursor-nwse-resize rounded-xs border border-white bg-accent"
                        />
                      )}
                    </div>
                  );
                })}

                {draftBox && (
                  <div
                    class="pointer-events-none absolute border-2 border-dashed border-accent bg-accent/15"
                    style={{
                      left: `${Math.min(draftBox.startX, draftBox.currX)}%`,
                      top: `${Math.min(draftBox.startY, draftBox.currY)}%`,
                      width: `${Math.abs(draftBox.currX - draftBox.startX)}%`,
                      height: `${Math.abs(draftBox.currY - draftBox.startY)}%`,
                    }}
                  />
                )}
              </div>
              <p class="mt-2.5 text-[11px] text-ink-muted">
                {mode === 'fill'
                  ? 'Click any highlighted field directly on the document to edit, or use the synced inspector.'
                  : 'Drag on the page to place a new field. Click placed fields to move, resize, or configure.'}
              </p>
            </div>

            {/* Right Sticky Inspector */}
            <aside class="shadow-workbench h-fit space-y-3.5 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-4">
              {mode === 'fill' ? (
                <div class="space-y-3">
                  <div class="flex items-center justify-between border-b border-line pb-2">
                    <span class="font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                      Detected Fields ({fields.length})
                    </span>
                    {fields.length > 0 && (
                      <span class="font-mono text-[11px] font-semibold text-verified-text tabular-nums">
                        {filledCount}/{fields.length} filled
                      </span>
                    )}
                  </div>

                  {fields.length ? (
                    <div class="max-h-[48vh] space-y-2.5 overflow-y-auto pr-1">
                      {fields.map((field) => {
                        const firstPage = field.widgets?.[0]?.pageIndex;
                        const active = focusedFieldName === field.name;
                        return (
                          <div
                            key={field.name}
                            onClick={() => {
                              setFocusedFieldName(field.name);
                              if (firstPage !== undefined && firstPage + 1 !== activePage) {
                                setActivePage(firstPage + 1);
                                void renderPage(firstPage + 1);
                              }
                            }}
                            class={`rounded-lg border p-2.5 transition-colors ${
                              active ? 'border-accent bg-accent-soft/30' : 'border-line bg-surface-subtle/50'
                            }`}
                          >
                            <div class="flex items-center justify-between gap-2 text-xs">
                              <span class="truncate font-semibold text-ink">
                                {field.name}
                                {field.required && <span class="ml-1 text-danger-text">*</span>}
                              </span>
                              <span class="shrink-0 rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-muted uppercase">
                                {field.kind}
                              </span>
                            </div>

                            {field.kind === 'checkbox' ? (
                              <label class="mt-2 flex cursor-pointer items-center gap-2 text-xs text-ink-2">
                                <input
                                  type="checkbox"
                                  class="h-4 w-4 accent-accent"
                                  checked={Boolean(values[field.name])}
                                  onChange={(e) =>
                                    setValues((v) => ({ ...v, [field.name]: e.currentTarget.checked }))
                                  }
                                />
                                <span>{values[field.name] ? 'Checked' : 'Unchecked'}</span>
                              </label>
                            ) : field.kind === 'radio' && field.options?.length ? (
                              <div class="mt-2 flex flex-wrap gap-1.5">
                                {field.options.map((opt) => (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => setValues((v) => ({ ...v, [field.name]: opt }))}
                                    class={`min-h-[32px] cursor-pointer rounded-md border px-2.5 text-xs font-medium ${
                                      values[field.name] === opt
                                        ? 'border-accent bg-accent-soft text-accent-text'
                                        : 'border-line bg-surface text-ink-2'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                ))}
                              </div>
                            ) : field.options?.length ? (
                              <select
                                class="mt-1.5 min-h-[36px] w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                                value={String(values[field.name] || '')}
                                onChange={(e) =>
                                  setValues((v) => ({ ...v, [field.name]: e.currentTarget.value }))
                                }
                              >
                                <option value="">Select…</option>
                                {field.options.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : field.multiline ? (
                              <textarea
                                rows={3}
                                class="mt-1.5 w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                                value={String(values[field.name] || '')}
                                onInput={(e) =>
                                  setValues((v) => ({ ...v, [field.name]: e.currentTarget.value }))
                                }
                              />
                            ) : (
                              <input
                                type="text"
                                class="mt-1.5 min-h-[36px] w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                                value={String(values[field.name] || '')}
                                onInput={(e) =>
                                  setValues((v) => ({ ...v, [field.name]: e.currentTarget.value }))
                                }
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div class="rounded-lg border border-line bg-surface-subtle p-3.5 text-xs text-ink-2">
                      No interactive AcroForm fields detected in this PDF. Switch to{' '}
                      <button
                        type="button"
                        onClick={() => setMode('create')}
                        class="cursor-pointer font-semibold text-accent-text underline"
                      >
                        Add Fields
                      </button>{' '}
                      and drag directly on the page to create fillable fields.
                    </div>
                  )}
                </div>
              ) : (
                <div class="space-y-3 text-xs">
                  <div>
                    <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                      New Field Type
                    </p>
                    <div class="grid grid-cols-3 gap-1.5">
                      {FIELD_KIND_META.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setKind(item.id)}
                          class={`min-h-[34px] cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                            kind === item.id
                              ? 'border-accent bg-accent-soft text-accent-text'
                              : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'
                          }`}
                        >
                          {item.short}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label class="block text-ink-2">
                    Base Field Name
                    <input
                      type="text"
                      class="mt-1 min-h-[36px] w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                      value={fieldName}
                      onInput={(e) => setFieldName(e.currentTarget.value)}
                      placeholder="full_name"
                    />
                  </label>

                  {(kind === 'dropdown' || kind === 'radio' || kind === 'list') && (
                    <label class="block text-ink-2">
                      Options (comma-separated)
                      <input
                        type="text"
                        class="mt-1 min-h-[36px] w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                        value={fieldOptions}
                        onInput={(e) => setFieldOptions(e.currentTarget.value)}
                        placeholder="Option A, Option B"
                      />
                    </label>
                  )}

                  <label class="flex cursor-pointer items-center justify-between text-ink-2">
                    <span>Mark new fields required</span>
                    <input
                      type="checkbox"
                      class="h-4 w-4 accent-accent"
                      checked={fieldRequired}
                      onChange={(e) => setFieldRequired(e.currentTarget.checked)}
                    />
                  </label>

                  {selectedDraft && (
                    <div class="space-y-2 rounded-lg border border-accent/40 bg-accent-soft/25 p-2.5">
                      <div class="flex items-center justify-between">
                        <span class="font-mono text-[10px] font-semibold text-accent-text uppercase">
                          Selected: {selectedDraft.kind}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            commitCreated(created.filter((x) => x.id !== selectedDraft.id));
                            setSelectedDraftId(null);
                          }}
                          class="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-danger-text"
                        >
                          <IconTrash size={12} /> Remove
                        </button>
                      </div>
                      <input
                        type="text"
                        value={selectedDraft.name}
                        onInput={(e) => {
                          const val = e.currentTarget.value;
                          setCreated((prev) =>
                            prev.map((x) => (x.id === selectedDraft.id ? { ...x, name: val } : x))
                          );
                        }}
                        class="min-h-[34px] w-full rounded border border-line-strong bg-canvas px-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                      />
                      {(selectedDraft.kind === 'text' || selectedDraft.kind === 'multiline' || selectedDraft.kind === 'date') && (
                        <input
                          type="text"
                          value={String(selectedDraft.defaultValue || '')}
                          placeholder="Optional default value…"
                          onInput={(e) => {
                            const val = e.currentTarget.value;
                            setCreated((prev) =>
                              prev.map((x) => (x.id === selectedDraft.id ? { ...x, defaultValue: val } : x))
                            );
                          }}
                          class="min-h-[34px] w-full rounded border border-line-strong bg-canvas px-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                        />
                      )}
                      {(selectedDraft.kind === 'dropdown' || selectedDraft.kind === 'radio' || selectedDraft.kind === 'list') && (
                        <input
                          type="text"
                          value={(selectedDraft.options || []).join(', ')}
                          placeholder="Options, comma separated"
                          onInput={(e) => {
                            const opts = e.currentTarget.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean);
                            setCreated((prev) =>
                              prev.map((x) => (x.id === selectedDraft.id ? { ...x, options: opts } : x))
                            );
                          }}
                          class="min-h-[34px] w-full rounded border border-line-strong bg-canvas px-2 text-xs text-ink focus:border-accent focus:outline-none"
                        />
                      )}
                      <label class="flex cursor-pointer items-center justify-between text-ink-2">
                        <span>Required</span>
                        <input
                          type="checkbox"
                          class="h-4 w-4 accent-accent"
                          checked={Boolean(selectedDraft.required)}
                          onChange={(e) => {
                            const req = e.currentTarget.checked;
                            setCreated((prev) =>
                              prev.map((x) => (x.id === selectedDraft.id ? { ...x, required: req } : x))
                            );
                          }}
                        />
                      </label>
                    </div>
                  )}

                  {created.length > 0 && (
                    <div class="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-line bg-surface-subtle p-2">
                      <span class="block px-1 font-mono text-[10px] font-semibold text-ink-muted uppercase">
                        Placed Fields ({created.length})
                      </span>
                      {created.map((f) => (
                        <div
                          key={f.id}
                          onClick={() => {
                            setSelectedDraftId(f.id);
                            if (f.pageIndex + 1 !== activePage) {
                              setActivePage(f.pageIndex + 1);
                              void renderPage(f.pageIndex + 1);
                            }
                          }}
                          class={`flex cursor-pointer items-center justify-between gap-2 rounded px-2 py-1 ${
                            f.id === selectedDraftId ? 'bg-accent-soft text-accent-text' : 'bg-surface text-ink-2'
                          }`}
                        >
                          <span class="truncate font-mono text-[11px]">
                            {f.kind}: {f.name} · p.{f.pageIndex + 1}
                          </span>
                          <button
                            type="button"
                            aria-label={`Remove ${f.name}`}
                            class="cursor-pointer text-ink-muted hover:text-danger-text"
                            onClick={(e) => {
                              e.stopPropagation();
                              commitCreated(created.filter((x) => x.id !== f.id));
                              if (selectedDraftId === f.id) setSelectedDraftId(null);
                            }}
                          >
                            <IconTrash size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <CollapsibleSection title="Export options">
                <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                  <span>Flatten after fill (lock values permanently)</span>
                  <input
                    type="checkbox"
                    class="h-4 w-4 accent-accent"
                    checked={flatten}
                    onChange={(e) => setFlatten(e.currentTarget.checked)}
                  />
                </label>
              </CollapsibleSection>

              <button
                type="button"
                disabled={Boolean(progress)}
                data-testid="pdf-forms-download-btn"
                onClick={exportPdf}
                class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                {flatten ? 'Flatten & Download PDF' : 'Save & Download PDF'}
              </button>
            </aside>
          </div>

          {output && file && (
            <ChainBar
              sourceTool={manifest.id}
              targetSlugs={manifest.chainTargets}
              getFiles={async () => [
                new File([output as BlobPart], `${stripExt(file.name)}-form.pdf`, { type: 'application/pdf' }),
              ]}
            />
          )}
        </div>
      )}

      {pendingLocked && (
        <UnlockPdfModal
          fileName={pendingLocked.file.name}
          error={pendingLocked.error}
          onCancel={() => setPendingLocked(null)}
          onSubmit={(pw) => loadFile(pendingLocked.file, pw)}
        />
      )}
    </div>
  );
}
