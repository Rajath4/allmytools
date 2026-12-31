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
  CollapsibleSection,
  Dropzone,
  ExportNotice,
  StudioHeader,
  WindowDropOverlay,
  getEarlyDroppedFiles,
  stripExt,
  triggerBlobDownload,
  IconDownload,
  IconRotate,
} from '@allmytools/ui-primitives';

const toolLite = getToolLiteById('image-crop')!;

export interface ImageCropStudioProps {
  initialConfig?: Record<string, unknown>;
}

type AspectPreset = 'free' | '1:1' | '4:5' | '16:9' | '9:16' | '4:3' | '3:2';
type MaskShape = 'rect' | 'rounded' | 'circle';
type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';

interface NormBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const ASPECT_RATIO_VALUES: Record<AspectPreset, number | null> = {
  free: null,
  '1:1': 1,
  '4:5': 4 / 5,
  '16:9': 16 / 9,
  '9:16': 9 / 16,
  '4:3': 4 / 3,
  '3:2': 3 / 2,
};

export default function ImageCropStudio({ initialConfig }: ImageCropStudioProps) {
  const device = useMemo(() => detectDeviceProfile(), []);
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);

  const [file, setFile] = useState<File | null>(null);
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [natW, setNatW] = useState(0);
  const [natH, setNatH] = useState(0);

  const [aspect, setAspect] = useState<AspectPreset>(
    initialConfig?.shape === 'circle' ? '1:1' : ((initialConfig?.aspect as AspectPreset) || 'free')
  );
  const [shape, setShape] = useState<MaskShape>(
    (initialConfig?.shape as MaskShape) || 'rect'
  );
  const [cornerRadiusPct, setCornerRadiusPct] = useState(14);
  const [rotation90, setRotation90] = useState<number>(
    typeof initialConfig?.rotate === 'number' ? initialConfig.rotate : 0
  );
  const [straighten, setStraighten] = useState(0);
  const [flipH, setFlipH] = useState<boolean>(Boolean(initialConfig?.flipH));
  const [flipV, setFlipV] = useState<boolean>(Boolean(initialConfig?.flipV));
  const [outFormat, setOutFormat] = useState<'png' | 'jpeg' | 'webp'>(
    initialConfig?.shape === 'circle' ? 'png' : 'png'
  );
  const [quality, setQuality] = useState(92);
  const [guideGrid, setGuideGrid] = useState<'thirds' | 'golden' | 'none'>('thirds');

  const [box, setBox] = useState<NormBox>({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);
  const [lastBlob, setLastBlob] = useState<{ blob: Blob; name: string } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startBox: NormBox;
    rect: DOMRect;
  } | null>(null);

  const effW = rotation90 % 180 === 0 ? natW : natH;
  const effH = rotation90 % 180 === 0 ? natH : natW;

  const fitBoxToAspect = (preset: AspectPreset, cur: NormBox, w: number, h: number): NormBox => {
    const target = ASPECT_RATIO_VALUES[preset];
    if (!target || !w || !h) return cur;
    const imgRatio = w / h;
    // Normalized w/h ratio needed so pixel (nw*w)/(nh*h) === target
    const normRatio = target / imgRatio;
    const cx = cur.x + cur.w / 2;
    const cy = cur.y + cur.h / 2;
    let nw = cur.w;
    let nh = nw / normRatio;
    if (nh > 0.96) {
      nh = 0.96;
      nw = nh * normRatio;
    }
    if (nw > 0.96) {
      nw = 0.96;
      nh = nw / normRatio;
    }
    const nx = Math.max(0, Math.min(1 - nw, cx - nw / 2));
    const ny = Math.max(0, Math.min(1 - nh, cy - nh / 2));
    return { x: nx, y: ny, w: nw, h: nh };
  };

  const loadFile = (f: File) => {
    setError(null);
    setExportNotice(null);
    setLastBlob(null);
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      setFile(f);
      setImgUrl(url);
      setImgEl(img);
      setNatW(img.naturalWidth);
      setNatH(img.naturalHeight);
      const initBox: NormBox = { x: 0.06, y: 0.06, w: 0.88, h: 0.88 };
      setBox(fitBoxToAspect(aspect, initBox, img.naturalWidth, img.naturalHeight));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('Could not read image file.');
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

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = (e.clientX - d.startX) / d.rect.width;
      const dy = (e.clientY - d.startY) / d.rect.height;
      const sb = d.startBox;
      const minSz = 0.06;
      const ratio = ASPECT_RATIO_VALUES[aspect];
      const normRatio = ratio && effW && effH ? ratio / (effW / effH) : null;

      if (d.handle === 'move') {
        setBox({
          x: Math.max(0, Math.min(1 - sb.w, sb.x + dx)),
          y: Math.max(0, Math.min(1 - sb.h, sb.y + dy)),
          w: sb.w,
          h: sb.h,
        });
        return;
      }

      let x1 = sb.x;
      let y1 = sb.y;
      let x2 = sb.x + sb.w;
      let y2 = sb.y + sb.h;

      if (d.handle.includes('w')) x1 = Math.max(0, Math.min(x2 - minSz, sb.x + dx));
      if (d.handle.includes('e')) x2 = Math.min(1, Math.max(x1 + minSz, sb.x + sb.w + dx));
      if (d.handle.includes('n')) y1 = Math.max(0, Math.min(y2 - minSz, sb.y + dy));
      if (d.handle.includes('s')) y2 = Math.min(1, Math.max(y1 + minSz, sb.y + sb.h + dy));

      let nw = x2 - x1;
      let nh = y2 - y1;
      if (normRatio) {
        if (d.handle === 'n' || d.handle === 's') {
          nw = nh * normRatio;
        } else {
          nh = nw / normRatio;
        }
        if (x1 + nw > 1) {
          nw = 1 - x1;
          nh = nw / normRatio;
        }
        if (y1 + nh > 1) {
          nh = 1 - y1;
          nw = nh * normRatio;
        }
      }
      setBox({ x: x1, y: y1, w: Math.max(minSz, nw), h: Math.max(minSz, nh) });
    };

    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [aspect, effW, effH]);

  const startDrag = (handle: DragHandle, e: PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = { handle, startX: e.clientX, startY: e.clientY, startBox: box, rect };
  };

  const renderCroppedBlob = async (): Promise<{ blob: Blob; name: string; outW: number; outH: number }> => {
    if (!imgEl || !file) throw new Error('No image loaded.');
    // Step 1: render rotated / flipped / straightened source canvas
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = effW;
    srcCanvas.height = effH;
    const sctx = srcCanvas.getContext('2d')!;
    sctx.translate(effW / 2, effH / 2);
    sctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    const totalRad = ((rotation90 + straighten) * Math.PI) / 180;
    // Slight auto-zoom when micro-straightening so corners never expose empty wedges
    const radAbs = Math.abs((straighten * Math.PI) / 180);
    const autoScale = radAbs > 0 ? Math.cos(radAbs) + Math.sin(radAbs) * Math.max(effW / effH, effH / effW) : 1;
    sctx.scale(autoScale, autoScale);
    sctx.rotate(totalRad);
    sctx.drawImage(imgEl, -natW / 2, -natH / 2);

    // Step 2: slice exact crop box + apply optional Circle / Rounded mask
    const cx = Math.round(box.x * effW);
    const cy = Math.round(box.y * effH);
    const cw = Math.max(4, Math.round(box.w * effW));
    const ch = Math.max(4, Math.round(box.h * effH));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = cw;
    outCanvas.height = ch;
    const octx = outCanvas.getContext('2d')!;

    if (shape === 'circle') {
      octx.beginPath();
      octx.ellipse(cw / 2, ch / 2, cw / 2, ch / 2, 0, 0, Math.PI * 2);
      octx.closePath();
      octx.clip();
    } else if (shape === 'rounded') {
      const r = Math.min(cw, ch) * (cornerRadiusPct / 100);
      octx.beginPath();
      octx.roundRect(0, 0, cw, ch, r);
      octx.closePath();
      octx.clip();
    }

    const effectiveFormat = shape !== 'rect' && outFormat === 'jpeg' ? 'png' : outFormat;
    if (effectiveFormat === 'jpeg') {
      octx.fillStyle = '#ffffff';
      octx.fillRect(0, 0, cw, ch);
    }
    octx.drawImage(srcCanvas, cx, cy, cw, ch, 0, 0, cw, ch);

    const mime = effectiveFormat === 'jpeg' ? 'image/jpeg' : effectiveFormat === 'webp' ? 'image/webp' : 'image/png';
    const blob = await new Promise<Blob>((resolve, reject) =>
      outCanvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Export failed.'))),
        mime,
        effectiveFormat === 'png' ? undefined : quality / 100
      )
    );
    const ext = effectiveFormat === 'jpeg' ? 'jpg' : effectiveFormat;
    return { blob, name: `${stripExt(file.name)}-cropped.${ext}`, outW: cw, outH: ch };
  };

  const handleDownload = async () => {
    setExporting(true);
    setError(null);
    try {
      const res = await renderCroppedBlob();
      setLastBlob({ blob: res.blob, name: res.name });
      triggerBlobDownload(res.blob, res.name);
      setExportNotice({ name: res.name, bytes: res.blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to crop image.');
    } finally {
      setExporting(false);
    }
  };

  const resetAll = () => {
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    setFile(null);
    setImgUrl(null);
    setImgEl(null);
    setRotation90(0);
    setStraighten(0);
    setFlipH(false);
    setFlipV(false);
    setExportNotice(null);
    setLastBlob(null);
    setError(null);
  };

  const cropPxW = Math.max(1, Math.round(box.w * effW));
  const cropPxH = Math.max(1, Math.round(box.h * effH));

  if (!file || !imgUrl) {
    return (
      <div class="space-y-3">
        {error && <AlertBanner tone="error">{error}</AlertBanner>}
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif"
          multiple={false}
          maxFileSizeMB={maxFileMB}
          maxBatchCount={1}
          title="Drop an image to crop, rotate, or mask"
          subtitle="8-handle precision crop · Rule of thirds · Straighten · Circle avatar PNG export · Zero uploads"
          ctaLabel="Select Image"
          sampleLabel="Try Sample Portrait"
          sampleUrl="/samples/sample-portrait.jpg"
          sampleName="sample-portrait.jpg"
          secondarySampleLabel="Try Sample Product"
          secondarySampleUrl="/samples/sample-product.jpg"
          secondarySampleName="sample-product.jpg"
          onFiles={(f) => f[0] && loadFile(f[0])}
          onError={setError}
          testId="image-crop-dropzone"
        />
      </div>
    );
  }

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => f[0] && loadFile(f[0])} label="Drop an image to replace" />

      <StudioHeader
        meta={`${file.name} · ${effW}×${effH} → Crop ${cropPxW}×${cropPxH} px`}
        telemetryTone="ready"
        telemetryLabel={`Local · ${cropPxW}×${cropPxH} px`}
        onReset={resetAll}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Interactive Crop Stage */}
        <div class="lg:col-span-8">
          <div class="bg-checkerboard flex min-h-[360px] items-center justify-center overflow-hidden rounded-xl border border-line p-4 sm:p-6">
            <div
              ref={stageRef}
              class="relative inline-block max-h-[520px] max-w-full select-none overflow-hidden rounded-md"
              style={{ aspectRatio: `${effW} / ${effH}` }}
            >
              <img
                src={imgUrl}
                alt={file.name}
                draggable={false}
                style={{
                  transform: `scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1}) rotate(${rotation90 + straighten}deg)`,
                }}
                class="block max-h-[520px] max-w-full object-contain transition-transform duration-75"
              />

              {/* Dimmed outside mask */}
              <div
                onPointerDown={(e) => startDrag('move', e)}
                style={{
                  left: `${box.x * 100}%`,
                  top: `${box.y * 100}%`,
                  width: `${box.w * 100}%`,
                  height: `${box.h * 100}%`,
                  boxShadow: '0 0 0 9999px rgba(10, 10, 9, 0.58)',
                  borderRadius: shape === 'circle' ? '9999px' : shape === 'rounded' ? `${cornerRadiusPct}%` : '2px',
                }}
                class="absolute cursor-move border-2 border-accent"
              >
                {/* Composition guide lines */}
                {guideGrid !== 'none' && (
                  <div class="pointer-events-none absolute inset-0 overflow-hidden">
                    <div
                      class="absolute top-0 bottom-0 w-px bg-white/45"
                      style={{ left: guideGrid === 'golden' ? '38.2%' : '33.33%' }}
                    />
                    <div
                      class="absolute top-0 bottom-0 w-px bg-white/45"
                      style={{ left: guideGrid === 'golden' ? '61.8%' : '66.66%' }}
                    />
                    <div
                      class="absolute right-0 left-0 h-px bg-white/45"
                      style={{ top: guideGrid === 'golden' ? '38.2%' : '33.33%' }}
                    />
                    <div
                      class="absolute right-0 left-0 h-px bg-white/45"
                      style={{ top: guideGrid === 'golden' ? '61.8%' : '66.66%' }}
                    />
                  </div>
                )}

                {/* 8 draggable corner & edge handles */}
                {(
                  [
                    ['nw', '-top-2 -left-2 cursor-nwse-resize'],
                    ['ne', '-top-2 -right-2 cursor-nesw-resize'],
                    ['sw', '-bottom-2 -left-2 cursor-nesw-resize'],
                    ['se', '-bottom-2 -right-2 cursor-nwse-resize'],
                    ['n', '-top-2 left-1/2 -translate-x-1/2 cursor-ns-resize'],
                    ['s', '-bottom-2 left-1/2 -translate-x-1/2 cursor-ns-resize'],
                    ['w', 'top-1/2 -left-2 -translate-y-1/2 cursor-ew-resize'],
                    ['e', 'top-1/2 -right-2 -translate-y-1/2 cursor-ew-resize'],
                  ] as Array<[DragHandle, string]>
                ).map(([h, posCls]) => (
                  <button
                    key={h}
                    type="button"
                    aria-label={`Resize crop ${h}`}
                    onPointerDown={(e) => startDrag(h, e)}
                    class={`absolute h-4 w-4 rounded-full border-2 border-accent bg-surface shadow-sm ${posCls}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Inspector */}
        <aside class="lg:col-span-4">
          <div class="shadow-workbench sticky top-[68px] space-y-4 rounded-xl border border-line bg-surface p-5">
            {/* Aspect Ratio */}
            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Aspect Ratio
              </p>
              <div class="grid grid-cols-4 gap-1.5">
                {(['free', '1:1', '4:5', '16:9', '9:16', '4:3', '3:2'] as AspectPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setAspect(p);
                      setBox((cur) => fitBoxToAspect(p, cur, effW, effH));
                    }}
                    class={`min-h-9 cursor-pointer rounded-lg border font-mono text-xs font-semibold transition-colors ${
                      aspect === p
                        ? 'border-accent bg-accent-soft text-accent-text'
                        : 'border-line bg-surface-subtle text-ink-2 hover:text-ink'
                    }`}
                  >
                    {p === 'free' ? 'Free' : p}
                  </button>
                ))}
              </div>
            </div>

            {/* Crop Shape */}
            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Crop Mask Shape
              </p>
              <div class="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['rect', 'Rectangle'],
                    ['rounded', 'Rounded'],
                    ['circle', 'Circle PNG'],
                  ] as Array<[MaskShape, string]>
                ).map(([s, label]) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setShape(s);
                      if (s === 'circle') {
                        setAspect('1:1');
                        setOutFormat('png');
                        setBox((cur) => fitBoxToAspect('1:1', cur, effW, effH));
                      }
                    }}
                    class={`min-h-9 cursor-pointer rounded-lg border text-xs font-semibold transition-colors ${
                      shape === s
                        ? 'border-accent bg-accent-soft text-accent-text'
                        : 'border-line bg-surface-subtle text-ink-2 hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {shape === 'rounded' && (
                <div class="mt-2.5 text-xs">
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">Corner Radius</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{cornerRadiusPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={45}
                    value={cornerRadiusPct}
                    onInput={(e) => setCornerRadiusPct(Number((e.currentTarget as HTMLInputElement).value))}
                    class="w-full accent-accent"
                  />
                </div>
              )}
            </div>

            {/* Rotate, Flip & Straighten */}
            <div class="space-y-2.5">
              <p class="font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Rotate &amp; Flip
              </p>
              <div class="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setRotation90((r) => (r + 270) % 360)}
                  class="min-h-9 cursor-pointer rounded-lg border border-line bg-surface-subtle text-xs font-semibold text-ink hover:border-line-strong"
                >
                  −90°
                </button>
                <button
                  type="button"
                  onClick={() => setRotation90((r) => (r + 90) % 360)}
                  class="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border border-line bg-surface-subtle text-xs font-semibold text-ink hover:border-line-strong"
                >
                  <IconRotate size={13} />
                  +90°
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((v) => !v)}
                  class={`min-h-9 cursor-pointer rounded-lg border text-xs font-semibold ${
                    flipH ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2 hover:text-ink'
                  }`}
                >
                  Flip H
                </button>
                <button
                  type="button"
                  onClick={() => setFlipV((v) => !v)}
                  class={`min-h-9 cursor-pointer rounded-lg border text-xs font-semibold ${
                    flipV ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2 hover:text-ink'
                  }`}
                >
                  Flip V
                </button>
              </div>
              <div class="text-xs">
                <div class="mb-1 flex justify-between">
                  <span class="text-ink-2">Straighten</span>
                  <span class="font-mono font-semibold text-ink tabular-nums">{straighten > 0 ? `+${straighten}°` : `${straighten}°`}</span>
                </div>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  step={0.5}
                  value={straighten}
                  onInput={(e) => setStraighten(Number((e.currentTarget as HTMLInputElement).value))}
                  class="w-full accent-accent"
                />
              </div>
            </div>

            <CollapsibleSection title="Export Format & Composition Grid">
              <div class="space-y-3 text-xs">
                <div class="grid grid-cols-3 gap-1.5">
                  {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setOutFormat(fmt)}
                      class={`min-h-8 cursor-pointer rounded-md border font-mono font-semibold uppercase ${
                        outFormat === fmt
                          ? 'border-accent bg-accent-soft text-accent-text'
                          : 'border-line bg-surface-subtle text-ink-2'
                      }`}
                    >
                      {fmt === 'jpeg' ? 'JPG' : fmt}
                    </button>
                  ))}
                </div>
                {outFormat !== 'png' && (
                  <div>
                    <div class="mb-1 flex justify-between">
                      <span class="text-ink-2">Quality</span>
                      <span class="font-mono font-semibold text-ink tabular-nums">{quality}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={100}
                      value={quality}
                      onInput={(e) => setQuality(Number((e.currentTarget as HTMLInputElement).value))}
                      class="w-full accent-accent"
                    />
                  </div>
                )}
                <div class="flex items-center justify-between gap-2">
                  <span class="text-ink-2">Guide Overlay</span>
                  <select
                    value={guideGrid}
                    onChange={(e) => setGuideGrid((e.currentTarget as HTMLSelectElement).value as 'thirds' | 'golden' | 'none')}
                    class="h-8 rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
                  >
                    <option value="thirds">Rule of Thirds</option>
                    <option value="golden">Golden Ratio</option>
                    <option value="none">Off</option>
                  </select>
                </div>
              </div>
            </CollapsibleSection>

            <div class="border-t border-line pt-3">
              <button
                type="button"
                data-testid="image-crop-download-btn"
                disabled={exporting}
                onClick={handleDownload}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                {exporting ? 'Exporting…' : `Crop & Download (${cropPxW}×${cropPxH})`}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {lastBlob && (
        <ChainBar
          sourceTool="image-crop"
          targetSlugs={toolLite.chainTargets}
          getFiles={async () => [new File([lastBlob.blob], lastBlob.name, { type: lastBlob.blob.type })]}
        />
      )}
    </div>
  );
}
