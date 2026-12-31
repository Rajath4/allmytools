import { useMemo, useState } from 'preact/hooks';
import { AlertBanner, StudioHeader } from '@allmytools/ui-primitives';
import { evaluateRegex, explainAndScheduleCron } from './engine';

export interface RegexWorkbenchProps {
  initialConfig?: Record<string, unknown>;
}

const REGEX_PRESETS = [
  { label: 'Emails', pattern: '(?<user>[a-zA-Z0-9._%+-]+)@(?<domain>[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})', flags: 'g' },
  { label: 'ISO Dates', pattern: '(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})', flags: 'g' },
  { label: 'SemVer', pattern: 'v?(?<major>\\d+)\\.(?<minor>\\d+)\\.(?<patch>\\d+)', flags: 'g' },
  { label: 'IPv4', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', flags: 'g' },
];

const CRON_PRESETS = [
  { label: 'Every 5 min', expr: '*/5 * * * *' },
  { label: 'Hourly', expr: '0 * * * *' },
  { label: 'Daily 09:00', expr: '0 9 * * *' },
  { label: 'Weekdays 08:30', expr: '30 8 * * 1-5' },
  { label: '1st of Month', expr: '0 0 1 * *' },
];

const SAMPLE_TEXT = `Release v2.4.1 deployed on 2026-04-18 by ops@allmytools.app
Staging server 10.24.0.18 synced with backup@internal.example
Next audit scheduled for 2026-05-01 (v2.5.0).`;

export default function RegexWorkbenchStudio({ initialConfig }: RegexWorkbenchProps) {
  const [tab, setTab] = useState<'regex' | 'cron'>(initialConfig?.tab === 'cron' ? 'cron' : 'regex');
  const [pattern, setPattern] = useState(REGEX_PRESETS[0].pattern);
  const [flags, setFlags] = useState('g');
  const [testText, setTestText] = useState(SAMPLE_TEXT);
  const [replaceWith, setReplaceWith] = useState('$<user>@[redacted]');
  const [cronExpr, setCronExpr] = useState('30 8 * * 1-5');

  const regexRes = useMemo(() => {
    try {
      return { ok: true as const, ...evaluateRegex(pattern, flags, testText, replaceWith) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Invalid regular expression.' };
    }
  }, [pattern, flags, testText, replaceWith]);

  const cronRes = useMemo(() => {
    try {
      return { ok: true as const, ...explainAndScheduleCron(cronExpr, 10) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Invalid cron expression.' };
    }
  }, [cronExpr]);

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.replace(f, '') : prev + f));
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          tab === 'regex'
            ? regexRes.ok
              ? `${regexRes.matches.length} match${regexRes.matches.length === 1 ? '' : 'es'} · ${regexRes.durationMs}ms · 250ms ReDoS guard`
              : 'Pattern syntax error'
            : cronRes.ok
              ? cronRes.summary
              : 'Invalid cron expression'
        }
        telemetryTone={(tab === 'regex' ? regexRes.ok : cronRes.ok) ? 'ready' : 'warn'}
        telemetryLabel={tab === 'regex' ? 'Local Regex Engine' : 'Local Cron Parser'}
      />

      <div class="flex flex-wrap gap-1.5 rounded-xl border border-line bg-surface p-2 text-xs">
        <button
          type="button"
          data-testid="tab-regex"
          onClick={() => setTab('regex')}
          class={`min-h-9 cursor-pointer rounded-lg px-3.5 py-1.5 font-semibold ${
            tab === 'regex' ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
          }`}
        >
          Regex Tester &amp; Replace
        </button>
        <button
          type="button"
          data-testid="tab-cron"
          onClick={() => setTab('cron')}
          class={`min-h-9 cursor-pointer rounded-lg px-3.5 py-1.5 font-semibold ${
            tab === 'cron' ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
          }`}
        >
          Cron Schedule Explainer
        </button>
      </div>

      {tab === 'regex' ? (
        <div class="space-y-4">
          <div class="rounded-xl border border-line bg-surface p-4 text-xs">
            <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span class="font-mono text-[11px] font-semibold text-ink uppercase">Regular Expression</span>
              <div class="flex flex-wrap gap-1.5">
                {REGEX_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setPattern(p.pattern);
                      setFlags(p.flags);
                    }}
                    class="min-h-7 cursor-pointer rounded border border-line bg-surface-subtle px-2 font-mono text-[10px] text-ink-2 hover:border-accent hover:text-accent-text"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="flex flex-1 items-center rounded-lg border border-line-strong bg-surface-subtle px-3 font-mono text-xs">
                <span class="text-ink-muted">/</span>
                <input
                  data-testid="regex-pattern-input"
                  type="text"
                  value={pattern}
                  onInput={(e) => setPattern((e.currentTarget as HTMLInputElement).value)}
                  class="h-10 w-full bg-transparent px-1.5 text-ink outline-none"
                />
                <span class="text-ink-muted">/{flags}</span>
              </div>
              <div class="flex gap-1">
                {['g', 'i', 'm', 's', 'u'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => toggleFlag(f)}
                    class={`h-10 w-9 cursor-pointer rounded-lg border font-mono text-xs font-bold ${
                      flags.includes(f) ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {!regexRes.ok && <AlertBanner tone="error">{regexRes.error}</AlertBanner>}

          <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div class="overflow-hidden rounded-xl border border-line bg-surface">
              <div class="border-b border-line bg-surface-subtle px-4 py-2 font-mono text-[11px] font-semibold text-ink uppercase">
                Test Input
              </div>
              <textarea
                value={testText}
                onInput={(e) => setTestText((e.currentTarget as HTMLTextAreaElement).value)}
                rows={7}
                class="w-full resize-y bg-surface p-4 font-mono text-xs leading-relaxed text-ink outline-none"
              />
            </div>

            <div class="overflow-hidden rounded-xl border border-line bg-surface">
              <div class="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-2">
                <span class="font-mono text-[11px] font-semibold text-ink uppercase">Live Replace Preview</span>
                <input
                  type="text"
                  value={replaceWith}
                  onInput={(e) => setReplaceWith((e.currentTarget as HTMLInputElement).value)}
                  placeholder="Replacement ($1, $<name>)"
                  class="h-7 w-44 rounded border border-line-strong bg-surface px-2 font-mono text-[11px] text-ink outline-none"
                />
              </div>
              <pre data-testid="regex-replace-output" class="min-h-[150px] overflow-auto p-4 font-mono text-xs leading-relaxed text-ink-2">
                {regexRes.ok ? regexRes.replaced : ''}
              </pre>
            </div>
          </div>

          {regexRes.ok && (
            <div data-testid="regex-match-table" class="overflow-hidden rounded-xl border border-line bg-surface text-xs">
              <div class="border-b border-line bg-surface-subtle px-4 py-2 font-mono text-[11px] font-semibold text-ink uppercase">
                Matches &amp; Capture Groups ({regexRes.matches.length})
              </div>
              {regexRes.matches.length === 0 ? (
                <p class="p-4 text-ink-muted">No matches found for this pattern.</p>
              ) : (
                <div class="max-h-64 overflow-auto">
                  <table class="w-full text-left font-mono text-xs">
                    <thead class="border-b border-line bg-surface-subtle text-[10px] text-ink-muted uppercase">
                      <tr>
                        <th class="px-4 py-2">#</th>
                        <th class="px-4 py-2">Range</th>
                        <th class="px-4 py-2">Full Match</th>
                        <th class="px-4 py-2">Groups</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-line">
                      {regexRes.matches.map((m, idx) => (
                        <tr key={idx}>
                          <td class="px-4 py-2 text-ink-muted">{idx + 1}</td>
                          <td class="px-4 py-2 text-ink-muted tabular-nums">{m.index}..{m.end}</td>
                          <td class="px-4 py-2 font-semibold text-accent-text">{m.value}</td>
                          <td class="px-4 py-2 text-ink-2">
                            {Object.keys(m.namedGroups).length
                              ? Object.entries(m.namedGroups).map(([k, v]) => `${k}="${v}"`).join(' · ')
                              : m.groups.length
                                ? m.groups.map((g, gi) => `$${gi + 1}="${g}"`).join(' · ')
                                : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div class="space-y-4">
          <div class="rounded-xl border border-line bg-surface p-5 text-xs">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span class="font-mono text-[11px] font-semibold text-ink uppercase">5-Field Cron Expression (min hour dom month dow)</span>
              <div class="flex flex-wrap gap-1.5">
                {CRON_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setCronExpr(p.expr)}
                    class="min-h-7 cursor-pointer rounded border border-line bg-surface-subtle px-2 font-mono text-[10px] text-ink-2 hover:border-accent hover:text-accent-text"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <input
              data-testid="cron-input"
              type="text"
              value={cronExpr}
              onInput={(e) => setCronExpr((e.currentTarget as HTMLInputElement).value)}
              class="h-12 w-full rounded-lg border border-line-strong bg-surface-subtle px-4 font-mono text-lg font-bold tracking-wider text-ink outline-none focus:border-accent"
            />
            {cronRes.ok ? (
              <div class="mt-4 space-y-3">
                <p data-testid="cron-summary" class="rounded-lg border border-verified/25 bg-verified-soft px-4 py-3 text-sm font-semibold text-verified-text">
                  {cronRes.summary}
                </p>
                <div>
                  <p class="mb-2 font-mono text-[10px] font-semibold text-ink-muted uppercase">Next 10 Scheduled Executions (UTC)</p>
                  <div class="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {cronRes.nextRunsUtc.map((ts, i) => (
                      <div key={ts} class="rounded-md border border-line bg-surface-subtle px-3 py-1.5 font-mono text-xs text-ink tabular-nums">
                        <span class="mr-2 text-ink-muted">{String(i + 1).padStart(2, '0')}.</span>
                        {ts}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div class="mt-3">
                <AlertBanner tone="error">{cronRes.error}</AlertBanner>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
