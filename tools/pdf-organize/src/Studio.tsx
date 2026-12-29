import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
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

export default function PdfOrganizeStudio({ initialConfig: _initialConfig }: PdfOrganizeStudioProps) {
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

  const handleReset = () => {
    setFile(null);
    setBytes(null);
    setPages([]);
    setHistory([]);
    setHistIdx(-1);
    setOutputBytes(null);
    setError(null);
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          file
            ? `${file.name} · ${pages.length} pages · ${selectedCount} selected`
            : 'Shift+Click multi-select · Lossless 90°/180°/270° rotation · Undo/Redo'
        }
        telemetryLabel={progress ? 'Local · Exporting' : 'Local · Lossless Page Editor'}
        telemetryTone={progress ? 'compute' : 'ready'}
        onReset={file ? handleReset : undefined}
      />

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a PDF to organize, or paste (Ctrl+V)"
          subtitle="Lossless page reorder, rotation, duplication, and bulk delete with Undo/Redo and bookmark remapping."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF to organize locally" />
          {outputBytes && (
            <ExportNotice
              fileName={`${stripExt(file.name)}-organized.pdf`}
              sizeBytes={outputBytes.byteLength}
              detail={`${pages.length} page(s)`}
            />
          )}
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => rotateSelected(90)} class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:border-line-strong hover:text-ink">
                Rotate 90°
              </button>
              <button type="button" onClick={() => rotateSelected(180)} class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:border-line-strong hover:text-ink">
                180°
              </button>
              <button type="button" onClick={duplicateSelected} disabled={!selectedCount} class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:border-line-strong hover:text-ink disabled:opacity-40">
                Duplicate
              </button>
              <button type="button" onClick={deleteSelected} disabled={!selectedCount} class="min-h-[34px] cursor-pointer rounded-lg border border-danger/30 bg-danger-soft px-2.5 py-1.5 text-xs font-medium text-danger-text hover:border-danger disabled:opacity-40">
                Delete ({selectedCount})
              </button>
              <button type="button" onClick={() => setPages((p) => p.map((x, i) => ({ ...x, selected: (i + 1) % 2 === 0 })))} class="min-h-[34px] cursor-pointer rounded-lg border border-line px-2 py-1.5 text-[11px] font-medium text-ink-2 hover:border-line-strong hover:text-ink">
                Even
              </button>
              <button type="button" onClick={() => setPages((p) => p.map((x, i) => ({ ...x, selected: (i + 1) % 2 === 1 })))} class="min-h-[34px] cursor-pointer rounded-lg border border-line px-2 py-1.5 text-[11px] font-medium text-ink-2 hover:border-line-strong hover:text-ink">
                Odd
              </button>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" disabled={histIdx <= 0} onClick={() => { setHistIdx(histIdx - 1); setPages(history[histIdx - 1]); }} aria-label="Undo" class="cursor-pointer rounded p-1.5 text-ink-2 hover:bg-surface-subtle hover:text-ink disabled:opacity-35"><IconUndo size={15} /></button>
              <button type="button" disabled={histIdx >= history.length - 1} onClick={() => { setHistIdx(histIdx + 1); setPages(history[histIdx + 1]); }} aria-label="Redo" class="cursor-pointer rounded p-1.5 text-ink-2 hover:bg-surface-subtle hover:text-ink disabled:opacity-35"><IconRedo size={15} /></button>
              <button type="button" onClick={handleExport} class="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-action px-3.5 py-1.5 text-xs font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover">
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
                class={`group relative cursor-pointer rounded-xl border bg-surface p-2 transition-colors duration-100 ${
                  p.selected ? 'border-accent ring-2 ring-accent/20' : 'border-line hover:border-line-strong'
                }`}
              >
                <div class="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-surface-subtle">
                  {p.thumbUrl ? <img src={p.thumbUrl} alt={`Page ${idx + 1}`} class="max-h-full max-w-full object-contain" style={{ transform: `rotate(${p.rotation}deg)` }} draggable={false} /> : <span class="font-mono text-xs text-ink-muted">p.{p.srcIndex + 1}</span>}
                  <div class="absolute right-1 bottom-1 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100" onClick={(e) => e.stopPropagation()}>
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
