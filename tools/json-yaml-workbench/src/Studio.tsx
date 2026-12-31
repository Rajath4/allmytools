import { useMemo, useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import {
  AlertBanner,
  CodeWorkbench,
  ExportNotice,
  StudioHeader,
} from '@allmytools/ui-primitives';
import {
  evaluateJsonPath,
  generateTypeScriptAndZod,
  jsonToCsv,
  jsonToToml,
  jsonToXml,
  jsonToYaml,
  parseSimpleYaml,
  repairJsonString,
  sortJsonDeep,
} from './engine';

export interface JsonYamlWorkbenchProps {
  initialConfig?: Record<string, unknown>;
}

type OutputFormat = 'json' | 'minified' | 'yaml' | 'toml' | 'csv' | 'xml' | 'typescript' | 'zod';

const SAMPLE_JSON = `{
  "service": "allmytools.app",
  "version": "2.0.0",
  "localOnly": true,
  "limits": {
    "uploads": 0,
    "watermarks": false,
    "batchMax": 100
  },
  "studios": [
    { "id": "compress-image", "engine": "lanczos3+png8", "latencyMs": 42 },
    { "id": "json-formatter", "engine": "pure-ts", "latencyMs": 2 },
    { "id": "jwt-decoder", "engine": "web-crypto", "latencyMs": 1 }
  ]
}`;

export default function JsonYamlWorkbenchStudio({ initialConfig }: JsonYamlWorkbenchProps) {
  const [input, setInput] = useState<string>(SAMPLE_JSON);
  const [inputFormat, setInputFormat] = useState<'auto' | 'json' | 'yaml'>('auto');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>(
    (initialConfig?.outputFormat as OutputFormat) || 'json'
  );
  const [indent, setIndent] = useState<2 | 4>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [jsonPath, setJsonPath] = useState('');
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const parsed = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) return { ok: true as const, data: null, detected: 'empty', repaired: false };

    const tryJson = (raw: string) => {
      try {
        return { ok: true as const, data: JSON.parse(raw), repaired: false };
      } catch {
        try {
          const fixed = repairJsonString(raw);
          return { ok: true as const, data: JSON.parse(fixed), repaired: true };
        } catch (err) {
          return { ok: false as const, error: err instanceof Error ? err.message : 'Invalid JSON syntax.' };
        }
      }
    };

    if (inputFormat === 'json' || (inputFormat === 'auto' && (trimmed.startsWith('{') || trimmed.startsWith('[')))) {
      const r = tryJson(trimmed);
      if (r.ok) return { ...r, detected: r.repaired ? 'JSON (Auto-Repaired)' : 'JSON' };
      if (inputFormat === 'json') return { ok: false as const, error: r.error };
    }

    try {
      const y = parseSimpleYaml(trimmed);
      return { ok: true as const, data: y, detected: 'YAML', repaired: false };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Unable to parse input.' };
    }
  }, [input, inputFormat]);

  const outputResult = useMemo(() => {
    if (!parsed.ok) return { text: '', error: parsed.error };
    if (parsed.data === null && !input.trim()) return { text: '', error: null };

    let working = sortKeys ? sortJsonDeep(parsed.data) : parsed.data;
    if (jsonPath.trim()) {
      try {
        working = evaluateJsonPath(working, jsonPath);
      } catch (err) {
        return { text: '', error: err instanceof Error ? err.message : 'Invalid JSONPath query.' };
      }
    }

    switch (outputFormat) {
      case 'json':
        return { text: JSON.stringify(working, null, indent), error: null };
      case 'minified':
        return { text: JSON.stringify(working), error: null };
      case 'yaml':
        return { text: jsonToYaml(working), error: null };
      case 'toml':
        return { text: jsonToToml(working), error: null };
      case 'csv':
        return { text: jsonToCsv(working), error: null };
      case 'xml':
        return { text: `<?xml version="1.0" encoding="UTF-8"?>\n${jsonToXml(working, 'root')}`, error: null };
      case 'typescript':
        return { text: generateTypeScriptAndZod(working, 'Payload').ts, error: null };
      case 'zod':
        return { text: generateTypeScriptAndZod(working, 'Payload').zod, error: null };
    }
  }, [parsed, sortKeys, jsonPath, outputFormat, indent, input]);

  const outExt =
    outputFormat === 'yaml'
      ? 'yaml'
      : outputFormat === 'toml'
        ? 'toml'
        : outputFormat === 'csv'
          ? 'csv'
          : outputFormat === 'xml'
            ? 'xml'
            : outputFormat === 'typescript' || outputFormat === 'zod'
              ? 'ts'
              : 'json';

  const handleFileLoad = async (f: File) => {
    const txt = await f.text();
    setInput(txt);
    setExportNotice(null);
  };

  const inputBytes = new TextEncoder().encode(input).byteLength;
  const outputBytes = new TextEncoder().encode(outputResult.text).byteLength;

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={`${parsed.ok ? parsed.detected : 'Syntax Error'} · In ${formatBytes(inputBytes)} → Out ${formatBytes(outputBytes)}`}
        telemetryTone={parsed.ok ? 'ready' : 'warn'}
        telemetryLabel={parsed.ok ? (parsed.repaired ? 'Auto-Repaired · Local' : 'Valid · 0 B Uploaded') : 'Syntax Error'}
        onReset={() => {
          setInput('');
          setJsonPath('');
          setExportNotice(null);
        }}
      />

      {outputResult.error && <AlertBanner tone="error">{outputResult.error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {/* Compact Control Strip */}
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3.5 text-xs">
        <div class="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['json', 'Pretty JSON'],
              ['minified', 'Minify'],
              ['yaml', 'YAML'],
              ['toml', 'TOML'],
              ['csv', 'CSV'],
              ['xml', 'XML'],
              ['typescript', 'TypeScript'],
              ['zod', 'Zod Schema'],
            ] as Array<[OutputFormat, string]>
          ).map(([fmt, label]) => (
            <button
              key={fmt}
              type="button"
              data-testid={`json-mode-${fmt}`}
              onClick={() => setOutputFormat(fmt)}
              class={`min-h-8 cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                outputFormat === fmt
                  ? 'border-accent bg-accent-soft text-accent-text'
                  : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={jsonPath}
            onInput={(e) => setJsonPath((e.currentTarget as HTMLInputElement).value)}
            placeholder="JSONPath filter (e.g. $.studios[*].id)"
            aria-label="JSONPath filter"
            class="h-8 w-56 rounded-md border border-line-strong bg-surface px-2.5 font-mono text-[11px] text-ink outline-none focus:border-accent"
          />
          <label class="flex cursor-pointer items-center gap-1.5 text-[11px] text-ink-2">
            <input type="checkbox" checked={sortKeys} onChange={(e) => setSortKeys((e.currentTarget as HTMLInputElement).checked)} class="h-3.5 w-3.5 accent-accent" />
            Sort Keys
          </label>
          <select
            value={indent}
            onChange={(e) => setIndent(Number((e.currentTarget as HTMLSelectElement).value) as 2 | 4)}
            aria-label="Indent spaces"
            class="h-8 rounded-md border border-line bg-surface px-2 font-mono text-[11px] text-ink-2"
          >
            <option value={2}>2 spaces</option>
            <option value={4}>4 spaces</option>
          </select>
          <select
            value={inputFormat}
            onChange={(e) => setInputFormat((e.currentTarget as HTMLSelectElement).value as 'auto' | 'json' | 'yaml')}
            aria-label="Input format"
            class="h-8 rounded-md border border-line bg-surface px-2 font-mono text-[11px] text-ink-2"
          >
            <option value="auto">Input: Auto</option>
            <option value="json">Input: JSON</option>
            <option value="yaml">Input: YAML</option>
          </select>
          <label class="inline-flex h-8 cursor-pointer items-center rounded-md border border-line-strong bg-surface-subtle px-2.5 text-[11px] font-medium text-ink hover:border-accent">
            Open File
            <input
              type="file"
              accept=".json,.yaml,.yml,.txt"
              class="sr-only"
              onChange={(e) => {
                const f = (e.currentTarget as HTMLInputElement).files?.[0];
                if (f) void handleFileLoad(f);
                (e.currentTarget as HTMLInputElement).value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => setInput(SAMPLE_JSON)}
            class="h-8 cursor-pointer rounded-md border border-line bg-surface px-2.5 text-[11px] font-medium text-ink-2 hover:text-ink"
          >
            Load Sample
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodeWorkbench
          label="Input (JSON / JSON5 / YAML)"
          value={input}
          onChange={setInput}
          placeholder="Paste JSON or YAML here — 0 bytes ever leave your browser…"
          minHeightClass="min-h-[380px]"
          onFileDropText={(text) => {
            setInput(text);
            setExportNotice(null);
          }}
        />
        <CodeWorkbench
          label={`Output (${outputFormat.toUpperCase()})`}
          value={outputResult.text}
          readOnly
          statusText={parsed.ok ? 'Ready' : 'Parse Error'}
          downloadName={`formatted-output.${outExt}`}
          minHeightClass="min-h-[380px]"
        />
      </div>
    </div>
  );
}
