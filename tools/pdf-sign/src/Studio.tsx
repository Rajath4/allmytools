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
  IconTrash,
  IconUndo,
} from '@allmytools/ui-primitives';
const pdfSignManifest = getToolLiteById('pdf-sign')!;

export interface PdfSignStudioProps {
  initialConfig?: Record<string, unknown>;
}

type SigTab = 'draw' | 'type' | 'upload';

interface PlacedStamp {
  id: string;
  pageIndex: number; // 0-based
  kind: 'image' | 'text';
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  dataUrl?: string;
  text?: string;
  color: string;
  fontSize?: number;
}

const TYPE_STYLES = [
  { id: 'script', label: 'Script', font: 'italic 54px "Snell Roundhand", "Brush Script MT", "Segoe Script", Georgia, cursive' },
  { id: 'serif', label: 'Classic', font: 'italic 600 44px Georgia, "Times New Roman", serif' },
  { id: 'sans', label: 'Modern', font: '600 40px ui-sans-serif, system-ui, sans-serif' },
  { id: 'mono', label: 'Mono', font: '600 36px ui-monospace, SFMono-Regular, monospace' },
];

const INK_COLORS = [
  { id: '#111110', label: 'Carbon' },
  { id: '#1d4ed8', label: 'Ink Blue' },
  { id: '#b91c1c', label: 'Crimson' },
];

/** Converts a scanned paper signature into a clean transparent ink PNG by removing white paper luminance. */
async function removeWhitePaperFromSignature(file: File): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const maxW = 720;
  const scale = Math.min(1, maxW / Math.max(bmp.width, bmp.height));
  const w = Math.max(16, Math.round(bmp.width * scale));
  const h = Math.max(16, Math.round(bmp.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (lum > 228) {
      d[i + 3] = 0;
    } else if (lum > 180) {
      d[i + 3] = Math.round(((228 - lum) / 48) * d[i + 3]);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

function renderTypedSignatureDataUrl(text: string, fontSpec: string, color: string): string {
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 180;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.font = fontSpec;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(text || 'Signature', c.width / 2, c.height / 2);
  return c.toDataURL('image/png');
}

export default function PdfSignStudio(_props: PdfSignStudioProps) {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [pageUrl, setPageUrl] = useState<string | null>(null);

  // Signature creator state
  const [sigTab, setSigTab] = useState<SigTab>('draw');
  const [inkColor, setInkColor] = useState('#111110');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [typedText, setTypedText] = useState('Alex Morgan');
  const [typeStyleId, setTypeStyleId] = useState('script');
  const [savedSigUrl, setSavedSigUrl] = useState<string | null>(null);
  const [customStampText, setCustomStampText] = useState('');
  const [scrubMeta, setScrubMeta] = useState(true);

  // Placed items & interaction
  const [stamps, setStamps] = useState<PlacedStamp[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{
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

  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Array<Array<{ x: number; y: number }>>>([]);
  const drawingRef = useRef(false);
  const pageBoxRef = useRef<HTMLDivElement>(null);
  const sigUploadRef = useRef<HTMLInputElement>(null);
  const poolRef = useRef<{ renderThumbnail: (p: number, w?: number) => Promise<string>; dispose: () => void } | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfSignManifest), []);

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

  const renderPage = async (p: number) => {
    if (!poolRef.current) return;
    try {
      const url = await poolRef.current.renderThumbnail(p, 760);
      setPageUrl(url);
    } catch {
      // ignore
    }
  };

  const loadFile = async (f: File, password?: string) => {
    poolRef.current?.dispose();
    poolRef.current = null;
    setError(null);
    setOutputBytes(null);
    setStamps([]);
    setSelectedId(null);
    setProgress({ percent: 20, message: `Opening ${f.name} locally…` });
    try {
      const { loadPdfResilient } = await import('@allmytools/pdf-shared-engine');
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { doc, normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      const count = doc.getPageCount();
      setFile(f);
      setBytes(normalizedBytes);
      setPageCount(count);
      setActivePage(1);
      setPendingLocked(null);

      const pool = new PdfThumbnailPool();
      poolRef.current = pool;
      await pool.load(normalizedBytes);
      const url = await pool.renderThumbnail(1, 760);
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

  // --- Signature Pad Drawing ---
  const redrawPad = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = strokeWidth * 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of strokesRef.current) {
      if (stroke.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length - 1; i++) {
        const mx = (stroke[i].x + stroke[i + 1].x) / 2;
        const my = (stroke[i].y + stroke[i + 1].y) / 2;
        ctx.quadraticCurveTo(stroke[i].x, stroke[i].y, mx, my);
      }
      const last = stroke[stroke.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  };

  useEffect(() => {
    if (sigTab === 'draw') redrawPad();
  }, [inkColor, strokeWidth, sigTab]);

  const padPoint = (e: PointerEvent) => {
    const c = drawCanvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  };

  const captureDrawnSignature = (): string | null => {
    const c = drawCanvasRef.current;
    if (!c || strokesRef.current.length === 0) return null;
    return c.toDataURL('image/png');
  };

  const placeSignatureOnPage = () => {
    let url: string | null = savedSigUrl;
    if (sigTab === 'draw') {
      url = captureDrawnSignature() || savedSigUrl;
    } else if (sigTab === 'type') {
      const style = TYPE_STYLES.find((s) => s.id === typeStyleId) || TYPE_STYLES[0];
      url = renderTypedSignatureDataUrl(typedText.trim() || 'Signature', style.font, inkColor);
    }
    if (!url) {
      setError('Draw, type, or upload a signature first.');
      return;
    }
    setError(null);
    setSavedSigUrl(url);
    const id = `sig-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setStamps((prev) => [
      ...prev,
      {
        id,
        pageIndex: activePage - 1,
        kind: 'image',
        xPct: 58,
        yPct: 78,
        wPct: 28,
        hPct: 8,
        dataUrl: url,
        color: inkColor,
      },
    ]);
    setSelectedId(id);
    setOutputBytes(null);
  };

  const placeQuickStamp = (text: string, wPct = 18) => {
    const id = `txt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setStamps((prev) => [
      ...prev,
      {
        id,
        pageIndex: activePage - 1,
        kind: 'text',
        xPct: 58,
        yPct: 70,
        wPct,
        hPct: 4.5,
        text,
        color: inkColor,
        fontSize: 13,
      },
    ]);
    setSelectedId(id);
    setOutputBytes(null);
  };

  const duplicateSelectedToAllPages = () => {
    const sel = stamps.find((s) => s.id === selectedId);
    if (!sel || pageCount <= 1) return;
    const additions: PlacedStamp[] = [];
    for (let p = 0; p < pageCount; p++) {
      if (p === sel.pageIndex) continue;
      additions.push({
        ...sel,
        id: `dup-${p}-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
        pageIndex: p,
      });
    }
    setStamps((prev) => [...prev, ...additions]);
    setOutputBytes(null);
  };

  // --- Pointer drag/resize on PDF canvas ---
  const onStagePointerMove = (e: PointerEvent) => {
    if (!dragState || !pageBoxRef.current) return;
    const rect = pageBoxRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - dragState.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragState.startY) / rect.height) * 100;

    setStamps((prev) =>
      prev.map((s) => {
        if (s.id !== dragState.id) return s;
        if (dragState.mode === 'move') {
          return {
            ...s,
            xPct: Math.max(0, Math.min(100 - s.wPct, dragState.origX + dxPct)),
            yPct: Math.max(0, Math.min(100 - s.hPct, dragState.origY + dyPct)),
          };
        }
        return {
          ...s,
          wPct: Math.max(6, Math.min(95 - s.xPct, dragState.origW + dxPct)),
          hPct: Math.max(3, Math.min(45, dragState.origH + dyPct)),
        };
      })
    );
  };

  const handleExport = async () => {
    if (!bytes || !file || stamps.length === 0) return;
    setError(null);
    setProgress({ percent: 25, message: 'Embedding vector/PNG signatures locally…' });

    try {
      const { PDFDocument, drawUnicodeText, scrubPdfMetadata } = await import('@allmytools/pdf-shared-engine');
      const doc = await PDFDocument.load(bytes, { updateMetadata: false });
      const pages = doc.getPages();
      const embeddedCache = new Map<string, Awaited<ReturnType<typeof doc.embedPng>>>();

      for (let i = 0; i < stamps.length; i++) {
        const st = stamps[i];
        const page = pages[st.pageIndex];
        if (!page) continue;
        const { width, height } = page.getSize();
        const x = (st.xPct / 100) * width;
        const w = (st.wPct / 100) * width;
        const h = (st.hPct / 100) * height;
        const y = height - ((st.yPct + st.hPct) / 100) * height;

        if (st.kind === 'image' && st.dataUrl) {
          let embedded = embeddedCache.get(st.dataUrl);
          if (!embedded) {
            const resp = await fetch(st.dataUrl);
            const pngBytes = new Uint8Array(await resp.arrayBuffer());
            embedded = await doc.embedPng(pngBytes);
            embeddedCache.set(st.dataUrl, embedded);
          }
          page.drawImage(embedded, { x, y, width: w, height: h });
        } else if (st.kind === 'text' && st.text) {
          const ptSize = Math.max(9, Math.min(36, Math.round(h * 0.58)));
          await drawUnicodeText(doc, page, st.text, {
            x,
            y: y + h * 0.25,
            size: ptSize,
            colorHex: st.color,
            opacity: 1,
            bold: true,
          });
        }
      }

      if (scrubMeta) scrubPdfMetadata(doc);
      const saved = new Uint8Array(await doc.save({ useObjectStreams: true }));
      setOutputBytes(saved);
      setProgress(null);
      triggerBlobDownload(saved, `${stripExt(file.name)}-signed.pdf`, 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Signing failed.');
    }
  };

  const handleReset = () => {
    poolRef.current?.dispose();
    poolRef.current = null;
    strokesRef.current = [];
    setFile(null);
    setBytes(null);
    setPageUrl(null);
    setStamps([]);
    setSelectedId(null);
    setOutputBytes(null);
    setError(null);
  };

  const pageStamps = stamps.filter((s) => s.pageIndex === activePage - 1);
  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div class="space-y-4">
      {file && (
        <StudioHeader
          meta={`${file.name} · Page ${activePage}/${pageCount} · ${stamps.length} signature/stamp(s)`}
          telemetryLabel={progress ? 'Local · Signing PDF' : 'Local · e-Sign Studio'}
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
          title="Drop a PDF to sign electronically, or paste (Ctrl+V)"
          subtitle="Draw smooth ink signatures, type stylized signatures, or upload a paper scan (auto white-bg removal) — 0 bytes uploaded."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF to sign locally" />
          {outputBytes && (
            <ExportNotice
              fileName={`${stripExt(file.name)}-signed.pdf`}
              sizeBytes={outputBytes.byteLength}
              detail={`${stamps.length} signature/stamp(s) applied`}
            />
          )}

          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Live Interactive PDF Page Stage */}
            <div class="flex flex-col items-center rounded-xl border border-line bg-surface-subtle p-4 lg:col-span-7">
              <div class="mb-3 flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs">
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activePage <= 1}
                    onClick={() => {
                      const n = Math.max(1, activePage - 1);
                      setActivePage(n);
                      renderPage(n);
                    }}
                    class="cursor-pointer rounded border border-line px-2 py-0.5 font-semibold text-ink-2 hover:border-line-strong disabled:opacity-35"
                  >
                    ← Prev
                  </button>
                  <span class="font-mono text-[11px] font-semibold text-ink tabular-nums">
                    Page {activePage} / {pageCount}
                  </span>
                  <button
                    type="button"
                    disabled={activePage >= pageCount}
                    onClick={() => {
                      const n = Math.min(pageCount, activePage + 1);
                      setActivePage(n);
                      renderPage(n);
                    }}
                    class="cursor-pointer rounded border border-line px-2 py-0.5 font-semibold text-ink-2 hover:border-line-strong disabled:opacity-35"
                  >
                    Next →
                  </button>
                </div>
                {selectedId && (
                  <div class="flex items-center gap-1.5">
                    {pageCount > 1 && (
                      <button type="button" onClick={duplicateSelectedToAllPages} class="cursor-pointer rounded border border-line-strong px-2 py-0.5 text-[11px] font-medium text-ink-2 hover:border-accent hover:text-accent-text">
                        Repeat All Pages
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setStamps((prev) => prev.filter((s) => s.id !== selectedId));
                        setSelectedId(null);
                      }}
                      class="cursor-pointer rounded border border-danger/30 bg-danger-soft px-2 py-0.5 text-[11px] font-medium text-danger-text"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>

              <div
                ref={pageBoxRef}
                onPointerMove={(e) => onStagePointerMove(e as unknown as PointerEvent)}
                onPointerUp={() => setDragState(null)}
                onPointerCancel={() => setDragState(null)}
                onClick={() => setSelectedId(null)}
                class="relative w-full max-w-xl touch-none select-none overflow-hidden rounded-lg bg-white shadow-lg"
              >
                {pageUrl && <img src={pageUrl} alt={`Page ${activePage}`} class="block w-full pointer-events-none" draggable={false} />}

                {pageStamps.map((st) => {
                  const isSel = st.id === selectedId;
                  return (
                    <div
                      key={st.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(st.id);
                      }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                        setSelectedId(st.id);
                        setDragState({
                          id: st.id,
                          mode: 'move',
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: st.xPct,
                          origY: st.yPct,
                          origW: st.wPct,
                          origH: st.hPct,
                        });
                      }}
                      style={{
                        left: `${st.xPct}%`,
                        top: `${st.yPct}%`,
                        width: `${st.wPct}%`,
                        height: `${st.hPct}%`,
                      }}
                      class={`absolute flex cursor-move items-center justify-center rounded border-2 ${
                        isSel ? 'border-accent bg-accent/5' : 'border-dashed border-accent/60 hover:border-accent'
                      }`}
                    >
                      {st.kind === 'image' && st.dataUrl ? (
                        <img src={st.dataUrl} alt="Placed signature" class="h-full w-full object-contain pointer-events-none" draggable={false} />
                      ) : (
                        <span class="truncate px-1 font-bold" style={{ color: st.color, fontSize: 'clamp(10px, 1.5vw, 18px)' }}>
                          {st.text}
                        </span>
                      )}

                      {isSel && (
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                            setDragState({
                              id: st.id,
                              mode: 'resize',
                              startX: e.clientX,
                              startY: e.clientY,
                              origX: st.xPct,
                              origY: st.yPct,
                              origW: st.wPct,
                              origH: st.hPct,
                            });
                          }}
                          class="absolute -right-1.5 -bottom-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-sm border border-white bg-accent"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
              <p class="mt-2 text-[11px] text-ink-muted">Drag any placed signature to position; drag its bottom-right handle to resize.</p>
            </div>

            {/* Right Signature Designer & Quick Stamps */}
            <aside class="shadow-workbench h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-5">
              <div>
                <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Create Signature</p>
                <div class="grid grid-cols-3 gap-1.5 text-xs">
                  {(['draw', 'type', 'upload'] as SigTab[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setSigTab(t)}
                      class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-semibold capitalize ${sigTab === t ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ink color selector */}
              <div class="flex items-center justify-between text-xs text-ink-2">
                <span>Ink Color</span>
                <div class="flex items-center gap-1.5">
                  {INK_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setInkColor(c.id)}
                      class={`h-6 w-6 cursor-pointer rounded-full border-2 ${inkColor === c.id ? 'border-accent ring-2 ring-accent/25' : 'border-line'}`}
                      style={{ backgroundColor: c.id }}
                      title={c.label}
                    />
                  ))}
                </div>
              </div>

              {sigTab === 'draw' && (
                <div class="space-y-2">
                  <div class="relative overflow-hidden rounded-lg border border-line-strong bg-white">
                    <canvas
                      ref={drawCanvasRef}
                      width={640}
                      height={180}
                      onPointerDown={(e) => {
                        (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
                        drawingRef.current = true;
                        strokesRef.current.push([padPoint(e as unknown as PointerEvent)]);
                      }}
                      onPointerMove={(e) => {
                        if (!drawingRef.current) return;
                        strokesRef.current[strokesRef.current.length - 1].push(padPoint(e as unknown as PointerEvent));
                        redrawPad();
                      }}
                      onPointerUp={() => {
                        drawingRef.current = false;
                        redrawPad();
                      }}
                      class="block h-32 w-full cursor-crosshair touch-none"
                    />
                    <span class="pointer-events-none absolute right-2 bottom-1.5 font-mono text-[10px] text-neutral-400">Sign above line</span>
                  </div>
                  <div class="flex items-center justify-between gap-2 text-xs">
                    <label class="flex items-center gap-2 text-ink-2">
                      <span>Weight</span>
                      <input type="range" min={1} max={6} value={strokeWidth} onInput={(e) => setStrokeWidth(Number(e.currentTarget.value))} class="w-20 accent-accent" />
                    </label>
                    <div class="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          strokesRef.current.pop();
                          redrawPad();
                        }}
                        class="inline-flex cursor-pointer items-center gap-1 rounded border border-line px-2 py-1 text-[11px] text-ink-2 hover:border-line-strong"
                      >
                        <IconUndo size={12} /> Undo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          strokesRef.current = [];
                          redrawPad();
                        }}
                        class="inline-flex cursor-pointer items-center gap-1 rounded border border-line px-2 py-1 text-[11px] text-ink-muted hover:text-ink"
                      >
                        <IconTrash size={12} /> Clear
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {sigTab === 'type' && (
                <div class="space-y-2.5">
                  <input
                    type="text"
                    value={typedText}
                    onInput={(e) => setTypedText(e.currentTarget.value)}
                    placeholder="Type full name or initials"
                    data-testid="sign-type-input"
                    class="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                  <div class="grid grid-cols-2 gap-1.5">
                    {TYPE_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setTypeStyleId(st.id)}
                        class={`cursor-pointer rounded-lg border px-2 py-2 text-center transition-colors ${typeStyleId === st.id ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong'}`}
                      >
                        <span class="block truncate text-sm text-ink" style={{ fontStyle: st.id === 'script' || st.id === 'serif' ? 'italic' : 'normal', fontFamily: st.id === 'mono' ? 'monospace' : st.id === 'serif' ? 'Georgia, serif' : 'inherit' }}>
                          {typedText || 'Signature'}
                        </span>
                        <span class="font-mono text-[10px] text-ink-muted">{st.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {sigTab === 'upload' && (
                <div class="space-y-2">
                  <button
                    type="button"
                    onClick={() => sigUploadRef.current?.click()}
                    class="min-h-[40px] w-full cursor-pointer rounded-lg border border-dashed border-line-strong bg-surface-subtle px-3 py-2 text-xs font-semibold text-ink hover:border-accent"
                  >
                    Upload PNG / Photo of Handwritten Signature
                  </button>
                  <input
                    ref={sigUploadRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    class="sr-only"
                    onChange={async (e) => {
                      const f = e.currentTarget.files?.[0];
                      if (!f) return;
                      const cleaned = await removeWhitePaperFromSignature(f);
                      setSavedSigUrl(cleaned);
                    }}
                  />
                  <p class="text-[11px] text-ink-muted">White paper background is automatically removed locally into clean transparent ink.</p>
                  {savedSigUrl && (
                    <div class="bg-checkerboard flex h-20 items-center justify-center rounded-lg border border-line p-2">
                      <img src={savedSigUrl} alt="Cleaned signature" class="max-h-full max-w-full object-contain" />
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                data-testid="place-signature-btn"
                onClick={placeSignatureOnPage}
                class="min-h-[38px] w-full cursor-pointer rounded-lg border border-accent bg-accent-soft px-3 py-2 text-xs font-semibold text-accent-text transition-colors hover:bg-accent hover:text-accent-ink"
              >
                + Place Signature on Page {activePage}
              </button>

              {/* Quick Fill Fields */}
              <div class="space-y-2 border-t border-line pt-3">
                <p class="font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">Quick Fill Stamps</p>
                <div class="flex flex-wrap gap-1.5 text-xs">
                  <button type="button" onClick={() => placeQuickStamp(todayStr, 15)} class="cursor-pointer rounded-md border border-line bg-surface-subtle px-2.5 py-1 font-mono text-[11px] text-ink-2 hover:border-accent hover:text-accent-text">+ Date ({todayStr})</button>
                  <button type="button" onClick={() => placeQuickStamp('✓', 6)} class="cursor-pointer rounded-md border border-line bg-surface-subtle px-2.5 py-1 font-mono text-[11px] text-ink-2 hover:border-accent">+ Checkmark</button>
                  <button type="button" onClick={() => placeQuickStamp('APPROVED', 18)} class="cursor-pointer rounded-md border border-line bg-surface-subtle px-2.5 py-1 font-mono text-[11px] text-ink-2 hover:border-accent">+ APPROVED</button>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!customStampText.trim()) return;
                    placeQuickStamp(customStampText.trim(), Math.min(45, Math.max(12, customStampText.length * 1.4)));
                    setCustomStampText('');
                  }}
                  class="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={customStampText}
                    onInput={(e) => setCustomStampText(e.currentTarget.value)}
                    placeholder="Add custom text, initials, title…"
                    class="w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                  />
                  <button type="submit" class="shrink-0 cursor-pointer rounded-lg border border-line-strong px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent">Add</button>
                </form>
              </div>

              <label class="flex cursor-pointer items-center justify-between border-t border-line pt-3 text-xs text-ink-2">
                <span>Scrub Info + XMP Metadata</span>
                <input type="checkbox" checked={scrubMeta} onChange={(e) => setScrubMeta(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
              </label>

              <button
                type="button"
                disabled={Boolean(progress) || stamps.length === 0}
                data-testid="sign-download-btn"
                onClick={handleExport}
                class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                Sign & Download PDF
              </button>
            </aside>
          </div>
        </div>
      )}

      {outputBytes && (
        <ChainBar sourceTool="pdf-sign" targetSlugs={pdfSignManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], `${stripExt(file!.name)}-signed.pdf`, { type: 'application/pdf' })]} />
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
