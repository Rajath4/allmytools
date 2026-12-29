import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRef, PDFString, PDFHexString } from '@cantoo/pdf-lib';

export interface BookmarkNode {
  title: string;
  pageIndex: number; // 0-based index within the document it was extracted from
  children: BookmarkNode[];
}

function readPdfString(obj: unknown): string {
  if (obj instanceof PDFString) return obj.decodeText();
  if (obj instanceof PDFHexString) return obj.decodeText();
  if (typeof obj === 'string') return obj;
  return 'Untitled';
}

function resolvePageIndexFromDest(doc: PDFDocument, dest: unknown, pageRefToIndex: Map<string, number>): number | null {
  const ctx = doc.context;
  let resolved = dest ? ctx.lookup(dest as PDFRef) : null;

  if (resolved instanceof PDFName || resolved instanceof PDFString || resolved instanceof PDFHexString) {
    // Named destination lookup in Catalog /Names -> /Dests or /Dests dict
    const key =
      resolved instanceof PDFName
        ? resolved.decodeText()
        : readPdfString(resolved);
    const destsDict = doc.catalog.lookup(PDFName.of('Dests'));
    if (destsDict instanceof PDFDict) {
      const target = destsDict.lookup(PDFName.of(key));
      resolved = target;
    }
  }

  if (resolved instanceof PDFDict) {
    // GoTo Action dict with /D
    const d = resolved.lookup(PDFName.of('D'));
    if (d) resolved = d;
  }

  if (resolved instanceof PDFArray && resolved.size() > 0) {
    const first = resolved.get(0);
    if (first instanceof PDFRef) {
      const idx = pageRefToIndex.get(first.toString());
      if (idx !== undefined) return idx;
    }
    if (first instanceof PDFNumber) {
      const idx = first.asNumber();
      if (idx >= 0 && idx < doc.getPageCount()) return idx;
    }
  }

  return null;
}

function extractLevel(
  doc: PDFDocument,
  firstRef: unknown,
  pageRefToIndex: Map<string, number>,
  visited: Set<string>,
  depth = 0
): BookmarkNode[] {
  if (depth > 8 || !(firstRef instanceof PDFRef)) return [];
  const nodes: BookmarkNode[] = [];
  let currRef: PDFRef | undefined = firstRef;

  while (currRef && nodes.length < 500) {
    const key = currRef.toString();
    if (visited.has(key)) break;
    visited.add(key);

    const dict = doc.context.lookup(currRef);
    if (!(dict instanceof PDFDict)) break;

    const titleObj = dict.lookup(PDFName.of('Title'));
    const title = titleObj ? readPdfString(titleObj) : 'Bookmark';

    let pageIndex: number | null = null;
    const dest = dict.get(PDFName.of('Dest'));
    if (dest) pageIndex = resolvePageIndexFromDest(doc, dest, pageRefToIndex);
    if (pageIndex === null) {
      const action = dict.lookup(PDFName.of('A'));
      if (action instanceof PDFDict) {
        pageIndex = resolvePageIndexFromDest(doc, action.get(PDFName.of('D')), pageRefToIndex);
      }
    }

    const childFirst = dict.get(PDFName.of('First'));
    const children = childFirst ? extractLevel(doc, childFirst, pageRefToIndex, visited, depth + 1) : [];

    nodes.push({
      title,
      pageIndex: pageIndex ?? 0,
      children,
    });

    const next = dict.get(PDFName.of('Next'));
    currRef = next instanceof PDFRef ? next : undefined;
  }

  return nodes;
}

/**
 * Extracts the hierarchical /Outlines bookmark tree from a PDFDocument,
 * resolving every destination to a 0-based page index so bookmarks survive
 * copyPages() merges and drag-and-drop reordering.
 */
export function extractBookmarks(doc: PDFDocument): BookmarkNode[] {
  const outlinesRef = doc.catalog.get(PDFName.of('Outlines'));
  if (!outlinesRef) return [];
  const outlines = doc.context.lookup(outlinesRef);
  if (!(outlines instanceof PDFDict)) return [];

  const pageRefToIndex = new Map<string, number>();
  doc.getPages().forEach((p, idx) => {
    pageRefToIndex.set(p.ref.toString(), idx);
  });

  return extractLevel(doc, outlines.get(PDFName.of('First')), pageRefToIndex, new Set());
}

/**
 * Remaps extracted bookmark nodes using a mapping function from old page index
 * to new output page index (returning null drops bookmarks for deleted pages).
 */
export function remapBookmarks(nodes: BookmarkNode[], mapPage: (oldIndex: number) => number | null): BookmarkNode[] {
  const out: BookmarkNode[] = [];
  for (const node of nodes) {
    const mapped = mapPage(node.pageIndex);
    const children = remapBookmarks(node.children, mapPage);
    if (mapped !== null) {
      out.push({ title: node.title, pageIndex: mapped, children });
    } else if (children.length > 0) {
      out.push(...children);
    }
  }
  return out;
}

function attachLevel(
  doc: PDFDocument,
  parentRef: PDFRef,
  nodes: BookmarkNode[]
): { first: PDFRef; last: PDFRef; totalCount: number } | null {
  if (!nodes.length) return null;
  const ctx = doc.context;
  const pages = doc.getPages();
  const refs = nodes.map(() => ctx.nextRef());
  let totalCount = nodes.length;

  nodes.forEach((node, idx) => {
    const safeIdx = Math.max(0, Math.min(pages.length - 1, node.pageIndex));
    const page = pages[safeIdx];
    const dest = ctx.obj([page.ref, PDFName.of('Fit')]);

    const entries: Record<string, unknown> = {
      Title: PDFHexString.fromText(node.title),
      Parent: parentRef,
      Dest: dest,
    };
    if (idx > 0) entries.Prev = refs[idx - 1];
    if (idx < nodes.length - 1) entries.Next = refs[idx + 1];

    if (node.children.length > 0) {
      const childInfo = attachLevel(doc, refs[idx], node.children);
      if (childInfo) {
        entries.First = childInfo.first;
        entries.Last = childInfo.last;
        entries.Count = PDFNumber.of(childInfo.totalCount);
        totalCount += childInfo.totalCount;
      }
    }

    ctx.assign(refs[idx], ctx.obj(entries));
  });

  return { first: refs[0], last: refs[refs.length - 1], totalCount };
}

/** Writes a hierarchical bookmark tree cleanly onto doc.catalog /Outlines. */
export function writeBookmarks(doc: PDFDocument, nodes: BookmarkNode[]): void {
  if (!nodes.length || doc.getPageCount() === 0) return;
  const ctx = doc.context;
  const outlinesRef = ctx.nextRef();
  const attached = attachLevel(doc, outlinesRef, nodes);
  if (!attached) return;

  ctx.assign(
    outlinesRef,
    ctx.obj({
      Type: PDFName.of('Outlines'),
      First: attached.first,
      Last: attached.last,
      Count: PDFNumber.of(attached.totalCount),
    })
  );
  doc.catalog.set(PDFName.of('Outlines'), outlinesRef);
}
