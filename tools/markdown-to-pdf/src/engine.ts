export type MarkdownBlock =
  | { type: 'h1' | 'h2' | 'h3'; text: string }
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'blockquote'; text: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'hr' };

export type MarkdownTemplateId = 'spec' | 'resume' | 'invoice';

export interface PdfPublishOptions {
  pageSize: 'a4' | 'letter';
  marginPt: number;
  baseFontSize: number;
  includePageNumbers: boolean;
  docTitle?: string;
}

export const MARKDOWN_TEMPLATES: Record<MarkdownTemplateId, { label: string; fileName: string; content: string }> = {
  spec: {
    label: 'Technical Spec',
    fileName: 'architecture-spec.pdf',
    content: `# Local-First Architecture Specification

> Zero-egress browser computation using WebAssembly, WebGPU, and Origin Private File System (OPFS).

## 1. Executive Summary

Modern browsers execute compute-heavy PDF, image, and data workflows directly on client hardware without transmitting user files to external servers.

- **Zero Uploads**: Sensitive documents stay strictly inside local RAM.
- **Deterministic Builds**: Every WASM binary is verified via SHA-256 before instantiation.
- **Instant Performance**: Eliminates upload/download network bottlenecks completely.

## 2. Performance Targets

| Metric | Production Budget | Measured Baseline |
| --- | --- | --- |
| Largest Contentful Paint | <= 1.2 s | 0.68 s |
| Interaction to Next Paint | <= 80 ms | 24 ms |
| Cumulative Layout Shift | 0.00 | 0.00 |
| Network File Egress | 0 Bytes | 0 Bytes |

## 3. Verification Check

\`\`\`ts
export async function verifyDigest(bytes: Uint8Array, expectedHex: string): Promise<boolean> {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const actual = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return actual === expectedHex;
}
\`\`\`

---

Prepared locally with **allmytools.app** — zero watermarks, pure vector typography.
`,
  },
  resume: {
    label: 'ATS Resume',
    fileName: 'alex-rivera-resume.pdf',
    content: `# Alex Rivera

San Francisco, CA | alex.rivera@example.com | github.com/alexrivera | linkedin.com/in/alexrivera

---

## Professional Summary

Staff Frontend & Systems Engineer with 9+ years of experience building high-performance browser studios, WebAssembly media pipelines, and accessible enterprise design systems serving 10M+ monthly users.

## Technical Skills

- **Languages**: TypeScript, Rust, WebAssembly, Python, SQL
- **Frontend & Runtime**: Preact, React, Astro, WebGPU, Canvas 2D, Web Workers, Tailwind CSS
- **Infrastructure**: Cloudflare Workers, R2 Edge Cache, CSP Security Hardening, Playwright E2E

## Experience

### Principal Systems Engineer — Horizon Compute (2023 – Present)

- Architected a 100% client-side PDF & Image processing suite reducing cloud compute spend by 94% while achieving 0-byte data egress.
- Engineered separable Lanczos-3 resampling and quantized PNG-8 compression pipelines delivering 60fps interaction on mobile devices.
- Maintained 100% WCAG 2.2 AA compliance and sub-second LCP across 56 localized markets.

### Senior Frontend Engineer — Vector Labs (2020 – 2023)

- Led migration to modular micro-package monorepo cutting CI build times from 14 minutes to 95 seconds.
- Built real-time collaborative diffing and structured schema validators adopted by 42,000 developers.

## Education

### B.S. in Computer Science — University of California, Berkeley

Focus in Distributed Systems, Computer Graphics, and Human-Computer Interaction.
`,
  },
  invoice: {
    label: 'Client Invoice',
    fileName: 'invoice-2026-042.pdf',
    content: `# INVOICE #INV-2026-042

**Issue Date:** 2026-04-15 | **Due Date:** 2026-05-15 | **Terms:** Net 30

---

## From

**Studio Meridian LLC**
440 Market Street, Suite 900, San Francisco, CA 94111
billing@studiomeridian.example · Tax ID: US-94-3829104

## Bill To

**Northstar Enterprise Systems Inc.**
Attn: Accounts Payable · ap@northstar.example
1200 Avenue of the Americas, New York, NY 10036

## Line Items

| Description | Qty / Hrs | Rate (USD) | Amount (USD) |
| --- | --- | --- | --- |
| Local-First Architecture & Security Audit | 24 hrs | $185.00 | $4,440.00 |
| WebAssembly Performance Optimization | 16 hrs | $185.00 | $2,960.00 |
| Enterprise Design System & WCAG 2.2 QA | 12 hrs | $170.00 | $2,040.00 |
| Automated Zero-Egress E2E Test Suite | 8 hrs | $170.00 | $1,360.00 |

## Summary

- **Subtotal**: $10,800.00
- **Tax (0% B2B Services)**: $0.00
- **Total Due (USD)**: **$10,800.00**

---

> Payment instructions: ACH Routing 021000021 · Account #8849-2019-44 · Reference **INV-2026-042**. Thank you for your business.
`,
  },
};

export function parseMarkdownBlocks(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (hMatch) {
      const lvl = hMatch[1].length as 1 | 2 | 3;
      blocks.push({ type: `h${lvl}` as 'h1' | 'h2' | 'h3', text: hMatch[2].trim() });
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', text: qLines.join(' ') });
      continue;
    }

    // Pipe Table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])
    ) {
      const splitRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (join consecutive plain lines)
    const pLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s+|```|>|[-*+]\s+|\d+\.\s+|-{3,}$|\*{3,}$)/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i++;
    }
    if (pLines.length) {
      blocks.push({ type: 'p', text: pLines.join(' ') });
    } else {
      i++;
    }
  }

  return blocks;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInlineHtml(str: string): string {
  let out = escapeHtml(str);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>');
  return out;
}

export function renderMarkdownToHtmlFragment(source: string): string {
  const blocks = parseMarkdownBlocks(source);
  return blocks
    .map((b) => {
      switch (b.type) {
        case 'h1':
          return `<h1>${renderInlineHtml(b.text)}</h1>`;
        case 'h2':
          return `<h2>${renderInlineHtml(b.text)}</h2>`;
        case 'h3':
          return `<h3>${renderInlineHtml(b.text)}</h3>`;
        case 'p':
          return `<p>${renderInlineHtml(b.text)}</p>`;
        case 'blockquote':
          return `<blockquote>${renderInlineHtml(b.text)}</blockquote>`;
        case 'hr':
          return '<hr />';
        case 'ul':
          return `<ul>${b.items.map((it) => `<li>${renderInlineHtml(it)}</li>`).join('')}</ul>`;
        case 'ol':
          return `<ol>${b.items.map((it) => `<li>${renderInlineHtml(it)}</li>`).join('')}</ol>`;
        case 'code':
          return `<pre><code>${escapeHtml(b.code)}</code></pre>`;
        case 'table':
          return `<table><thead><tr>${b.headers.map((h) => `<th>${renderInlineHtml(h)}</th>`).join('')}</tr></thead><tbody>${b.rows
            .map((r) => `<tr>${r.map((c) => `<td>${renderInlineHtml(c)}</td>`).join('')}</tr>`)
            .join('')}</tbody></table>`;
      }
    })
    .join('\n');
}

export function renderStandaloneHtmlDocument(source: string, title = 'Document'): string {
  const body = renderMarkdownToHtmlFragment(source);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  @page { margin: 18mm; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #161614; line-height: 1.6; max-width: 780px; margin: 32px auto; padding: 0 20px; font-size: 14px; }
  h1 { font-size: 26px; letter-spacing: -0.02em; margin: 0 0 12px; border-bottom: 2px solid #161614; padding-bottom: 8px; }
  h2 { font-size: 18px; margin: 24px 0 8px; }
  h3 { font-size: 15px; margin: 18px 0 6px; }
  p, ul, ol { margin: 0 0 12px; }
  blockquote { margin: 0 0 14px; padding: 8px 14px; border-left: 3px solid #d9461f; background: #f6f6f3; color: #444440; }
  pre { background: #f4f4f0; padding: 12px 14px; border-radius: 6px; overflow-x: auto; font-size: 12px; }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.92em; background: #f1f1ec; padding: 1px 4px; border-radius: 3px; }
  pre code { background: none; padding: 0; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; }
  th, td { border: 1px solid #d8d8d2; padding: 7px 10px; text-align: left; }
  th { background: #f4f4f0; font-weight: 600; }
  hr { border: 0; border-top: 1px solid #d8d8d2; margin: 18px 0; }
</style>
</head>
<body>
${body}
</body>
</html>`;
}

/** Sanitize strings to strict WinAnsi for built-in PDF StandardFonts (zero encoding throws). */
export function sanitizePdfText(raw: string): string {
  return raw
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u2192/g, '->')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u00B7/g, ' | ')
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, ' ');
}

function wrapTextToWidth(
  text: string,
  maxWidth: number,
  fontSize: number,
  measure: (s: string, size: number) => number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (measure(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function renderMarkdownToVectorPdf(
  source: string,
  options: PdfPublishOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const { PDFDocument, StandardFonts, rgb } = await import('@allmytools/pdf-shared-engine');
  const pdfDoc = await PDFDocument.create();
  if (options.docTitle) pdfDoc.setTitle(sanitizePdfText(options.docTitle));
  pdfDoc.setCreator('allmytools.app Local Publisher');

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  const [pageW, pageH]: [number, number] =
    options.pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
  const margin = Math.max(28, Math.min(96, options.marginPt));
  const contentW = pageW - margin * 2;
  const baseSize = Math.max(9, Math.min(14, options.baseFontSize));
  const ink = rgb(0.09, 0.09, 0.08);
  const inkMuted = rgb(0.36, 0.36, 0.34);
  const accent = rgb(0.85, 0.27, 0.12);
  const ruleColor = rgb(0.84, 0.84, 0.82);
  const tintBg = rgb(0.955, 0.955, 0.945);

  let page = pdfDoc.addPage([pageW, pageH]);
  let y = pageH - margin;
  const bottomFloor = margin + (options.includePageNumbers ? 20 : 4);

  const ensureSpace = (needed: number) => {
    if (y - needed < bottomFloor) {
      page = pdfDoc.addPage([pageW, pageH]);
      y = pageH - margin;
    }
  };

  const blocks = parseMarkdownBlocks(source);

  for (const block of blocks) {
    if (block.type === 'h1') {
      const size = baseSize + 9;
      const lines = wrapTextToWidth(sanitizePdfText(block.text), contentW, size, (s, sz) =>
        fontBold.widthOfTextAtSize(s, sz)
      );
      ensureSpace(lines.length * (size + 5) + 18);
      for (const l of lines) {
        page.drawText(l, { x: margin, y: y - size, size, font: fontBold, color: ink });
        y -= size + 5;
      }
      page.drawLine({
        start: { x: margin, y: y - 3 },
        end: { x: pageW - margin, y: y - 3 },
        thickness: 1.5,
        color: ink,
      });
      y -= 14;
      continue;
    }

    if (block.type === 'h2') {
      const size = baseSize + 4;
      const lines = wrapTextToWidth(sanitizePdfText(block.text), contentW, size, (s, sz) =>
        fontBold.widthOfTextAtSize(s, sz)
      );
      ensureSpace(lines.length * (size + 4) + 14);
      y -= 6;
      for (const l of lines) {
        page.drawText(l, { x: margin, y: y - size, size, font: fontBold, color: ink });
        y -= size + 4;
      }
      y -= 4;
      continue;
    }

    if (block.type === 'h3') {
      const size = baseSize + 1.5;
      const lines = wrapTextToWidth(sanitizePdfText(block.text), contentW, size, (s, sz) =>
        fontBold.widthOfTextAtSize(s, sz)
      );
      ensureSpace(lines.length * (size + 3) + 10);
      y -= 4;
      for (const l of lines) {
        page.drawText(l, { x: margin, y: y - size, size, font: fontBold, color: ink });
        y -= size + 3;
      }
      y -= 3;
      continue;
    }

    if (block.type === 'hr') {
      ensureSpace(16);
      page.drawLine({
        start: { x: margin, y: y - 6 },
        end: { x: pageW - margin, y: y - 6 },
        thickness: 0.75,
        color: ruleColor,
      });
      y -= 14;
      continue;
    }

    if (block.type === 'p') {
      const lines = wrapTextToWidth(sanitizePdfText(block.text), contentW, baseSize, (s, sz) =>
        fontRegular.widthOfTextAtSize(s, sz)
      );
      const lh = baseSize * 1.48;
      for (const l of lines) {
        ensureSpace(lh);
        page.drawText(l, { x: margin, y: y - baseSize, size: baseSize, font: fontRegular, color: ink });
        y -= lh;
      }
      y -= 6;
      continue;
    }

    if (block.type === 'blockquote') {
      const lines = wrapTextToWidth(sanitizePdfText(block.text), contentW - 20, baseSize, (s, sz) =>
        fontRegular.widthOfTextAtSize(s, sz)
      );
      const lh = baseSize * 1.45;
      const boxH = lines.length * lh + 10;
      ensureSpace(boxH + 8);
      page.drawRectangle({ x: margin, y: y - boxH, width: contentW, height: boxH, color: tintBg });
      page.drawRectangle({ x: margin, y: y - boxH, width: 3, height: boxH, color: accent });
      let qy = y - 5;
      for (const l of lines) {
        page.drawText(l, { x: margin + 12, y: qy - baseSize, size: baseSize, font: fontRegular, color: inkMuted });
        qy -= lh;
      }
      y -= boxH + 8;
      continue;
    }

    if (block.type === 'ul' || block.type === 'ol') {
      const lh = baseSize * 1.45;
      for (let idx = 0; idx < block.items.length; idx++) {
        const marker = block.type === 'ul' ? '-' : `${idx + 1}.`;
        const lines = wrapTextToWidth(sanitizePdfText(block.items[idx]), contentW - 18, baseSize, (s, sz) =>
          fontRegular.widthOfTextAtSize(s, sz)
        );
        ensureSpace(lines.length * lh + 3);
        page.drawText(marker, { x: margin + 4, y: y - baseSize, size: baseSize, font: fontBold, color: accent });
        for (const l of lines) {
          page.drawText(l, { x: margin + 18, y: y - baseSize, size: baseSize, font: fontRegular, color: ink });
          y -= lh;
        }
        y -= 2;
      }
      y -= 5;
      continue;
    }

    if (block.type === 'code') {
      const codeSize = Math.max(8, baseSize - 1.5);
      const lh = codeSize * 1.4;
      const codeLines = sanitizePdfText(block.code).split('\n');
      const boxH = codeLines.length * lh + 14;
      ensureSpace(Math.min(boxH + 8, pageH - margin * 2));
      page.drawRectangle({ x: margin, y: y - boxH, width: contentW, height: boxH, color: tintBg });
      let cy = y - 7;
      for (const cl of codeLines) {
        if (cy - lh < bottomFloor) {
          page = pdfDoc.addPage([pageW, pageH]);
          cy = pageH - margin;
        }
        page.drawText(cl.slice(0, 96), { x: margin + 10, y: cy - codeSize, size: codeSize, font: fontMono, color: ink });
        cy -= lh;
      }
      y = cy - 10;
      continue;
    }

    if (block.type === 'table') {
      const cols = Math.max(1, block.headers.length);
      const colW = contentW / cols;
      const tSize = Math.max(8.5, baseSize - 1);
      const rowH = tSize * 2.1;
      ensureSpace(rowH * 2);

      // Header row
      page.drawRectangle({ x: margin, y: y - rowH, width: contentW, height: rowH, color: tintBg });
      for (let c = 0; c < cols; c++) {
        const cell = sanitizePdfText(block.headers[c] || '').slice(0, 34);
        page.drawText(cell, {
          x: margin + c * colW + 6,
          y: y - rowH + tSize * 0.65,
          size: tSize,
          font: fontBold,
          color: ink,
        });
      }
      page.drawLine({ start: { x: margin, y: y - rowH }, end: { x: pageW - margin, y: y - rowH }, thickness: 0.9, color: ink });
      y -= rowH;

      for (const r of block.rows) {
        ensureSpace(rowH);
        for (let c = 0; c < cols; c++) {
          const cell = sanitizePdfText(r[c] || '').slice(0, 38);
          page.drawText(cell, {
            x: margin + c * colW + 6,
            y: y - rowH + tSize * 0.65,
            size: tSize,
            font: fontRegular,
            color: ink,
          });
        }
        page.drawLine({ start: { x: margin, y: y - rowH }, end: { x: pageW - margin, y: y - rowH }, thickness: 0.4, color: ruleColor });
        y -= rowH;
      }
      y -= 10;
    }
  }

  const pages = pdfDoc.getPages();
  if (options.includePageNumbers) {
    pages.forEach((p, idx) => {
      const label = `Page ${idx + 1} of ${pages.length}`;
      const w = fontRegular.widthOfTextAtSize(label, 8.5);
      p.drawText(label, {
        x: (pageW - w) / 2,
        y: Math.max(16, margin * 0.45),
        size: 8.5,
        font: fontRegular,
        color: inkMuted,
      });
    });
  }

  const pdfBytes = await pdfDoc.save();
  return { pdfBytes, pageCount: pages.length };
}
