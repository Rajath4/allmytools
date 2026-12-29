import { useEffect, useRef, useState } from 'preact/hooks';

export type BrushMode = 'erase' | 'restore';

export interface BrushCanvasProps {
  originalRgba: Uint8ClampedArray;
  alpha: Uint8ClampedArray;
  width: number;
  height: number;
  mode: BrushMode;
  brushSize: number;
  feather: number;
  showMaskOverlay: boolean;
  zoom: number;
  backgroundStyle?: string;
  onAlphaChange: (next: Uint8ClampedArray) => void;
}

/**
 * Interactive non-destructive alpha-matte brush refinement canvas.
 * Supports Erase [E], Restore [R], Mask Overlay [M], Zoom, and crisp stroke feathering.
 */
export function BrushCanvas({
  originalRgba,
  alpha,
  width,
  height,
  mode,
  brushSize,
  feather,
  showMaskOverlay,
  zoom,
  backgroundStyle,
  onAlphaChange,
}: BrushCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const workingAlphaRef = useRef<Uint8ClampedArray>(new Uint8ClampedArray(alpha));
  const paintingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    workingAlphaRef.current = new Uint8ClampedArray(alpha);
    drawPreview();
  }, [alpha, originalRgba, width, height, showMaskOverlay]);

  const drawPreview = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(width, height);
    const curAlpha = workingAlphaRef.current;
    const d = img.data;
    for (let i = 0; i < width * height; i++) {
      const p = i * 4;
      const a = curAlpha[i];
      if (showMaskOverlay) {
        // Teal overlay on foreground, magenta/dark tint on erased background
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
      } else {
        d[p] = originalRgba[p];
        d[p + 1] = originalRgba[p + 1];
        d[p + 2] = originalRgba[p + 2];
        d[p + 3] = a;
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  const clientToImage = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * width,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * height,
    };
  };

  const stampDot = (cx: number, cy: number) => {
    const cur = workingAlphaRef.current;
    const radius = Math.max(2, brushSize * (width / 700));
    const inner = radius * (1 - Math.max(0.05, Math.min(0.95, feather)));
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(width - 1, Math.ceil(cx + radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const y1 = Math.min(height - 1, Math.ceil(cy + radius));
    const r2 = radius * radius;

    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      const row = y * width;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const dist = Math.sqrt(d2);
        const strength = dist <= inner ? 1 : Math.max(0, 1 - (dist - inner) / Math.max(0.5, radius - inner));
        const idx = row + x;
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
    const step = Math.max(2, brushSize * 0.18);
    const count = Math.max(1, Math.ceil(dist / step));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      stampDot(from.x + dx * t, from.y + dy * t);
    }
    drawPreview();
  };

  return (
    <div
      class="relative flex w-full items-center justify-center overflow-auto rounded-xl border border-slate-200 bg-checkerboard dark:border-slate-700"
      style={{ aspectRatio: '4 / 3', maxHeight: '62vh', background: showMaskOverlay ? '#0f172a' : backgroundStyle }}
      onPointerLeave={() => setCursorPos(null)}
    >
      <canvas
        ref={canvasRef}
        class="max-h-full max-w-full cursor-crosshair touch-none object-contain transition-transform duration-100"
        style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center center' }}
        onPointerDown={(e) => {
          paintingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          const pt = clientToImage(e.clientX, e.clientY);
          lastPtRef.current = pt;
          stampDot(pt.x, pt.y);
          drawPreview();
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.parentElement?.getBoundingClientRect();
          if (rect) {
            setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
          }
          if (!paintingRef.current || !lastPtRef.current) return;
          const pt = clientToImage(e.clientX, e.clientY);
          strokeLine(lastPtRef.current, pt);
          lastPtRef.current = pt;
        }}
        onPointerUp={(e) => {
          if (!paintingRef.current) return;
          paintingRef.current = false;
          lastPtRef.current = null;
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          onAlphaChange(new Uint8ClampedArray(workingAlphaRef.current));
        }}
      />
      {cursorPos && (
        <div
          class={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
            mode === 'erase' ? 'border-rose-500' : 'border-teal-400'
          }`}
          style={{
            left: `${cursorPos.x}px`,
            top: `${cursorPos.y}px`,
            width: `${Math.max(10, brushSize * (zoom / 100))}px`,
            height: `${Math.max(10, brushSize * (zoom / 100))}px`,
          }}
        />
      )}
    </div>
  );
}
