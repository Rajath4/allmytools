import { useMemo, useState } from 'preact/hooks';
import {
  AlertBanner,
  ExportNotice,
  StudioHeader,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import {
  exportDataset,
  parseStructuredData,
  profileDataset,
  runLocalSqlQuery,
} from './engine';

export interface DataExplorerStudioProps {
  initialConfig?: Record<string, unknown>;
}

const SAMPLE_CSV = `region,product,quarter,units,revenue_usd,margin_pct
North America,Image Studio Pro,2026-Q1,4820,144600,82.4
Europe,PDF Suite Local,2026-Q1,6150,184500,86.1
Asia Pacific,Dev Workbench,2026-Q1,3940,118200,84.0
North America,PDF Suite Local,2026-Q2,7210,216300,87.2
Europe,Image Studio Pro,2026-Q2,5330,159900,83.5
Asia Pacific,PDF Suite Local,2026-Q2,6880,206400,85.9
Latin America,Image Studio Pro,2026-Q2,2410,72300,79.8`;

export default function DataExplorerStudio({ initialConfig }: DataExplorerStudioProps) {
  const [rawText, setRawText] = useState(SAMPLE_CSV);
  const [fileName, setFileName] = useState('sample-revenue.csv');
  const [search, setSearch] = useState('');
  const [sqlMode, setSqlMode] = useState(false);
  const [sqlQuery, setSqlQuery] = useState('SELECT region, product, revenue_usd FROM data WHERE revenue_usd >= 150000 ORDER BY revenue_usd DESC');
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [defaultExport] = useState<'csv' | 'json' | 'ndjson' | 'markdown' | 'sql'>(
    (initialConfig?.exportFormat as 'csv' | 'json') || 'json'
  );
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const baseDataset = useMemo(() => parseStructuredData(rawText), [rawText]);
  const profiles = useMemo(() => profileDataset(baseDataset), [baseDataset]);

  const activeResult = useMemo(() => {
    if (sqlMode && sqlQuery.trim()) {
      try {
        return { ok: true as const, ds: runLocalSqlQuery(baseDataset, sqlQuery) };
      } catch (err) {
        return { ok: false as const, ds: baseDataset, error: err instanceof Error ? err.message : 'SQL syntax error.' };
      }
    }

    let rows = baseDataset.rows;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter((r) => Object.values(r).some((v) => v.toLowerCase().includes(q)));
    }
    if (sortCol) {
      const dir = sortAsc ? 1 : -1;
      rows = [...rows].sort((a, b) => {
        const va = a[sortCol] ?? '';
        const vb = b[sortCol] ?? '';
        const na = Number(va.replace(/[$,%]/g, ''));
        const nb = Number(vb.replace(/[$,%]/g, ''));
        if (!Number.isNaN(na) && !Number.isNaN(nb) && va !== '' && vb !== '') return (na - nb) * dir;
        return va.localeCompare(vb) * dir;
      });
    }
    return { ok: true as const, ds: { ...baseDataset, rows } };
  }, [baseDataset, sqlMode, sqlQuery, search, sortCol, sortAsc]);

  const doExport = (fmt: 'csv' | 'json' | 'ndjson' | 'markdown' | 'sql') => {
    const out = exportDataset(activeResult.ds, fmt);
    const ext = fmt === 'markdown' ? 'md' : fmt;
    const base = fileName.replace(/\.[^.]+$/, '') || 'dataset';
    const name = `${base}-export.${ext}`;
    const blob = new Blob([out], { type: 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={`${fileName} · ${activeResult.ds.rows.length.toLocaleString()} rows × ${activeResult.ds.columns.length} cols · ${baseDataset.sourceFormat.toUpperCase()}`}
        telemetryTone={activeResult.ok ? 'ready' : 'warn'}
        telemetryLabel={sqlMode ? 'Local SQL Engine' : 'Local Profiler · 0 B Uploaded'}
        onReset={() => {
          setRawText(SAMPLE_CSV);
          setFileName('sample-revenue.csv');
          setSearch('');
          setSqlMode(false);
          setSortCol(null);
          setExportNotice(null);
        }}
      />

      {!activeResult.ok && <AlertBanner tone="error">{activeResult.error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {/* Toolbar */}
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3.5 text-xs">
        <div class="flex flex-wrap items-center gap-2">
          <label class="inline-flex min-h-9 cursor-pointer items-center rounded-lg bg-action px-3.5 font-semibold text-action-ink hover:bg-action-hover">
            Open CSV / TSV / JSON
            <input
              type="file"
              accept=".csv,.tsv,.json,.ndjson,.jsonl,.txt"
              class="sr-only"
              onChange={async (e) => {
                const f = (e.currentTarget as HTMLInputElement).files?.[0];
                if (!f) return;
                setFileName(f.name);
                setRawText(await f.text());
                setSortCol(null);
                setExportNotice(null);
                (e.currentTarget as HTMLInputElement).value = '';
              }}
            />
          </label>
          <button
            type="button"
            data-testid="toggle-sql-btn"
            onClick={() => setSqlMode((v) => !v)}
            class={`min-h-9 cursor-pointer rounded-lg border px-3 font-mono font-semibold ${
              sqlMode ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2 hover:text-ink'
            }`}
          >
            {sqlMode ? 'SQL Mode Active' : 'Run Local SQL'}
          </button>
          {!sqlMode && (
            <input
              type="text"
              value={search}
              onInput={(e) => setSearch((e.currentTarget as HTMLInputElement).value)}
              placeholder="Filter rows…"
              class="h-9 w-48 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink outline-none focus:border-accent"
            />
          )}
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          {(['json', 'csv', 'ndjson', 'markdown', 'sql'] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              data-testid={`data-export-${fmt}`}
              onClick={() => doExport(fmt)}
              class={`inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border px-2.5 font-mono text-[11px] font-semibold uppercase ${
                fmt === defaultExport
                  ? 'border-accent bg-accent-soft text-accent-text'
                  : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'
              }`}
            >
              <IconDownload size={11} />
              {fmt === 'markdown' ? 'MD' : fmt}
            </button>
          ))}
        </div>
      </div>

      {sqlMode && (
        <div class="rounded-xl border border-line bg-surface p-3.5 text-xs">
          <label for="local-sql-input" class="mb-1.5 block font-mono text-[10px] font-semibold text-ink-muted uppercase">
            Local SQL Query (Table name: data)
          </label>
          <input
            id="local-sql-input"
            data-testid="data-sql-input"
            type="text"
            value={sqlQuery}
            onInput={(e) => setSqlQuery((e.currentTarget as HTMLInputElement).value)}
            class="h-10 w-full rounded-lg border border-line-strong bg-surface-subtle px-3 font-mono text-xs text-ink outline-none focus:border-accent"
          />
        </div>
      )}

      {/* Column Profiles Strip */}
      <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {profiles.slice(0, 6).map((p) => (
          <div key={p.name} class="rounded-xl border border-line bg-surface p-3 text-xs">
            <div class="flex items-center justify-between gap-1">
              <span class="truncate font-mono text-[11px] font-bold text-ink">{p.name}</span>
              <span class="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[9px] text-ink-muted uppercase">
                {p.inferredType}
              </span>
            </div>
            <p class="mt-1 font-mono text-[10px] text-ink-muted tabular-nums">
              {p.distinctCount} unique · {p.nullCount} empty
            </p>
            {p.avgNum !== undefined && (
              <p class="mt-0.5 font-mono text-[10px] text-accent-text tabular-nums">
                avg {p.avgNum} ({p.minNum}..{p.maxNum})
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Data Grid */}
      <div data-testid="data-explorer-table" class="overflow-hidden rounded-xl border border-line bg-surface">
        <div class="max-h-[460px] overflow-auto">
          <table class="w-full text-left font-mono text-xs">
            <thead class="sticky top-0 border-b border-line bg-surface-subtle text-[11px] text-ink uppercase">
              <tr>
                <th class="w-10 px-3 py-2 text-ink-muted">#</th>
                {activeResult.ds.columns.map((c) => (
                  <th key={c} class="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (sortCol === c) setSortAsc((v) => !v);
                        else {
                          setSortCol(c);
                          setSortAsc(true);
                        }
                      }}
                      class="cursor-pointer font-semibold hover:text-accent-text"
                    >
                      {c} {sortCol === c ? (sortAsc ? '↑' : '↓') : ''}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody class="divide-y divide-line">
              {activeResult.ds.rows.slice(0, 500).map((r, idx) => (
                <tr key={idx} class="hover:bg-surface-subtle/70">
                  <td class="px-3 py-1.5 text-[10px] text-ink-muted tabular-nums">{idx + 1}</td>
                  {activeResult.ds.columns.map((c) => (
                    <td key={c} class="max-w-[260px] truncate px-3 py-1.5 text-ink-2">
                      {r[c]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {activeResult.ds.rows.length > 500 && (
          <p class="border-t border-line bg-surface-subtle px-4 py-2 font-mono text-[11px] text-ink-muted">
            Showing first 500 of {activeResult.ds.rows.length.toLocaleString()} rows (all rows included in exports &amp; SQL).
          </p>
        )}
      </div>
    </div>
  );
}
