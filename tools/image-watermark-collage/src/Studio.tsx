import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  formatBytes,
  getAdaptiveMaxBatchCount,
  getAdaptiveMaxFileSizeMB,
  getToolLiteById,
} from '@allmytools/core-shell/client';
import { isFolderAccessSupported, readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  AlertBanner,
  ChainBar,
  CollapsibleSection,
  Dropzone,
  ExportNotice,
  ProgressBanner,
  StudioHeader,
  WindowDropOverlay,
  getEarlyDroppedFiles,
  stripExt,
  triggerBlobDownload,
  IconCheck,
  IconCopy,
  IconDownload,
} from '@allmytools/ui-primitives';

const toolLite = getToolLiteById('image-watermark-collage')!;

export interface ImageWatermarkCollageStudioProps {
  initialConfig?: Record<string, unknown>;
}

type StudioMode = 'watermark' | 'beautify' | 'collage';
type AnchorPos = 'tl' | 'tc' | 'tr' | 'cl' | 'cc' | 'cr' | 'bl' | 'bc' | 'br';
type CollageLayout = 'horizontal' | 'vertical' | 'grid-2' | 'grid-3';
type BeautifyChrome = 'macos' | 'minimal' | 'none';

interface LoadedImage {
  id: string;
  file: File;
  url: string;
  img: HTMLImageElement;
  w: number;
  h: number;
}

const BEAUTIFY_BACKGROUNDS: Array<{ id: string; label: string; css: string; stops: [string, string] }> = [
  { id: 'alabaster', label: 'Alabaster', css: 'linear-gradient(135deg,#f6f6f3,#e4e3dc)', stops: ['#f6f6f3', '#e4e3dc'] },
  { id: 'monolith', label: 'Carbon', css: 'linear-gradient(135deg,#1c1c1a,#0d0d0c)', stops: ['#1c1c1a', '#0d0d0c'] },
  { id: 'vermilion', label: 'Signal', css: 'linear-gradient(135deg,#e24a2b,#992b15)', stops: ['#e24a2b', '#992b15'] },
  { id: 'graphite', label: 'Graphite', css: 'linear-gradient(135deg,#3a3a37,#181817)', stops: ['#3a3a37', '#181817'] },
  { id: 'sandstone', label: 'Warm Stone', css: 'linear-gradient(135deg,#ede7db,#d5c9b6)', stops: ['#ede7db', '#d5c9b6'] },
  { id: 'transparent', label: 'Transparent', css: 'transparent', stops: ['transparent', 'transparent'] },
];

function loadHtmlImage(file: File): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        url,
        img,
        w: img.naturalWidth || img.width,
        h: img.naturalHeight || img.height,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Unable to decode ${file.name}`));
    };
    img.src = url;
  });
}

function drawRoundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export default function ImageWatermarkCollageStudio({ initialConfig }: ImageWatermarkCollageStudioProps) {
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);
  const maxBatch = getAdaptiveMaxBatchCount(toolLite.maxBatchCount, 25);

  const [mode, setMode] = useState<StudioMode>(
    initialConfig?.mode === 'beautify'
      ? 'beautify'
      : initialConfig?.mode === 'collage'
        ? 'collage'
        : 'watermark'
  );
  const [images, setImages] = useState<LoadedImage[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  // Watermark controls
  const [wmText, setWmText] = useState('© allmytools.app');
  const [wmLogo, setWmLogo] = useState<LoadedImage | null>(null);
  const [wmTiled, setWmTiled] = useState(true);
  const [wmAnchor, setWmAnchor] = useState<AnchorPos>('br');
  const [wmOpacity, setWmOpacity] = useState(32);
  const [wmScale, setWmScale] = useState(6);
  const [wmAngle, setWmAngle] = useState(-30);
  const [wmGap, setWmGap] = useState(220);
  const [wmColor, setWmColor] = useState('#ffffff');

  // Beautify screenshot controls
  const [bgId, setBgId] = useState('monolith');
  const [chromeStyle, setChromeStyle] = useState<BeautifyChrome>('macos');
  const [beautifyPad, setBeautifyPad] = useState(72);
  const [beautifyRadius, setBeautifyRadius] = useState(14);
  const [beautifyShadow, setBeautifyShadow] = useState(true);
  const [beautifyRatio, setBeautifyRatio] = useState<'auto' | '16:9' | '4:3' | '1:1' | 'x'>('auto');

  // Collage / Merge controls
  const [collageLayout, setCollageLayout] = useState<CollageLayout>(
    (initialConfig?.collageLayout as CollageLayout) || 'horizontal'
  );
  const [collageGap, setCollageGap] = useState(16);
  const [collagePad, setCollagePad] = useState(24);
  const [collageRadius, setCollageRadius] = useState(10);
  const [collageBg, setCollageBg] = useState('#f6f6f3');

  // Output settings
  const [outFormat, setOutFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [quality, setQuality] = useState(92);

  const [busy, setBusy] = useState(false);
  const [savingFolder, setSavingFolder] = useState(false);
  const [copiedImg, setCopiedImg] = useState(false);
  const [progress, setProgress] = useState<{ pct: number; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);
  const [folderSupported] = useState(() => isFolderAccessSupported());

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<LoadedImage[]>([]);
  imagesRef.current = images;

  useEffect(() => {
    return () => {
      for (const item of imagesRef.current) URL.revokeObjectURL(item.url);
    };
  }, []);

  const addFiles = async (files: File[], append = false) => {
    setError(null);
    setExportNotice(null);
    const valid = files.filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|bmp|gif|svg)$/i.test(f.name)).slice(0, maxBatch);
    if (!valid.length) {
      setError('Drop JPG, PNG, WebP, AVIF, BMP, GIF, or SVG images.');
      return;
    }
    try {
      const loaded = await Promise.all(valid.map(loadHtmlImage));
      if (!append) {
        for (const old of imagesRef.current) URL.revokeObjectURL(old.url);
        setImages(loaded);
        setActiveIdx(0);
      } else {
        setImages((prev) => [...prev, ...loaded].slice(0, maxBatch));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load images.');
    }
  };

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length) {
      void addFiles(early);
      return;
    }
    readAndPurgeHandoff().then((h) => {
      if (h?.files.length) void addFiles(h.files);
    });
  }, []);

  // Renderers
  const renderWatermarkCanvas = (entry: LoadedImage, maxDim?: number): HTMLCanvasElement => {
    const scaleDown = maxDim && Math.max(entry.w, entry.h) > maxDim ? maxDim / Math.max(entry.w, entry.h) : 1;
    const w = Math.max(1, Math.round(entry.w * scaleDown));
    const h = Math.max(1, Math.round(entry.h * scaleDown));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(entry.img, 0, 0, w, h);

    ctx.save();
    ctx.globalAlpha = wmOpacity / 100;
    const basePx = Math.max(14, Math.round((Math.min(w, h) * wmScale) / 100));

    const drawStamp = (cx: number, cy: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((wmAngle * Math.PI) / 180);
      if (wmLogo) {
        const targetH = basePx * 1.8;
        const targetW = targetH * (wmLogo.w / Math.max(1, wmLogo.h));
        ctx.drawImage(wmLogo.img, -targetW / 2, -targetH / 2, targetW, targetH);
      } else if (wmText.trim()) {
        ctx.font = `700 ${basePx}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = wmColor;
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = Math.max(2, basePx * 0.14);
        ctx.fillText(wmText, 0, 0);
      }
      ctx.restore();
    };

    if (wmTiled) {
      const step = Math.max(60, Math.round(wmGap * scaleDown));
      const diag = Math.hypot(w, h);
      for (let y = -diag * 0.3; y <= h + diag * 0.3; y += step) {
        for (let x = -diag * 0.3; x <= w + diag * 0.3; x += step * 1.45) {
          drawStamp(x, y);
        }
      }
    } else {
      const margin = Math.max(24, basePx * 1.2);
      const col = wmAnchor[1];
      const row = wmAnchor[0];
      const cx = col === 'l' ? margin + basePx * 2 : col === 'r' ? w - margin - basePx * 2 : w / 2;
      const cy = row === 't' ? margin + basePx : row === 'b' ? h - margin - basePx : h / 2;
      drawStamp(cx, cy);
    }
    ctx.restore();
    return canvas;
  };

  const renderBeautifyCanvas = (entry: LoadedImage, maxDim?: number): HTMLCanvasElement => {
    const scaleDown = maxDim && Math.max(entry.w, entry.h) > maxDim ? maxDim / Math.max(entry.w, entry.h) : 1;
    const sw = Math.max(1, Math.round(entry.w * scaleDown));
    const sh = Math.max(1, Math.round(entry.h * scaleDown));
    const pad = Math.round(beautifyPad * scaleDown);
    const barH = chromeStyle === 'macos' ? Math.round(36 * scaleDown) : chromeStyle === 'minimal' ? Math.round(24 * scaleDown) : 0;
    const cardW = sw;
    const cardH = sh + barH;

    let outW = cardW + pad * 2;
    let outH = cardH + pad * 2;
    if (beautifyRatio !== 'auto') {
      const target =
        beautifyRatio === '16:9' ? 16 / 9 : beautifyRatio === '4:3' ? 4 / 3 : beautifyRatio === '1:1' ? 1 : 1200 / 675;
      if (outW / outH < target) outW = Math.round(outH * target);
      else outH = Math.round(outW / target);
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d')!;

    const bg = BEAUTIFY_BACKGROUNDS.find((b) => b.id === bgId) || BEAUTIFY_BACKGROUNDS[1];
    if (bg.id !== 'transparent') {
      const grad = ctx.createLinearGradient(0, 0, outW, outH);
      grad.addColorStop(0, bg.stops[0]);
      grad.addColorStop(1, bg.stops[1]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, outW, outH);
    }

    const cx = Math.round((outW - cardW) / 2);
    const cy = Math.round((outH - cardH) / 2);
    const radius = Math.round(beautifyRadius * scaleDown);

    if (beautifyShadow) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.34)';
      ctx.shadowBlur = Math.max(12, Math.round(44 * scaleDown));
      ctx.shadowOffsetY = Math.round(18 * scaleDown);
      drawRoundedRectPath(ctx, cx, cy, cardW, cardH, radius);
      ctx.fillStyle = '#141413';
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    drawRoundedRectPath(ctx, cx, cy, cardW, cardH, radius);
    ctx.clip();

    if (barH > 0) {
      ctx.fillStyle = bg.id === 'monolith' || bg.id === 'graphite' ? '#242422' : '#ecece8';
      ctx.fillRect(cx, cy, cardW, barH);
      if (chromeStyle === 'macos') {
        const dotR = Math.max(3, Math.round(5.5 * scaleDown));
        const dotY = cy + barH / 2;
        const colors = ['#ff5f56', '#ffbd2e', '#27c93f'];
        colors.forEach((c, idx) => {
          ctx.beginPath();
          ctx.arc(cx + Math.round((18 + idx * 18) * scaleDown), dotY, dotR, 0, Math.PI * 2);
          ctx.fillStyle = c;
          ctx.fill();
        });
      }
    }

    ctx.drawImage(entry.img, cx, cy + barH, sw, sh);
    ctx.restore();

    // Subtle hairline optical frame
    ctx.save();
    drawRoundedRectPath(ctx, cx + 0.5, cy + 0.5, cardW - 1, cardH - 1, radius);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = Math.max(1, scaleDown);
    ctx.stroke();
    ctx.restore();

    return canvas;
  };

  const renderCollageCanvas = (entries: LoadedImage[], maxDim?: number): HTMLCanvasElement => {
    const gap = collageGap;
    const pad = collagePad;
    const list = entries.slice(0, 16);

    let rawW = 1200;
    let rawH = 800;
    const rects: Array<{ img: HTMLImageElement; x: number; y: number; w: number; h: number }> = [];

    if (collageLayout === 'horizontal') {
      const targetH = Math.min(1600, Math.max(...list.map((i) => i.h)));
      let x = pad;
      for (const item of list) {
        const w = Math.round((item.w / Math.max(1, item.h)) * targetH);
        rects.push({ img: item.img, x, y: pad, w, h: targetH });
        x += w + gap;
      }
      rawW = Math.max(pad * 2 + 10, x - gap + pad);
      rawH = targetH + pad * 2;
    } else if (collageLayout === 'vertical') {
      const targetW = Math.min(1600, Math.max(...list.map((i) => i.w)));
      let y = pad;
      for (const item of list) {
        const h = Math.round((item.h / Math.max(1, item.w)) * targetW);
        rects.push({ img: item.img, x: pad, y, w: targetW, h });
        y += h + gap;
      }
      rawW = targetW + pad * 2;
      rawH = Math.max(pad * 2 + 10, y - gap + pad);
    } else {
      const cols = collageLayout === 'grid-3' ? 3 : 2;
      const rows = Math.ceil(list.length / cols);
      const cell = 720;
      rawW = cols * cell + (cols - 1) * gap + pad * 2;
      rawH = rows * cell + (rows - 1) * gap + pad * 2;
      list.forEach((item, idx) => {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        rects.push({
          img: item.img,
          x: pad + c * (cell + gap),
          y: pad + r * (cell + gap),
          w: cell,
          h: cell,
        });
      });
    }

    const scaleDown = maxDim && Math.max(rawW, rawH) > maxDim ? maxDim / Math.max(rawW, rawH) : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(rawW * scaleDown));
    canvas.height = Math.max(1, Math.round(rawH * scaleDown));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = collageBg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const rad = Math.round(collageRadius * scaleDown);
    for (const r of rects) {
      const dx = Math.round(r.x * scaleDown);
      const dy = Math.round(r.y * scaleDown);
      const dw = Math.round(r.w * scaleDown);
      const dh = Math.round(r.h * scaleDown);
      ctx.save();
      drawRoundedRectPath(ctx, dx, dy, dw, dh, rad);
      ctx.clip();
      // Center-crop cover inside grid cells; full draw in horizontal/vertical stitch
      if (collageLayout === 'grid-2' || collageLayout === 'grid-3') {
        const srcRatio = r.img.naturalWidth / Math.max(1, r.img.naturalHeight);
        const dstRatio = dw / Math.max(1, dh);
        let sx = 0;
        let sy = 0;
        let sw = r.img.naturalWidth;
        let sh = r.img.naturalHeight;
        if (srcRatio > dstRatio) {
          sw = Math.round(r.img.naturalHeight * dstRatio);
          sx = Math.round((r.img.naturalWidth - sw) / 2);
        } else {
          sh = Math.round(r.img.naturalWidth / dstRatio);
          sy = Math.round((r.img.naturalHeight - sh) / 2);
        }
        ctx.drawImage(r.img, sx, sy, sw, sh, dx, dy, dw, dh);
      } else {
        ctx.drawImage(r.img, dx, dy, dw, dh);
      }
      ctx.restore();
    }

    return canvas;
  };

  // Live preview render effect
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !images.length) return;
    const entry = images[Math.min(activeIdx, images.length - 1)];
    const rendered =
      mode === 'watermark'
        ? renderWatermarkCanvas(entry, 1100)
        : mode === 'beautify'
          ? renderBeautifyCanvas(entry, 1100)
          : renderCollageCanvas(images, 1100);

    canvas.width = rendered.width;
    canvas.height = rendered.height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(rendered, 0, 0);
    }
  }, [
    images,
    activeIdx,
    mode,
    wmText,
    wmLogo,
    wmTiled,
    wmAnchor,
    wmOpacity,
    wmScale,
    wmAngle,
    wmGap,
    wmColor,
    bgId,
    chromeStyle,
    beautifyPad,
    beautifyRadius,
    beautifyShadow,
    beautifyRatio,
    collageLayout,
    collageGap,
    collagePad,
    collageRadius,
    collageBg,
  ]);

  const canvasToBlob = (c: HTMLCanvasElement, fmt: 'png' | 'jpeg' | 'webp'): Promise<Blob> =>
    new Promise((resolve, reject) => {
      const mime = fmt === 'jpeg' ? 'image/jpeg' : fmt === 'webp' ? 'image/webp' : 'image/png';
      c.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Canvas encode failed.'))),
        mime,
        fmt === 'png' ? undefined : quality / 100
      );
    });

  const exportOutput = async (toFolder = false) => {
    if (!images.length || busy) return;
    setBusy(true);
    setError(null);
    setExportNotice(null);
    const ext = outFormat === 'jpeg' ? 'jpg' : outFormat;

    try {
      if (mode === 'collage' || images.length === 1) {
        const c =
          mode === 'watermark'
            ? renderWatermarkCanvas(images[activeIdx] || images[0])
            : mode === 'beautify'
              ? renderBeautifyCanvas(images[activeIdx] || images[0])
              : renderCollageCanvas(images);
        const blob = await canvasToBlob(c, outFormat);
        const suffix = mode === 'watermark' ? 'watermarked' : mode === 'beautify' ? 'framed' : 'collage';
        const name = `${stripExt((images[activeIdx] || images[0]).file.name)}-${suffix}.${ext}`;
        triggerBlobDownload(blob, name);
        setExportNotice({ name, bytes: blob.size });
      } else {
        const outFiles: Array<{ name: string; bytes: Uint8Array }> = [];
        for (let i = 0; i < images.length; i++) {
          setProgress({
            pct: Math.round(((i + 0.3) / images.length) * 100),
            label: `Rendering ${images[i].file.name} (${i + 1}/${images.length})…`,
          });
          const c = mode === 'watermark' ? renderWatermarkCanvas(images[i]) : renderBeautifyCanvas(images[i]);
          const blob = await canvasToBlob(c, outFormat);
          const suffix = mode === 'watermark' ? 'watermarked' : 'framed';
          outFiles.push({
            name: `${stripExt(images[i].file.name)}-${suffix}.${ext}`,
            bytes: new Uint8Array(await blob.arrayBuffer()),
          });
        }
        const eng = await import('@allmytools/image-shared-engine');
        if (toFolder) {
          setSavingFolder(true);
          const res = await eng.exportBatchToLocalFolder(outFiles);
          if (res) {
            const total = outFiles.reduce((s, f) => s + f.bytes.byteLength, 0);
            setExportNotice({ name: `${res.folderName}/ (${res.count} files)`, bytes: total });
          }
        } else {
          const zip = eng.buildBatchZipBlob(outFiles);
          const name = `${mode}-batch-${outFiles.length}.zip`;
          triggerBlobDownload(zip, name);
          setExportNotice({ name, bytes: zip.size });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setBusy(false);
      setSavingFolder(false);
      setProgress(null);
    }
  };

  const copyCanvasToClipboard = async () => {
    if (!images.length || !navigator.clipboard?.write) return;
    try {
      const c =
        mode === 'watermark'
          ? renderWatermarkCanvas(images[activeIdx] || images[0])
          : mode === 'beautify'
            ? renderBeautifyCanvas(images[activeIdx] || images[0])
            : renderCollageCanvas(images);
      const blob = await canvasToBlob(c, 'png');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopiedImg(true);
      setTimeout(() => setCopiedImg(false), 1800);
    } catch {
      setError('Clipboard image copy is blocked by this browser. Use Download instead.');
    }
  };

  const resetAll = () => {
    for (const item of imagesRef.current) URL.revokeObjectURL(item.url);
    setImages([]);
    setActiveIdx(0);
    setExportNotice(null);
    setError(null);
  };

  const activeEntry = images[Math.min(activeIdx, Math.max(0, images.length - 1))];

  if (!images.length) {
    return (
      <div class="space-y-3">
        {error && <AlertBanner tone="error">{error}</AlertBanner>}
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif,image/svg+xml"
          multiple
          maxFileSizeMB={maxFileMB}
          maxBatchCount={maxBatch}
          title={
            mode === 'beautify'
              ? 'Drop screenshots to frame & beautify locally'
              : mode === 'collage'
                ? 'Drop multiple photos to stitch or build a collage'
                : 'Drop images to batch watermark, frame, or stitch'
          }
          subtitle="Tiled text/logo watermarks (up to 100 photos), macOS screenshot frames, or multi-photo collages — 100% local."
          ctaLabel="Select Images"
          sampleLabel="Try Sample Portrait"
          sampleUrl="/samples/sample-portrait.jpg"
          sampleName="sample-portrait.jpg"
          secondarySampleLabel="Try Sample Product"
          secondarySampleUrl="/samples/sample-product.jpg"
          secondarySampleName="sample-product.jpg"
          onFiles={(f) => void addFiles(f)}
          onError={setError}
          testId="image-watermark-dropzone"
        />
      </div>
    );
  }

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => void addFiles(f, true)} label="Drop more images to add to studio" />

      <StudioHeader
        meta={
          activeEntry
            ? `${activeEntry.file.name} · ${activeEntry.w}×${activeEntry.h}${images.length > 1 ? ` · ${images.length} images loaded` : ''}`
            : `${images.length} image(s)`
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={
          busy
            ? 'Rendering…'
            : mode === 'watermark'
              ? `Local · Batch Watermark (${images.length})`
              : mode === 'beautify'
                ? 'Local · Screenshot Frame'
                : `Local · ${collageLayout.toUpperCase()} Stitch`
        }
        onReset={resetAll}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {progress && <ProgressBanner label={progress.label} pct={progress.pct} />}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Live Canvas Stage */}
        <div class="space-y-3 lg:col-span-8">
          <div class="bg-checkerboard flex min-h-[360px] items-center justify-center overflow-hidden rounded-xl border border-line p-4 sm:p-6">
            <canvas
              ref={previewCanvasRef}
              data-testid="watermark-preview-canvas"
              class="max-h-[540px] max-w-full rounded-md object-contain shadow-sm"
            />
          </div>

          {/* Multi-Image Filmstrip */}
          <div class="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3">
            {images.map((item, idx) => (
              <div
                key={item.id}
                class={`group relative overflow-hidden rounded-lg border transition-colors ${
                  idx === activeIdx && mode !== 'collage'
                    ? 'border-accent ring-1 ring-accent'
                    : 'border-line hover:border-line-strong'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  class="block h-14 w-14 cursor-pointer overflow-hidden bg-surface-subtle"
                  title={item.file.name}
                >
                  <img src={item.url} alt={item.file.name} class="h-full w-full object-cover" />
                </button>
                {images.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove ${item.file.name}`}
                    onClick={() => {
                      URL.revokeObjectURL(item.url);
                      const next = images.filter((x) => x.id !== item.id);
                      setImages(next);
                      setActiveIdx((cur) => Math.min(cur, Math.max(0, next.length - 1)));
                    }}
                    class="absolute top-0.5 right-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded bg-black/70 text-[10px] font-bold text-white"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <label class="flex h-14 cursor-pointer items-center justify-center rounded-lg border border-dashed border-line-strong bg-surface-subtle px-3 text-xs font-medium text-ink-2 hover:border-accent hover:text-accent-text">
              + Add Photo
              <input
                type="file"
                accept="image/*"
                multiple
                class="sr-only"
                onChange={(e) => {
                  const files = [...((e.currentTarget as HTMLInputElement).files || [])];
                  if (files.length) void addFiles(files, true);
                  (e.currentTarget as HTMLInputElement).value = '';
                }}
              />
            </label>
          </div>
        </div>

        {/* Sticky Inspector */}
        <aside class="lg:col-span-4">
          <div class="shadow-workbench sticky top-[68px] space-y-4 rounded-xl border border-line bg-surface p-5">
            {/* Mode Switcher */}
            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Studio Mode</p>
              <div class="grid grid-cols-3 gap-1 rounded-lg border border-line bg-surface-subtle p-1">
                {(
                  [
                    ['watermark', 'Watermark'],
                    ['beautify', 'Frame'],
                    ['collage', 'Collage'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMode(id)}
                    class={`min-h-9 cursor-pointer rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
                      mode === id ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'watermark' && (
              <div class="space-y-3 text-xs">
                <div>
                  <label for="wm-text-input" class="mb-1 block font-semibold text-ink">Watermark Text</label>
                  <input
                    id="wm-text-input"
                    type="text"
                    value={wmText}
                    onInput={(e) => setWmText((e.currentTarget as HTMLInputElement).value)}
                    placeholder="© Brand Name"
                    class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink outline-none focus:border-accent"
                  />
                </div>

                <div class="flex items-center justify-between gap-2">
                  <label class="inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-line-strong bg-surface-subtle px-3 text-xs font-medium text-ink hover:border-accent">
                    {wmLogo ? 'Replace Logo PNG' : 'Upload Logo PNG'}
                    <input
                      type="file"
                      accept="image/png,image/svg+xml,image/webp"
                      class="sr-only"
                      onChange={async (e) => {
                        const f = (e.currentTarget as HTMLInputElement).files?.[0];
                        if (f) setWmLogo(await loadHtmlImage(f));
                      }}
                    />
                  </label>
                  {wmLogo && (
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(wmLogo.url);
                        setWmLogo(null);
                      }}
                      class="cursor-pointer text-xs text-danger-text hover:underline"
                    >
                      Clear Logo
                    </button>
                  )}
                </div>

                <div class="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setWmTiled(true)}
                    class={`min-h-9 cursor-pointer rounded-lg border px-2 py-1.5 font-semibold ${
                      wmTiled ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    Tiled Anti-Theft
                  </button>
                  <button
                    type="button"
                    onClick={() => setWmTiled(false)}
                    class={`min-h-9 cursor-pointer rounded-lg border px-2 py-1.5 font-semibold ${
                      !wmTiled ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    Single Anchor
                  </button>
                </div>

                {!wmTiled && (
                  <div class="grid grid-cols-3 gap-1">
                    {(['tl', 'tc', 'tr', 'cl', 'cc', 'cr', 'bl', 'bc', 'br'] as AnchorPos[]).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setWmAnchor(pos)}
                        class={`min-h-8 cursor-pointer rounded border font-mono text-[10px] uppercase ${
                          wmAnchor === pos ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                )}

                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">Opacity</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{wmOpacity}%</span>
                  </div>
                  <input type="range" min={8} max={100} value={wmOpacity} onInput={(e) => setWmOpacity(Number((e.currentTarget as HTMLInputElement).value))} class="w-full accent-accent" />
                </div>

                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">Size</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{wmScale}%</span>
                  </div>
                  <input type="range" min={2} max={18} value={wmScale} onInput={(e) => setWmScale(Number((e.currentTarget as HTMLInputElement).value))} class="w-full accent-accent" />
                </div>

                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">Angle</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{wmAngle}°</span>
                  </div>
                  <input type="range" min={-60} max={60} value={wmAngle} onInput={(e) => setWmAngle(Number((e.currentTarget as HTMLInputElement).value))} class="w-full accent-accent" />
                </div>

                {wmTiled && (
                  <div>
                    <div class="mb-1 flex justify-between">
                      <span class="text-ink-2">Tile Spacing</span>
                      <span class="font-mono font-semibold text-ink tabular-nums">{wmGap} px</span>
                    </div>
                    <input type="range" min={90} max={440} step={10} value={wmGap} onInput={(e) => setWmGap(Number((e.currentTarget as HTMLInputElement).value))} class="w-full accent-accent" />
                  </div>
                )}

                {!wmLogo && (
                  <div class="flex items-center justify-between">
                    <span class="text-ink-2">Text Color</span>
                    <input type="color" value={wmColor} onInput={(e) => setWmColor((e.currentTarget as HTMLInputElement).value)} class="h-8 w-12 cursor-pointer rounded border border-line bg-surface p-0.5" />
                  </div>
                )}
              </div>
            )}

            {mode === 'beautify' && (
              <div class="space-y-3 text-xs">
                <div>
                  <p class="mb-1.5 font-semibold text-ink">Studio Backdrop</p>
                  <div class="grid grid-cols-3 gap-1.5">
                    {BEAUTIFY_BACKGROUNDS.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setBgId(b.id)}
                        class={`flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium ${
                          bgId === b.id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                        }`}
                      >
                        <span class="h-3.5 w-3.5 shrink-0 rounded-full border border-line-strong" style={{ background: b.css }} />
                        <span class="truncate">{b.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p class="mb-1.5 font-semibold text-ink">Window Chrome</p>
                  <div class="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['macos', 'macOS'],
                        ['minimal', 'Minimal'],
                        ['none', 'Clean'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setChromeStyle(id)}
                        class={`min-h-9 cursor-pointer rounded-lg border px-2 py-1 font-semibold ${
                          chromeStyle === id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p class="mb-1.5 font-semibold text-ink">Canvas Aspect</p>
                  <div class="grid grid-cols-5 gap-1">
                    {(['auto', '16:9', '4:3', '1:1', 'x'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setBeautifyRatio(r)}
                        class={`min-h-8 cursor-pointer rounded border font-mono text-[10px] font-semibold uppercase ${
                          beautifyRatio === r ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">Outer Padding</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{beautifyPad} px</span>
                  </div>
                  <input type="range" min={16} max={180} value={beautifyPad} onInput={(e) => setBeautifyPad(Number((e.currentTarget as HTMLInputElement).value))} class="w-full accent-accent" />
                </div>

                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">Corner Radius</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{beautifyRadius} px</span>
                  </div>
                  <input type="range" min={0} max={36} value={beautifyRadius} onInput={(e) => setBeautifyRadius(Number((e.currentTarget as HTMLInputElement).value))} class="w-full accent-accent" />
                </div>

                <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                  <input type="checkbox" checked={beautifyShadow} onChange={(e) => setBeautifyShadow((e.currentTarget as HTMLInputElement).checked)} class="h-4 w-4 accent-accent" />
                  Optical elevation drop shadow
                </label>
              </div>
            )}

            {mode === 'collage' && (
              <div class="space-y-3 text-xs">
                <div>
                  <p class="mb-1.5 font-semibold text-ink">Stitch / Collage Layout</p>
                  <div class="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['horizontal', 'Horizontal Strip'],
                        ['vertical', 'Vertical Stitch'],
                        ['grid-2', '2-Col Grid'],
                        ['grid-3', '3-Col Grid'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setCollageLayout(id)}
                        class={`min-h-9 cursor-pointer rounded-lg border px-2 py-1.5 font-semibold ${
                          collageLayout === id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">Tile Gap</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{collageGap} px</span>
                  </div>
                  <input type="range" min={0} max={64} value={collageGap} onInput={(e) => setCollageGap(Number((e.currentTarget as HTMLInputElement).value))} class="w-full accent-accent" />
                </div>

                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">Outer Padding</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{collagePad} px</span>
                  </div>
                  <input type="range" min={0} max={80} value={collagePad} onInput={(e) => setCollagePad(Number((e.currentTarget as HTMLInputElement).value))} class="w-full accent-accent" />
                </div>

                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="text-ink-2">Tile Radius</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{collageRadius} px</span>
                  </div>
                  <input type="range" min={0} max={36} value={collageRadius} onInput={(e) => setCollageRadius(Number((e.currentTarget as HTMLInputElement).value))} class="w-full accent-accent" />
                </div>

                <div class="flex items-center justify-between">
                  <span class="text-ink-2">Canvas Background</span>
                  <input type="color" value={collageBg} onInput={(e) => setCollageBg((e.currentTarget as HTMLInputElement).value)} class="h-8 w-12 cursor-pointer rounded border border-line bg-surface p-0.5" />
                </div>
              </div>
            )}

            <CollapsibleSection title="Export Format & Quality">
              <div class="space-y-3 text-xs">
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
                {outFormat !== 'png' && (
                  <div>
                    <div class="mb-1 flex justify-between">
                      <span class="text-ink-2">Quality</span>
                      <span class="font-mono font-semibold text-ink tabular-nums">{quality}%</span>
                    </div>
                    <input type="range" min={60} max={100} value={quality} onInput={(e) => setQuality(Number((e.currentTarget as HTMLInputElement).value))} class="w-full accent-accent" />
                  </div>
                )}
              </div>
            </CollapsibleSection>

            <div class="space-y-2 border-t border-line pt-3">
              <button
                type="button"
                data-testid="watermark-export-btn"
                disabled={busy}
                onClick={() => void exportOutput(false)}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                {mode !== 'collage' && images.length > 1
                  ? `Export ${images.length} Images (.ZIP)`
                  : `Download ${outFormat === 'jpeg' ? 'JPG' : outFormat.toUpperCase()}`}
              </button>

              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void copyCanvasToClipboard()}
                  class="flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:text-ink"
                >
                  {copiedImg ? <IconCheck size={13} /> : <IconCopy size={13} />}
                  {copiedImg ? 'Copied PNG' : 'Copy PNG'}
                </button>
                {folderSupported && mode !== 'collage' && images.length > 1 ? (
                  <button
                    type="button"
                    disabled={savingFolder || busy}
                    onClick={() => void exportOutput(true)}
                    class="flex min-h-9 cursor-pointer items-center justify-center rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:text-ink"
                  >
                    {savingFolder ? 'Saving…' : 'Save Folder'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={resetAll}
                    class="flex min-h-9 cursor-pointer items-center justify-center rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:text-ink"
                  >
                    Clear All
                  </button>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <ChainBar
        sourceTool="image-watermark-collage"
        targetSlugs={toolLite.chainTargets}
        getFiles={async () => {
          const c =
            mode === 'watermark'
              ? renderWatermarkCanvas(images[activeIdx] || images[0])
              : mode === 'beautify'
                ? renderBeautifyCanvas(images[activeIdx] || images[0])
                : renderCollageCanvas(images);
          const blob = await canvasToBlob(c, outFormat);
          return [new File([blob], `${stripExt(images[0].file.name)}-${mode}.${outFormat === 'jpeg' ? 'jpg' : outFormat}`, { type: blob.type })];
        }}
      />
    </div>
  );
}
