import { getPdfjs } from './thumbnail-renderer';

export interface TextSpanItem {
  str: string;
  x: number;
  y: number; // PDF bottom-up Y
  width: number;
  height: number;
  fontSize: number;
  hasEOL: boolean;
}

export interface ExtractedTextLine {
  y: number;
  x: number;
  maxX: number;
  fontSize: number;
  text: string;
  items: TextSpanItem[];
}

export interface ExtractedTextPage {
  pageNumber: number; // 1-based
  width: number;
  height: number;
  lines: ExtractedTextLine[];
  plainText: string;
}

export interface PiiMatchBox {
  id: string;
  pageIndex: number; // 0-based
  category: 'email' | 'phone' | 'ssn' | 'card' | 'ip' | 'custom';
  matchedText: string;
  xPct: number;
  yPct: number; // top-down percentage [0..100]
  wPct: number;
  hPct: number;
}

export interface TextDiffLine {
  type: 'same' | 'add' | 'del';
  text: string;
}

/**
 * Extracts structured, coordinate-accurate text lines from every page using pdfjs-dist.
 */
export async function extractPdfTextPages(
  bytes: Uint8Array,
  opts?: {
    password?: string;
    pageNumbers?: number[];
    onProgress?: (percent: number, message: string) => void;
  }
): Promise<ExtractedTextPage[]> {
  const pdfjs = await getPdfjs();
  const loadingTask = pdfjs.getDocument({
    data: bytes.slice(),
    password: opts?.password,
    standardFontDataUrl: typeof window !== 'undefined' ? '/wasm/standard_fonts/' : undefined,
  });
  const doc = await loadingTask.promise;
  const pages: ExtractedTextPage[] = [];

  try {
    const targets =
      opts?.pageNumbers?.length
        ? opts.pageNumbers.filter((n) => n >= 1 && n <= doc.numPages)
        : Array.from({ length: doc.numPages }, (_, i) => i + 1);

    for (let idx = 0; idx < targets.length; idx++) {
      const pNum = targets[idx];
      opts?.onProgress?.(
        Math.round(((idx + 0.5) / targets.length) * 90),
        `Extracting text layout from page ${pNum} of ${doc.numPages}…`
      );
      const page = await doc.getPage(pNum);
      const vp = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();

      const spans: TextSpanItem[] = [];
      for (const rawItem of content.items) {
        if (!('str' in rawItem) || !rawItem.str) continue;
        const tr = rawItem.transform as number[];
        const fontSize = Math.max(6, Math.hypot(tr[0], tr[1]) || Math.abs(tr[3]) || rawItem.height || 10);
        const h = rawItem.height || fontSize;
        const w = rawItem.width || rawItem.str.length * fontSize * 0.5;
        spans.push({
          str: rawItem.str,
          x: tr[4],
          y: tr[5],
          width: Math.max(1, w),
          height: Math.max(6, h),
          fontSize,
          hasEOL: Boolean(rawItem.hasEOL),
        });
      }

      // Group spans into visual lines (top-to-bottom = descending Y in PDF coordinates)
      spans.sort((a, b) => {
        if (Math.abs(b.y - a.y) > Math.max(a.fontSize, b.fontSize) * 0.45) return b.y - a.y;
        return a.x - b.x;
      });

      const lines: ExtractedTextLine[] = [];
      for (const sp of spans) {
        const prev = lines[lines.length - 1];
        if (prev && Math.abs(prev.y - sp.y) <= Math.max(prev.fontSize, sp.fontSize) * 0.48) {
          const gap = sp.x - prev.maxX;
          const needsSpace =
            gap > sp.fontSize * 0.18 &&
            !prev.text.endsWith(' ') &&
            !sp.str.startsWith(' ');
          prev.text += (needsSpace ? ' ' : '') + sp.str;
          prev.maxX = Math.max(prev.maxX, sp.x + sp.width);
          prev.fontSize = Math.max(prev.fontSize, sp.fontSize);
          prev.items.push(sp);
        } else {
          lines.push({
            y: sp.y,
            x: sp.x,
            maxX: sp.x + sp.width,
            fontSize: sp.fontSize,
            text: sp.str,
            items: [sp],
          });
        }
      }

      const cleanedLines = lines
        .map((l) => ({ ...l, text: l.text.replace(/\s+/g, ' ').trim() }))
        .filter((l) => l.text.length > 0);

      pages.push({
        pageNumber: pNum,
        width: vp.width,
        height: vp.height,
        lines: cleanedLines,
        plainText: cleanedLines.map((l) => l.text).join('\n'),
      });
      page.cleanup();
    }
  } finally {
    await loadingTask.destroy().catch(() => {});
  }

  return pages;
}

function medianFontSize(pages: ExtractedTextPage[]): number {
  const charWeights = new Map<number, number>();
  for (const p of pages) {
    for (const l of p.lines) {
      const sz = Math.round(l.fontSize * 2) / 2;
      charWeights.set(sz, (charWeights.get(sz) || 0) + l.text.length);
    }
  }
  if (!charWeights.size) return 11;
  let bestSize = 11;
  let bestChars = -1;
  for (const [sz, count] of charWeights.entries()) {
    if (count > bestChars || (count === bestChars && sz < bestSize)) {
      bestChars = count;
      bestSize = sz;
    }
  }
  return bestSize;
}

function splitRowColumns(line: ExtractedTextLine): string[] {
  const sorted = [...line.items].sort((a, b) => a.x - b.x);
  const cells: string[] = [];
  let curr = '';
  let lastEnd = -1;
  for (const item of sorted) {
    if (lastEnd >= 0 && item.x - lastEnd > Math.max(18, line.fontSize * 1.6)) {
      if (curr.trim()) cells.push(curr.trim());
      curr = item.str;
    } else {
      const gap = lastEnd >= 0 ? item.x - lastEnd : 0;
      curr += (gap > item.fontSize * 0.18 && curr && !curr.endsWith(' ') && !item.str.startsWith(' ') ? ' ' : '') + item.str;
    }
    lastEnd = Math.max(lastEnd, item.x + item.width);
  }
  if (curr.trim()) cells.push(curr.trim());
  return cells;
}

export interface MarkdownConversionOptions {
  includePageHeaders?: boolean;
  detectHeadings?: boolean;
  detectTables?: boolean;
  joinWrappedLines?: boolean;
}

export function convertPagesToMarkdown(
  pages: ExtractedTextPage[],
  opts: MarkdownConversionOptions = {}
): { markdown: string; tablesCsv: string[]; wordCount: number; charCount: number; estimatedTokens: number } {
  const includePageHeaders = opts.includePageHeaders !== false;
  const detectHeadings = opts.detectHeadings !== false;
  const detectTables = opts.detectTables !== false;
  const joinWrappedLines = opts.joinWrappedLines !== false;

  const bodySize = medianFontSize(pages);
  const outSections: string[] = [];
  const tablesCsv: string[] = [];

  for (const page of pages) {
    const blocks: string[] = [];
    if (includePageHeaders && pages.length > 1) {
      blocks.push(`<!-- Page ${page.pageNumber} -->`);
    }

    let i = 0;
    while (i < page.lines.length) {
      const line = page.lines[i];

      // Detect tabular blocks (2+ consecutive lines with >= 2 widely separated columns)
      if (detectTables) {
        const firstCols = splitRowColumns(line);
        if (firstCols.length >= 2) {
          const tableRows: string[][] = [firstCols];
          let j = i + 1;
          while (j < page.lines.length) {
            const cols = splitRowColumns(page.lines[j]);
            if (cols.length >= 2 && Math.abs(cols.length - firstCols.length) <= 1) {
              tableRows.push(cols);
              j++;
            } else {
              break;
            }
          }
          if (tableRows.length >= 2) {
            const colCount = Math.max(...tableRows.map((r) => r.length));
            const norm = tableRows.map((r) => [...r, ...Array(Math.max(0, colCount - r.length)).fill('')]);
            const header = `| ${norm[0].map((c) => c.replace(/\|/g, '\\|')).join(' | ')} |`;
            const sep = `| ${Array(colCount).fill('---').join(' | ')} |`;
            const body = norm.slice(1).map((r) => `| ${r.map((c) => c.replace(/\|/g, '\\|')).join(' | ')} |`);
            blocks.push([header, sep, ...body].join('\n'));

            const csv = norm
              .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))
              .join('\n');
            tablesCsv.push(csv);
            i = j;
            continue;
          }
        }
      }

      // Headings inferred from relative font size
      if (detectHeadings && line.text.length <= 140) {
        if (line.fontSize >= bodySize * 1.45) {
          blocks.push(`# ${line.text}`);
          i++;
          continue;
        }
        if (line.fontSize >= bodySize * 1.2) {
          blocks.push(`## ${line.text}`);
          i++;
          continue;
        }
        if (line.fontSize >= bodySize * 1.08 && line.text.length <= 80 && !/[.,;]$/.test(line.text)) {
          blocks.push(`### ${line.text}`);
          i++;
          continue;
        }
      }

      // Bullet & numbered lists
      if (/^([•●▪◦‣–—*-])\s+/.test(line.text)) {
        blocks.push(`- ${line.text.replace(/^([•●▪◦‣–—*-])\s+/, '')}`);
        i++;
        continue;
      }
      if (/^\d+[.)]\s+/.test(line.text)) {
        blocks.push(line.text);
        i++;
        continue;
      }

      // Paragraph line joining (de-hyphenate & join close body lines)
      let para = line.text;
      let j = i + 1;
      if (joinWrappedLines) {
        while (j < page.lines.length) {
          const prevLine = page.lines[j - 1];
          const nextLine = page.lines[j];
          const verticalGap = prevLine.y - nextLine.y;
          const isNormalStep = verticalGap > 0 && verticalGap <= Math.max(prevLine.fontSize, nextLine.fontSize) * 1.65;
          const nextLooksHeading = detectHeadings && nextLine.fontSize >= bodySize * 1.15;
          const nextLooksList = /^([•●▪◦‣–—*-]|\d+[.)])\s+/.test(nextLine.text);
          if (!isNormalStep || nextLooksHeading || nextLooksList || splitRowColumns(nextLine).length >= 2) break;
          if (para.endsWith('-') && /^[a-z]/.test(nextLine.text)) {
            para = para.slice(0, -1) + nextLine.text;
          } else {
            para += ' ' + nextLine.text;
          }
          j++;
        }
      }
      blocks.push(para);
      i = j;
    }

    outSections.push(blocks.join('\n\n'));
  }

  const markdown = outSections.join('\n\n---\n\n').trim();
  const words = markdown.match(/\S+/g) || [];
  return {
    markdown,
    tablesCsv,
    wordCount: words.length,
    charCount: markdown.length,
    estimatedTokens: Math.ceil(words.length * 1.33),
  };
}

export function convertPagesToPlainText(pages: ExtractedTextPage[], includePageBreaks = true): string {
  return pages
    .map((p) => (includePageBreaks && pages.length > 1 ? `=== Page ${p.pageNumber} ===\n${p.plainText}` : p.plainText))
    .join('\n\n')
    .trim();
}

export function convertMarkdownToSimpleHtml(markdown: string, title = 'Extracted Document'): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const htmlBlocks = markdown.split(/\n{2,}/).map((block) => {
    if (block.startsWith('### ')) return `<h3>${esc(block.slice(4))}</h3>`;
    if (block.startsWith('## ')) return `<h2>${esc(block.slice(3))}</h2>`;
    if (block.startsWith('# ')) return `<h1>${esc(block.slice(2))}</h1>`;
    if (block === '---') return '<hr />';
    if (block.startsWith('<!--')) return block;
    if (block.startsWith('|')) {
      const rows = block.split('\n').filter((r) => !/^\|\s*-+/.test(r));
      const trs = rows
        .map((r, idx) => {
          const cells = r
            .replace(/^\||\|$/g, '')
            .split('|')
            .map((c) => (idx === 0 ? `<th>${esc(c.trim())}</th>` : `<td>${esc(c.trim())}</td>`))
            .join('');
          return `<tr>${cells}</tr>`;
        })
        .join('');
      return `<table>${trs}</table>`;
    }
    if (block.startsWith('- ')) {
      const items = block
        .split('\n')
        .map((l) => `<li>${esc(l.replace(/^-\s+/, ''))}</li>`)
        .join('');
      return `<ul>${items}</ul>`;
    }
    return `<p>${esc(block)}</p>`;
  });
  return `<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:system-ui,sans-serif;max-width:780px;margin:2rem auto;line-height:1.6;padding:0 1rem;color:#111}table{border-collapse:collapse;width:100%;margin:1rem 0}th,td{border:1px solid #ddd;padding:.45rem .65rem;text-align:left}th{background:#f5f5f5}</style></head>\n<body>\n${htmlBlocks.join('\n')}\n</body>\n</html>`;
}

const PII_PATTERNS: Record<Exclude<PiiMatchBox['category'], 'custom'>, RegExp> = {
  email: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  phone: /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]\d{3,4}[\s.-]\d{4}\b/g,
  ssn: /\b\d{3}-\d{2}-\d{4}\b/g,
  card: /\b(?:\d[ -]*?){13,16}\b/g,
  ip: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
};

/**
 * Locates PII patterns or custom search terms across extracted PDF pages and returns
 * exact top-down normalized bounding boxes for irreversible visual redaction.
 */
export function detectPiiMatches(
  pages: ExtractedTextPage[],
  opts: {
    categories: Array<Exclude<PiiMatchBox['category'], 'custom'>>;
    customQuery?: string;
    caseSensitive?: boolean;
  }
): PiiMatchBox[] {
  const matches: PiiMatchBox[] = [];
  const patterns: Array<{ cat: PiiMatchBox['category']; re: RegExp }> = [];

  for (const cat of opts.categories) {
    const base = PII_PATTERNS[cat];
    if (base) patterns.push({ cat, re: new RegExp(base.source, base.flags) });
  }
  if (opts.customQuery?.trim()) {
    const escaped = opts.customQuery.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    patterns.push({ cat: 'custom', re: new RegExp(escaped, opts.caseSensitive ? 'g' : 'gi') });
  }

  if (!patterns.length) return matches;

  for (const page of pages) {
    const pageIndex = page.pageNumber - 1;
    for (const line of page.lines) {
      for (const item of line.items) {
        if (!item.str) continue;
        for (const { cat, re } of patterns) {
          re.lastIndex = 0;
          let m: RegExpExecArray | null;
          while ((m = re.exec(item.str)) !== null) {
            const matchedText = m[0];
            if (!matchedText) break;
            const totalChars = Math.max(1, item.str.length);
            const startFrac = m.index / totalChars;
            const lenFrac = matchedText.length / totalChars;

            const boxX = item.x + item.width * startFrac - 2;
            const boxW = Math.max(10, item.width * lenFrac + 4);
            const boxH = Math.max(10, item.height * 1.18);
            const topFromPdfTop = page.height - (item.y + item.height * 0.96);

            matches.push({
              id: `pii-${pageIndex}-${matches.length}-${Math.random().toString(36).slice(2, 5)}`,
              pageIndex,
              category: cat,
              matchedText,
              xPct: Math.max(0, Math.min(98, (boxX / page.width) * 100)),
              yPct: Math.max(0, Math.min(98, (topFromPdfTop / page.height) * 100)),
              wPct: Math.max(1.5, Math.min(100, (boxW / page.width) * 100)),
              hPct: Math.max(1.2, Math.min(100, (boxH / page.height) * 100)),
            });
          }
        }
      }
    }
  }

  return matches;
}

/**
 * Computes an exact LCS line-by-line diff between two arrays of lines (for Compare PDF).
 */
export function computeTextDiff(linesA: string[], linesB: string[]): TextDiffLine[] {
  const m = linesA.length;
  const n = linesB.length;
  // Cap DP table safely for huge single-page extracts
  if (m * n > 250_000) {
    const setB = new Set(linesB);
    const setA = new Set(linesA);
    const res: TextDiffLine[] = [];
    for (const a of linesA) res.push({ type: setB.has(a) ? 'same' : 'del', text: a });
    for (const b of linesB) if (!setA.has(b)) res.push({ type: 'add', text: b });
    return res;
  }

  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (linesA[i] === linesB[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
    }
  }

  const out: TextDiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (linesA[i] === linesB[j]) {
      out.push({ type: 'same', text: linesA[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'del', text: linesA[i] });
      i++;
    } else {
      out.push({ type: 'add', text: linesB[j] });
      j++;
    }
  }
  while (i < m) out.push({ type: 'del', text: linesA[i++] });
  while (j < n) out.push({ type: 'add', text: linesB[j++] });
  return out;
}
