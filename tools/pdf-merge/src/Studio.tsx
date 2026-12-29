import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  CollapsibleSection,
  TelemetryPill,
  ProgressBanner,
  ChainBar,
  UnlockPdfModal,
  triggerBlobDownload,
  getEarlyDroppedFiles,
  IconDownload,
  IconRotate,
  IconTrash,
} from '@allmytools/ui-primitives';
import { pdfMergeManifest } from '../manifest';

export interface PdfMergeStudioProps {
  initialConfig?: Record<string, unknown>;
}

interface SourceDoc {
  id: string;
  name: string;
  kind: 'pdf' | 'image';
  bytes: Uint8Array;
  sizeBytes: number;
  pageCount: number;
}

interface PageEntry {
  id: string;
  docId: string;
  sourcePageIndex: number; // 0-based (-1 for blank page)
  rotation: number;
  selected: boolean;
  thumbUrl?: string;
  label: string;
  isBlank?: boolean;
  isImage?: boolean;
}

export default function PdfMergeStudio({ initialConfig }: PdfMergeStudioProps) {
  const [docs, setDocs] = useState<SourceDoc[]>([]);
  const [pages, setPages] = useState<PageEntry[]>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dropTargetIdx, setDropTargetIdx] = useState<number | null>(null);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);

  // Pipeline controls
  const [compression, setCompression] = useState<'none' | 'lossless' | 'balanced'>('lossless');
  const [stripMetadata, setStripMetadata] = useState<boolean>(Boolean(initialConfig?.stripMetadata));
  const [keepBookmarks, setKeepBookmarks] = useState<boolean>(initialConfig?.keepBookmarks !== false);
  const [encryptPassword, setEncryptPassword] = useState('');
  const [bookmarkCount, setBookmarkCount] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfMergeManifest), []);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) addFiles(early);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.length) addFiles(res.files);
      });
    }
  }, []);

  const addFiles = async (incoming: File[], password?: string) => {
    setError(null);
    setOutputBytes(null);
    const { loadPdfResilient, extractBookmarks } = await import('@allmytools/pdf-shared-engine');
    const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');

    for (const file of incoming) {
      const isImg = file.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(file.name);
      try {
        if (isImg) {
          const bytes = new Uint8Array(await file.arrayBuffer());
          const thumbUrl = URL.createObjectURL(file);
          const docId = `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          setDocs((prev) => [...prev, { id: docId, name: file.name, kind: 'image', bytes, sizeBytes: file.size, pageCount: 1 }]);
          setPages((prev) => [
            ...prev,
            { id: `${docId}-p0`, docId, sourcePageIndex: 0, rotation: 0, selected: false, thumbUrl, label: file.name, isImage: true },
          ]);
          continue;
        }

        setProgress({ percent: 25, message: `Inspecting ${file.name} locally…` });
        const raw = new Uint8Array(await file.arrayBuffer());
        const { doc, normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
        const pageCount = doc.getPageCount();
        const bm = extractBookmarks(doc);
        setBookmarkCount((c) => c + bm.length);

        const docId = `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        setDocs((prev) => [...prev, { id: docId, name: file.name, kind: 'pdf', bytes: normalizedBytes, sizeBytes: normalizedBytes.byteLength, pageCount }]);

        const newPages: PageEntry[] = Array.from({ length: pageCount }, (_, i) => ({
          id: `${docId}-p${i}`,
          docId,
          sourcePageIndex: i,
          rotation: 0,
          selected: false,
          label: `${file.name} · p.${i + 1}`,
        }));
        setPages((prev) => [...prev, ...newPages]);

        // Render thumbnails asynchronously via virtualized pdfjs-dist pool
        const pool = new PdfThumbnailPool();
        await pool.load(normalizedBytes);
        const cap = Math.min(pageCount, 80);
        for (let p = 1; p <= cap; p++) {
          const url = await pool.renderThumbnail(p, 190);
          setPages((prev) => prev.map((it) => (it.id === `${docId}-p${p - 1}` ? { ...it, thumbUrl: url } : it)));
        }
        setProgress(null);
        setPendingLocked(null);
      } catch (err) {
        setProgress(null);
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('PDF_ENCRYPTED')) {
          setPendingLocked({ file });
          return;
        }
        if (msg.includes('WRONG_PASSWORD')) {
          setPendingLocked({ file, error: 'Incorrect password. Please try again.' });
          return;
        }
        setError(msg);
      }
    }
  };

  const totalInputBytes = useMemo(() => docs.reduce((acc, d) => acc + d.sizeBytes, 0), [docs]);
  const estimatedBytes = useMemo(() => {
    if (!totalInputBytes) return 0;
    if (compression === 'balanced') return Math.round(totalInputBytes * 0.58);
    if (compression === 'lossless') return Math.round(totalInputBytes * 0.9);
    return totalInputBytes;
  }, [totalInputBytes, compression]);

  const handleSortAZ = () => {
    const sortedDocOrder = [...docs].sort((a, b) => a.name.localeCompare(b.name)).map((d) => d.id);
    setPages((prev) => [...prev].sort((a, b) => sortedDocOrder.indexOf(a.docId) - sortedDocOrder.indexOf(b.docId)));
  };

  const handleInsertBlank = () => {
    const id = `blank-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setPages((prev) => [...prev, { id, docId: '__blank__', sourcePageIndex: -1, rotation: 0, selected: false, label: 'Blank page', isBlank: true }]);
  };

  const handleRotateAll = () => {
    setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + 90) % 360 })));
  };

  const handleSelectEvenOdd = (parity: 'even' | 'odd') => {
    setPages((prev) =>
      prev.map((p, idx) => ({
        ...p,
        selected: parity === 'odd' ? (idx + 1) % 2 === 1 : (idx + 1) % 2 === 0,
      }))
    );
  };

  const handleMerge = async (): Promise<Uint8Array | null> => {
    if (!pages.length) return null;
    setError(null);
    setProgress({ percent: 15, message: 'Loading PDF engines locally…' });

    try {
      const {
        PDFDocument,
        degrees,
        extractBookmarks,
        remapBookmarks,
        writeBookmarks,
        scrubPdfMetadata,
        compressPdf,
        qpdfEncryptAes256,
      } = await import('@allmytools/pdf-shared-engine');

      const outDoc = await PDFDocument.create();
      const loadedPdfDocs = new Map<string, Awaited<ReturnType<typeof PDFDocument.load>>>();
      const docBookmarks = new Map<string, ReturnType<typeof extractBookmarks>>();

      for (const d of docs) {
        if (d.kind === 'pdf') {
          const parsed = await PDFDocument.load(d.bytes, { updateMetadata: false });
          loadedPdfDocs.set(d.id, parsed);
          if (keepBookmarks) docBookmarks.set(d.id, extractBookmarks(parsed));
        }
      }

      const pageMapping = new Map<string, number>(); // `${docId}:${oldIdx}` -> newIdx
      for (let i = 0; i < pages.length; i++) {
        const entry = pages[i];
        setProgress({ percent: 20 + Math.round((i / pages.length) * 45), message: `Assembling page ${i + 1} of ${pages.length}…` });

        if (entry.isBlank) {
          outDoc.addPage([595.28, 841.89]);
          continue;
        }
        const srcDoc = docs.find((d) => d.id === entry.docId);
        if (!srcDoc) continue;

        if (srcDoc.kind === 'image') {
          let embedded;
          if (/\.png$/i.test(srcDoc.name)) {
            embedded = await outDoc.embedPng(srcDoc.bytes);
          } else if (/\.jpe?g$/i.test(srcDoc.name)) {
            embedded = await outDoc.embedJpg(srcDoc.bytes);
          } else {
            const bmp = await createImageBitmap(new Blob([srcDoc.bytes as BlobPart]));
            const c = document.createElement('canvas');
            c.width = bmp.width;
            c.height = bmp.height;
            c.getContext('2d')!.drawImage(bmp, 0, 0);
            bmp.close();
            const jpgBlob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/jpeg', 0.92));
            embedded = await outDoc.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
          }
          const page = outDoc.addPage([595.28, 841.89]);
          const scale = Math.min((595.28 - 48) / embedded.width, (841.89 - 48) / embedded.height);
          const w = embedded.width * scale;
          const h = embedded.height * scale;
          page.drawImage(embedded, { x: (595.28 - w) / 2, y: (841.89 - h) / 2, width: w, height: h });
          if (entry.rotation) page.setRotation(degrees(entry.rotation));
          continue;
        }

        const pdfRef = loadedPdfDocs.get(entry.docId);
        if (!pdfRef) continue;
        const [copied] = await outDoc.copyPages(pdfRef, [entry.sourcePageIndex]);
        if (entry.rotation) {
          const cur = copied.getRotation().angle;
          copied.setRotation(degrees((cur + entry.rotation) % 360));
        }
        const outIndex = outDoc.getPageCount();
        outDoc.addPage(copied);
        const key = `${entry.docId}:${entry.sourcePageIndex}`;
        if (!pageMapping.has(key)) pageMapping.set(key, outIndex);
      }

      // Remap /Outlines bookmark tree across merged documents
      if (keepBookmarks) {
        const mergedBookmarks = [];
        for (const d of docs) {
          if (d.kind !== 'pdf') continue;
          const bm = docBookmarks.get(d.id) || [];
          const remapped = remapBookmarks(bm, (oldIdx) => pageMapping.get(`${d.id}:${oldIdx}`) ?? null);
          mergedBookmarks.push(...remapped);
        }
        if (mergedBookmarks.length > 0) writeBookmarks(outDoc, mergedBookmarks);
      }

      if (stripMetadata) scrubPdfMetadata(outDoc);
      let bytes: Uint8Array = new Uint8Array(await outDoc.save({ useObjectStreams: true }));

      if (compression !== 'none') {
        setProgress({ percent: 75, message: `Running ${compression} QPDF optimization…` });
        const comp = await compressPdf(bytes, { mode: compression, stripMetadata, linearize: !encryptPassword });
        bytes = comp.bytes;
      }

      if (encryptPassword.trim()) {
        setProgress({ percent: 90, message: 'Encrypting output with AES-256 (R=6)…' });
        bytes = await qpdfEncryptAes256(bytes, { userPassword: encryptPassword.trim() });
      }

      setOutputBytes(bytes);
      setProgress(null);
      triggerBlobDownload(bytes, 'merged-allmytools.pdf', 'application/pdf');
      return bytes;
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Merge failed.');
      return null;
    }
  };

  const onDropPage = (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      setDropTargetIdx(null);
      return;
    }
    setPages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIdx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
    setDragIdx(null);
    setDropTargetIdx(null);
  };

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-slate-600 dark:text-slate-400">
          {pages.length ? `${docs.length} source file(s) · ${pages.length} pages · ${bookmarkCount} bookmark(s) detected` : 'Visual page reorder · Bookmark remapping · Images-as-pages'}
        </span>
        <TelemetryPill label={progress ? 'Local Worker · Merging' : 'Local Worker (@cantoo/pdf-lib + QPDF)'} tone={progress ? 'compute' : 'ready'} />
      </div>

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && (
        <div role="alert" class="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
          {error}
        </div>
      )}

      {pages.length === 0 ? (
        <Dropzone
          accept="application/pdf,image/jpeg,image/png,image/webp"
          multiple
          maxFileSizeMB={maxSizeMB}
          maxBatchCount={50}
          badgeText={initialConfig?.offlineModeHint ? 'OFFLINE PWA READY · BOOKMARK SAFE' : 'PAGE-LEVEL DRAG & DROP'}
          title="Drop PDFs or images to merge — or paste Ctrl+V"
          subtitle="Combine up to 50 files with cross-file page reordering, blank pages & /Outlines bookmark remapping"
          ctaLabel="Choose PDFs Locally"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          secondarySampleLabel="+ Add Appendix"
          secondarySampleUrl="/samples/sample-appendix.pdf"
          secondarySampleName="sample-appendix.pdf"
          onFiles={(f) => addFiles(f)}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          {/* Top Action Toolbar */}
          <div class="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              class="cursor-pointer rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
            >
              + Add PDFs / Images
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              multiple
              class="sr-only"
              onChange={(e) => {
                if (e.currentTarget.files?.length) addFiles(Array.from(e.currentTarget.files));
                e.currentTarget.value = '';
              }}
            />
            <button type="button" onClick={handleSortAZ} class="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              Sort A–Z
            </button>
            <button type="button" onClick={handleInsertBlank} class="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              + Blank Page
            </button>
            <button type="button" onClick={handleRotateAll} class="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              Rotate All 90°
            </button>
            <button type="button" onClick={() => handleSelectEvenOdd('odd')} class="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              Select Odd
            </button>
            <button type="button" onClick={() => handleSelectEvenOdd('even')} class="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              Select Even
            </button>
          </div>

          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Visual Page Grid (8/12) */}
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:col-span-8">
              {pages.map((p, idx) => (
                <div
                  key={p.id}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDropTargetIdx(idx);
                  }}
                  onDrop={() => onDropPage(idx)}
                  onDragEnd={() => {
                    setDragIdx(null);
                    setDropTargetIdx(null);
                  }}
                  class={`group relative flex cursor-grab flex-col rounded-xl border bg-white p-2 transition active:cursor-grabbing dark:bg-slate-900 ${
                    dropTargetIdx === idx
                      ? 'border-teal-500 ring-2 ring-teal-500/30'
                      : p.selected
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 hover:border-teal-400 dark:border-slate-800'
                  }`}
                >
                  <div class="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                    {p.isBlank ? (
                      <span class="text-[11px] font-medium text-slate-400">Blank Page</span>
                    ) : p.thumbUrl ? (
                      <img
                        src={p.thumbUrl}
                        alt={p.label}
                        class="max-h-full max-w-full object-contain transition-transform"
                        style={{ transform: `rotate(${p.rotation}deg)` }}
                        draggable={false}
                      />
                    ) : (
                      <span class="text-[11px] text-slate-400">Rendering…</span>
                    )}

                    {/* Hover controls */}
                    <div class="absolute right-1.5 bottom-1.5 flex gap-1 opacity-0 transition group-hover:opacity-100">
                      <button
                        type="button"
                        aria-label="Rotate page 90 degrees"
                        onClick={() => setPages((prev) => prev.map((it) => (it.id === p.id ? { ...it, rotation: (it.rotation + 90) % 360 } : it)))}
                        class="cursor-pointer rounded bg-slate-900/80 p-1 text-white hover:bg-teal-600"
                      >
                        <IconRotate size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove page"
                        onClick={() => setPages((prev) => prev.filter((it) => it.id !== p.id))}
                        class="cursor-pointer rounded bg-slate-900/80 p-1 text-white hover:bg-rose-600"
                      >
                        <IconTrash size={13} />
                      </button>
                    </div>
                    <span class="absolute top-1.5 left-1.5 rounded bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                      {idx + 1}
                    </span>
                  </div>
                  <p class="mt-1.5 truncate text-[10px] font-medium text-slate-600 dark:text-slate-400" title={p.label}>
                    {p.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Right Output Pipeline Drawer (4/12) */}
            <aside class="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
              <div class="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <p class="text-[10px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Live Estimated Output
                </p>
                <p class="mt-1 text-sm font-bold text-slate-900 tabular-nums dark:text-slate-50">
                  {formatBytes(totalInputBytes)} → {outputBytes ? formatBytes(outputBytes.byteLength) : `~${formatBytes(estimatedBytes)}`}
                </p>
                <p class="mt-0.5 text-[11px] text-teal-700 dark:text-teal-400">
                  {pages.length} page(s){keepBookmarks && bookmarkCount > 0 ? ` · ${bookmarkCount} bookmarks kept` : ''}
                </p>
              </div>

              <button
                type="button"
                disabled={Boolean(progress)}
                onClick={handleMerge}
                data-testid="merge-download-btn"
                class="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950"
              >
                <IconDownload size={16} />
                Merge & Download PDF
              </button>

              <div class="mt-4">
                <CollapsibleSection title="Compression" badge={compression}>
                  <div class="space-y-1.5 text-xs">
                    {[
                      { id: 'lossless', label: 'Lossless QPDF + Linearize' },
                      { id: 'balanced', label: 'Balanced (~150 DPI)' },
                      { id: 'none', label: 'None (Fastest)' },
                    ].map((opt) => (
                      <label key={opt.id} class="flex cursor-pointer items-center gap-2 text-slate-700 dark:text-slate-300">
                        <input
                          type="radio"
                          name="merge-comp"
                          checked={compression === opt.id}
                          onChange={() => setCompression(opt.id as typeof compression)}
                          class="accent-teal-600"
                        />
                        {opt.label}
                      </label>
                    ))}
                  </div>
                </CollapsibleSection>

                <CollapsibleSection title="Security & Structure" badge={stripMetadata ? 'XMP Scrub ON' : undefined}>
                  <label class="flex cursor-pointer items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                    <span>Keep /Outlines Bookmarks</span>
                    <input type="checkbox" checked={keepBookmarks} onChange={(e) => setKeepBookmarks(e.currentTarget.checked)} class="h-4 w-4 accent-teal-600" />
                  </label>
                  <label class="flex cursor-pointer items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                    <span>Strip Info + XMP Metadata</span>
                    <input type="checkbox" checked={stripMetadata} onChange={(e) => setStripMetadata(e.currentTarget.checked)} class="h-4 w-4 accent-teal-600" />
                  </label>
                  <div class="space-y-1 pt-1">
                    <label class="text-[11px] font-medium text-slate-600 dark:text-slate-400">Optional AES-256 Lock Password</label>
                    <input
                      type="password"
                      value={encryptPassword}
                      onInput={(e) => setEncryptPassword(e.currentTarget.value)}
                      placeholder="Leave empty for unlocked"
                      class="w-full rounded-lg border border-slate-300 bg-transparent px-2.5 py-1.5 text-xs dark:border-slate-700"
                    />
                  </div>
                </CollapsibleSection>
              </div>
            </aside>
          </div>

          {outputBytes && (
            <ChainBar
              sourceTool="pdf-merge"
              targetSlugs={pdfMergeManifest.chainTargets}
              getFiles={() => [new File([outputBytes as BlobPart], 'merged-allmytools.pdf', { type: 'application/pdf' })]}
            />
          )}
        </div>
      )}

      {pendingLocked && (
        <UnlockPdfModal
          fileName={pendingLocked.file.name}
          error={pendingLocked.error}
          onCancel={() => setPendingLocked(null)}
          onSubmit={(pw) => addFiles([pendingLocked.file], pw)}
        />
      )}
    </div>
  );
}
