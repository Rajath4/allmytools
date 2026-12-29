import { useState, useRef } from 'preact/hooks';

export interface SplitSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  initialPosition?: number;
  backgroundStyle?: string;
  backdropClass?: string;
  aspectRatio?: string;
  alt?: string;
}

export function SplitSlider({
  beforeUrl,
  afterUrl,
  beforeLabel = 'Original',
  afterLabel = 'Cutout',
  initialPosition = 50,
  backgroundStyle,
  backdropClass = 'bg-checkerboard',
  aspectRatio = '4 / 3',
  alt = 'Before and after comparison',
}: SplitSliderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(initialPosition);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setPos(Math.max(2, Math.min(98, pct)));
  };

  return (
    <div
      ref={containerRef}
      data-testid="split-slider"
      tabIndex={0}
      role="slider"
      aria-label="Before and after comparison slider"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pos)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') setPos((p) => Math.max(2, p - 4));
        if (e.key === 'ArrowRight') setPos((p) => Math.min(98, p + 4));
      }}
      onPointerDown={(e) => {
        draggingRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        updateFromClientX(e.clientX);
      }}
      onPointerUp={(e) => {
        draggingRef.current = false;
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }}
      class={`relative w-full cursor-ew-resize select-none overflow-hidden rounded-xl border border-slate-200 touch-none focus-visible:outline-2 focus-visible:outline-teal-600 dark:border-slate-700 ${
        backgroundStyle ? '' : backdropClass
      }`}
      style={{ aspectRatio, maxHeight: '64vh' }}
    >
      {/* After (right full layer) */}
      <div
        class="absolute inset-0 flex items-center justify-center"
        style={backgroundStyle ? { background: backgroundStyle } : undefined}
      >
        <img src={afterUrl} alt={`${alt} — after`} class="h-full w-full object-contain pointer-events-none" draggable={false} />
      </div>

      {/* Before (left clipped layer) */}
      <div
        class="absolute inset-0 flex items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-900"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        <img src={beforeUrl} alt={`${alt} — before`} class="h-full w-full object-contain pointer-events-none" draggable={false} />
      </div>

      {/* Divider line & draggable Teal handle */}
      <div
        class="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-teal-500 shadow-[0_0_8px_rgba(13,148,136,0.5)]"
        style={{ left: `${pos}%`, transform: 'translateX(-50%)' }}
      >
        <div class="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-teal-600 text-white shadow-lg">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m9 18-6-6 6-6" />
            <path d="m15 6 6 6-6 6" />
          </svg>
        </div>
      </div>

      <span class="pointer-events-none absolute top-3 left-3 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
        {beforeLabel}
      </span>
      <span class="pointer-events-none absolute top-3 right-3 rounded-md bg-teal-700/85 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
        {afterLabel}
      </span>
    </div>
  );
}
