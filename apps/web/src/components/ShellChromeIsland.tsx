import { useEffect, useState } from 'preact/hooks';
import { CommandPalette, PrivacyAuditDrawer } from '@allmytools/ui-primitives';
import { purgeExpiredHandoffs } from '@allmytools/storage-opfs';

export interface ShellChromeIslandProps {
  localePrefix?: string;
}

export default function ShellChromeIsland({ localePrefix = '' }: ShellChromeIslandProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');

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

  useEffect(() => {
    // Register offline-first Service Worker quietly
    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // Purge expired transient OPFS handoff slots (>15 min)
    purgeExpiredHandoffs().catch(() => {});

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

    const onLang = (e: Event) => {
      const sel = e.target as HTMLSelectElement | null;
      if (sel && sel.getAttribute('data-amt-lang') !== null && sel.value) {
        window.location.href = sel.value;
      }
    };

    window.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    document.addEventListener('change', onLang);

    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
      document.removeEventListener('change', onLang);
    };
  }, []);

  return (
    <>
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onOpenPrivacyAudit={() => setAuditOpen(true)}
        onToggleTheme={toggleTheme}
        localePrefix={localePrefix}
        initialQuery={paletteQuery}
      />
      <PrivacyAuditDrawer open={auditOpen} onClose={() => setAuditOpen(false)} />
    </>
  );
}
