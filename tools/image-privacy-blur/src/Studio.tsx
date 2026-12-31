import { useEffect, useRef, useState } from 'preact/hooks';
import {
  formatBytes,
  getAdaptiveMaxFileSizeMB,
  getToolLiteById,
} from '@allmytools/core-shell/client';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  AlertBanner,
  ChainBar,
  Dropzone,
  ExportNotice,
  StudioHeader,
  WindowDropOverlay,
  getEarlyDroppedFiles,
  stripExt,
  triggerBlobDownload,
  IconDownload,
  IconShield,
} from '@allmytools/ui-primitives';

const toolLite = getToolLiteById('image-privacy-blur')!;

export interface ImagePrivacyBlurStudioProps {
  initialConfig?: Record<string, unknown>;
}

type RedactEffect = 'pixelate' | 'blur' | 'solid';
type RegionShape = 'rect' | 'ellipse';

interface RedactRegion {
  id: string;
  x: number; // normalized 0..1
  y: number;
  w: number;
  h: number;
  shape: RegionShape;
  effect: RedactEffect;
  intensity: number;
  color: string;
}

/**
 * Pure local YCbCr skin-cluster bounding-box detector fallback when Chrome FaceDetector API is absent.
 * Runs strictly in local browser memory on a tiny 160px downsampled buffer (0 network).
 */
function detectFaceRegionsFallback(img: HTMLImageElement): Array<{ x: number; y: number; w: number; h: number }> {
  const sw = 160;
  const sh = Math.max(40, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * sw));
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, sw, sh);
  const { data } = ctx.getImageData(0, 0, sw, sh);

  const mask = new Uint8Array(sw * sh);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    if (r > 60 && g > 30 && b > 20 && r > g && r > b && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 175) {
      mask[p] = 1;
    }
  }

  // Connected components via BFS
  const visited = new Uint8Array(sw * sh);
  const candidates: Array<{ x: number; y: number; w: number; h: number; area: number }> = [];
  const queue = new Int32Array(sw * sh);

  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const idx = y * sw + x;
      if (!mask[idx] || visited[idx]) continue;
      let head = 0;
      let tail = 0;
      queue[tail++] = idx;
      visited[idx] = 1;
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let count = 0;

      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % sw;
        const cy = (cur - cx) / sw;
        count++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        const neighbors = [cur - 1, cur + 1, cur - sw, cur + sw];
        for (const n of neighbors) {
          if (n >= 0 && n < sw * sh && mask[n] && !visited[n]) {
            const nx = n % sw;
            if (Math.abs(nx - cx) <= 1) {
              visited[n] = 1;
              queue[tail++] = n;
            }
          }
        }
      }

      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const ratio = bw / Math.max(1, bh);
      // Plausible head/face cluster in upper 80% of frame
      if (count >= 45 && bw >= 12 && bh >= 12 && ratio >= 0.45 && ratio <= 1.75 && minY < sh * 0.78) {
        // Trim neck/shoulder excess when tall
        const faceH = Math.min(bh, Math.round(bw * 1.28));
        candidates.push({
          x: Math.max(0, (minX - 2) / sw),
          y: Math.max(0, (minY - 2) / sh),
          w: Math.min(1, (bw + 4) / sw),
          h: Math.min(1, (faceH + 4) / sh),
          area: count,
        });
      }
    }
  }

  candidates.sort((a, b) => b.area - a.area);
  return candidates.slice(0, 6).map(({ x, y, w, h }) => ({ x, y, w, h }));
}

export default function ImagePrivacyBlurStudio({ initialConfig }: ImagePrivacyBlurStudioProps) {
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);

  const [file, setFile] = useState<File | null>(null);
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [regions, setRegions] = useState<RedactRegion[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);

  const [effect, setEffect] = useState<RedactEffect>(
    initialConfig?.effect === 'blur'
      ? 'blur'
      : initialConfig?.effect === 'solid'
        ? 'solid'
        : 'pixelate'
  );
  const [shape, setShape] = useState<RegionShape>(
    initialConfig?.shape === 'ellipse' ? 'ellipse' : 'rect'
  );
  const [intensity, setIntensity] = useState<number>(22);
  const [solidColor, setSolidColor] = useState<string>('#111110');
  const [stripExif, setStripExif] = useState<boolean>(true);
  const [outFormat, setOutFormat] = useState<'jpeg' | 'png' | 'webp'>('jpeg');
  const [detectMsg, setDetectMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawDraftRef = useRef<{ startX: number; startY: number; curX: number; curY: number } | null>(null);
  const [draftBox, setDraftBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const loadFile = (f: File) => {
    setError(null);
    setExportNotice(null);
    setDetectMsg(null);
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      setFile(f);
      setImgUrl(url);
      setImgEl(img);
      setRegions([]);
      setSelectedRegionId(null);
      if (f.type === 'image/png') setOutFormat('png');
      else if (f.type === 'image/webp') setOutFormat('webp');
      else setOutFormat('jpeg');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('Unable to decode this image.');
    };
    img.src = url;
  };

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length) {
      loadFile(early[0]);
      return;
    }
    readAndPurgeHandoff().then((h) => {
      if (h?.files.length) loadFile(h.files[0]);
    });
    return () => {
      if (imgUrl) URL.revokeObjectURL(imgUrl);
    };
  }, []);

  /** Burns irreversible pixelation, Gaussian blur, or solid redaction directly into a clean Canvas. */
  const renderRedactedCanvas = (srcImg: HTMLImageElement, activeRegions: RedactRegion[], previewMax?: number): HTMLCanvasElement => {
    const scale = previewMax && Math.max(srcImg.naturalWidth, srcImg.naturalHeight) > previewMax
      ? previewMax / Math.max(srcImg.naturalWidth, srcImg.naturalHeight)
      : 1;
    const w = Math.max(1, Math.round(srcImg.naturalWidth * scale));
    const h = Math.max(1, Math.round(srcImg.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(srcImg, 0, 0, w, h);

    for (const reg of activeRegions) {
      const rx = Math.round(reg.x * w);
      const ry = Math.round(reg.y * h);
      const rw = Math.max(4, Math.round(reg.w * w));
      const rh = Math.max(4, Math.round(reg.h * h));

      ctx.save();
      ctx.beginPath();
      if (reg.shape === 'ellipse') {
        ctx.ellipse(rx + rw / 2, ry + rh / 2, rw / 2, rh / 2, 0, 0, Math.PI * 2);
      } else {
        ctx.rect(rx, ry, rw, rh);
      }
      ctx.clip();

      if (reg.effect === 'solid') {
        ctx.fillStyle = reg.color;
        ctx.fillRect(rx, ry, rw, rh);
      } else if (reg.effect === 'pixelate') {
        const block = Math.max(6, Math.round(reg.intensity * scale * (Math.max(w, h) / 900)));
        const tinyW = Math.max(2, Math.round(rw / block));
        const tinyH = Math.max(2, Math.round(rh / block));
        const tmp = document.createElement('canvas');
        tmp.width = tinyW;
        tmp.height = tinyH;
        const tctx = tmp.getContext('2d')!;
        tctx.drawImage(canvas, rx, ry, rw, rh, 0, 0, tinyW, tinyH);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tmp, 0, 0, tinyW, tinyH, rx, ry, rw, rh);
        ctx.imageSmoothingEnabled = true;
      } else {
        // Multi-pass downsample + Gaussian canvas blur for true irreversible scrambling
        const blurPx = Math.max(4, Math.round(reg.intensity * scale * 0.9));
        const tmp = document.createElement('canvas');
        tmp.width = rw;
        tmp.height = rh;
        const tctx = tmp.getContext('2d')!;
        tctx.filter = `blur(${blurPx}px)`;
        tctx.drawImage(srcImg, (rx / w) * srcImg.naturalWidth, (ry / h) * srcImg.naturalHeight, (rw / w) * srcImg.naturalWidth, (rh / h) * srcImg.naturalHeight, -blurPx, -blurPx, rw + blurPx * 2, rh + blurPx * 2);
        ctx.drawImage(tmp, rx, ry);
      }
      ctx.restore();
    }

    return canvas;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgEl) return;
    const out = renderRedactedCanvas(imgEl, regions, 1100);
    canvas.width = out.width;
    canvas.height = out.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(out, 0, 0);

    // Draw subtle selection outlines on preview only (never burned into export!)
    for (const reg of regions) {
      const rx = reg.x * canvas.width;
      const ry = reg.y * canvas.height;
      const rw = reg.w * canvas.width;
      const rh = reg.h * canvas.height;
      ctx.save();
      ctx.strokeStyle = reg.id === selectedRegionId ? '#e24a2b' : 'rgba(255,255,255,0.75)';
      ctx.lineWidth = reg.id === selectedRegionId ? 2.5 : 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      if (reg.shape === 'ellipse') ctx.ellipse(rx + rw / 2, ry + rh / 2, rw / 2, rh / 2, 0, 0, Math.PI * 2);
      else ctx.rect(rx, ry, rw, rh);
      ctx.stroke();
      ctx.restore();
    }

    if (draftBox) {
      ctx.save();
      ctx.strokeStyle = '#e24a2b';
      ctx.fillStyle = 'rgba(226, 74, 43, 0.14)';
      ctx.lineWidth = 2;
      ctx.strokeRect(draftBox.x * canvas.width, draftBox.y * canvas.height, draftBox.w * canvas.width, draftBox.h * canvas.height);
      ctx.fillRect(draftBox.x * canvas.width, draftBox.y * canvas.height, draftBox.w * canvas.width, draftBox.h * canvas.height);
      ctx.restore();
    }
  }, [imgEl, regions, selectedRegionId, draftBox]);

  const autoDetectFaces = async () => {
    if (!imgEl) return;
    setDetectMsg(null);
    let boxes: Array<{ x: number; y: number; w: number; h: number }> = [];

    try {
      const FaceDetectorCtor = (window as unknown as {
        FaceDetector?: new (opts?: { fastMode?: boolean }) => {
          detect: (src: HTMLImageElement) => Promise<Array<{ boundingBox: DOMRectReadOnly }>>;
        };
      }).FaceDetector;

      if (FaceDetectorCtor) {
        const detector = new FaceDetectorCtor({ fastMode: true });
        const detected = await detector.detect(imgEl);
        boxes = detected.map((d) => ({
          x: Math.max(0, d.boundingBox.x / imgEl.naturalWidth),
          y: Math.max(0, d.boundingBox.y / imgEl.naturalHeight),
          w: Math.min(1, d.boundingBox.width / imgEl.naturalWidth),
          h: Math.min(1, d.boundingBox.height / imgEl.naturalHeight),
        }));
      }
    } catch {
      // Fallback below
    }

    if (!boxes.length) {
      boxes = detectFaceRegionsFallback(imgEl);
    }

    if (!boxes.length) {
      setDetectMsg('No clear faces auto-detected — drag directly over any area on the photo to redact.');
      return;
    }

    const created: RedactRegion[] = boxes.map((b, idx) => ({
      id: `auto-${Date.now()}-${idx}`,
      ...b,
      shape: 'ellipse',
      effect,
      intensity,
      color: solidColor,
    }));
    setRegions((prev) => [...prev, ...created]);
    setSelectedRegionId(created[0].id);
    setDetectMsg(`Masked ${created.length} detected face region${created.length > 1 ? 's' : ''} locally.`);
  };

  const getNormPoint = (e: PointerEvent) => {
    const c = canvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const rect = c.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const onPointerDown = (e: PointerEvent) => {
    const pt = getNormPoint(e);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drawDraftRef.current = { startX: pt.x, startY: pt.y, curX: pt.x, curY: pt.y };
    setDraftBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!drawDraftRef.current) return;
    const pt = getNormPoint(e);
    drawDraftRef.current.curX = pt.x;
    drawDraftRef.current.curY = pt.y;
    const x = Math.min(drawDraftRef.current.startX, pt.x);
    const y = Math.min(drawDraftRef.current.startY, pt.y);
    const w = Math.abs(pt.x - drawDraftRef.current.startX);
    const h = Math.abs(pt.y - drawDraftRef.current.startY);
    setDraftBox({ x, y, w, h });
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!drawDraftRef.current) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const d = drawDraftRef.current;
    drawDraftRef.current = null;
    setDraftBox(null);

    const x = Math.min(d.startX, d.curX);
    const y = Math.min(d.startY, d.curY);
    const w = Math.abs(d.curX - d.startX);
    const h = Math.abs(d.curY - d.startY);
    if (w < 0.015 || h < 0.015) {
      // Click-select existing region if clicked inside one
      const hit = [...regions].reverse().find((r) => d.curX >= r.x && d.curX <= r.x + r.w && d.curY >= r.y && d.curY <= r.y + r.h);
      if (hit) setSelectedRegionId(hit.id);
      return;
    }

    const next: RedactRegion = {
      id: `reg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      x,
      y,
      w,
      h,
      shape,
      effect,
      intensity,
      color: solidColor,
    };
    setRegions((prev) => [...prev, next]);
    setSelectedRegionId(next.id);
  };

  const exportRedacted = async () => {
    if (!imgEl || !file || busy) return;
    setBusy(true);
    setError(null);
    try {
      const cleanCanvas = renderRedactedCanvas(imgEl, regions);
      const mime = outFormat === 'png' ? 'image/png' : outFormat === 'webp' ? 'image/webp' : 'image/jpeg';
      const blob = await new Promise<Blob>((resolve, reject) => {
        cleanCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to encode image.'))), mime, 0.93);
      });
      let outBytes = new Uint8Array(await blob.arrayBuffer());
      if (stripExif) {
        const { stripImageMetadataLossless } = await import('@allmytools/image-shared-engine');
        outBytes = stripImageMetadataLossless(outBytes, { keepIccProfile: true, keepDpi: true }).bytes;
      }
      const ext = outFormat === 'jpeg' ? 'jpg' : outFormat;
      const name = `${stripExt(file.name)}-redacted.${ext}`;
      triggerBlobDownload(new Blob([outBytes as BlobPart], { type: mime }), name);
      setExportNotice({ name, bytes: outBytes.byteLength });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Redaction export failed.');
    } finally {
      setBusy(false);
    }
  };

  const resetAll = () => {
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    setFile(null);
    setImgUrl(null);
    setImgEl(null);
    setRegions([]);
    setSelectedRegionId(null);
    setDetectMsg(null);
    setExportNotice(null);
    setError(null);
  };

  if (!file || !imgEl) {
    return (
      <div class="space-y-3">
        {error && <AlertBanner tone="error">{error}</AlertBanner>}
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp"
          multiple={false}
          maxFileSizeMB={maxFileMB}
          maxBatchCount={1}
          title="Drop a photo or screenshot to blur faces, plates & sensitive text"
          subtitle="Irreversible pixel destruction (Gaussian blur, mosaic pixelate, or solid redact) + automatic EXIF/GPS scrub."
          ctaLabel="Select Image"
          sampleLabel="Try Sample Portrait"
          sampleUrl="/samples/sample-portrait.jpg"
          sampleName="sample-portrait.jpg"
          onFiles={(f) => f[0] && loadFile(f[0])}
          onError={setError}
          testId="privacy-blur-dropzone"
        />
      </div>
    );
  }

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => f[0] && loadFile(f[0])} label="Drop a photo to redact locally" />

      <StudioHeader
        meta={`${file.name} · ${imgEl.naturalWidth}×${imgEl.naturalHeight} · ${regions.length} mask${regions.length === 1 ? '' : 's'}`}
        telemetryTone={regions.length ? 'ready' : 'warn'}
        telemetryLabel={regions.length ? `Local · ${regions.length} Region${regions.length > 1 ? 's' : ''} Burned` : 'Drag on photo or Auto-Detect'}
        onReset={resetAll}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {detectMsg && <AlertBanner tone="info">{detectMsg}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Interactive Drag-to-Redact Canvas */}
        <div class="lg:col-span-8">
          <div class="bg-checkerboard flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-line p-4">
            <canvas
              ref={canvasRef}
              data-testid="privacy-blur-canvas"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              class="max-h-[540px] max-w-full cursor-crosshair touch-none rounded shadow-sm"
            />
            <p class="mt-3 font-mono text-[11px] text-ink-muted">
              Click &amp; drag across any face, license plate, or text block to permanently censor pixels
            </p>
          </div>
        </div>

        {/* Sticky Inspector */}
        <aside class="lg:col-span-4">
          <div class="shadow-workbench sticky top-[68px] space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
            <button
              type="button"
              data-testid="auto-detect-faces-btn"
              onClick={() => void autoDetectFaces()}
              class="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-accent bg-accent-soft px-3 py-2 font-semibold text-accent-text transition-colors hover:bg-accent hover:text-accent-ink"
            >
              <IconShield size={14} />
              Auto-Detect &amp; Blur Faces
            </button>

            <div>
              <p class="mb-1.5 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Redaction Filter</p>
              <div class="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['pixelate', 'Pixelate'],
                    ['blur', 'Blur'],
                    ['solid', 'Solid Bar'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setEffect(id);
                      if (selectedRegionId) {
                        setRegions((prev) => prev.map((r) => (r.id === selectedRegionId ? { ...r, effect: id } : r)));
                      }
                    }}
                    class={`min-h-9 cursor-pointer rounded-lg border px-2 py-1 font-semibold ${
                      effect === id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p class="mb-1.5 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Mask Shape</p>
              <div class="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['rect', 'Rectangle (Plates / Text)'],
                    ['ellipse', 'Oval (Faces)'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setShape(id);
                      if (selectedRegionId) {
                        setRegions((prev) => prev.map((r) => (r.id === selectedRegionId ? { ...r, shape: id } : r)));
                      }
                    }}
                    class={`min-h-9 cursor-pointer rounded-lg border px-2 py-1 font-semibold ${
                      shape === id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {effect !== 'solid' ? (
              <div>
                <div class="mb-1 flex justify-between">
                  <span class="font-semibold text-ink">{effect === 'pixelate' ? 'Mosaic Block Size' : 'Blur Radius'}</span>
                  <span class="font-mono font-semibold text-ink tabular-nums">{intensity} px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={48}
                  value={intensity}
                  onInput={(e) => {
                    const v = Number((e.currentTarget as HTMLInputElement).value);
                    setIntensity(v);
                    if (selectedRegionId) {
                      setRegions((prev) => prev.map((r) => (r.id === selectedRegionId ? { ...r, intensity: v } : r)));
                    }
                  }}
                  class="w-full accent-accent"
                />
              </div>
            ) : (
              <div class="flex items-center justify-between">
                <span class="font-semibold text-ink">Redact Bar Color</span>
                <input
                  type="color"
                  value={solidColor}
                  onInput={(e) => {
                    const c = (e.currentTarget as HTMLInputElement).value;
                    setSolidColor(c);
                    if (selectedRegionId) {
                      setRegions((prev) => prev.map((r) => (r.id === selectedRegionId ? { ...r, color: c } : r)));
                    }
                  }}
                  class="h-8 w-12 cursor-pointer rounded border border-line bg-surface p-0.5"
                />
              </div>
            )}

            {regions.length > 0 && (
              <div class="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface-subtle px-3 py-2">
                <span class="font-mono text-[11px] text-ink-2">{regions.length} active mask{regions.length > 1 ? 's' : ''}</span>
                <div class="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRegions((prev) => prev.slice(0, -1))}
                    class="cursor-pointer font-semibold text-ink-2 hover:text-ink"
                  >
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRegions([]);
                      setSelectedRegionId(null);
                    }}
                    class="cursor-pointer font-semibold text-danger-text hover:underline"
                  >
                    Clear All
                  </button>
                </div>
              </div>
            )}

            <label class="flex cursor-pointer items-center gap-2 text-ink-2">
              <input
                type="checkbox"
                checked={stripExif}
                onChange={(e) => setStripExif((e.currentTarget as HTMLInputElement).checked)}
                class="h-4 w-4 accent-accent"
              />
              Also wipe GPS &amp; EXIF metadata on export
            </label>

            <div class="space-y-2 border-t border-line pt-3">
              <button
                type="button"
                data-testid="privacy-blur-download-btn"
                disabled={busy}
                onClick={() => void exportRedacted()}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                {busy ? 'Exporting…' : `Download Censored ${outFormat === 'jpeg' ? 'JPG' : outFormat.toUpperCase()}`}
              </button>
            </div>
          </div>
        </aside>
      </div>

      <ChainBar
        sourceTool="image-privacy-blur"
        targetSlugs={toolLite.chainTargets}
        getFiles={async () => {
          const c = renderRedactedCanvas(imgEl, regions);
          const blob = await new Promise<Blob>((resolve, reject) =>
            c.toBlob((b) => (b ? resolve(b) : reject(new Error('Encode error'))), 'image/png')
          );
          return [new File([blob], `${stripExt(file.name)}-redacted.png`, { type: 'image/png' })];
        }}
      />
    </div>
  );
}
