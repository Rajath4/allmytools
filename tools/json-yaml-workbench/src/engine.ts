/**
 * Zero-dependency pure-TypeScript JSON, YAML, TOML, CSV, XML, JSONPath & TypeScript/Zod generator.
 */

export function repairJsonString(input: string): string {
  let s = input.trim();
  // Strip single-line // comments outside quotes and /* */ block comments
  s = s.replace(/\/\*[\s\S]*?\*\//g, '');
  s = s.replace(/(^|[^:\\])\/\/[^\n\r]*/g, '$1');
  // Convert single-quoted keys/values into double-quoted JSON strings safely
  s = s.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_, inner: string) => `"${inner.replace(/"/g, '\\"')}"`);
  // Quote unquoted object keys: { foo: 1 } -> { "foo": 1 }
  s = s.replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$-]*)(\s*:)/g, '$1"$2"$3');
  // Strip trailing commas before } or ]
  s = s.replace(/,\s*([}\]])/g, '$1');
  return s;
}

export function sortJsonDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJsonDeep);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort()) {
      out[k] = sortJsonDeep((value as Record<string, unknown>)[k]);
    }
    return out;
  }
  return value;
}

function yamlScalar(v: unknown): string {
  if (v === null) return 'null';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  const s = String(v);
  if (s === '' || /^[\s]|[\s]$|[:#\[\]{},&*!?|>'"%@`]|^(true|false|null|yes|no|\d+(\.\d+)?)$/i.test(s) || s.includes('\n')) {
    return JSON.stringify(s);
  }
  return s;
}

export function jsonToYaml(value: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (value === null || typeof value !== 'object') return yamlScalar(value);
  if (Array.isArray(value)) {
    if (!value.length) return '[]';
    return value
      .map((item) => {
        if (item !== null && typeof item === 'object') {
          const nested = jsonToYaml(item, indent + 1);
          const lines = nested.split('\n');
          return `${pad}- ${lines[0].trimStart()}${lines.length > 1 ? '\n' + lines.slice(1).join('\n') : ''}`;
        }
        return `${pad}- ${yamlScalar(item)}`;
      })
      .join('\n');
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (!entries.length) return '{}';
  return entries
    .map(([k, v]) => {
      const safeKey = /^[A-Za-z0-9_.-]+$/.test(k) ? k : JSON.stringify(k);
      if (v !== null && typeof v === 'object') {
        if ((Array.isArray(v) && v.length === 0) || (!Array.isArray(v) && Object.keys(v).length === 0)) {
          return `${pad}${safeKey}: ${Array.isArray(v) ? '[]' : '{}'}`;
        }
        return `${pad}${safeKey}:\n${jsonToYaml(v, indent + 1)}`;
      }
      return `${pad}${safeKey}: ${yamlScalar(v)}`;
    })
    .join('\n');
}

function parseScalar(raw: string): unknown {
  const t = raw.trim();
  if (t === '' || t === 'null' || t === '~') return null;
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (/^-?\d+(?:\.\d+)?$/.test(t)) return Number(t);
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    try {
      return t.startsWith('"') ? JSON.parse(t) : t.slice(1, -1);
    } catch {
      return t.slice(1, -1);
    }
  }
  if ((t.startsWith('[') && t.endsWith(']')) || (t.startsWith('{') && t.endsWith('}'))) {
    try {
      return JSON.parse(repairJsonString(t));
    } catch {
      return t;
    }
  }
  return t;
}

/** Clean indentation-driven YAML subset parser covering objects, nested maps, lists, comments, and scalars. */
export function parseSimpleYaml(text: string): unknown {
  const rawLines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l.trim() !== '' && !l.trim().startsWith('#') && l.trim() !== '---');

  if (!rawLines.length) return {};

  const parseBlock = (startIdx: number, baseIndent: number): { value: unknown; nextIdx: number } => {
    const firstTrim = rawLines[startIdx].trim();
    const isList = firstTrim.startsWith('- ') || firstTrim === '-';

    if (isList) {
      const arr: unknown[] = [];
      let i = startIdx;
      while (i < rawLines.length) {
        const line = rawLines[i];
        const indent = line.search(/\S/);
        if (indent < baseIndent) break;
        const trimmed = line.trim();
        if (indent !== baseIndent || !(trimmed.startsWith('- ') || trimmed === '-')) break;
        const rest = trimmed.slice(1).trim();
        if (!rest) {
          i++;
          if (i < rawLines.length && rawLines[i].search(/\S/) > baseIndent) {
            const nested = parseBlock(i, rawLines[i].search(/\S/));
            arr.push(nested.value);
            i = nested.nextIdx;
          } else {
            arr.push(null);
          }
        } else {
          const colonIdx = rest.indexOf(':');
          if (colonIdx > 0 && !rest.startsWith('"') && !rest.startsWith("'") && !rest.startsWith('{')) {
            const obj: Record<string, unknown> = {};
            const k = rest.slice(0, colonIdx).trim();
            const vStr = rest.slice(colonIdx + 1).trim();
            obj[k] = vStr ? parseScalar(vStr) : null;
            i++;
            while (i < rawLines.length && rawLines[i].search(/\S/) > baseIndent) {
              const subLine = rawLines[i].trim();
              const subCol = subLine.indexOf(':');
              if (subCol > 0) {
                const sk = subLine.slice(0, subCol).trim();
                const sv = subLine.slice(subCol + 1).trim();
                if (!sv && i + 1 < rawLines.length && rawLines[i + 1].search(/\S/) > rawLines[i].search(/\S/)) {
                  const child = parseBlock(i + 1, rawLines[i + 1].search(/\S/));
                  obj[sk] = child.value;
                  i = child.nextIdx;
                  continue;
                }
                obj[sk] = parseScalar(sv);
              }
              i++;
            }
            arr.push(obj);
          } else {
            arr.push(parseScalar(rest));
            i++;
          }
        }
      }
      return { value: arr, nextIdx: i };
    }

    const obj: Record<string, unknown> = {};
    let i = startIdx;
    while (i < rawLines.length) {
      const line = rawLines[i];
      const indent = line.search(/\S/);
      if (indent < baseIndent) break;
      if (indent > baseIndent) {
        i++;
        continue;
      }
      const trimmed = line.trim();
      const colonIdx = trimmed.indexOf(':');
      if (colonIdx <= 0) {
        i++;
        continue;
      }
      const key = trimmed.slice(0, colonIdx).trim().replace(/^["']|["']$/g, '');
      const valStr = trimmed.slice(colonIdx + 1).trim();
      if (!valStr) {
        i++;
        if (i < rawLines.length && rawLines[i].search(/\S/) > baseIndent) {
          const child = parseBlock(i, rawLines[i].search(/\S/));
          obj[key] = child.value;
          i = child.nextIdx;
        } else {
          obj[key] = null;
        }
      } else {
        obj[key] = parseScalar(valStr);
        i++;
      }
    }
    return { value: obj, nextIdx: i };
  };

  return parseBlock(0, rawLines[0].search(/\S/)).value;
}

export function jsonToToml(value: unknown, prefix = ''): string {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return `value = ${JSON.stringify(value)}`;
  }
  const scalars: string[] = [];
  const sections: string[] = [];
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    const safeKey = /^[A-Za-z0-9_-]+$/.test(k) ? k : JSON.stringify(k);
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      const path = prefix ? `${prefix}.${safeKey}` : safeKey;
      sections.push(`[${path}]\n${jsonToToml(v, path)}`);
    } else if (Array.isArray(v) && v.every((x) => x !== null && typeof x === 'object' && !Array.isArray(x)) && v.length > 0) {
      const path = prefix ? `${prefix}.${safeKey}` : safeKey;
      for (const item of v) {
        sections.push(`[[${path}]]\n${jsonToToml(item, path)}`);
      }
    } else {
      scalars.push(`${safeKey} = ${JSON.stringify(v ?? '')}`);
    }
  }
  return [...scalars, ...sections].filter(Boolean).join('\n\n');
}

export function jsonToCsv(value: unknown): string {
  const rows = Array.isArray(value) ? value : [value];
  const flatRows = rows.map((row) =>
    row && typeof row === 'object' && !Array.isArray(row) ? (row as Record<string, unknown>) : { value: row }
  );
  const cols = [...new Set(flatRows.flatMap((r) => Object.keys(r)))];
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.map(esc).join(','), ...flatRows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
}

export function jsonToXml(value: unknown, rootName = 'root', indent = 0): string {
  const pad = '  '.repeat(indent);
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const tag = /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(rootName) ? rootName : 'item';

  if (value === null || value === undefined) return `${pad}<${tag} />`;
  if (typeof value !== 'object') return `${pad}<${tag}>${esc(String(value))}</${tag}>`;
  if (Array.isArray(value)) {
    const inner = value.map((item) => jsonToXml(item, 'item', indent + 1)).join('\n');
    return `${pad}<${tag}>\n${inner}\n${pad}</${tag}>`;
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (!entries.length) return `${pad}<${tag} />`;
  const inner = entries.map(([k, v]) => jsonToXml(v, k, indent + 1)).join('\n');
  return `${pad}<${tag}>\n${inner}\n${pad}</${tag}>`;
}

/** Lightweight JSONPath query engine supporting `$`, `.prop`, `[idx]`, and `[*]` wildcards. */
export function evaluateJsonPath(data: unknown, expr: string): unknown {
  const clean = expr.trim().replace(/^\$\.?/, '');
  if (!clean) return data;
  const tokens: Array<string | number | '*'> = [];
  const re = /([A-Za-z0-9_$-]+)|\[(\*|\d+|'[^']+'|"[^"]+")\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean)) !== null) {
    if (m[1]) tokens.push(m[1]);
    else if (m[2] === '*') tokens.push('*');
    else if (/^\d+$/.test(m[2])) tokens.push(Number(m[2]));
    else tokens.push(m[2].slice(1, -1));
  }

  let current: unknown[] = [data];
  for (const tok of tokens) {
    const next: unknown[] = [];
    for (const node of current) {
      if (node === null || node === undefined) continue;
      if (tok === '*') {
        if (Array.isArray(node)) next.push(...node);
        else if (typeof node === 'object') next.push(...Object.values(node as Record<string, unknown>));
      } else if (typeof tok === 'number') {
        if (Array.isArray(node) && tok < node.length) next.push(node[tok]);
      } else if (typeof node === 'object' && tok in (node as Record<string, unknown>)) {
        next.push((node as Record<string, unknown>)[tok]);
      }
    }
    current = next;
  }
  return current.length === 1 && !tokens.includes('*') ? current[0] : current;
}

/** Infers clean TypeScript interfaces and Zod schemas directly from live JSON data. */
export function generateTypeScriptAndZod(value: unknown, rootName = 'RootPayload'): { ts: string; zod: string } {
  const tsType = (v: unknown, depth = 0): string => {
    if (v === null) return 'null';
    if (typeof v === 'string') return 'string';
    if (typeof v === 'number') return 'number';
    if (typeof v === 'boolean') return 'boolean';
    if (Array.isArray(v)) {
      if (!v.length) return 'unknown[]';
      const elemTypes = [...new Set(v.slice(0, 20).map((x) => tsType(x, depth + 1)))];
      return elemTypes.length === 1 ? `${elemTypes[0]}[]` : `Array<${elemTypes.join(' | ')}>`;
    }
    if (typeof v === 'object') {
      const entries = Object.entries(v as Record<string, unknown>);
      if (!entries.length) return 'Record<string, unknown>';
      const pad = '  '.repeat(depth + 1);
      const endPad = '  '.repeat(depth);
      const props = entries.map(([k, val]) => {
        const key = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
        return `${pad}${key}: ${tsType(val, depth + 1)};`;
      });
      return `{\n${props.join('\n')}\n${endPad}}`;
    }
    return 'unknown';
  };

  const zodType = (v: unknown, depth = 0): string => {
    if (v === null) return 'z.null()';
    if (typeof v === 'string') return 'z.string()';
    if (typeof v === 'number') return Number.isInteger(v) ? 'z.number().int()' : 'z.number()';
    if (typeof v === 'boolean') return 'z.boolean()';
    if (Array.isArray(v)) {
      if (!v.length) return 'z.array(z.unknown())';
      return `z.array(${zodType(v[0], depth + 1)})`;
    }
    if (typeof v === 'object') {
      const entries = Object.entries(v as Record<string, unknown>);
      if (!entries.length) return 'z.record(z.string(), z.unknown())';
      const pad = '  '.repeat(depth + 1);
      const endPad = '  '.repeat(depth);
      const props = entries.map(([k, val]) => {
        const key = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
        return `${pad}${key}: ${zodType(val, depth + 1)},`;
      });
      return `z.object({\n${props.join('\n')}\n${endPad}})`;
    }
    return 'z.unknown()';
  };

  const tsBody = tsType(value, 0);
  const ts = tsBody.startsWith('{') ? `export interface ${rootName} ${tsBody}\n` : `export type ${rootName} = ${tsBody};\n`;
  const zod = `import { z } from 'zod';\n\nexport const ${rootName}Schema = ${zodType(value, 0)};\n\nexport type ${rootName} = z.infer<typeof ${rootName}Schema>;\n`;
  return { ts, zod };
}
