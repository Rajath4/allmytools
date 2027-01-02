import type { JSX } from 'preact';

export interface TimelineScrubberProps {
  durationSec: number;
  startSec: number;
  endSec: number;
  currentSec?: number;
  waveformPeaks?: number[];
  onChangeRange: (startSec: number, endSec: number) => void;
  onSeek?: (sec: number) => void;
}

function fmt(sec: number): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const d = Math.floor((safe % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${d}`;
}

export function TimelineScrubber({
  durationSec,
  startSec,
  endSec,
  currentSec,
  waveformPeaks,
  onChangeRange,
  onSeek,
}: TimelineScrubberProps): JSX.Element {
  const safeDur = Math.max(0.1, durationSec);
  const leftPct = Math.max(0, Math.min(100, (startSec / safeDur) * 100));
  const rightPct = Math.max(leftPct, Math.min(100, (endSec / safeDur) * 100));
  const playheadPct =
    currentSec !== undefined ? Math.max(0, Math.min(100, (currentSec / safeDur) * 100)) : null;

  return (
    <div class="space-y-2.5 rounded-xl border border-line bg-surface p-3.5 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
        <span class="text-ink-muted">
          IN <strong class="text-ink">{fmt(startSec)}</strong>
        </span>
        <span class="rounded bg-surface-subtle px-2 py-0.5 font-semibold text-accent-text">
          CLIP {fmt(Math.max(0, endSec - startSec))}
        </span>
        <span class="text-ink-muted">
          OUT <strong class="text-ink">{fmt(endSec)}</strong> / {fmt(safeDur)}
        </span>
      </div>

      {/* Visual Track + Optional Waveform Bars */}
      <div
        class="relative h-14 w-full overflow-hidden rounded-lg border border-line bg-surface-subtle select-none"
        onClick={(e) => {
          if (!onSeek) return;
          const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          onSeek(ratio * safeDur);
        }}
      >
        {waveformPeaks && waveformPeaks.length > 0 && (
          <div class="absolute inset-0 flex items-center gap-px px-1">
            {waveformPeaks.map((amp, i) => {
              const barPct = (i / waveformPeaks.length) * 100;
              const inside = barPct >= leftPct && barPct <= rightPct;
              return (
                <div
                  key={i}
                  class={`flex-1 rounded-full ${inside ? 'bg-ink' : 'bg-line-strong'}`}
                  style={{ height: `${Math.max(10, Math.round(amp * 84))}%` }}
                />
              );
            })}
          </div>
        )}

        {/* Selected Window Highlight */}
        <div
          class="pointer-events-none absolute top-0 bottom-0 border-x-2 border-accent bg-accent/12"
          style={{ left: `${leftPct}%`, width: `${Math.max(1, rightPct - leftPct)}%` }}
        />

        {playheadPct !== null && (
          <div
            class="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-action"
            style={{ left: `${playheadPct}%` }}
          />
        )}
      </div>

      {/* Precision Start / End Sliders */}
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label class="flex flex-col gap-1">
          <span class="font-mono text-[10px] font-semibold text-ink-muted uppercase">Trim Start ({fmt(startSec)})</span>
          <input
            type="range"
            min={0}
            max={safeDur}
            step={0.1}
            value={startSec}
            onInput={(e) => {
              const next = Number((e.currentTarget as HTMLInputElement).value);
              onChangeRange(Math.min(next, Math.max(0, endSec - 0.2)), endSec);
            }}
            class="w-full accent-accent"
          />
        </label>
        <label class="flex flex-col gap-1">
          <span class="font-mono text-[10px] font-semibold text-ink-muted uppercase">Trim End ({fmt(endSec)})</span>
          <input
            type="range"
            min={0}
            max={safeDur}
            step={0.1}
            value={endSec}
            onInput={(e) => {
              const next = Number((e.currentTarget as HTMLInputElement).value);
              onChangeRange(startSec, Math.max(next, Math.min(safeDur, startSec + 0.2)));
            }}
            class="w-full accent-accent"
          />
        </label>
      </div>
    </div>
  );
}
