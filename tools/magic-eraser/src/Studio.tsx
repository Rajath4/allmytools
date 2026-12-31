import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  detectDeviceProfile,
  formatBytes,
  getAdaptiveMaxFileSizeMB,
  getToolLiteById,
} from '@allmytools/core-shell/client';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  AlertBanner,
  ChainBar,
  CompareLoupe,
  Dropzone,
  ExportNotice,
  StudioHeader,
  WindowDropOverlay,
  getEarlyDroppedFiles,
  stripExt,
  triggerBlobDownload,
  IconDownload,
  ToolIcon,
} from '@allmytools/ui-primitives';

const toolLite = getToolLiteById('magic-eraser')!;

export interface MagicEraserStudioProps {
  initialConfig?: Record<string, unknown>;
}

export default function MagicEraserStudio({ initialConfig }: MagicEraserStudioProps) {
  const device = useMemo(() => detectDeviceProfile(), []);
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);

  const [file, setFile] = useState<File | null>(null);
  const [imgW, setImgW] = useState(0);
  const [imgH, setImgH] = useState(0);
  const [origUrl, setOrigUrl] = useState<string | null>(null);
  const [cleanUrl, setCleanUrl] = useState<string | null>(null);
  const [brushSize, setBrushSize] = useState<number>(
    typeof initialConfig?.brushSize === 'number' ? initialConfig.brushSize : 36
  );
  const [radius, setRadius] = useState<number>(6);
  const [hasMask, setHasMask] = useState(false);
  const [eraseCount, setEraseCount] = useState(0);
  const [compareMode, setCompareMode] = useState(false);
  const [outFormat, setOutFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [busy, setBusy] = useState(false);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const stageCanvasRef = useRef<HTMLCanvasElement>(null);
  const currentRgbaRef = useRef<Uint8ClampedArray | null>(null);
  const historyRef = useRef<Uint8ClampedArray[]>([]);
  const maskRef = useRef<Uint8Array | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const origUrlRef = useRef<string | null>(null);
  const cleanUrlRef = useRef<string | null>(null);
  origUrlRef.current = origUrl;
  cleanUrlRef.current = cleanUrl;

  useEffect(() => {
    return () => {
      if (origUrlRef.current) URL.revokeObjectURL(origUrlRef.current);
      if (cleanUrlRef.current) URL.revokeObjectURL(cleanUrlRef.current);
    };
  }, []);

  const renderCanvas = () => {
    const canvas = stageCanvasRef.current;
    const rgba = currentRgbaRef.current;
    const mask = maskRef.current;
    if (!canvas || !rgba || !imgW || !imgH) return;

    if (canvas.width !== imgW || canvas.height !== imgH) {
      canvas.width = imgW;
      canvas.height = imgH;
    }
    const ctx = canvas.getContext('2d')!;
    const out = new Uint8ClampedArray(rgba);
    if (mask) {
      for (let i = 0; i < mask.length; i++) {
        if (mask[i]) {
          const p = i * 4;
          // Signal Vermilion translucent mask preview
          out[p] = Math.round(out[p] * 0.45 + 226 * 0.55);
          out[p + 1] = Math.round(out[p + 1] * 0.45 + 74 * 0.55);
          out[p + 2] = Math.round(out[p + 2] * 0.45 + 43 * 0.55);
        }
      }
    }
    ctx.putImageData(new ImageData(out, imgW, imgH), 0, 0);
  };

  useEffect(() => {
    if (!compareMode) renderCanvas();
  }, [imgW, imgH, compareMode, eraseCount]);

  const syncCleanBlobUrl = async (rgba: Uint8ClampedArray, w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) =>
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('Preview error'))), 'image/png')
    );
    if (cleanUrlRef.current) URL.revokeObjectURL(cleanUrlRef.current);
    setCleanUrl(URL.createObjectURL(blob));
  };

  const loadFile = async (f: File) => {
    setError(null);
    setExportNotice(null);
    setCompareMode(false);
    setBusy(true);
    try {
      const { decodeImageFileToRgba } = await import('@allmytools/image-shared-engine');
      const dec = await decodeImageFileToRgba(f, { isSafari: device.isSafari });
      if (origUrlRef.current) URL.revokeObjectURL(origUrlRef.current);
      if (cleanUrlRef.current) URL.revokeObjectURL(cleanUrlRef.current);

      const url = URL.createObjectURL(f);
      currentRgbaRef.current = new Uint8ClampedArray(dec.rgba);
      historyRef.current = [new Uint8ClampedArray(dec.rgba)];
      maskRef.current = new Uint8Array(dec.width * dec.height);

      setFile(f);
      setImgW(dec.width);
      setImgH(dec.height);
      setOrigUrl(url);
      setCleanUrl(url);
      setHasMask(false);
      setEraseCount(0);
      setLastMs(null);
      if (f.type === 'image/jpeg') setOutFormat('jpeg');
      else if (f.type === 'image/webp') setOutFormat('webp');
      else setOutFormat('png');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode image.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length) {
      void loadFile(early[0]);
      return;
    }
    readAndPurgeHandoff().then((h) => {
      if (h?.files.length) void loadFile(h.files[0]);
    });
  }, []);

  const paintCircle = (cx: number, cy: number) => {
    const mask = maskRef.current;
    if (!mask || !imgW || !imgH) return;
    const scaleFactor = Math.max(imgW, imgH) / 900;
    const r = Math.max(4, Math.round((brushSize / 2) * scaleFactor));
    const rSq = r * r;
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(imgW - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(imgH - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy <= rSq) {
          mask[y * imgW + x] = 1;
        }
      }
    }
  };

  const paintSegment = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(dist / 3));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      paintCircle(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
    }
  };

  const canvasCoords = (e: PointerEvent) => {
    const c = stageCanvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * imgW,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * imgH,
    };
  };

  const onPointerDown = (e: PointerEvent) => {
    if (busy || compareMode) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = canvasCoords(e);
    lastPtRef.current = pt;
    paintCircle(pt.x, pt.y);
    setHasMask(true);
    renderCanvas();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const pt = canvasCoords(e);
    paintSegment(lastPtRef.current, pt);
    lastPtRef.current = pt;
    renderCanvas();
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPtRef.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const runErase = async () => {
    const rgba = currentRgbaRef.current;
    const mask = maskRef.current;
    if (!rgba || !mask || !hasMask || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { inpaintTeleaRgba } = await import('./inpaint-engine');
      const res = inpaintTeleaRgba(rgba, imgW, imgH, mask, radius);
      historyRef.current.push(new Uint8ClampedArray(res.rgba));
      if (historyRef.current.length > 10) historyRef.current.shift();
      currentRgbaRef.current = res.rgba;
      mask.fill(0);
      setHasMask(false);
      setEraseCount((c) => c + 1);
      setLastMs(res.durationMs);
      renderCanvas();
      await syncCleanBlobUrl(res.rgba, imgW, imgH);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Object removal failed.');
    } finally {
      setBusy(false);
    }
  };

  const undoLast = async () => {
    if (historyRef.current.length <= 1) return;
    historyRef.current.pop();
    const prev = historyRef.current[historyRef.current.length - 1];
    currentRgbaRef.current = new Uint8ClampedArray(prev);
    maskRef.current?.fill(0);
    setHasMask(false);
    setEraseCount((c) => Math.max(0, c - 1));
    renderCanvas();
    await syncCleanBlobUrl(prev, imgW, imgH);
  };

  const clearMask = () => {
    maskRef.current?.fill(0);
    setHasMask(false);
    renderCanvas();
  };

  const downloadClean = async () => {
    const rgba = currentRgbaRef.current;
    if (!rgba || !file) return;
    setBusy(true);
    try {
      const { encodeRgbaImage } = await import('@allmytools/image-shared-engine');
      const enc = await encodeRgbaImage(rgba, imgW, imgH, { format: outFormat, quality: 0.94 });
      const ext = outFormat === 'jpeg' ? 'jpg' : outFormat;
      const name = `${stripExt(file.name)}-cleaned.${ext}`;
      triggerBlobDownload(new Blob([enc.bytes as BlobPart], { type: enc.mime }), name);
      setExportNotice({ name, bytes: enc.bytes.byteLength });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setBusy(false);
    }
  };

  const resetAll = () => {
    if (origUrlRef.current) URL.revokeObjectURL(origUrlRef.current);
    if (cleanUrlRef.current) URL.revokeObjectURL(cleanUrlRef.current);
    currentRgbaRef.current = null;
    historyRef.current = [];
    maskRef.current = null;
    setFile(null);
    setImgW(0);
    setImgH(0);
    setOrigUrl(null);
    setCleanUrl(null);
    setHasMask(false);
    setEraseCount(0);
    setCompareMode(false);
    setExportNotice(null);
    setError(null);
  };

  if (!file || !origUrl) {
    return (
      <div class="space-y-3">
        {error && <AlertBanner tone="error">{error}</AlertBanner>}
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp"
          multiple={false}
          maxFileSizeMB={maxFileMB}
          maxBatchCount={1}
          title="Drop a photo to erase objects, blemishes, text, or wires locally"
          subtitle="Paint over any unwanted element — Telea Fast-Marching inpainting reconstructs surrounding texture at native resolution."
          ctaLabel="Select Photo"
          sampleLabel="Try Sample Product"
          sampleUrl="/samples/sample-product.jpg"
          sampleName="sample-product.jpg"
          secondarySampleLabel="Try Sample Portrait"
          secondarySampleUrl="/samples/sample-portrait.jpg"
          secondarySampleName="sample-portrait.jpg"
          onFiles={(f) => f[0] && void loadFile(f[0])}
          onError={setError}
          testId="magic-eraser-dropzone"
        />
      </div>
    );
  }

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => f[0] && void loadFile(f[0])} label="Drop a photo to retouch locally" />

      <StudioHeader
        meta={`${file.name} · ${imgW}×${imgH} · ${formatBytes(file.size)}${lastMs !== null ? ` · Last pass ${lastMs}ms` : ''}`}
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? 'Inpainting…' : eraseCount > 0 ? `Local · ${eraseCount} Pass${eraseCount > 1 ? 'es' : ''} Applied` : 'Local · Paint to Erase'}
        onReset={resetAll}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div class="space-y-3 lg:col-span-8">
          <div class="flex items-center justify-between gap-2">
            <div class="inline-flex rounded-lg border border-line bg-surface p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setCompareMode(false)}
                class={`min-h-8 cursor-pointer rounded-md px-3 py-1 font-semibold ${
                  !compareMode ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
                }`}
              >
                Brush Retouch
              </button>
              <button
                type="button"
                disabled={eraseCount === 0}
                onClick={() => setCompareMode(true)}
                class={`min-h-8 cursor-pointer rounded-md px-3 py-1 font-semibold disabled:opacity-40 ${
                  compareMode ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
                }`}
              >
                Before / After Split
              </button>
            </div>
            <span class="font-mono text-[11px] text-ink-muted">
              {compareMode ? 'Drag slider to inspect retouch' : 'Paint red mask over unwanted object, then click Erase'}
            </span>
          </div>

          {compareMode && cleanUrl ? (
            <CompareLoupe
              beforeSrc={origUrl}
              afterSrc={cleanUrl}
              beforeLabel="Original"
              afterLabel={`Cleaned (${eraseCount} pass${eraseCount > 1 ? 'es' : ''})`}
              imageAspectRatio={imgW / Math.max(1, imgH)}
            />
          ) : (
            <div class="bg-checkerboard flex min-h-[360px] items-center justify-center overflow-hidden rounded-xl border border-line p-4">
              <canvas
                ref={stageCanvasRef}
                data-testid="magic-eraser-canvas"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                class="max-h-[540px] max-w-full cursor-crosshair touch-none rounded shadow-sm"
              />
            </div>
          )}
        </div>

        <aside class="lg:col-span-4">
          <div class="shadow-workbench sticky top-[68px] space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
            <div>
              <div class="mb-1 flex justify-between">
                <span class="font-semibold text-ink">Brush Diameter</span>
                <span class="font-mono font-semibold text-ink tabular-nums">{brushSize} px</span>
              </div>
              <input
                type="range"
                min={10}
                max={110}
                value={brushSize}
                onInput={(e) => setBrushSize(Number((e.currentTarget as HTMLInputElement).value))}
                class="w-full accent-accent"
              />
            </div>

            <div>
              <div class="mb-1 flex justify-between">
                <span class="font-semibold text-ink">Texture Blend Radius</span>
                <span class="font-mono font-semibold text-ink tabular-nums">{radius} px</span>
              </div>
              <input
                type="range"
                min={3}
                max={11}
                value={radius}
                onInput={(e) => setRadius(Number((e.currentTarget as HTMLInputElement).value))}
                class="w-full accent-accent"
              />
            </div>

            <button
              type="button"
              data-testid="magic-eraser-apply-btn"
              disabled={!hasMask || busy}
              onClick={() => void runErase()}
              class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-92 disabled:opacity-40"
            >
              <ToolIcon name="eraser" size={15} />
              {busy ? 'Reconstructing Pixels…' : 'Erase Highlighted Area'}
            </button>

            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={historyRef.current.length <= 1 || busy}
                onClick={() => void undoLast()}
                class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-3 py-1.5 font-medium text-ink-2 hover:text-ink disabled:opacity-40"
              >
                Undo Pass
              </button>
              <button
                type="button"
                disabled={!hasMask || busy}
                onClick={clearMask}
                class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-3 py-1.5 font-medium text-ink-2 hover:text-ink disabled:opacity-40"
              >
                Clear Brush
              </button>
            </div>

            <div>
              <p class="mb-1.5 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Export Format</p>
              <div class="grid grid-cols-3 gap-1.5">
                {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setOutFormat(fmt)}
                    class={`min-h-8 cursor-pointer rounded border font-mono text-[11px] font-semibold uppercase ${
                      outFormat === fmt ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    {fmt === 'jpeg' ? 'JPG' : fmt}
                  </button>
                ))}
              </div>
            </div>

            <div class="border-t border-line pt-3">
              <button
                type="button"
                data-testid="magic-eraser-download-btn"
                disabled={busy}
                onClick={() => void downloadClean()}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                Download Clean {outFormat === 'jpeg' ? 'JPG' : outFormat.toUpperCase()}
              </button>
            </div>
          </div>
        </aside>
      </div>

      <ChainBar
        sourceTool="magic-eraser"
        targetSlugs={toolLite.chainTargets}
        getFiles={async () => {
          const rgba = currentRgbaRef.current;
          if (!rgba) return [];
          const { encodeRgbaImage } = await import('@allmytools/image-shared-engine');
          const enc = await encodeRgbaImage(rgba, imgW, imgH, { format: 'png' });
          return [new File([enc.bytes as BlobPart], `${stripExt(file.name)}-cleaned.png`, { type: 'image/png' })];
        }}
      />
    </div>
  );
}
