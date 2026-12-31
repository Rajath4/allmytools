import { useState } from 'preact/hooks';
import { SplitSlider } from './SplitSlider';
import { IconZoomIn, IconZoomOut } from './icons';

export interface CompareLoupeProps {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  imageAspectRatio?: number;
  telemetry?: string;
  qualityScore?: string;
  checkerboard?: boolean;
}

const ZOOM_LEVELS = [1, 2, 4] as const;

export function CompareLoupe({
  beforeSrc,
  afterSrc,
  beforeLabel = 'Original',
  afterLabel = 'Optimized',
  imageAspectRatio,
  telemetry,
  qualityScore,
  checkerboard = true,
}: CompareLoupeProps) {
  const [viewMode, setViewMode] = useState<'split' | 'side' | 'after'>('split');
  const [zoom, setZoom] = useState<number>(1);

  const stepZoom = (dir: 1 | -1) => {
    const idx = ZOOM_LEVELS.indexOf(zoom as 1 | 2 | 4);
    const next = ZOOM_LEVELS[Math.max(0, Math.min(ZOOM_LEVELS.length - 1, idx + dir))];
    setZoom(next);
  };

  return (
    <div class="overflow-hidden rounded-xl border border-line bg-surface">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-subtle px-3.5 py-2">
        <div class="inline-flex rounded-lg border border-line bg-surface p-0.5 text-[11px] font-medium">
          {(
            [
              ['split', 'Split'],
              ['side', 'Side by Side'],
              ['after', afterLabel],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewMode(id)}
              class={`min-h-8 cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
                viewMode === id
                  ? 'bg-action font-semibold text-action-ink'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div class="flex flex-wrap items-center gap-2">
          {qualityScore && (
            <span class="rounded bg-verified-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-verified-text tabular-nums">
              {qualityScore}
            </span>
          )}
          {telemetry && (
            <span class="font-mono text-[11px] text-ink-muted tabular-nums">{telemetry}</span>
          )}
          {viewMode !== 'split' && (
            <div class="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-1.5 py-0.5">
              <button
                type="button"
                onClick={() => stepZoom(-1)}
                disabled={zoom <= 1}
                aria-label="Zoom out"
                class="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-ink-2 hover:text-ink disabled:opacity-40"
              >
                <IconZoomOut size={13} />
              </button>
              <span class="min-w-[34px] text-center font-mono text-[11px] font-semibold text-ink tabular-nums">
                {zoom}×
              </span>
              <button
                type="button"
                onClick={() => stepZoom(1)}
                disabled={zoom >= 4}
                aria-label="Zoom in"
                class="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-ink-2 hover:text-ink disabled:opacity-40"
              >
                <IconZoomIn size={13} />
              </button>
            </div>
          )}
        </div>
      </div>

      {viewMode === 'split' ? (
        <SplitSlider
          beforeUrl={beforeSrc}
          afterUrl={afterSrc}
          beforeLabel={beforeLabel}
          afterLabel={afterLabel}
          backdropClass={checkerboard ? 'bg-checkerboard' : 'bg-surface-subtle'}
          fit="stage"
          borderless
          imageAspectRatio={imageAspectRatio}
        />
      ) : viewMode === 'side' ? (
        <div class="grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          {[
            { src: beforeSrc, label: beforeLabel },
            { src: afterSrc, label: afterLabel },
          ].map((pane) => (
            <div key={pane.label} class="relative overflow-auto">
              <span class="pointer-events-none absolute top-2.5 left-2.5 z-10 rounded bg-surface/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-ink backdrop-blur-xs">
                {pane.label}
              </span>
              <div class={`flex max-h-[460px] min-h-[260px] items-center justify-center p-4 ${checkerboard ? 'bg-checkerboard' : 'bg-surface-subtle'}`}>
                <img
                  src={pane.src}
                  alt={pane.label}
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                  class="max-h-[420px] max-w-full object-contain transition-transform duration-100"
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div class={`flex max-h-[480px] min-h-[280px] items-center justify-center overflow-auto p-4 ${checkerboard ? 'bg-checkerboard' : 'bg-surface-subtle'}`}>
          <img
            src={afterSrc}
            alt={afterLabel}
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            class="max-h-[440px] max-w-full object-contain transition-transform duration-100"
          />
        </div>
      )}
    </div>
  );
}
