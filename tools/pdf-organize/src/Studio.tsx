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
  triggerBlobDownload,
  stripExt,
  getEarlyDroppedFiles,
  IconDownload,
  IconRotate,
  IconTrash,
  IconUndo,
  IconRedo,
  IconZoomIn,
  IconClose,
} from '@allmytools/ui-primitives';
const pdfOrganizeManifest = getToolLiteById('pdf-organize')!;

export interface PdfOrganizeStudioProps {
  initialConfig?: Record<string, unknown>;
}

interface OrgPage {
  id: string;
  srcDocId: string;
  srcIndex: number; // -1 for blank
  rotation: number;
  selected: boolean;
  thumbUrl?: string;
}

export default function PdfOrganizeStudio({ initialConfig }: PdfOrganizeStudioProps) {
  const initialMode = (initialConfig?.initialMode as 'rotate' | 'delete' | undefined) || undefined;

  const [file, setFile] = useState<File | null>(null);
  const [sourceDocs, setSourceDocs] = useState<Record<string, Uint8Array>>({});
  const [pages, setPages] = useState<OrgPage[]>([]);
  const [history, setHistory] = useState<OrgPage[][]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [rangeInput, setRangeInput] = useState('');
  const [lightboxPage, setLightboxPage] = useState<{ index: number; url: string; rotation: number } | null>(null);
  const lastClickedRef = useRef<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [lastExportName, setLastExportName] = useState<string>('');
  const [pendingLocked, setPendingLocked] = useState<{ file: File; append?: boolean; error?: string } | null>(null);

  const insertInputRef = useRef<HTMLInputElement>(null);
  const poolsRef = useRef<Array<{ dispose: () => void }>>([]);
  const sessionRef = useRef(0);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfOrganizeManifest), []);

  const commit = (next: OrgPage[]) => {
    setPages(next);
    setOutputBytes(null);
    setHistory((prev) => {
      const sliced = prev.slice(0, histIdx + 1);
      sliced.push(next.map((p) => ({ ...p })));
      if (sliced.length > 25) sliced.shift();
      setHistIdx(sliced.length - 1);
      return sliced;
    });
  };

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) loadFile(early[0], undefined, false);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.[0]) loadFile(res.files[0], undefined, false);
      });
    }
    return () => {
      sessionRef.current++;
      poolsRef.current.forEach((p) => p.dispose());
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          if (histIdx < history.length - 1) {
            setHistIdx(histIdx + 1);
            setPages(history[histIdx + 1]);
          }
        } else if (histIdx > 0) {
          setHistIdx(histIdx - 1);
          setPages(history[histIdx - 1]);
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a' && pages.length) {
        e.preventDefault();
        setPages((prev) => prev.map((p) => ({ ...p, selected: true })));
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && pages.some((p) => p.selected)) {
        e.preventDefault();
        commit(pages.filter((p) => !p.selected));
      } else if (e.key === 'Escape') {
        if (lightboxPage) setLightboxPage(null);
        else setPages((prev) => prev.map((p) => ({ ...p, selected: false })));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [histIdx, history, pages, lightboxPage]);

  const loadFile = async (f: File, password?: string, append = false) => {
    const sid = append ? sessionRef.current : ++sessionRef.current;
    if (!append) {
      poolsRef.current.forEach((p) => p.dispose());
      poolsRef.current = [];
    }
    setError(null);
    setOutputBytes(null);
    setProgress({ percent: 20, message: `Loading ${f.name} locally…` });
    try {
      const { loadPdfResilient } = await import('@allmytools/pdf-shared-engine');
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { doc, normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      if (sessionRef.current !== sid) return;

      const count = doc.getPageCount();
      const docKey = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const init: OrgPage[] = Array.from({ length: count }, (_, i) => ({
        id: `${docKey}-p${i}`,
        srcDocId: docKey,
        srcIndex: i,
        rotation: 0,
        selected: false,
      }));

      if (!append) {
        setFile(f);
        setSourceDocs({ [docKey]: normalizedBytes });
        setPages(init);
        setHistory([init]);
        setHistIdx(0);
      } else {
        setSourceDocs((prev) => ({ ...prev, [docKey]: normalizedBytes }));
        setPages((prev) => {
          const next = [...prev, ...init];
          setHistory((h) => [...h.slice(0, histIdx + 1), next]);
          setHistIdx((idx) => idx + 1);
          return next;
        });
      }
      setPendingLocked(null);

      const pool = new PdfThumbnailPool();
      poolsRef.current.push(pool);
      await pool.load(normalizedBytes);
      for (let p = 1; p <= Math.min(count, 80); p++) {
        if (sessionRef.current !== sid) return;
        const url = await pool.renderThumbnail(p, 195);
        setPages((prev) =>
          prev.map((it) => (it.srcDocId === docKey && it.srcIndex === p - 1 ? { ...it, thumbUrl: url } : it))
        );
      }
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('PDF_ENCRYPTED')) return setPendingLocked({ file: f, append });
      if (msg.includes('WRONG_PASSWORD')) return setPendingLocked({ file: f, append, error: 'Incorrect password.' });
      setError(msg);
    }
  };

  const handleSelect = (idx: number, e: MouseEvent) => {
    if (e.shiftKey && lastClickedRef.current !== null) {
      const [lo, hi] = [Math.min(lastClickedRef.current, idx), Math.max(lastClickedRef.current, idx)];
      setPages((prev) => prev.map((p, i) => (i >= lo && i <= hi ? { ...p, selected: true } : p)));
    } else {
      setPages((prev) => prev.map((p, i) => (i === idx ? { ...p, selected: !p.selected } : p)));
      lastClickedRef.current = idx;
    }
  };

  const selectedCount = pages.filter((p) => p.selected).length;

  const rotateSelected = (deg: number) => {
    commit(pages.map((p) => (selectedCount === 0 || p.selected ? { ...p, rotation: (p.rotation + deg + 360) % 360 } : p)));
  };

  const deleteSelected = () => {
    if (!selectedCount) return;
    commit(pages.filter((p) => !p.selected));
  };

  const duplicateSelected = () => {
    const next: OrgPage[] = [];
    for (const p of pages) {
      next.push(p);
      if (p.selected) next.push({ ...p, id: `dup-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, selected: false });
    }
    commit(next);
  };

  const insertBlankPage = () => {
    commit([
      ...pages,
      { id: `blank-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, srcDocId: '__blank__', srcIndex: -1, rotation: 0, selected: false },
    ]);
  };

  const reverseOrder = () => {
    commit([...pages].reverse());
  };

  const selectByRange = async () => {
    if (!rangeInput.trim()) return;
    setError(null);
    try {
      const { parsePageRanges } = await import('@allmytools/pdf-shared-engine');
      const groups = parsePageRanges(rangeInput, pages.length);
      const picked = new Set(groups.flat());
      setPages((prev) => prev.map((p, idx) => ({ ...p, selected: picked.has(idx) })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid page range.');
    }
  };

  const buildPdfFromSubset = async (subset: OrgPage[], suffix: string) => {
    if (!file || !subset.length) return;
    setProgress({ percent: 35, message: 'Rebuilding PDF page tree locally…' });
    try {
      const { PDFDocument, degrees, extractBookmarks, remapBookmarks, writeBookmarks } = await import('@allmytools/pdf-shared-engine');
      const loadedDocs = new Map<string, Awaited<ReturnType<typeof PDFDocument.load>>>();
      const firstDocKey = Object.keys(sourceDocs)[0];

      for (const [k, b] of Object.entries(sourceDocs)) {
        loadedDocs.set(k, await PDFDocument.load(b, { updateMetadata: false }));
      }

      const out = await PDFDocument.create();
      const map = new Map<number, number>();

      for (const pg of subset) {
        if (pg.srcIndex < 0) {
          out.addPage([595.28, 841.89]);
          continue;
        }
        const src = loadedDocs.get(pg.srcDocId);
        if (!src) continue;
        const [copied] = await out.copyPages(src, [pg.srcIndex]);
        if (pg.rotation) copied.setRotation(degrees((copied.getRotation().angle + pg.rotation) % 360));
        if (pg.srcDocId === firstDocKey && !map.has(pg.srcIndex)) {
          map.set(pg.srcIndex, out.getPageCount());
        }
        out.addPage(copied);
      }

      if (firstDocKey && loadedDocs.has(firstDocKey)) {
        const bookmarks = extractBookmarks(loadedDocs.get(firstDocKey)!);
        const remapped = remapBookmarks(bookmarks, (oldIdx) => map.get(oldIdx) ?? null);
        if (remapped.length) writeBookmarks(out, remapped);
      }

      const saved = new Uint8Array(await out.save({ useObjectStreams: true }));
      const name = `${stripExt(file.name)}-${suffix}.pdf`;
      setOutputBytes(saved);
      setLastExportName(name);
      setProgress(null);
      triggerBlobDownload(saved, name, 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleReset = () => {
    sessionRef.current++;
    poolsRef.current.forEach((p) => p.dispose());
    poolsRef.current = [];
    setFile(null);
    setSourceDocs({});
    setPages([]);
    setHistory([]);
    setHistIdx(-1);
    setOutputBytes(null);
    setLightboxPage(null);
    setError(null);
  };

  return (
    <div class="space-y-4">
      {file && (
        <StudioHeader
          meta={`${file.name} · ${pages.length} pages · ${selectedCount} selected${initialMode ? ` · ${initialMode} mode` : ''}`}
          telemetryLabel={progress ? 'Local · Exporting' : 'Local · Lossless Page Editor'}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={handleReset}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title={
            initialMode === 'rotate'
              ? 'Drop a PDF to rotate pages, or paste (Ctrl+V)'
              : initialMode === 'delete'
                ? 'Drop a PDF to delete pages, or paste (Ctrl+V)'
                : 'Drop a PDF to organize, or paste (Ctrl+V)'
          }
          subtitle="Lossless page reorder, rotation, blank insertion, reverse, extract, and bulk delete with Cmd+Z Undo/Redo."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0], undefined, false)}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0], undefined, true)} label="Drop a PDF to append its pages" />
          {outputBytes && (
            <ExportNotice
              fileName={lastExportName || `${stripExt(file.name)}-organized.pdf`}
              sizeBytes={outputBytes.byteLength}
              detail={`${pages.length} page(s)`}
            />
          )}

          {/* Primary Toolbar */}
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => rotateSelected(-90)}
                class={`min-h-[34px] cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium ${initialMode === 'rotate' ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'}`}
              >
                Rotate -90°
              </button>
              <button
                type="button"
                onClick={() => rotateSelected(90)}
                class={`min-h-[34px] cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium ${initialMode === 'rotate' ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'}`}
              >
                Rotate +90°
              </button>
              <button type="button" onClick={() => rotateSelected(180)} class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:border-line-strong hover:text-ink">
                180°
              </button>
              <button type="button" onClick={reverseOrder} class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:border-line-strong hover:text-ink">
                Reverse
              </button>
              <button type="button" onClick={insertBlankPage} class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:border-line-strong hover:text-ink">
                + Blank
              </button>
              <button type="button" onClick={() => insertInputRef.current?.click()} class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:border-line-strong hover:text-ink">
                + Insert PDF
              </button>
              <input
                ref={insertInputRef}
                type="file"
                accept="application/pdf"
                class="sr-only"
                onChange={(e) => {
                  const f = e.currentTarget.files?.[0];
                  if (f) loadFile(f, undefined, true);
                  e.currentTarget.value = '';
                }}
              />
              <button type="button" onClick={duplicateSelected} disabled={!selectedCount} class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:border-line-strong hover:text-ink disabled:opacity-40">
                Duplicate
              </button>
              <button
                type="button"
                onClick={() => buildPdfFromSubset(pages.filter((p) => p.selected), 'extracted')}
                disabled={!selectedCount}
                class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:border-accent hover:text-accent-text disabled:opacity-40"
              >
                Extract ({selectedCount})
              </button>
              <button
                type="button"
                onClick={deleteSelected}
                disabled={!selectedCount}
                class={`min-h-[34px] cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:opacity-40 ${
                  initialMode === 'delete'
                    ? 'border-danger bg-danger text-white'
                    : 'border-danger/30 bg-danger-soft text-danger-text hover:border-danger'
                }`}
              >
                Delete ({selectedCount})
              </button>
            </div>

            <div class="flex items-center gap-1.5">
              <button type="button" disabled={histIdx <= 0} onClick={() => { setHistIdx(histIdx - 1); setPages(history[histIdx - 1]); }} aria-label="Undo" class="cursor-pointer rounded p-1.5 text-ink-2 hover:bg-surface-subtle hover:text-ink disabled:opacity-35"><IconUndo size={15} /></button>
              <button type="button" disabled={histIdx >= history.length - 1} onClick={() => { setHistIdx(histIdx + 1); setPages(history[histIdx + 1]); }} aria-label="Redo" class="cursor-pointer rounded p-1.5 text-ink-2 hover:bg-surface-subtle hover:text-ink disabled:opacity-35"><IconRedo size={15} /></button>
              <button type="button" onClick={() => buildPdfFromSubset(pages, 'organized')} class="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-action px-3.5 py-1.5 text-xs font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover">
                <IconDownload size={14} /> Save PDF
              </button>
            </div>
          </div>

          {/* Selection Helper Strip */}
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <span class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">Select:</span>
            <button type="button" onClick={() => setPages((p) => p.map((x) => ({ ...x, selected: true })))} class="cursor-pointer rounded border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-2 hover:border-line-strong">All</button>
            <button type="button" onClick={() => setPages((p) => p.map((x, i) => ({ ...x, selected: (i + 1) % 2 === 1 })))} class="cursor-pointer rounded border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-2 hover:border-line-strong">Odd</button>
            <button type="button" onClick={() => setPages((p) => p.map((x, i) => ({ ...x, selected: (i + 1) % 2 === 0 })))} class="cursor-pointer rounded border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-2 hover:border-line-strong">Even</button>
            <button type="button" onClick={() => setPages((p) => p.map((x) => ({ ...x, selected: !x.selected })))} class="cursor-pointer rounded border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-2 hover:border-line-strong">Invert</button>
            <button type="button" onClick={() => setPages((p) => p.map((x) => ({ ...x, selected: false })))} class="cursor-pointer rounded border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-muted hover:text-ink">None</button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                selectByRange();
              }}
              class="ml-auto flex items-center gap-1.5"
            >
              <input
                type="text"
                value={rangeInput}
                onInput={(e) => setRangeInput(e.currentTarget.value)}
                placeholder="Range e.g. 1-3, 5"
                class="w-36 rounded-lg border border-line-strong bg-canvas px-2.5 py-1 font-mono text-[11px] text-ink focus:border-accent focus:outline-none"
              />
              <button type="submit" class="cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-accent">
                Select Range
              </button>
            </form>
          </div>

          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {pages.map((p, idx) => (
              <div
                key={p.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx === null || dragIdx === idx) return;
                  const next = [...pages];
                  const [m] = next.splice(dragIdx, 1);
                  next.splice(idx, 0, m);
                  commit(next);
                  setDragIdx(null);
                }}
                onClick={(e) => handleSelect(idx, e as unknown as MouseEvent)}
                class={`group relative cursor-pointer rounded-xl border bg-surface p-2 transition-colors duration-100 ${
                  p.selected ? 'border-accent ring-2 ring-accent/20' : 'border-line hover:border-line-strong'
                }`}
              >
                <div class="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-surface-subtle">
                  {p.srcIndex < 0 ? (
                    <span class="text-[11px] text-ink-muted">Blank</span>
                  ) : p.thumbUrl ? (
                    <img src={p.thumbUrl} alt={`Page ${idx + 1}`} class="max-h-full max-w-full object-contain transition-transform" style={{ transform: `rotate(${p.rotation}deg)` }} draggable={false} />
                  ) : (
                    <span class="font-mono text-xs text-ink-muted">p.{p.srcIndex + 1}</span>
                  )}
                  <div class="absolute right-1 bottom-1 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100" onClick={(e) => e.stopPropagation()}>
                    {p.thumbUrl && (
                      <button type="button" aria-label="Zoom page" onClick={() => setLightboxPage({ index: idx + 1, url: p.thumbUrl!, rotation: p.rotation })} class="cursor-pointer rounded bg-black/80 p-1.5 text-white hover:bg-accent"><IconZoomIn size={12} /></button>
                    )}
                    <button type="button" aria-label="Rotate page 90 degrees" onClick={() => commit(pages.map((x) => (x.id === p.id ? { ...x, rotation: (x.rotation + 90) % 360 } : x)))} class="cursor-pointer rounded bg-black/80 p-1.5 text-white hover:bg-accent"><IconRotate size={12} /></button>
                    <button type="button" aria-label="Remove page" onClick={() => commit(pages.filter((x) => x.id !== p.id))} class="cursor-pointer rounded bg-black/80 p-1.5 text-white hover:bg-danger"><IconTrash size={12} /></button>
                  </div>
                </div>
                <p class="mt-1.5 flex items-center justify-between font-mono text-[10px] font-semibold text-ink-muted tabular-nums">
                  <span>#{idx + 1}</span>
                  <span>{p.rotation ? `${p.rotation}°` : ''}</span>
                </p>
              </div>
            ))}
          </div>

          {outputBytes && (
            <ChainBar sourceTool="pdf-organize" targetSlugs={pdfOrganizeManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], lastExportName || `${stripExt(file.name)}-organized.pdf`, { type: 'application/pdf' })]} />
          )}
        </div>
      )}

      {lightboxPage && (
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={() => setLightboxPage(null)}>
          <div class="relative max-h-[90vh] max-w-2xl rounded-2xl border border-line bg-surface p-4" onClick={(e) => e.stopPropagation()}>
            <div class="mb-2 flex items-center justify-between">
              <span class="font-mono text-xs font-semibold text-ink">Page #{lightboxPage.index}</span>
              <button type="button" onClick={() => setLightboxPage(null)} aria-label="Close preview" class="cursor-pointer rounded p-1 text-ink-muted hover:text-ink"><IconClose size={16} /></button>
            </div>
            <img src={lightboxPage.url} alt={`Page ${lightboxPage.index}`} class="max-h-[75vh] rounded-lg object-contain" style={{ transform: `rotate(${lightboxPage.rotation}deg)` }} />
          </div>
        </div>
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw, pendingLocked.append)} />
      )}
    </div>
  );
}
