import { useEffect, useRef, useState } from 'preact/hooks';

export type BrushMode = 'erase' | 'restore';

export interface BrushCanvasProps {
  originalRgba: Uint8ClampedArray;
  decontaminatedRgba?: Uint8ClampedArray;
  alpha: Uint8ClampedArray;
  width: number;
  height: number;
  mode: BrushMode;
  brushSize: number;
  feather: number;
  smartEdge: boolean;
  showOriginalGhost: boolean;
  showMaskOverlay: boolean;
  zoom: number;
  backdropClass?: string;
  backgroundStyle?: string;
  onZoomChange?: (nextZoom: number) => void;
  onAlphaChange: (next: Uint8ClampedArray) => void;
}

/**
 * Interactive non-destructive pro alpha-matte brush refinement canvas.
 * Supports Erase [E], Restore [R], Magic Color-Aware Edge Brush, Show Original
 * ghost overlay (like Canva), Mask Overlay [M], Zoom (50–400%), and Space+Drag Pan.
 */
export function BrushCanvas({
  originalRgba,
  decontaminatedRgba,
  alpha,
  width,
  height,
  mode,
  brushSize,
  feather,
  smartEdge,
  showOriginalGhost,
  showMaskOverlay,
  zoom,
  backdropClass = 'bg-checkerboard',
  backgroundStyle,
  onZoomChange,
  onAlphaChange,
}: BrushCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const workingAlphaRef = useRef<Uint8ClampedArray>(new Uint8ClampedArray(alpha));
  const paintingRef = useRef(false);
  const panningRef = useRef(false);
  const spaceHeldRef = useRef(false);
  const panStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const sampledColorRef = useRef<{ r: number; g: number; b: number } | null>(null);

  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; displayPx: number } | null>(null);

  // Reset pan when returning to 100% zoom or switching images
  useEffect(() => {
    if (zoom <= 100) setPan({ x: 0, y: 0 });
  }, [zoom, width, height]);

  // Track Spacebar for Photoshop/Figma/Canva-style Space+Drag panning
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        spaceHeldRef.current = true;
        setSpaceHeld(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spaceHeldRef.current = false;
        setSpaceHeld(false);
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    workingAlphaRef.current = new Uint8ClampedArray(alpha);
    drawPreview();
  }, [alpha, originalRgba, decontaminatedRgba, width, height, showMaskOverlay, showOriginalGhost]);

  const drawPreview = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(width, height);
    const curAlpha = workingAlphaRef.current;
    const fgSrc = decontaminatedRgba && decontaminatedRgba.length === originalRgba.length ? decontaminatedRgba : originalRgba;
    const d = img.data;
    const total = width * height;

    for (let i = 0; i < total; i++) {
      const p = i * 4;
      const a = curAlpha[i];
      if (showMaskOverlay) {
        // High-contrast teal foreground vs rose erased mask overlay
        if (a > 127) {
          d[p] = originalRgba[p];
          d[p + 1] = Math.min(255, Math.round(originalRgba[p + 1] * 0.72 + 200 * 0.28));
          d[p + 2] = Math.min(255, Math.round(originalRgba[p + 2] * 0.72 + 190 * 0.28));
          d[p + 3] = 255;
        } else {
          d[p] = Math.round(originalRgba[p] * 0.45 + 225 * 0.55);
          d[p + 1] = Math.round(originalRgba[p + 1] * 0.35 + 29 * 0.15);
          d[p + 2] = Math.round(originalRgba[p + 2] * 0.45 + 72 * 0.35);
          d[p + 3] = 255;
        }
      } else if (showOriginalGhost) {
        // Canva-style ghost preview: shows erased background at 32% opacity so you can accurately restore details
        d[p] = a > 12 ? fgSrc[p] : originalRgba[p];
        d[p + 1] = a > 12 ? fgSrc[p + 1] : originalRgba[p + 1];
        d[p + 2] = a > 12 ? fgSrc[p + 2] : originalRgba[p + 2];
        d[p + 3] = Math.max(Math.round(255 * 0.32), a);
      } else {
        d[p] = fgSrc[p];
        d[p + 1] = fgSrc[p + 1];
        d[p + 2] = fgSrc[p + 2];
        d[p + 3] = a;
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  const clientToImage = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0, pxPerImgPx: 1 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * width,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * height,
      pxPerImgPx: rect.width / Math.max(1, width),
    };
  };

  const getImageBrushRadius = () => Math.max(2, (brushSize * Math.max(width, height)) / 900);

  const stampDot = (cx: number, cy: number) => {
    const cur = workingAlphaRef.current;
    const radius = getImageBrushRadius();
    const inner = radius * (1 - Math.max(0.05, Math.min(0.95, feather)));
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(width - 1, Math.ceil(cx + radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const y1 = Math.min(height - 1, Math.ceil(cy + radius));
    const r2 = radius * radius;
    const sample = smartEdge ? sampledColorRef.current : null;
    // Color similarity falloff (sigma ≈ 48 RGB units) for Magic Smart-Edge Brush
    const invTwoSigma2 = 1 / (2 * 48 * 48);

    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      const row = y * width;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const dist = Math.sqrt(d2);
        let strength = dist <= inner ? 1 : Math.max(0, 1 - (dist - inner) / Math.max(0.5, radius - inner));

        const idx = row + x;
        if (sample) {
          const p = idx * 4;
          const dr = originalRgba[p] - sample.r;
          const dg = originalRgba[p + 1] - sample.g;
          const db = originalRgba[p + 2] - sample.b;
          const colorWeight = Math.exp(-(dr * dr + dg * dg + db * db) * invTwoSigma2);
          if (colorWeight < 0.08) continue;
          strength *= colorWeight;
        }

        if (mode === 'erase') {
          cur[idx] = Math.round(cur[idx] * (1 - strength));
        } else {
          cur[idx] = Math.round(cur[idx] + (255 - cur[idx]) * strength);
        }
      }
    }
  };

  const strokeLine = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    const step = Math.max(1.5, getImageBrushRadius() * 0.22);
    const count = Math.max(1, Math.ceil(dist / step));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      stampDot(from.x + dx * t, from.y + dy * t);
    }
    drawPreview();
  };

  return (
    <div
      ref={viewportRef}
      class={`relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 ${
        showMaskOverlay ? '' : backgroundStyle ? '' : backdropClass
      }`}
      style={{
        aspectRatio: '4 / 3',
        maxHeight: '64vh',
        background: showMaskOverlay ? '#0f172a' : backgroundStyle,
      }}
      onWheel={(e) => {
        if ((e.ctrlKey || e.metaKey) && onZoomChange) {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 25 : -25;
          onZoomChange(Math.max(50, Math.min(400, zoom + delta)));
        }
      }}
      onPointerLeave={() => setCursorPos(null)}
    >
      <canvas
        ref={canvasRef}
        class={`max-h-full max-w-full touch-none object-contain ${
          spaceHeld ? 'cursor-grab active:cursor-grabbing' : 'cursor-none'
        }`}
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom / 100})`,
          transformOrigin: 'center center',
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          if (spaceHeldRef.current || e.button === 1) {
            panningRef.current = true;
            panStartRef.current = { x: e.clientX, y: e.clientY, ox: pan.x, oy: pan.y };
            return;
          }
          paintingRef.current = true;
          const pt = clientToImage(e.clientX, e.clientY);
          lastPtRef.current = pt;
          if (smartEdge) {
            const sx = Math.max(0, Math.min(width - 1, Math.round(pt.x)));
            const sy = Math.max(0, Math.min(height - 1, Math.round(pt.y)));
            const sp = (sy * width + sx) * 4;
            sampledColorRef.current = {
              r: originalRgba[sp],
              g: originalRgba[sp + 1],
              b: originalRgba[sp + 2],
            };
          } else {
            sampledColorRef.current = null;
          }
          stampDot(pt.x, pt.y);
          drawPreview();
        }}
        onPointerMove={(e) => {
          const vpRect = viewportRef.current?.getBoundingClientRect();
          const pt = clientToImage(e.clientX, e.clientY);
          if (vpRect) {
            setCursorPos({
              x: e.clientX - vpRect.left,
              y: e.clientY - vpRect.top,
              displayPx: Math.max(8, getImageBrushRadius() * 2 * pt.pxPerImgPx),
            });
          }
          if (panningRef.current && panStartRef.current) {
            setPan({
              x: panStartRef.current.ox + (e.clientX - panStartRef.current.x),
              y: panStartRef.current.oy + (e.clientY - panStartRef.current.y),
            });
            return;
          }
          if (!paintingRef.current || !lastPtRef.current) return;
          strokeLine(lastPtRef.current, pt);
          lastPtRef.current = pt;
        }}
        onPointerUp={(e) => {
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          if (panningRef.current) {
            panningRef.current = false;
            panStartRef.current = null;
            return;
          }
          if (!paintingRef.current) return;
          paintingRef.current = false;
          lastPtRef.current = null;
          sampledColorRef.current = null;
          onAlphaChange(new Uint8ClampedArray(workingAlphaRef.current));
        }}
      />

      {cursorPos && !spaceHeld && (
        <div
          class={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 shadow-[0_0_0_1px_rgba(15,23,42,0.55)] ${
            mode === 'erase' ? 'border-rose-500 bg-rose-500/10' : 'border-teal-400 bg-teal-400/10'
          }`}
          style={{
            left: `${cursorPos.x}px`,
            top: `${cursorPos.y}px`,
            width: `${cursorPos.displayPx}px`,
            height: `${cursorPos.displayPx}px`,
          }}
        />
      )}

      <div class="pointer-events-none absolute bottom-2.5 left-2.5 rounded-md bg-slate-900/70 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
        {smartEdge ? 'Magic Edge Brush · ' : ''}
        {mode === 'erase' ? 'Erasing' : 'Restoring'} · Hold Space to pan
      </div>
    </div>
  );
}
