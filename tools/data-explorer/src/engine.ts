/**
 * Pure-TypeScript RFC-4180 CSV/TSV/JSON/NDJSON Table Engine, Column Profiler,
 * SQL-lite Query Evaluator, and Multi-Format Exporter (CSV, JSON, NDJSON, Markdown, SQL).
 */

export interface TabularDataset {
  columns: string[];
  rows: Array<Record<string, string>>;
  delimiter: string;
  sourceFormat: 'csv' | 'tsv' | 'json' | 'ndjson';
}

export interface ColumnProfile {
  name: string;
  inferredType: 'number' | 'boolean' | 'date' | 'string';
  nonEmpty: number;
  nullCount: number;
  distinctCount: number;
  minNum?: number;
  maxNum?: number;
  avgNum?: number;
}

export function detectDelimiter(sample: string): string {
  const firstLine = sample.split(/\r?\n/, 1)[0] || '';
  const counts: Array<[string, number]> = [
    [',', (firstLine.match(/,/g) || []).length],
    ['\t', (firstLine.match(/\t/g) || []).length],
    [';', (firstLine.match(/;/g) || []).length],
    ['|', (firstLine.match(/\|/g) || []).length],
  ];
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ',';
}

/** RFC-4180 compliant CSV/TSV parser supporting quoted fields, escaped quotes, and multiline cells. */
export function parseDelimitedText(text: string, forcedDelimiter?: string): TabularDataset {
  const clean = text.replace(/^\uFEFF/, '').trim();
  if (!clean) return { columns: [], rows: [], delimiter: ',', sourceFormat: 'csv' };

  const delim = forcedDelimiter || detectDelimiter(clean);
  const grid: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      grid.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      grid.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((v) => v !== '')) grid.push(row);

  if (!grid.length) return { columns: [], rows: [], delimiter: delim, sourceFormat: delim === '\t' ? 'tsv' : 'csv' };

  const rawHeaders = grid[0].map((h, idx) => h.trim() || `col_${idx + 1}`);
  const seen = new Map<string, number>();
  const columns = rawHeaders.map((h) => {
    const count = seen.get(h) || 0;
    seen.set(h, count + 1);
    return count === 0 ? h : `${h}_${count + 1}`;
  });

  const rows: Array<Record<string, string>> = [];
  for (let r = 1; r < grid.length; r++) {
    const cells = grid[r];
    if (cells.length === 1 && cells[0].trim() === '') continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < columns.length; c++) {
      obj[columns[c]] = cells[c] ?? '';
    }
    rows.push(obj);
  }

  return { columns, rows, delimiter: delim, sourceFormat: delim === '\t' ? 'tsv' : 'csv' };
}

export function parseStructuredData(text: string): TabularDataset {
  const trimmed = text.trim();
  if (!trimmed) return { columns: [], rows: [], delimiter: ',', sourceFormat: 'csv' };

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      const objects = arr.map((item) =>
        item && typeof item === 'object' && !Array.isArray(item)
          ? (item as Record<string, unknown>)
          : { value: item }
      );
      const columns = [...new Set(objects.flatMap((o) => Object.keys(o)))];
      const rows = objects.map((o) =>
        Object.fromEntries(
          columns.map((c) => {
            const v = o[c];
            return [c, v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)];
          })
        )
      );
      return { columns, rows, delimiter: ',', sourceFormat: 'json' };
    } catch {
      // Try NDJSON (one JSON object per line)
      const lines = trimmed.split(/\r?\n/).filter((l) => l.trim());
      if (lines.every((l) => l.trim().startsWith('{'))) {
        const objects = lines.map((l) => JSON.parse(l) as Record<string, unknown>);
        const columns = [...new Set(objects.flatMap((o) => Object.keys(o)))];
        const rows = objects.map((o) =>
          Object.fromEntries(
            columns.map((c) => [c, o[c] === null || o[c] === undefined ? '' : String(o[c])])
          )
        );
        return { columns, rows, delimiter: ',', sourceFormat: 'ndjson' };
      }
    }
  }

  return parseDelimitedText(trimmed);
}

export function profileDataset(ds: TabularDataset): ColumnProfile[] {
  return ds.columns.map((name) => {
    let nonEmpty = 0;
    let numCount = 0;
    let boolCount = 0;
    let dateCount = 0;
    let sum = 0;
    let minNum = Infinity;
    let maxNum = -Infinity;
    const distinct = new Set<string>();

    for (const r of ds.rows) {
      const raw = (r[name] ?? '').trim();
      if (!raw) continue;
      nonEmpty++;
      distinct.add(raw);
      const cleanedNum = raw.replace(/[$,%]/g, '');
      if (/^-?\d+(?:\.\d+)?$/.test(cleanedNum)) {
        const n = Number(cleanedNum);
        numCount++;
        sum += n;
        if (n < minNum) minNum = n;
        if (n > maxNum) maxNum = n;
      } else if (/^(true|false)$/i.test(raw)) {
        boolCount++;
      } else if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
        dateCount++;
      }
    }

    const inferredType: ColumnProfile['inferredType'] =
      nonEmpty > 0 && numCount / nonEmpty >= 0.85
        ? 'number'
        : nonEmpty > 0 && boolCount / nonEmpty >= 0.85
          ? 'boolean'
          : nonEmpty > 0 && dateCount / nonEmpty >= 0.85
            ? 'date'
            : 'string';

    return {
      name,
      inferredType,
      nonEmpty,
      nullCount: ds.rows.length - nonEmpty,
      distinctCount: distinct.size,
      minNum: numCount > 0 ? minNum : undefined,
      maxNum: numCount > 0 ? maxNum : undefined,
      avgNum: numCount > 0 ? Math.round((sum / numCount) * 100) / 100 : undefined,
    };
  });
}

/**
 * Evaluates clean local SQL queries over the loaded dataset:
 *   SELECT col1, col2 FROM data WHERE col > 100 ORDER BY col DESC LIMIT 50
 */
export function runLocalSqlQuery(ds: TabularDataset, sql: string): TabularDataset {
  const clean = sql.trim().replace(/;+$/, '');
  const m = clean.match(
    /^SELECT\s+(.+?)\s+FROM\s+\w+(?:\s+WHERE\s+(.+?))?(?:\s+ORDER\s+BY\s+([^\s]+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i
  );
  if (!m) {
    throw new Error('SQL syntax: SELECT * | col1, col2 FROM data [WHERE col = val] [ORDER BY col ASC|DESC] [LIMIT n]');
  }

  const [, selectPart, wherePart, orderCol, orderDir, limitStr] = m;
  let rows = [...ds.rows];

  if (wherePart) {
    const cond = wherePart.trim().match(/^([A-Za-z0-9_.-]+)\s*(=|!=|<>|>=|<=|>|<|CONTAINS|LIKE)\s*(.+)$/i);
    if (!cond) throw new Error(`Unsupported WHERE clause: "${wherePart}"`);
    const [, col, opRaw, valRaw] = cond;
    const op = opRaw.toUpperCase();
    const target = valRaw.trim().replace(/^['"]|['"]$/g, '');
    const targetNum = Number(target);

    rows = rows.filter((r) => {
      const cell = (r[col] ?? '').trim();
      const cellNum = Number(cell.replace(/[$,%]/g, ''));
      const numeric = !Number.isNaN(targetNum) && !Number.isNaN(cellNum) && cell !== '';
      switch (op) {
        case '=':
          return numeric ? cellNum === targetNum : cell.toLowerCase() === target.toLowerCase();
        case '!=':
        case '<>':
          return numeric ? cellNum !== targetNum : cell.toLowerCase() !== target.toLowerCase();
        case '>':
          return numeric ? cellNum > targetNum : cell > target;
        case '>=':
          return numeric ? cellNum >= targetNum : cell >= target;
        case '<':
          return numeric ? cellNum < targetNum : cell < target;
        case '<=':
          return numeric ? cellNum <= targetNum : cell <= target;
        case 'CONTAINS':
        case 'LIKE': {
          const needle = target.replace(/%/g, '').toLowerCase();
          return cell.toLowerCase().includes(needle);
        }
        default:
          return true;
      }
    });
  }

  if (orderCol) {
    const dir = (orderDir || 'ASC').toUpperCase() === 'DESC' ? -1 : 1;
    rows.sort((a, b) => {
      const va = (a[orderCol] ?? '').trim();
      const vb = (b[orderCol] ?? '').trim();
      const na = Number(va.replace(/[$,%]/g, ''));
      const nb = Number(vb.replace(/[$,%]/g, ''));
      if (!Number.isNaN(na) && !Number.isNaN(nb) && va !== '' && vb !== '') {
        return (na - nb) * dir;
      }
      return va.localeCompare(vb) * dir;
    });
  }

  if (limitStr) {
    rows = rows.slice(0, Math.max(0, Number(limitStr)));
  }

  const cols =
    selectPart.trim() === '*'
      ? ds.columns
      : selectPart.split(',').map((s) => s.trim()).filter(Boolean);

  const projected = rows.map((r) => Object.fromEntries(cols.map((c) => [c, r[c] ?? ''])));
  return { columns: cols, rows: projected, delimiter: ',', sourceFormat: ds.sourceFormat };
}

export function exportDataset(ds: TabularDataset, format: 'csv' | 'json' | 'ndjson' | 'markdown' | 'sql'): string {
  if (format === 'json') return JSON.stringify(ds.rows, null, 2);
  if (format === 'ndjson') return ds.rows.map((r) => JSON.stringify(r)).join('\n');
  if (format === 'markdown') {
    const head = `| ${ds.columns.join(' | ')} |`;
    const sep = `| ${ds.columns.map(() => '---').join(' | ')} |`;
    const body = ds.rows.map((r) => `| ${ds.columns.map((c) => (r[c] ?? '').replace(/\|/g, '\\|')).join(' | ')} |`);
    return [head, sep, ...body].join('\n');
  }
  if (format === 'sql') {
    const colList = ds.columns.map((c) => `"${c.replace(/"/g, '""')}"`).join(', ');
    return ds.rows
      .map((r) => {
        const vals = ds.columns
          .map((c) => {
            const v = r[c] ?? '';
            return /^-?\d+(?:\.\d+)?$/.test(v) ? v : `'${v.replace(/'/g, "''")}'`;
          })
          .join(', ');
        return `INSERT INTO data (${colList}) VALUES (${vals});`;
      })
      .join('\n');
  }
  const esc = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [
    ds.columns.map(esc).join(','),
    ...ds.rows.map((r) => ds.columns.map((c) => esc(r[c] ?? '')).join(',')),
  ].join('\n');
}
