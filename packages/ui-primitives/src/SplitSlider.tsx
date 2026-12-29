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
  /** Natural width/height ratio of the photo; when set in 'stage' mode, bounds the checkerboard strictly to the photo canvas (zero gray pillarboxes). */
  imageAspectRatio?: number;
  fit?: 'stage' | 'cover';
  borderless?: boolean;
  alt?: string;
  testId?: string;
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
  imageAspectRatio,
  fit = 'stage',
  borderless = false,
  alt = 'Before and after comparison',
  testId = 'split-slider',
}: SplitSliderProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(initialPosition);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setPos(Math.max(2, Math.min(98, pct)));
  };

  const interactiveProps = {
    ref: stageRef,
    'data-testid': testId,
    tabIndex: 0,
    role: 'slider',
    'aria-label': 'Before and after comparison slider',
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': Math.round(pos),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setPos((p) => Math.max(2, p - 4));
      if (e.key === 'ArrowRight') setPos((p) => Math.min(98, p + 4));
    },
    onPointerDown: (e: PointerEvent) => {
      draggingRef.current = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    },
    onPointerMove: (e: PointerEvent) => {
      if (!draggingRef.current) return;
      updateFromClientX(e.clientX);
    },
    onPointerUp: (e: PointerEvent) => {
      draggingRef.current = false;
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    },
  };

  const renderSliderInternals = (imgClass: string) => (
    <>
      {/* After (full right layer) */}
      <div
        class="absolute inset-0 flex items-center justify-center"
        style={backgroundStyle ? { background: backgroundStyle } : undefined}
      >
        <img src={afterUrl} alt={`${alt} — after`} class={`pointer-events-none ${imgClass}`} draggable={false} />
      </div>

      {/* Before (clipped left layer) */}
      <div
        class="absolute inset-0 flex items-center justify-center overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        <img src={beforeUrl} alt={`${alt} — before`} class={`pointer-events-none ${imgClass}`} draggable={false} />
      </div>

      {/* Precision Signal Vermilion hairline & draggable grip */}
      <div
        class="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-accent"
        style={{ left: `${pos}%`, transform: 'translateX(-50%)' }}
      >
        <div class="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-surface bg-accent text-accent-ink shadow-md">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m9 18-6-6 6-6" />
            <path d="m15 6 6 6-6 6" />
          </svg>
        </div>
      </div>

      <span class="pointer-events-none absolute top-2.5 left-2.5 rounded bg-black/70 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-white uppercase backdrop-blur-xs">
        {beforeLabel}
      </span>
      <span class="pointer-events-none absolute top-2.5 right-2.5 rounded bg-black/70 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-white uppercase backdrop-blur-xs">
        {afterLabel}
      </span>
    </>
  );

  // Full-bleed edge-to-edge hero specimen mode (zero pillarboxes)
  if (fit === 'cover') {
    return (
      <div
        {...interactiveProps}
        class={`relative w-full cursor-ew-resize select-none overflow-hidden touch-none ${
          borderless ? '' : 'rounded-xl border border-line'
        } ${backgroundStyle ? '' : backdropClass}`}
        style={{ aspectRatio }}
      >
        {renderSliderInternals('h-full w-full object-cover')}
      </div>
    );
  }

  // Stage mode: centers the exact photo aspect-ratio canvas inside a matte optical studio well
  // so checkerboard & split beam hug the actual image bounds with zero lopsided pillarboxes.
  if (imageAspectRatio && Number.isFinite(imageAspectRatio) && imageAspectRatio > 0) {
    const isWiderThanStage = imageAspectRatio > 4 / 3;
    return (
      <div
        class={`flex w-full items-center justify-center overflow-hidden rounded-xl border border-line bg-surface-subtle p-3 sm:p-4`}
        style={{ aspectRatio, maxHeight: '64vh' }}
      >
        <div
          {...interactiveProps}
          class={`relative cursor-ew-resize select-none overflow-hidden rounded-lg shadow-sm ring-1 ring-black/10 touch-none dark:ring-white/10 ${
            backgroundStyle ? '' : backdropClass
          }`}
          style={{
            aspectRatio: String(imageAspectRatio),
            height: isWiderThanStage ? 'auto' : '100%',
            width: isWiderThanStage ? '100%' : 'auto',
            maxHeight: '100%',
            maxWidth: '100%',
          }}
        >
          {renderSliderInternals('h-full w-full object-cover')}
        </div>
      </div>
    );
  }

  // Fallback stage when aspect ratio is unknown
  return (
    <div
      {...interactiveProps}
      class={`relative w-full cursor-ew-resize select-none overflow-hidden rounded-xl border border-line touch-none ${
        backgroundStyle ? '' : backdropClass
      }`}
      style={{ aspectRatio, maxHeight: '64vh' }}
    >
      {renderSliderInternals('h-full w-full object-contain')}
    </div>
  );
}
