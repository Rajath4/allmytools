import type { JSX } from 'preact';

/**
 * Single swappable Brand Mark for Preact islands.
 * When finalizing the production app icon, update this SVG alongside:
 *   1. apps/web/public/icons/icon.svg
 *   2. apps/web/src/layouts/ShellLayout.astro (inline static shell mark)
 */
export function BrandMark({ size = 22 }: { size?: number }): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect width="28" height="28" rx="6" class="fill-action" />
      <path
        d="M7.5 19.5V8.5h13v5"
        class="stroke-action-ink"
        stroke-width="2"
        stroke-linecap="square"
        stroke-linejoin="miter"
      />
      <path
        d="M7.5 14h8"
        class="stroke-action-ink"
        stroke-width="2"
        stroke-linecap="square"
      />
      <circle cx="19.5" cy="19.5" r="2.75" class="fill-accent" />
    </svg>
  );
}
