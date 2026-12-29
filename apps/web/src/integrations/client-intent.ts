import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

/**
 * Custom `client:intent` hydration directive:
 * Keeps initial landing HTML at 0 KB render-blocking external JS.
 * Hydrates islands strictly on first user intent (dragenter, drop, paste,
 * pointerdown, click, keydown, ?handoff=) or requestIdleCallback fallback.
 */
export default function intentDirective(): AstroIntegration {
  return {
    name: 'amt-client-intent',
    hooks: {
      'astro:config:setup'({ addClientDirective }) {
        addClientDirective({
          name: 'intent',
          entrypoint: fileURLToPath(new URL('./client-intent-runtime.ts', import.meta.url)),
        });
      },
    },
  };
}
