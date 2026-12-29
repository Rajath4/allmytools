export default (load: () => Promise<() => Promise<void>>) => {
  let done = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const events: Array<keyof WindowEventMap> = [
    'pointerdown',
    'keydown',
    'dragenter',
    'drop',
    'paste',
    'click',
    'focusin',
  ];

  const cleanup = () => {
    for (const ev of events) {
      window.removeEventListener(ev, trigger, { capture: true });
    }
    if (timer) clearTimeout(timer);
  };

  const trigger = async () => {
    if (done) return;
    done = true;
    cleanup();
    const hydrate = await load();
    await hydrate();
  };

  for (const ev of events) {
    window.addEventListener(ev, trigger, { capture: true, passive: true, once: true });
  }

  const early = (window as unknown as { __AMT_EARLY__?: { files?: unknown[]; cmdK?: boolean; audit?: boolean } }).__AMT_EARLY__;
  const hasHandoff =
    location.search.includes('handoff=') ||
    new URLSearchParams(location.search).has('q') ||
    Boolean(early && (early.files?.length || early.cmdK || early.audit));

  if (hasHandoff) {
    queueMicrotask(trigger);
  } else if ('requestIdleCallback' in window) {
    window.requestIdleCallback(() => trigger(), { timeout: 2200 });
  } else {
    timer = setTimeout(trigger, 1400);
  }
};
