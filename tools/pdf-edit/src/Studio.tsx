import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB, getToolLiteById } from '@allmytools/core-shell/client';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  CollapsibleSection,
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
  IconUndo,
  IconRedo,
  IconTrash,
} from '@allmytools/ui-primitives';
import type { PdfFormFieldInfo } from '@allmytools/pdf-shared-engine';
const pdfEditManifest = getToolLiteById('pdf-edit')!;

export interface PdfEditStudioProps {
  initialConfig?: Record<string, unknown>;
}

type EditTool = 'select' | 'text' | 'whiteout' | 'highlight' | 'rect' | 'draw';

interface AnnotationItem {
  id: string;
  pageIndex: number;
  kind: 'text' | 'whiteout' | 'highlight' | 'rect' | 'draw' | 'image';
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  text?: string;
  color: string;
  fillColor?: string;
  fontSize?: number;
  bold?: boolean;
  strokeWidth?: number;
  points?: Array<{ xPct: number; yPct: number }>;
  imageUrl?: string;
  imageBytes?: Uint8Array;
  imageMime?: string;
}

export default function PdfEditStudio(_props: PdfEditStudioProps) {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [pageUrl, setPageUrl] = useState<string | null>(null);

  const [tool, setTool] = useState<EditTool>('text');
  const [color, setColor] = useState('#111110');
  const [highlightColor, setHighlightColor] = useState('#fde047');
  const [fontSize, setFontSize] = useState(14);
  const [bold, setBold] = useState(false);
  const [strokeWidth, setStrokeWidth] = useState(2);

  const [items, setItems] = useState<AnnotationItem[]>([]);
  const [history, setHistory] = useState<AnnotationItem[][]>([[]]);
  const [histIdx, setHistIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // AcroForm interactive fields
  const [formFields, setFormFields] = useState<PdfFormFieldInfo[]>([]);
  const [formValues, setFormValues] = useState<Record<string, string | boolean>>({});
  const [flattenForms, setFlattenForms] = useState(false);

  // Pointer interaction state
  const [draftBox, setDraftBox] = useState<{ startX: number; startY: number; currX: number; currY: number } | null>(null);
  const [draftDraw, setDraftDraw] = useState<Array<{ xPct: number; yPct: number }> | null>(null);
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
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const imgInsertRef = useRef<HTMLInputElement>(null);
  const poolRef = useRef<{ renderThumbnail: (p: number, w?: number) => Promise<string>; dispose: () => void } | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfEditManifest), []);

  const commit = (next: AnnotationItem[]) => {
    setItems(next);
    setOutputBytes(null);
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
    if (early.length > 0) loadFile(early[0]);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.[0]) loadFile(res.files[0]);
      });
    }
    return () => {
      poolRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey && histIdx < history.length - 1) {
          setHistIdx(histIdx + 1);
          setItems(history[histIdx + 1]);
        } else if (!e.shiftKey && histIdx > 0) {
          setHistIdx(histIdx - 1);
          setItems(history[histIdx - 1]);
        }
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        commit(items.filter((x) => x.id !== selectedId));
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [histIdx, history, items, selectedId]);

  const renderPage = async (p: number) => {
    if (!poolRef.current) return;
    const url = await poolRef.current.renderThumbnail(p, 780);
    setPageUrl(url);
  };

  const loadFile = async (f: File, password?: string) => {
    poolRef.current?.dispose();
    poolRef.current = null;
    setError(null);
    setItems([]);
    setHistory([[]]);
    setHistIdx(0);
    setSelectedId(null);
    setOutputBytes(null);
    setProgress({ percent: 20, message: `Opening ${f.name} locally…` });
    try {
      const { loadPdfResilient, inspectPdfDocument } = await import('@allmytools/pdf-shared-engine');
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      const diag = await inspectPdfDocument(normalizedBytes);

      setFile(f);
      setBytes(normalizedBytes);
      setPageCount(diag.pageCount);
      setActivePage(1);
      setFormFields(diag.formFields);
      const initVals: Record<string, string | boolean> = {};
      for (const ff of diag.formFields) initVals[ff.name] = ff.value;
      setFormValues(initVals);
      setPendingLocked(null);

      const pool = new PdfThumbnailPool();
      poolRef.current = pool;
      await pool.load(normalizedBytes);
      const url = await pool.renderThumbnail(1, 780);
      setPageUrl(url);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('PDF_ENCRYPTED')) return setPendingLocked({ file: f });
      if (msg.includes('WRONG_PASSWORD')) return setPendingLocked({ file: f, error: 'Incorrect password.' });
      setError(msg);
    }
  };

  const relPct = (e: PointerEvent) => {
    const rect = stageRef.current!.getBoundingClientRect();
    return {
      xPct: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      yPct: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    };
  };

  const onStagePointerDown = (e: PointerEvent) => {
    if (!stageRef.current) return;
    const pt = relPct(e);
    if (tool === 'select') {
      setSelectedId(null);
      return;
    }
    if (tool === 'text') {
      const id = `txt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const nextItem: AnnotationItem = {
        id,
        pageIndex: activePage - 1,
        kind: 'text',
        xPct: Math.min(72, pt.xPct),
        yPct: Math.min(92, pt.yPct),
        wPct: 26,
        hPct: 5,
        text: 'Edit text here',
        color,
        fontSize,
        bold,
      };
      commit([...items, nextItem]);
      setSelectedId(id);
      setTool('select');
      return;
    }
    if (tool === 'draw') {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setDraftDraw([pt]);
      return;
    }
    // Box-drawn tools: whiteout, highlight, rect
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDraftBox({ startX: pt.xPct, startY: pt.yPct, currX: pt.xPct, currY: pt.yPct });
  };

  const onStagePointerMove = (e: PointerEvent) => {
    if (moveDrag && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const dx = ((e.clientX - moveDrag.startX) / rect.width) * 100;
      const dy = ((e.clientY - moveDrag.startY) / rect.height) * 100;
      setItems((prev) =>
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
            wPct: Math.max(4, Math.min(100 - it.xPct, moveDrag.origW + dx)),
            hPct: Math.max(2, Math.min(100 - it.yPct, moveDrag.origH + dy)),
          };
        })
      );
      return;
    }
    if (draftBox) {
      const pt = relPct(e);
      setDraftBox((prev) => (prev ? { ...prev, currX: pt.xPct, currY: pt.yPct } : null));
    } else if (draftDraw) {
      const pt = relPct(e);
      setDraftDraw((prev) => (prev ? [...prev, pt] : null));
    }
  };

  const onStagePointerUp = () => {
    if (moveDrag) {
      commit(items);
      setMoveDrag(null);
      return;
    }
    if (draftBox) {
      const x = Math.min(draftBox.startX, draftBox.currX);
      const y = Math.min(draftBox.startY, draftBox.currY);
      const w = Math.abs(draftBox.currX - draftBox.startX);
      const h = Math.abs(draftBox.currY - draftBox.startY);
      if (w >= 1.5 && h >= 1) {
        const id = `${tool}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        commit([
          ...items,
          {
            id,
            pageIndex: activePage - 1,
            kind: tool as 'whiteout' | 'highlight' | 'rect',
            xPct: x,
            yPct: y,
            wPct: w,
            hPct: h,
            color: tool === 'highlight' ? highlightColor : tool === 'whiteout' ? '#ffffff' : color,
            strokeWidth,
          },
        ]);
        setSelectedId(id);
      }
      setDraftBox(null);
    }
    if (draftDraw) {
      if (draftDraw.length >= 2) {
        const id = `draw-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        commit([
          ...items,
          {
            id,
            pageIndex: activePage - 1,
            kind: 'draw',
            xPct: 0,
            yPct: 0,
            wPct: 100,
            hPct: 100,
            color,
            strokeWidth,
            points: draftDraw,
          },
        ]);
      }
      setDraftDraw(null);
    }
  };

  const handleInsertImage = async (imgFile: File) => {
    const imgBytes = new Uint8Array(await imgFile.arrayBuffer());
    const url = URL.createObjectURL(imgFile);
    const id = `img-${Date.now()}`;
    commit([
      ...items,
      {
        id,
        pageIndex: activePage - 1,
        kind: 'image',
        xPct: 35,
        yPct: 35,
        wPct: 30,
        hPct: 20,
        color: '#000000',
        imageUrl: url,
        imageBytes: imgBytes,
        imageMime: imgFile.type,
      },
    ]);
    setSelectedId(id);
    setTool('select');
  };

  const handleExport = async () => {
    if (!bytes || !file) return;
    setError(null);
    setProgress({ percent: 20, message: 'Writing native PDF annotations & edits locally…' });
    try {
      const { PDFDocument, drawUnicodeText, hexToRgb, applyFormFieldValues, LineCapStyle } = await import('@allmytools/pdf-shared-engine');
      const doc = await PDFDocument.load(bytes, { updateMetadata: false });
      const pages = doc.getPages();

      if (formFields.length > 0) {
        applyFormFieldValues(doc, formValues, flattenForms);
      }

      for (const it of items) {
        const page = pages[it.pageIndex];
        if (!page) continue;
        const { width, height } = page.getSize();
        const x = (it.xPct / 100) * width;
        const w = (it.wPct / 100) * width;
        const h = (it.hPct / 100) * height;
        const y = height - ((it.yPct + it.hPct) / 100) * height;

        if (it.kind === 'whiteout') {
          page.drawRectangle({ x, y, width: w, height: h, color: hexToRgb(it.color || '#ffffff') });
        } else if (it.kind === 'highlight') {
          page.drawRectangle({ x, y, width: w, height: h, color: hexToRgb(it.color), opacity: 0.35 });
        } else if (it.kind === 'rect') {
          page.drawRectangle({
            x,
            y,
            width: w,
            height: h,
            borderColor: hexToRgb(it.color),
            borderWidth: it.strokeWidth || 2,
          });
        } else if (it.kind === 'text' && it.text) {
          await drawUnicodeText(doc, page, it.text, {
            x: x + 2,
            y: y + h * 0.25,
            size: it.fontSize || 14,
            colorHex: it.color,
            opacity: 1,
            bold: it.bold,
          });
        } else if (it.kind === 'draw' && it.points && it.points.length >= 2) {
          const strokeRgb = hexToRgb(it.color);
          for (let k = 1; k < it.points.length; k++) {
            const p0 = it.points[k - 1];
            const p1 = it.points[k];
            page.drawLine({
              start: { x: (p0.xPct / 100) * width, y: height - (p0.yPct / 100) * height },
              end: { x: (p1.xPct / 100) * width, y: height - (p1.yPct / 100) * height },
              thickness: it.strokeWidth || 2,
              color: strokeRgb,
              lineCap: LineCapStyle.Round,
            });
          }
        } else if (it.kind === 'image' && it.imageBytes) {
          const emb = it.imageMime === 'image/png' ? await doc.embedPng(it.imageBytes) : await doc.embedJpg(it.imageBytes);
          page.drawImage(emb, { x, y, width: w, height: h });
        }
      }

      const saved = new Uint8Array(await doc.save({ useObjectStreams: true }));
      setOutputBytes(saved);
      setProgress(null);
      triggerBlobDownload(saved, `${stripExt(file.name)}-edited.pdf`, 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'PDF save failed.');
    }
  };

  const handleReset = () => {
    poolRef.current?.dispose();
    poolRef.current = null;
    setFile(null);
    setBytes(null);
    setPageUrl(null);
    setItems([]);
    setHistory([[]]);
    setHistIdx(0);
    setFormFields([]);
    setSelectedId(null);
    setOutputBytes(null);
    setError(null);
  };

  const selectedItem = items.find((i) => i.id === selectedId) || null;
  const pageItems = items.filter((i) => i.pageIndex === activePage - 1);

  return (
    <div class="space-y-4">
      {file && (
        <StudioHeader
          meta={`${file.name} · Page ${activePage}/${pageCount} · ${items.length} annotation(s)${formFields.length ? ` · ${formFields.length} form field(s)` : ''}`}
          telemetryLabel={progress ? 'Local · Saving PDF' : 'Local · PDF Editor Ready'}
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
          title="Drop a PDF to edit, annotate, or fill forms, or paste (Ctrl+V)"
          subtitle="Add text, whiteout typos, highlight, draw freehand, add rectangles/images, and fill AcroForm fields locally."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF to edit locally" />
          {outputBytes && (
            <ExportNotice
              fileName={`${stripExt(file.name)}-edited.pdf`}
              sizeBytes={outputBytes.byteLength}
              detail={`${items.length} edit(s) saved`}
            />
          )}

          {/* Top Annotation Toolbar */}
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2">
            <div class="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  { id: 'select', label: 'Select' },
                  { id: 'text', label: '+ Text' },
                  { id: 'whiteout', label: 'Whiteout' },
                  { id: 'highlight', label: 'Highlight' },
                  { id: 'rect', label: 'Box' },
                  { id: 'draw', label: 'Draw' },
                ] as Array<{ id: EditTool; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`edit-tool-${t.id}`}
                  onClick={() => setTool(t.id)}
                  class={`min-h-[34px] cursor-pointer rounded-lg border px-2.5 py-1.5 font-semibold transition-colors ${tool === t.id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'}`}
                >
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => imgInsertRef.current?.click()}
                class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 font-semibold text-ink-2 hover:border-line-strong hover:text-ink"
              >
                + Image
              </button>
              <input
                ref={imgInsertRef}
                type="file"
                accept="image/png,image/jpeg"
                class="sr-only"
                onChange={(e) => {
                  const f = e.currentTarget.files?.[0];
                  if (f) handleInsertImage(f);
                  e.currentTarget.value = '';
                }}
              />
            </div>

            <div class="flex items-center gap-1.5">
              <button type="button" disabled={histIdx <= 0} onClick={() => { setHistIdx(histIdx - 1); setItems(history[histIdx - 1]); }} aria-label="Undo" class="cursor-pointer rounded p-1.5 text-ink-2 hover:bg-surface-subtle disabled:opacity-35"><IconUndo size={15} /></button>
              <button type="button" disabled={histIdx >= history.length - 1} onClick={() => { setHistIdx(histIdx + 1); setItems(history[histIdx + 1]); }} aria-label="Redo" class="cursor-pointer rounded p-1.5 text-ink-2 hover:bg-surface-subtle disabled:opacity-35"><IconRedo size={15} /></button>
              <button
                type="button"
                disabled={Boolean(progress)}
                data-testid="edit-download-btn"
                onClick={handleExport}
                class="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-action px-3.5 py-1.5 text-xs font-semibold text-action-ink hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={14} /> Save Edited PDF
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Interactive Canvas Stage */}
            <div class="flex flex-col items-center rounded-xl border border-line bg-surface-subtle p-4 lg:col-span-8">
              <div class="mb-3 flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1 text-xs">
                <button type="button" disabled={activePage <= 1} onClick={() => { const n = activePage - 1; setActivePage(n); renderPage(n); }} class="cursor-pointer rounded px-2 py-0.5 font-semibold text-ink-2 hover:bg-surface-subtle disabled:opacity-35">← Prev</button>
                <span class="font-mono text-[11px] font-semibold text-ink tabular-nums">Page {activePage} / {pageCount}</span>
                <button type="button" disabled={activePage >= pageCount} onClick={() => { const n = activePage + 1; setActivePage(n); renderPage(n); }} class="cursor-pointer rounded px-2 py-0.5 font-semibold text-ink-2 hover:bg-surface-subtle disabled:opacity-35">Next →</button>
              </div>

              <div
                ref={stageRef}
                onPointerDown={(e) => onStagePointerDown(e as unknown as PointerEvent)}
                onPointerMove={(e) => onStagePointerMove(e as unknown as PointerEvent)}
                onPointerUp={onStagePointerUp}
                onPointerCancel={onStagePointerUp}
                class={`relative w-full max-w-xl touch-none select-none overflow-hidden rounded-lg bg-white shadow-lg ${tool === 'select' ? 'cursor-default' : 'cursor-crosshair'}`}
              >
                {pageUrl && <img src={pageUrl} alt={`Page ${activePage}`} class="block w-full pointer-events-none" draggable={false} />}

                {/* Vector SVG Layer for Freehand Ink */}
                <svg class="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {pageItems
                    .filter((i) => i.kind === 'draw' && i.points?.length)
                    .map((i) => (
                      <polyline
                        key={i.id}
                        fill="none"
                        stroke={i.color}
                        stroke-width={(i.strokeWidth || 2) * 0.35}
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        points={i.points!.map((p) => `${p.xPct},${p.yPct}`).join(' ')}
                      />
                    ))}
                  {draftDraw && draftDraw.length >= 2 && (
                    <polyline
                      fill="none"
                      stroke={color}
                      stroke-width={strokeWidth * 0.35}
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      points={draftDraw.map((p) => `${p.xPct},${p.yPct}`).join(' ')}
                    />
                  )}
                </svg>

                {/* Box / Text / Image Items */}
                {pageItems
                  .filter((i) => i.kind !== 'draw')
                  .map((it) => {
                    const isSel = it.id === selectedId;
                    return (
                      <div
                        key={it.id}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedId(it.id);
                          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                          setMoveDrag({
                            id: it.id,
                            mode: 'move',
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: it.xPct,
                            origY: it.yPct,
                            origW: it.wPct,
                            origH: it.hPct,
                          });
                        }}
                        style={{
                          left: `${it.xPct}%`,
                          top: `${it.yPct}%`,
                          width: `${it.wPct}%`,
                          height: `${it.hPct}%`,
                          backgroundColor:
                            it.kind === 'whiteout'
                              ? '#ffffff'
                              : it.kind === 'highlight'
                                ? `${it.color}59`
                                : 'transparent',
                          borderColor: it.kind === 'rect' ? it.color : isSel ? 'var(--amt-accent)' : 'transparent',
                          borderWidth: it.kind === 'rect' ? `${it.strokeWidth || 2}px` : isSel ? '1.5px' : '1px',
                        }}
                        class={`absolute cursor-move ${isSel ? 'ring-1 ring-accent' : ''}`}
                      >
                        {it.kind === 'text' && (
                          <span
                            class="block h-full w-full overflow-hidden px-0.5 leading-tight whitespace-pre-wrap"
                            style={{ color: it.color, fontWeight: it.bold ? 700 : 500, fontSize: `${Math.max(10, (it.fontSize || 14) * 0.85)}px` }}
                          >
                            {it.text}
                          </span>
                        )}
                        {it.kind === 'image' && it.imageUrl && (
                          <img src={it.imageUrl} alt="" class="h-full w-full object-contain pointer-events-none" draggable={false} />
                        )}
                        {isSel && (
                          <div
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                              setMoveDrag({
                                id: it.id,
                                mode: 'resize',
                                startX: e.clientX,
                                startY: e.clientY,
                                origX: it.xPct,
                                origY: it.yPct,
                                origW: it.wPct,
                                origH: it.hPct,
                              });
                            }}
                            class="absolute -right-1.5 -bottom-1.5 h-3 w-3 cursor-nwse-resize rounded-sm border border-white bg-accent"
                          />
                        )}
                      </div>
                    );
                  })}

                {/* Active drag draft preview */}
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
              <p class="mt-2 text-[11px] text-ink-muted">
                {tool === 'text'
                  ? 'Click anywhere on the page to place a text box.'
                  : tool === 'select'
                    ? 'Click any element to move, resize, or edit its properties.'
                    : `Click and drag on the page to apply ${tool}.`}
              </p>
            </div>

            {/* Right Inspector & AcroForm Panel */}
            <aside class="shadow-workbench h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-4">
              {selectedItem ? (
                <div class="space-y-3">
                  <div class="flex items-center justify-between border-b border-line pb-2">
                    <span class="font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                      Selected {selectedItem.kind}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        commit(items.filter((i) => i.id !== selectedItem.id));
                        setSelectedId(null);
                      }}
                      class="inline-flex cursor-pointer items-center gap-1 rounded border border-danger/30 bg-danger-soft px-2 py-0.5 text-[11px] font-medium text-danger-text"
                    >
                      <IconTrash size={12} /> Delete
                    </button>
                  </div>
                  {selectedItem.kind === 'text' && (
                    <>
                      <textarea
                        rows={2}
                        value={selectedItem.text || ''}
                        onInput={(e) => {
                          const val = e.currentTarget.value;
                          setItems((prev) => prev.map((x) => (x.id === selectedItem.id ? { ...x, text: val } : x)));
                        }}
                        class="w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                      />
                      <div class="flex items-center justify-between text-xs text-ink-2">
                        <span>Size (pt)</span>
                        <input
                          type="number"
                          min={8}
                          max={72}
                          value={selectedItem.fontSize || 14}
                          onInput={(e) => {
                            const v = Number(e.currentTarget.value);
                            setItems((prev) => prev.map((x) => (x.id === selectedItem.id ? { ...x, fontSize: v } : x)));
                          }}
                          class="w-20 rounded border border-line-strong bg-canvas px-2 py-1 text-right font-mono text-ink"
                        />
                      </div>
                      <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                        <span>Bold Text</span>
                        <input
                          type="checkbox"
                          checked={Boolean(selectedItem.bold)}
                          onChange={(e) => {
                            const b = e.currentTarget.checked;
                            setItems((prev) => prev.map((x) => (x.id === selectedItem.id ? { ...x, bold: b } : x)));
                          }}
                          class="h-4 w-4 accent-accent"
                        />
                      </label>
                    </>
                  )}
                  <div class="flex items-center justify-between text-xs text-ink-2">
                    <span>Color</span>
                    <input
                      type="color"
                      value={selectedItem.color}
                      onInput={(e) => {
                        const c = e.currentTarget.value;
                        setItems((prev) => prev.map((x) => (x.id === selectedItem.id ? { ...x, color: c } : x)));
                      }}
                      class="h-7 w-10 cursor-pointer rounded border-0"
                    />
                  </div>
                </div>
              ) : (
                <div class="space-y-3">
                  <p class="font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Tool Style Defaults</p>
                  <div class="flex items-center justify-between text-xs text-ink-2">
                    <span>{tool === 'highlight' ? 'Highlight Color' : 'Stroke / Text Color'}</span>
                    <input
                      type="color"
                      value={tool === 'highlight' ? highlightColor : color}
                      onInput={(e) => (tool === 'highlight' ? setHighlightColor(e.currentTarget.value) : setColor(e.currentTarget.value))}
                      class="h-7 w-10 cursor-pointer rounded border-0"
                    />
                  </div>
                  <label class="flex items-center justify-between text-xs text-ink-2">
                    <span>Font Size (pt)</span>
                    <input type="number" min={8} max={72} value={fontSize} onInput={(e) => setFontSize(Number(e.currentTarget.value))} class="w-20 rounded border border-line-strong bg-canvas px-2 py-1 text-right font-mono text-ink" />
                  </label>
                  <label class="flex items-center justify-between text-xs text-ink-2">
                    <span>Stroke Width</span>
                    <input type="range" min={1} max={8} value={strokeWidth} onInput={(e) => setStrokeWidth(Number(e.currentTarget.value))} class="w-24 accent-accent" />
                  </label>
                  <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                    <span>Bold Default</span>
                    <input type="checkbox" checked={bold} onChange={(e) => setBold(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                  </label>
                </div>
              )}

              {formFields.length > 0 && (
                <CollapsibleSection title="Detected PDF Form Fields" badge={`${formFields.length}`} defaultOpen>
                  <div class="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                    {formFields.map((ff) => (
                      <div key={ff.name} class="space-y-1 text-xs">
                        <label class="block truncate font-medium text-ink-2">{ff.name}</label>
                        {ff.kind === 'checkbox' ? (
                          <input
                            type="checkbox"
                            checked={Boolean(formValues[ff.name])}
                            onChange={(e) => setFormValues((prev) => ({ ...prev, [ff.name]: e.currentTarget.checked }))}
                            class="h-4 w-4 accent-accent"
                          />
                        ) : ff.kind === 'dropdown' || ff.kind === 'radio' ? (
                          <select
                            value={String(formValues[ff.name] || '')}
                            onChange={(e) => setFormValues((prev) => ({ ...prev, [ff.name]: e.currentTarget.value }))}
                            class="w-full rounded border border-line-strong bg-canvas px-2 py-1 text-xs text-ink"
                          >
                            <option value="">Select…</option>
                            {(ff.options || []).map((o) => (
                              <option key={o} value={o}>{o}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={String(formValues[ff.name] || '')}
                            onInput={(e) => setFormValues((prev) => ({ ...prev, [ff.name]: e.currentTarget.value }))}
                            class="w-full rounded border border-line-strong bg-canvas px-2 py-1 text-xs text-ink"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                  <label class="flex cursor-pointer items-center justify-between border-t border-line pt-2 text-xs text-ink-2">
                    <span>Flatten Form Fields on Export</span>
                    <input type="checkbox" checked={flattenForms} onChange={(e) => setFlattenForms(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                  </label>
                </CollapsibleSection>
              )}
            </aside>
          </div>
        </div>
      )}

      {outputBytes && (
        <ChainBar sourceTool="pdf-edit" targetSlugs={pdfEditManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], `${stripExt(file!.name)}-edited.pdf`, { type: 'application/pdf' })]} />
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
