import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  TelemetryPill,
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
} from '@allmytools/ui-primitives';
import { pdfOrganizeManifest } from '../manifest';

export interface PdfOrganizeStudioProps {
  initialConfig?: Record<string, unknown>;
}

interface OrgPage {
  id: string;
  srcIndex: number; // -1 for blank
  rotation: number;
  selected: boolean;
  thumbUrl?: string;
}

export default function PdfOrganizeStudio({ initialConfig }: PdfOrganizeStudioProps) {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState<OrgPage[]>([]);
  const [history, setHistory] = useState<OrgPage[][]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const lastClickedRef = useRef<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfOrganizeManifest), []);

  const commit = (next: OrgPage[]) => {
    setPages(next);
    const sliced = history.slice(0, histIdx + 1);
    sliced.push(next.map((p) => ({ ...p })));
    if (sliced.length > 25) sliced.shift();
    setHistory(sliced);
    setHistIdx(sliced.length - 1);
  };

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) loadFile(early[0]);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.[0]) loadFile(res.files[0]);
      });
    }
  }, []);

  const loadFile = async (f: File, password?: string) => {
    setError(null);
    setOutputBytes(null);
    setProgress({ percent: 20, message: `Loading ${f.name} locally…` });
    try {
      const { loadPdfResilient } = await import('@allmytools/pdf-shared-engine');
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { doc, normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      const count = doc.getPageCount();
      const init: OrgPage[] = Array.from({ length: count }, (_, i) => ({
        id: `p-${i}-${Math.random().toString(36).slice(2, 5)}`,
        srcIndex: i,
        rotation: 0,
        selected: false,
      }));
      setFile(f);
      setBytes(normalizedBytes);
      setPages(init);
      setHistory([init]);
      setHistIdx(0);
      setPendingLocked(null);

      const pool = new PdfThumbnailPool();
      await pool.load(normalizedBytes);
      for (let p = 1; p <= Math.min(count, 80); p++) {
        const url = await pool.renderThumbnail(p, 190);
        setPages((prev) => prev.map((it) => (it.srcIndex === p - 1 ? { ...it, thumbUrl: url } : it)));
      }
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('PDF_ENCRYPTED')) return setPendingLocked({ file: f });
      if (msg.includes('WRONG_PASSWORD')) return setPendingLocked({ file: f, error: 'Incorrect password.' });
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

  const handleExport = async () => {
    if (!bytes || !file || !pages.length) return;
    setProgress({ percent: 35, message: 'Rebuilding PDF page tree locally…' });
    try {
      const { PDFDocument, degrees, extractBookmarks, remapBookmarks, writeBookmarks } = await import('@allmytools/pdf-shared-engine');
      const src = await PDFDocument.load(bytes, { updateMetadata: false });
      const bookmarks = extractBookmarks(src);

      const out = await PDFDocument.create();
      const map = new Map<number, number>();
      for (let i = 0; i < pages.length; i++) {
        const pg = pages[i];
        if (pg.srcIndex < 0) {
          out.addPage([595.28, 841.89]);
          continue;
        }
        const [copied] = await out.copyPages(src, [pg.srcIndex]);
        if (pg.rotation) copied.setRotation(degrees((copied.getRotation().angle + pg.rotation) % 360));
        if (!map.has(pg.srcIndex)) map.set(pg.srcIndex, out.getPageCount());
        out.addPage(copied);
      }

      const remapped = remapBookmarks(bookmarks, (oldIdx) => map.get(oldIdx) ?? null);
      if (remapped.length) writeBookmarks(out, remapped);

      const saved = new Uint8Array(await out.save({ useObjectStreams: true }));
      setOutputBytes(saved);
      setProgress(null);
      triggerBlobDownload(saved, `${stripExt(file.name)}-organized.pdf`, 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-slate-600 dark:text-slate-400">
          {file ? `${file.name} · ${pages.length} pages · ${selectedCount} selected` : 'Shift+Click multi-select · Lossless 90°/180°/270° rotate · Undo/Redo'}
        </span>
        <TelemetryPill label={progress ? 'Exporting…' : 'Lossless Page Tree Editor'} tone={progress ? 'compute' : 'ready'} />
      </div>

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <div role="alert" class="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{error}</div>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          badgeText={initialConfig?.initialMode === 'rotate' ? 'MODE: ROTATE PAGES' : initialConfig?.initialMode === 'delete' ? 'MODE: DELETE PAGES' : 'REORDER · ROTATE · DELETE'}
          title="Drop a PDF to organize — or paste Ctrl+V"
          subtitle="Lossless reorder, rotate, duplicate, and bulk delete with full Undo/Redo and bookmark remapping"
          ctaLabel="Choose PDF Locally"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => rotateSelected(90)} class="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                Rotate 90°
              </button>
              <button type="button" onClick={() => rotateSelected(180)} class="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                180°
              </button>
              <button type="button" onClick={duplicateSelected} disabled={!selectedCount} class="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800">
                Duplicate
              </button>
              <button type="button" onClick={deleteSelected} disabled={!selectedCount} class="cursor-pointer rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-40 dark:border-rose-800 dark:text-rose-300">
                Delete ({selectedCount})
              </button>
              <button type="button" onClick={() => setPages((p) => p.map((x, i) => ({ ...x, selected: (i + 1) % 2 === 0 })))} class="cursor-pointer rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-medium dark:border-slate-700">
                Even
              </button>
              <button type="button" onClick={() => setPages((p) => p.map((x, i) => ({ ...x, selected: (i + 1) % 2 === 1 })))} class="cursor-pointer rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-medium dark:border-slate-700">
                Odd
              </button>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" disabled={histIdx <= 0} onClick={() => { setHistIdx(histIdx - 1); setPages(history[histIdx - 1]); }} aria-label="Undo" class="cursor-pointer rounded p-1.5 hover:bg-slate-100 disabled:opacity-35 dark:hover:bg-slate-800"><IconUndo size={15} /></button>
              <button type="button" disabled={histIdx >= history.length - 1} onClick={() => { setHistIdx(histIdx + 1); setPages(history[histIdx + 1]); }} aria-label="Redo" class="cursor-pointer rounded p-1.5 hover:bg-slate-100 disabled:opacity-35 dark:hover:bg-slate-800"><IconRedo size={15} /></button>
              <button type="button" onClick={handleExport} class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950">
                <IconDownload size={14} /> Save PDF
              </button>
            </div>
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
                class={`group relative cursor-pointer rounded-xl border bg-white p-2 transition dark:bg-slate-900 ${
                  p.selected ? 'border-teal-600 ring-2 ring-teal-500/25' : 'border-slate-200 hover:border-slate-400 dark:border-slate-800'
                }`}
              >
                <div class="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                  {p.thumbUrl ? <img src={p.thumbUrl} alt={`Page ${idx + 1}`} class="max-h-full max-w-full object-contain" style={{ transform: `rotate(${p.rotation}deg)` }} draggable={false} /> : <span class="text-xs text-slate-400">p.{p.srcIndex + 1}</span>}
                  <div class="absolute right-1 bottom-1 flex gap-1 opacity-0 transition group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => commit(pages.map((x) => (x.id === p.id ? { ...x, rotation: (x.rotation + 90) % 360 } : x)))} class="cursor-pointer rounded bg-slate-900/80 p-1 text-white hover:bg-teal-600"><IconRotate size={12} /></button>
                    <button type="button" onClick={() => commit(pages.filter((x) => x.id !== p.id))} class="cursor-pointer rounded bg-slate-900/80 p-1 text-white hover:bg-rose-600"><IconTrash size={12} /></button>
                  </div>
                </div>
                <p class="mt-1.5 flex items-center justify-between text-[10px] font-semibold text-slate-600 tabular-nums dark:text-slate-400">
                  <span>#{idx + 1}</span>
                  <span>{p.rotation ? `${p.rotation}°` : ''}</span>
                </p>
              </div>
            ))}
          </div>

          {outputBytes && (
            <ChainBar sourceTool="pdf-organize" targetSlugs={pdfOrganizeManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], `${stripExt(file.name)}-organized.pdf`, { type: 'application/pdf' })]} />
          )}
        </div>
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
