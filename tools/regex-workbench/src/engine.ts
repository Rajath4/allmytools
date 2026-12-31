/**
 * Pure-TypeScript Regex Match/Replace Engine + 5-Field Cron Expression Parser & Next-Run Scheduler.
 */

export interface RegexMatchEntry {
  index: number;
  end: number;
  value: string;
  groups: string[];
  namedGroups: Record<string, string>;
}

export function evaluateRegex(
  pattern: string,
  flags: string,
  text: string,
  replacement?: string
): { matches: RegexMatchEntry[]; replaced: string; truncated: boolean; durationMs: number } {
  const t0 = performance.now();
  if (!pattern) return { matches: [], replaced: text, truncated: false, durationMs: 0 };

  const safeFlags = [...new Set(flags.replace(/[^gimsuy]/g, '').split(''))].join('');
  const re = new RegExp(pattern, safeFlags);
  const matches: RegexMatchEntry[] = [];
  let truncated = false;

  if (safeFlags.includes('g')) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      matches.push({
        index: m.index,
        end: m.index + m[0].length,
        value: m[0],
        groups: m.slice(1).map((g) => g ?? ''),
        namedGroups: m.groups ? { ...m.groups } : {},
      });
      if (m[0].length === 0) re.lastIndex++;
      if (matches.length >= 500 || performance.now() - t0 > 250) {
        truncated = true;
        break;
      }
    }
  } else {
    const m = re.exec(text);
    if (m) {
      matches.push({
        index: m.index,
        end: m.index + m[0].length,
        value: m[0],
        groups: m.slice(1).map((g) => g ?? ''),
        namedGroups: m.groups ? { ...m.groups } : {},
      });
    }
  }

  const replaced = replacement !== undefined ? text.replace(new RegExp(pattern, safeFlags), replacement) : text;
  return { matches, replaced, truncated, durationMs: Math.round((performance.now() - t0) * 10) / 10 };
}

function parseCronField(field: string, min: number, max: number): Set<number> {
  const set = new Set<number>();
  for (const part of field.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) throw new Error(`Empty cron segment in "${field}"`);
    const [rangePart, stepStr] = trimmed.split('/');
    const step = stepStr ? Number(stepStr) : 1;
    if (!Number.isInteger(step) || step <= 0) throw new Error(`Invalid step "${stepStr}"`);

    let start = min;
    let end = max;
    if (rangePart !== '*') {
      if (rangePart.includes('-')) {
        const [a, b] = rangePart.split('-').map(Number);
        if (!Number.isInteger(a) || !Number.isInteger(b) || a < min || b > max || a > b) {
          throw new Error(`Out-of-range cron segment "${rangePart}" (expected ${min}-${max})`);
        }
        start = a;
        end = b;
      } else {
        const val = Number(rangePart);
        if (!Number.isInteger(val) || val < min || val > max) {
          throw new Error(`Invalid cron value "${rangePart}" (expected ${min}-${max})`);
        }
        start = val;
        end = stepStr ? max : val;
      }
    }
    for (let v = start; v <= end; v += step) set.add(v);
  }
  if (!set.size) throw new Error(`Field "${field}" matched no values`);
  return set;
}

const DOW_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function explainAndScheduleCron(
  expr: string,
  count = 10,
  fromDate = new Date()
): { summary: string; nextRunsUtc: string[] } {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    throw new Error('Standard cron requires exactly 5 fields: minute hour day-of-month month day-of-week.');
  }
  const [minF, hourF, domF, monF, dowF] = parts;
  const mins = parseCronField(minF, 0, 59);
  const hours = parseCronField(hourF, 0, 23);
  const doms = parseCronField(domF, 1, 31);
  const mons = parseCronField(monF, 1, 12);
  const dowsRaw = parseCronField(dowF, 0, 7);
  const dows = new Set([...dowsRaw].map((d) => d % 7));

  const descMin = minF === '*' ? 'every minute' : minF.startsWith('*/') ? `every ${minF.slice(2)} minutes` : `at minute ${minF}`;
  const descHour = hourF === '*' ? 'every hour' : hourF.startsWith('*/') ? `every ${hourF.slice(2)} hours` : `past hour ${hourF}`;
  const descDom = domF === '*' ? '' : `, on day ${domF} of month`;
  const descMon = monF === '*' ? '' : `, in month ${monF}`;
  const descDow =
    dowF === '*'
      ? ''
      : `, on ${[...dows].sort().map((d) => DOW_NAMES[d]).join(', ')}`;

  const summary = `Runs ${descMin}, ${descHour}${descDom}${descMon}${descDow} (UTC).`;

  const nextRunsUtc: string[] = [];
  const cursor = new Date(Date.UTC(
    fromDate.getUTCFullYear(),
    fromDate.getUTCMonth(),
    fromDate.getUTCDate(),
    fromDate.getUTCHours(),
    fromDate.getUTCMinutes() + 1,
    0,
    0
  ));

  // Scan forward up to 366 days cleanly jumping mismatched days/hours
  const maxSteps = 530_000;
  let steps = 0;
  while (nextRunsUtc.length < count && steps++ < maxSteps) {
    if (!mons.has(cursor.getUTCMonth() + 1)) {
      cursor.setUTCMonth(cursor.getUTCMonth() + 1, 1);
      cursor.setUTCHours(0, 0, 0, 0);
      continue;
    }
    const domMatch = doms.has(cursor.getUTCDate());
    const dowMatch = dows.has(cursor.getUTCDay());
    const dayOk = domF !== '*' && dowF !== '*' ? domMatch || dowMatch : domMatch && dowMatch;
    if (!dayOk) {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      cursor.setUTCHours(0, 0, 0, 0);
      continue;
    }
    if (!hours.has(cursor.getUTCHours())) {
      cursor.setUTCHours(cursor.getUTCHours() + 1, 0, 0, 0);
      continue;
    }
    if (!mins.has(cursor.getUTCMinutes())) {
      cursor.setUTCMinutes(cursor.getUTCMinutes() + 1, 0, 0);
      continue;
    }
    nextRunsUtc.push(cursor.toISOString().replace('T', ' ').slice(0, 16) + ' UTC');
    cursor.setUTCMinutes(cursor.getUTCMinutes() + 1, 0, 0);
  }

  return { summary, nextRunsUtc };
}
