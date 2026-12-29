import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB, getToolLiteById } from '@allmytools/core-shell/client';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  StudioHeader,
  AlertBanner,
  ExportNotice,
  WindowDropOverlay,
  ProgressBanner,
  ChainBar,
  UnlockPdfModal,
  triggerBlobDownload,
  stripExt,
  getEarlyDroppedFiles,
  IconDownload,
  IconZoomIn,
  IconClose,
} from '@allmytools/ui-primitives';
const pdfToJpgManifest = getToolLiteById('pdf-to-jpg')!;

export interface PdfToJpgStudioProps {
  initialConfig?: Record<string, unknown>;
}

type ImgFmt = 'jpeg' | 'png' | 'webp';
type ConvertMode = 'pages' | 'embedded';

interface EmbeddedAsset {
  index: number;
  name: string;
  width: number;
  height: number;
  mime: 'image/jpeg' | 'image/png';
  bytes: Uint8Array;
  url: string;
}

export default function PdfToJpgStudio({ initialConfig }: PdfToJpgStudioProps) {
  const initFmtRaw = (initialConfig?.format as string) || 'jpeg';
  const initFmt: ImgFmt = initFmtRaw === 'png' ? 'png' : initFmtRaw === 'webp' ? 'webp' : 'jpeg';
  const initDpi = Number(initialConfig?.dpi) || 150;

  const [file, setFile] = useState<File | null>(null);
  const [rawBytes, setRawBytes] = useState<Uint8Array | null>(null);
  const [convertMode, setConvertMode] = useState<ConvertMode>('pages');
  const [pageCount, setPageCount] = useState(0);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [embeddedImages, setEmbeddedImages] = useState<EmbeddedAsset[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [rangeText, setRangeText] = useState('');
  const [format, setFormat] = useState<ImgFmt>(initFmt);
  const [dpi, setDpi] = useState(initDpi);
  const [quality, setQuality] = useState(Number(initialConfig?.quality) || 0.9);
  const [transparentPng, setTransparentPng] = useState(false);
  const [lightbox, setLightbox] = useState<{ title: string; url: string } | null>(null);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);
  const [exportedFiles, setExportedFiles] = useState<File[]>([]);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number; detail?: string } | null>(null);

  const poolRef = useRef<{
    load: (b: Uint8Array, pw?: string) => Promise<number>;
    renderThumbnail: (p: number, w?: number) => Promise<string>;
    renderPageToBlob: (
      p: number,
      dpi: number,
      fmt: ImgFmt,
      q: number,
      opts?: { transparent?: boolean }
    ) => Promise<{ blob: Blob; width: number; height: number }>;
    dispose: () => void;
  } | null>(null);
  const sessionRef = useRef(0);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfToJpgManifest), []);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) loadFile(early[0]);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.[0]) loadFile(res.files[0]);
      });
    }
    return () => {
      sessionRef.current++;
      poolRef.current?.dispose();
    };
  }, []);

  const revokeEmbedded = (list: EmbeddedAsset[]) => {
    for (const img of list) URL.revokeObjectURL(img.url);
  };

  const loadFile = async (f: File, password?: string) => {
    const sid = ++sessionRef.current;
    revokeEmbedded(embeddedImages);
    setEmbeddedImages([]);
    setError(null);
    setThumbs({});
    setExportedFiles([]);
    setLastExport(null);
    setProgress({ percent: 15, message: `Opening ${f.name} locally…` });
    try {
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const { loadPdfResilient, extractEmbeddedImages } = await import('@allmytools/pdf-shared-engine');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      if (sessionRef.current !== sid) return;

      const pool = new PdfThumbnailPool();
      const count = await pool.load(normalizedBytes);
      poolRef.current?.dispose();
      poolRef.current = pool;
      setFile(f);
      setRawBytes(normalizedBytes);
      setPageCount(count);
      setSelected(new Set(Array.from({ length: count }, (_, i) => i + 1)));
      setPendingLocked(null);

      // Extract embedded native images in background for Extract Embedded mode
      extractEmbeddedImages(normalizedBytes)
        .then((extracted) => {
          if (sessionRef.current !== sid) return;
          setEmbeddedImages(
            extracted.map((img) => ({
              ...img,
              url: URL.createObjectURL(new Blob([img.bytes as BlobPart], { type: img.mime })),
            }))
          );
        })
        .catch(() => {});

      for (let p = 1; p <= Math.min(count, 60); p++) {
        if (sessionRef.current !== sid) return;
        const url = await pool.renderThumbnail(p, 195);
        setThumbs((prev) => ({ ...prev, [p]: url }));
      }
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      if (/PDF_ENCRYPTED|WRONG_PASSWORD|password/i.test(msg)) {
        return setPendingLocked({ file: f, error: password ? 'Incorrect password.' : undefined });
      }
      setError(msg);
    }
  };

  const togglePage = (p: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  };

  const applyRangeSelect = async () => {
    if (!rangeText.trim()) return;
    setError(null);
    try {
      const { parsePageRanges } = await import('@allmytools/pdf-shared-engine');
      const pages = parsePageRanges(rangeText, pageCount).flat().map((z) => z + 1);
      setSelected(new Set(pages));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid page range.');
    }
  };

  const exportSinglePage = async (p: number) => {
    if (!poolRef.current || !file) return;
    setProgress({ percent: 45, message: `Rendering page ${p} at ${dpi} DPI…` });
    try {
      const ext = format === 'jpeg' ? 'jpg' : format;
      const { blob } = await poolRef.current.renderPageToBlob(p, dpi, format, quality, { transparent: transparentPng });
      const name = `${stripExt(file.name)}-page-${String(p).padStart(2, '0')}.${ext}`;
      triggerBlobDownload(blob, name, blob.type);
      setLastExport({ fileName: name, sizeBytes: blob.size, detail: `${dpi} DPI` });
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Page export failed.');
    }
  };

  const handleExport = async () => {
    if (!file) return;
    if (convertMode === 'embedded') {
      if (!embeddedImages.length) return;
      const outFiles = embeddedImages.map((img) => new File([img.bytes as BlobPart], `${stripExt(file.name)}-${img.name}`, { type: img.mime }));
      setExportedFiles(outFiles);
      if (outFiles.length === 1) {
        triggerBlobDownload(outFiles[0], outFiles[0].name, outFiles[0].type);
        setLastExport({ fileName: outFiles[0].name, sizeBytes: outFiles[0].size, detail: 'Native embedded image' });
      } else {
        const { zipSync } = await import('@allmytools/pdf-shared-engine');
        const map: Record<string, Uint8Array> = {};
        for (const img of embeddedImages) map[`${stripExt(file.name)}-${img.name}`] = img.bytes;
        const zip = zipSync(map, { level: 0 });
        const zipName = `${stripExt(file.name)}-embedded-images.zip`;
        triggerBlobDownload(zip, zipName, 'application/zip');
        setLastExport({ fileName: zipName, sizeBytes: zip.byteLength, detail: `${embeddedImages.length} native images` });
      }
      return;
    }

    if (!poolRef.current || selected.size === 0) return;
    const list = [...selected].sort((a, b) => a - b);
    const ext = format === 'jpeg' ? 'jpg' : format;
    const outFiles: File[] = [];

    try {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        setProgress({ percent: Math.round(((i + 0.5) / list.length) * 90), message: `Rendering page ${p} at ${dpi} DPI (${format.toUpperCase()})…` });
        const { blob } = await poolRef.current.renderPageToBlob(p, dpi, format, quality, { transparent: transparentPng });
        outFiles.push(new File([blob], `${stripExt(file.name)}-page-${String(p).padStart(2, '0')}.${ext}`, { type: blob.type }));
      }
      setExportedFiles(outFiles);
      if (outFiles.length === 1) {
        triggerBlobDownload(outFiles[0], outFiles[0].name, outFiles[0].type);
        setLastExport({ fileName: outFiles[0].name, sizeBytes: outFiles[0].size, detail: `${dpi} DPI` });
      } else {
        const { zipSync } = await import('@allmytools/pdf-shared-engine');
        const map: Record<string, Uint8Array> = {};
        for (const f of outFiles) map[f.name] = new Uint8Array(await f.arrayBuffer());
        const zip = zipSync(map, { level: 0 });
        const zipName = `${stripExt(file.name)}-${dpi}dpi-${ext}.zip`;
        triggerBlobDownload(zip, zipName, 'application/zip');
        setLastExport({ fileName: zipName, sizeBytes: zip.byteLength, detail: `${outFiles.length} images · ${dpi} DPI` });
      }
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleReset = () => {
    sessionRef.current++;
    poolRef.current?.dispose();
    poolRef.current = null;
    revokeEmbedded(embeddedImages);
    setEmbeddedImages([]);
    setFile(null);
    setRawBytes(null);
    setPageCount(0);
    setThumbs({});
    setSelected(new Set());
    setExportedFiles([]);
    setLastExport(null);
    setLightbox(null);
    setError(null);
  };

  return (
    <div class="space-y-4">
      {file && (
        <StudioHeader
          meta={`${file.name} · ${convertMode === 'pages' ? `${selected.size}/${pageCount} page(s)` : `${embeddedImages.length} embedded photo(s)`} · ${formatBytes(rawBytes?.byteLength || file.size)}`}
          telemetryLabel={progress ? 'Local · Rendering' : convertMode === 'pages' ? `Local · ${dpi} DPI` : 'Local · Native Image Extract'}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={handleReset}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a PDF to convert to images, or paste (Ctrl+V)"
          subtitle="Render vector PDF pages at up to 600 DPI (JPG, PNG, WebP) OR extract original embedded photos natively."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF to convert to images locally" />
          {lastExport && <ExportNotice fileName={lastExport.fileName} sizeBytes={lastExport.sizeBytes} detail={lastExport.detail} />}

          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Preview Grid */}
            <div class="lg:col-span-8">
              {convertMode === 'pages' ? (
                <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => {
                    const isSel = selected.has(p);
                    return (
                      <div
                        key={p}
                        onClick={() => togglePage(p)}
                        class={`group relative flex cursor-pointer flex-col rounded-xl border bg-surface p-2 text-left transition-colors duration-100 ${
                          isSel ? 'border-accent ring-2 ring-accent/20' : 'border-line opacity-60 hover:opacity-100'
                        }`}
                      >
                        <div class="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-surface-subtle">
                          {thumbs[p] ? <img src={thumbs[p]} alt={`Page ${p}`} class="max-h-full max-w-full object-contain" /> : <span class="font-mono text-xs text-ink-muted">p.{p}</span>}
                          <div class="absolute right-1.5 bottom-1.5 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
                            {thumbs[p] && (
                              <button type="button" aria-label={`Zoom page ${p}`} onClick={() => setLightbox({ title: `Page ${p}`, url: thumbs[p] })} class="cursor-pointer rounded bg-black/80 p-1.5 text-white hover:bg-accent"><IconZoomIn size={12} /></button>
                            )}
                            <button type="button" aria-label={`Download page ${p}`} onClick={() => exportSinglePage(p)} class="cursor-pointer rounded bg-black/80 p-1.5 text-white hover:bg-accent"><IconDownload size={12} /></button>
                          </div>
                        </div>
                        <span class="mt-1.5 flex items-center justify-between font-mono text-[11px] font-semibold text-ink-2 tabular-nums">
                          <span>Page {p}</span>
                          {isSel && <span class="text-accent-text">●</span>}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : embeddedImages.length === 0 ? (
                <div class="rounded-xl border border-line bg-surface p-8 text-center">
                  <p class="text-sm font-semibold text-ink">No extractable raster images found</p>
                  <p class="mt-1 text-xs text-ink-muted">This PDF appears to be vector-only or uses unsupported mask encodings. Switch to <strong>Render Pages</strong> to export crisp images at up to 600 DPI.</p>
                </div>
              ) : (
                <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {embeddedImages.map((img) => (
                    <div key={img.index} class="flex flex-col rounded-xl border border-line bg-surface p-2.5">
                      <div class="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-surface-subtle">
                        <img src={img.url} alt={img.name} class="max-h-full max-w-full object-contain" />
                      </div>
                      <div class="mt-2 flex items-center justify-between gap-2 text-[11px]">
                        <span class="truncate font-mono text-ink-2">{img.width}×{img.height}</span>
                        <button
                          type="button"
                          onClick={() => triggerBlobDownload(img.bytes, `${stripExt(file.name)}-${img.name}`, img.mime)}
                          class="cursor-pointer rounded border border-line-strong px-2 py-0.5 font-semibold text-ink hover:border-accent hover:text-accent-text"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Controls */}
            <aside class="shadow-workbench h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-4">
              <div>
                <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Extraction Mode</p>
                <div class="grid grid-cols-2 gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setConvertMode('pages')}
                    class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-semibold ${convertMode === 'pages' ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}
                  >
                    Render Pages
                  </button>
                  <button
                    type="button"
                    onClick={() => setConvertMode('embedded')}
                    class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-semibold ${convertMode === 'embedded' ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}
                  >
                    Embedded ({embeddedImages.length})
                  </button>
                </div>
              </div>

              {convertMode === 'pages' && (
                <>
                  <div>
                    <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Output Format</p>
                    <div class="grid grid-cols-3 gap-1.5 text-xs">
                      {(['jpeg', 'png', 'webp'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setFormat(f)}
                          class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-mono font-semibold uppercase ${
                            format === f ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'
                          }`}
                        >
                          {f === 'jpeg' ? 'JPG' : f}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Resolution</p>
                    <div class="grid grid-cols-4 gap-1.5 text-xs">
                      {[72, 150, 300, 600].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDpi(d)}
                          class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-mono text-[11px] font-semibold tabular-nums ${
                            dpi === d ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  {format === 'png' ? (
                    <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                      <span>Transparent Page Backdrop</span>
                      <input type="checkbox" checked={transparentPng} onChange={(e) => setTransparentPng(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
                    </label>
                  ) : (
                    <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                      <span>Quality</span>
                      <input type="range" min={50} max={100} value={Math.round(quality * 100)} onInput={(e) => setQuality(Number(e.currentTarget.value) / 100)} class="w-28 accent-accent" />
                      <span class="w-9 text-right font-mono tabular-nums">{Math.round(quality * 100)}%</span>
                    </label>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      applyRangeSelect();
                    }}
                    class="flex gap-1.5"
                  >
                    <input
                      type="text"
                      value={rangeText}
                      onInput={(e) => setRangeText(e.currentTarget.value)}
                      placeholder="Range: 1-3, 5"
                      class="w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                    />
                    <button type="submit" class="shrink-0 cursor-pointer rounded-lg border border-line-strong px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent">Apply</button>
                  </form>
                </>
              )}

              <button
                type="button"
                disabled={Boolean(progress) || (convertMode === 'pages' ? selected.size === 0 : embeddedImages.length === 0)}
                onClick={handleExport}
                class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                {convertMode === 'pages'
                  ? `Export ${selected.size} ${selected.size === 1 ? 'Image' : 'Images (.ZIP)'}`
                  : `Extract ${embeddedImages.length} Embedded ${embeddedImages.length === 1 ? 'Image' : 'Images (.ZIP)'}`}
              </button>

              {convertMode === 'pages' && (
                <div class="flex justify-between text-xs text-ink-muted">
                  <button type="button" onClick={() => setSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1)))} class="cursor-pointer hover:text-ink hover:underline">Select All</button>
                  <button type="button" onClick={() => setSelected(new Set())} class="cursor-pointer hover:text-ink hover:underline">Clear Selection</button>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {exportedFiles.length > 0 && (
        <ChainBar sourceTool="pdf-to-jpg" targetSlugs={pdfToJpgManifest.chainTargets} getFiles={() => exportedFiles} />
      )}

      {lightbox && (
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={() => setLightbox(null)}>
          <div class="relative max-h-[90vh] max-w-2xl rounded-2xl border border-line bg-surface p-4" onClick={(e) => e.stopPropagation()}>
            <div class="mb-2 flex items-center justify-between">
              <span class="font-mono text-xs font-semibold text-ink">{lightbox.title}</span>
              <button type="button" onClick={() => setLightbox(null)} aria-label="Close preview" class="cursor-pointer rounded p-1 text-ink-muted hover:text-ink"><IconClose size={16} /></button>
            </div>
            <img src={lightbox.url} alt={lightbox.title} class="max-h-[75vh] rounded-lg object-contain" />
          </div>
        </div>
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
