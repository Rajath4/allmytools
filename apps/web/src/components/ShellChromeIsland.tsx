import { useEffect, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';
import type { CommandPaletteProps } from '@allmytools/ui-primitives/CommandPalette';
import type { PrivacyAuditDrawerProps } from '@allmytools/ui-primitives/PrivacyAuditDrawer';

export interface ShellChromeIslandProps {
  localePrefix?: string;
}

export default function ShellChromeIsland({ localePrefix = '' }: ShellChromeIslandProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [PaletteComp, setPaletteComp] = useState<ComponentType<CommandPaletteProps> | null>(null);
  const [AuditComp, setAuditComp] = useState<ComponentType<PrivacyAuditDrawerProps> | null>(null);

  const toggleTheme = () => {
    const html = document.documentElement;
    const nextDark = !html.classList.contains('dark');
    html.classList.toggle('dark', nextDark);
    html.dataset.theme = nextDark ? 'dark' : 'light';
    try {
      localStorage.setItem('amt-theme', nextDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  };

  // Lazy-load CommandPalette chunk strictly on first ⌘K / Search click / ?q=
  useEffect(() => {
    if (!paletteOpen || PaletteComp) return;
    let active = true;
    import('@allmytools/ui-primitives/CommandPalette')
      .then((m) => {
        if (active) setPaletteComp(() => m.CommandPalette);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [paletteOpen, PaletteComp]);

  // Lazy-load PrivacyAuditDrawer chunk strictly on first Privacy Audit click
  useEffect(() => {
    if (!auditOpen || AuditComp) return;
    let active = true;
    import('@allmytools/ui-primitives/PrivacyAuditDrawer')
      .then((m) => {
        if (active) setAuditComp(() => m.PrivacyAuditDrawer);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [auditOpen, AuditComp]);

  useEffect(() => {
    // Register offline-first Service Worker quietly
    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // Purge expired transient OPFS handoff slots (>15 min) only if an amt-handoff directory exists
    const purgeTimer = window.setTimeout(() => {
      if (!navigator.storage?.getDirectory) return;
      navigator.storage
        .getDirectory()
        .then((root) => root.getDirectoryHandle('amt-handoff', { create: false }))
        .then(() => import('@allmytools/storage-opfs'))
        .then((m) => m.purgeExpiredHandoffs())
        .catch(() => {});
    }, 1500);

    // Honor any early intents captured before hydration finished
    const win = window as unknown as { __AMT_EARLY__?: { cmdK?: boolean; audit?: boolean } };
    const searchQuery = new URLSearchParams(window.location.search).get('q')?.trim() || '';
    if (searchQuery) {
      setPaletteQuery(searchQuery);
      setPaletteOpen(true);
    } else if (win.__AMT_EARLY__?.cmdK) {
      win.__AMT_EARLY__.cmdK = false;
      setPaletteOpen(true);
    }
    if (win.__AMT_EARLY__?.audit) {
      win.__AMT_EARLY__.audit = false;
      setAuditOpen(true);
    }

    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };

    const onClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('[data-amt-action]');
      if (!target) return;
      const action = target.getAttribute('data-amt-action');
      if (action === 'cmdk') {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (action === 'audit') {
        e.preventDefault();
        setAuditOpen(true);
      } else if (action === 'theme') {
        e.preventDefault();
        toggleTheme();
      }
    };

    const getNavType = () =>
      (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;

    const syncLangSelect = () => {
      const sel = document.getElementById('amt-lang-select') as HTMLSelectElement | null;
      const cur = sel?.getAttribute('data-amt-current');
      if (sel && cur) sel.value = cur;
    };

    const onLang = (e: Event) => {
      const sel = e.target as HTMLSelectElement | null;
      if (!sel || sel.getAttribute('data-amt-lang') === null || !sel.value) return;
      const early = (window as unknown as { __AMT_EARLY__?: { nav?: boolean } }).__AMT_EARLY__;
      if (early?.nav) return;
      if (early) early.nav = true;
      window.location.assign(sel.value);
    };

    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted || getNavType() === 'back_forward') {
        const early = (window as unknown as { __AMT_EARLY__?: { nav?: boolean } }).__AMT_EARLY__;
        if (early) early.nav = false;
        syncLangSelect();
      }
    };

    // Sync after Back/Forward form restoration, or honor a pre-hydration selection if inline capture did not navigate
    const initSel = document.getElementById('amt-lang-select') as HTMLSelectElement | null;
    if (initSel) {
      const cur = initSel.getAttribute('data-amt-current');
      const early = (window as unknown as { __AMT_EARLY__?: { nav?: boolean } }).__AMT_EARLY__;
      if (getNavType() === 'back_forward') {
        syncLangSelect();
      } else if (cur && initSel.value && initSel.value !== cur && !early?.nav) {
        if (early) early.nav = true;
        window.location.assign(initSel.value);
      }
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('click', onClick);
    document.addEventListener('change', onLang, true);

    return () => {
      window.clearTimeout(purgeTimer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('click', onClick);
      document.removeEventListener('change', onLang, true);
    };
  }, []);

  return (
    <>
      {paletteOpen && PaletteComp && (
        <PaletteComp
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          onOpenPrivacyAudit={() => setAuditOpen(true)}
          onToggleTheme={toggleTheme}
          localePrefix={localePrefix}
          initialQuery={paletteQuery}
        />
      )}
      {auditOpen && AuditComp && (
        <AuditComp open={auditOpen} onClose={() => setAuditOpen(false)} />
      )}
    </>
  );
}
