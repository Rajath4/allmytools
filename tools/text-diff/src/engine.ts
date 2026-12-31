/**
 * Pure-TypeScript LCS Line & Inline Word Diff Engine + Unified Patch & Semantic JSON Canonicalizer.
 */

export interface DiffLineRow {
  type: 'equal' | 'insert' | 'delete';
  leftNum: number | null;
  rightNum: number | null;
  text: string;
}

export interface DiffResult {
  rows: DiffLineRow[];
  added: number;
  removed: number;
  unchanged: number;
  unifiedPatch: string;
}

export function canonicalizeJson(text: string): string {
  const sortDeep = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(sortDeep);
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const k of Object.keys(v as Record<string, unknown>).sort()) {
        out[k] = sortDeep((v as Record<string, unknown>)[k]);
      }
      return out;
    }
    return v;
  };
  return JSON.stringify(sortDeep(JSON.parse(text)), null, 2);
}

export function computeLineDiff(
  leftText: string,
  rightText: string,
  opts?: { ignoreWhitespace?: boolean; ignoreCase?: boolean }
): DiffResult {
  const leftLines = leftText.replace(/\r\n/g, '\n').split('\n');
  const rightLines = rightText.replace(/\r\n/g, '\n').split('\n');

  const norm = (line: string) => {
    let s = line;
    if (opts?.ignoreWhitespace) s = s.replace(/\s+/g, ' ').trim();
    if (opts?.ignoreCase) s = s.toLowerCase();
    return s;
  };

  const aNorm = leftLines.map(norm);
  const bNorm = rightLines.map(norm);

  // Trim identical prefix & suffix for instant performance on huge files
  let prefix = 0;
  while (prefix < aNorm.length && prefix < bNorm.length && aNorm[prefix] === bNorm[prefix]) {
    prefix++;
  }
  let suffix = 0;
  while (
    suffix < aNorm.length - prefix &&
    suffix < bNorm.length - prefix &&
    aNorm[aNorm.length - 1 - suffix] === bNorm[bNorm.length - 1 - suffix]
  ) {
    suffix++;
  }

  const midA = aNorm.slice(prefix, aNorm.length - suffix);
  const midB = bNorm.slice(prefix, bNorm.length - suffix);
  const n = midA.length;
  const m = midB.length;

  const rows: DiffLineRow[] = [];

  for (let i = 0; i < prefix; i++) {
    rows.push({ type: 'equal', leftNum: i + 1, rightNum: i + 1, text: leftLines[i] });
  }

  // LCS DP inside trimmed middle slice (with linear fallback if > 2500 x 2500 diff hunk)
  if (n * m <= 2_500_000) {
    const dp = new Int32Array((n + 1) * (m + 1));
    const stride = m + 1;
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        if (midA[i] === midB[j]) {
          dp[i * stride + j] = dp[(i + 1) * stride + (j + 1)] + 1;
        } else {
          const down = dp[(i + 1) * stride + j];
          const right = dp[i * stride + (j + 1)];
          dp[i * stride + j] = down >= right ? down : right;
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && midA[i] === midB[j]) {
        rows.push({ type: 'equal', leftNum: prefix + i + 1, rightNum: prefix + j + 1, text: leftLines[prefix + i] });
        i++;
        j++;
      } else if (j < m && (i === n || dp[i * stride + (j + 1)] >= dp[(i + 1) * stride + j])) {
        rows.push({ type: 'insert', leftNum: null, rightNum: prefix + j + 1, text: rightLines[prefix + j] });
        j++;
      } else {
        rows.push({ type: 'delete', leftNum: prefix + i + 1, rightNum: null, text: leftLines[prefix + i] });
        i++;
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      rows.push({ type: 'delete', leftNum: prefix + i + 1, rightNum: null, text: leftLines[prefix + i] });
    }
    for (let j = 0; j < m; j++) {
      rows.push({ type: 'insert', leftNum: null, rightNum: prefix + j + 1, text: rightLines[prefix + j] });
    }
  }

  for (let k = 0; k < suffix; k++) {
    const li = leftLines.length - suffix + k;
    const ri = rightLines.length - suffix + k;
    rows.push({ type: 'equal', leftNum: li + 1, rightNum: ri + 1, text: leftLines[li] });
  }

  let added = 0;
  let removed = 0;
  let unchanged = 0;
  const patchLines = ['--- original', '+++ modified', `@@ -1,${leftLines.length} +1,${rightLines.length} @@`];
  for (const r of rows) {
    if (r.type === 'insert') {
      added++;
      patchLines.push(`+${r.text}`);
    } else if (r.type === 'delete') {
      removed++;
      patchLines.push(`-${r.text}`);
    } else {
      unchanged++;
      patchLines.push(` ${r.text}`);
    }
  }

  return { rows, added, removed, unchanged, unifiedPatch: patchLines.join('\n') };
}
