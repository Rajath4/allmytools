import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB, getToolLiteById } from '@allmytools/core-shell/client';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  CollapsibleSection,
  StudioHeader,
  AlertBanner,
  ExportNotice,
  WindowDropOverlay,
  ProgressBanner,
  ChainBar,
  triggerBlobDownload,
  getEarlyDroppedFiles,
  IconDownload,
  IconRotate,
  IconTrash,
} from '@allmytools/ui-primitives';
const jpgToPdfManifest = getToolLiteById('jpg-to-pdf')!;

export interface JpgToPdfStudioProps {
  initialConfig?: Record<string, unknown>;
}

interface ImgItem {
  id: string;
  file: File;
  url: string;
  rotation: number;
}

type PageSize = 'a4' | 'letter' | 'legal' | 'a3' | 'fit';
type Orientation = 'auto' | 'portrait' | 'landscape';
type FitMode = 'contain' | 'cover';

const PAGE_DIMENSIONS: Record<Exclude<PageSize, 'fit'>, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
  legal: [612, 1008],
  a3: [841.89, 1190.55],
};

export default function JpgToPdfStudio({ initialConfig }: JpgToPdfStudioProps) {
  const [items, setItems] = useState<ImgItem[]>([]);
  const [pageSize, setPageSize] = useState<PageSize>((initialConfig?.pageSize as PageSize) || 'a4');
  const [orientation, setOrientation] = useState<Orientation>((initialConfig?.orientation as Orientation) || 'auto');
  const [fitMode, setFitMode] = useState<FitMode>('contain');
  const [perPage, setPerPage] = useState<1 | 2 | 4>(1);
  const [marginPt, setMarginPt] = useState<number>(initialConfig?.marginPt !== undefined ? Number(initialConfig.marginPt) : 24);
  const [jpegQuality, setJpegQuality] = useState<number>(0.92);
  const [bgColor, setBgColor] = useState<string>('#ffffff');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [outputPageCount, setOutputPageCount] = useState(0);
  const addRef = useRef<HTMLInputElement>(null);
  const urlsRef = useRef<string[]>([]);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(jpgToPdfManifest), []);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) addImages(early);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.length) addImages(res.files);
      });
    }
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const addImages = (files: File[]) => {
    setError(null);
    setOutputBytes(null);
    const imgs = files.filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|bmp)$/i.test(f.name));
    if (!imgs.length) return setError('Please drop supported image files (JPG, PNG, WebP, AVIF, BMP).');
    setItems((prev) => {
      const additions = imgs.slice(0, Math.max(0, 50 - prev.length)).map((f) => {
        const url = URL.createObjectURL(f);
        urlsRef.current.push(url);
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          file: f,
          url,
          rotation: 0,
        };
      });
      return [...prev, ...additions];
    });
  };

  const handleBuild = async () => {
    if (!items.length) return;
    setError(null);
    setProgress({ percent: 10, message: 'Building PDF from images locally…' });

    try {
      const { PDFDocument, hexToRgb } = await import('@allmytools/pdf-shared-engine');
      const doc = await PDFDocument.create();
      const fillRgb = bgColor !== '#ffffff' ? hexToRgb(bgColor) : null;

      // Step 1: Embed all images (with EXIF auto-rotation & user rotation)
      const embeddedList: Array<{ img: Awaited<ReturnType<typeof doc.embedJpg>>; width: number; height: number }> = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        setProgress({
          percent: 12 + Math.round((i / items.length) * 70),
          message: `Embedding ${it.file.name} (${i + 1}/${items.length})…`,
        });

        const bmp = await createImageBitmap(it.file, { imageOrientation: 'from-image' });
        const rot = it.rotation % 360;
        const swap = rot === 90 || rot === 270;
        const cw = swap ? bmp.height : bmp.width;
        const ch = swap ? bmp.width : bmp.height;

        const isLosslessPng = it.file.type === 'image/png' && rot === 0 && jpegQuality >= 0.98;
        let embedded;

        if (isLosslessPng) {
          embedded = await doc.embedPng(new Uint8Array(await it.file.arrayBuffer()));
        } else {
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext('2d')!;
          const hasAlpha = (it.file.type === 'image/png' || it.file.type === 'image/webp') && jpegQuality >= 0.98;
          if (!hasAlpha) {
            ctx.fillStyle = bgColor;
            ctx.fillRect(0, 0, cw, ch);
          }
          ctx.translate(cw / 2, ch / 2);
          ctx.rotate((rot * Math.PI) / 180);
          ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
          if (hasAlpha) {
            const pngBlob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/png'));
            embedded = await doc.embedPng(new Uint8Array(await pngBlob.arrayBuffer()));
          } else {
            const jpgBlob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/jpeg', jpegQuality));
            embedded = await doc.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
          }
        }
        bmp.close();
        embeddedList.push({ img: embedded, width: embedded.width, height: embedded.height });
      }

      // Step 2: Lay out pages (1, 2, or 4 images per sheet)
      const effectivePerPage = pageSize === 'fit' ? 1 : perPage;
      for (let i = 0; i < embeddedList.length; i += effectivePerPage) {
        const group = embeddedList.slice(i, i + effectivePerPage);
        let pw: number;
        let ph: number;

        if (pageSize === 'fit') {
          pw = group[0].width + marginPt * 2;
          ph = group[0].height + marginPt * 2;
        } else {
          const base = PAGE_DIMENSIONS[pageSize];
          const isLandscape =
            orientation === 'landscape' ||
            (orientation === 'auto' && group.length === 1 && group[0].width > group[0].height);
          pw = isLandscape ? base[1] : base[0];
          ph = isLandscape ? base[0] : base[1];
        }

        const page = doc.addPage([pw, ph]);
        if (fillRgb) {
          page.drawRectangle({ x: 0, y: 0, width: pw, height: ph, color: fillRgb });
        }

        const gap = Math.max(8, marginPt * 0.5);
        const cols = effectivePerPage === 4 ? 2 : effectivePerPage === 2 && pw > ph ? 2 : 1;
        const rows = effectivePerPage === 4 ? 2 : effectivePerPage === 2 && pw <= ph ? 2 : 1;
        const cellW = Math.max(10, (pw - marginPt * 2 - gap * (cols - 1)) / cols);
        const cellH = Math.max(10, (ph - marginPt * 2 - gap * (rows - 1)) / rows);

        group.forEach((entry, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const cellX = marginPt + col * (cellW + gap);
          const cellY = ph - marginPt - (row + 1) * cellH - row * gap;

          const scale =
            fitMode === 'cover' && effectivePerPage === 1
              ? Math.max(cellW / entry.width, cellH / entry.height)
              : Math.min(cellW / entry.width, cellH / entry.height);
          const dw = entry.width * scale;
          const dh = entry.height * scale;
          page.drawImage(entry.img, {
            x: cellX + (cellW - dw) / 2,
            y: cellY + (cellH - dh) / 2,
            width: dw,
            height: dh,
          });
        });
      }

      const bytes = new Uint8Array(await doc.save({ useObjectStreams: true }));
      setOutputBytes(bytes);
      setOutputPageCount(doc.getPageCount());
      setProgress(null);
      triggerBlobDownload(bytes, 'images-to-pdf-allmytools.pdf', 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'PDF creation failed.');
    }
  };

  const handleReset = () => {
    for (const it of items) URL.revokeObjectURL(it.url);
    urlsRef.current = [];
    setItems([]);
    setOutputBytes(null);
    setOutputPageCount(0);
    setError(null);
  };

  const estimatedSheets = pageSize === 'fit' ? items.length : Math.ceil(items.length / perPage);

  return (
    <div class="space-y-4">
      {items.length > 0 && (
        <StudioHeader
          meta={`${items.length} image(s) → ${estimatedSheets} PDF page(s) · ${pageSize.toUpperCase()} · ${marginPt}pt margin`}
          telemetryLabel={progress ? 'Local · Building PDF' : 'Local · PDF Builder Ready'}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={handleReset}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {items.length === 0 ? (
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp"
          multiple
          maxFileSizeMB={maxSizeMB}
          maxBatchCount={50}
          title="Drop up to 50 images to convert to PDF, or paste (Ctrl+V)"
          subtitle="JPG, PNG, WebP, AVIF, BMP · A4/Letter/Legal/A3/Fit, 1–4 images per sheet, auto-EXIF upright rotation."
          ctaLabel="Select Images"
          sampleLabel="Try Sample Portrait"
          sampleUrl="/samples/sample-portrait.jpg"
          sampleName="sample-portrait.jpg"
          onFiles={addImages}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={addImages} label="Drop images to append to this PDF" />
          {outputBytes && (
            <ExportNotice
              fileName="images-to-pdf-allmytools.pdf"
              sizeBytes={outputBytes.byteLength}
              detail={`${outputPageCount} page(s)`}
            />
          )}

          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div class="space-y-3 lg:col-span-8">
              <div class="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2">
                <button
                  type="button"
                  onClick={() => addRef.current?.click()}
                  class="min-h-[34px] cursor-pointer rounded-lg bg-action px-3 py-1.5 text-xs font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover"
                >
                  + Add Images ({items.length}/50)
                </button>
                <input ref={addRef} type="file" accept="image/*" multiple class="sr-only" onChange={(e) => { if (e.currentTarget.files?.length) addImages(Array.from(e.currentTarget.files)); e.currentTarget.value = ''; }} />
                <button type="button" onClick={() => setItems((p) => [...p].sort((a, b) => a.file.name.localeCompare(b.file.name)))} class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:border-line-strong hover:text-ink">Sort A–Z</button>
                <button type="button" onClick={() => setItems((p) => [...p].reverse())} class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:border-line-strong hover:text-ink">Reverse</button>
                <button type="button" onClick={() => setItems((p) => p.map((x) => ({ ...x, rotation: (x.rotation + 90) % 360 })))} class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:border-line-strong hover:text-ink">Rotate All 90°</button>
              </div>

              <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {items.map((it, idx) => (
                  <div
                    key={it.id}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIdx === null || dragIdx === idx) return;
                      const next = [...items];
                      const [m] = next.splice(dragIdx, 1);
                      next.splice(idx, 0, m);
                      setItems(next);
                      setDragIdx(null);
                    }}
                    class="group relative flex cursor-grab flex-col rounded-xl border border-line bg-surface p-2 transition-colors duration-100 hover:border-line-strong"
                  >
                    <div class="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-surface-subtle">
                      <img src={it.url} alt={it.file.name} class="max-h-full max-w-full object-contain transition-transform" style={{ transform: `rotate(${it.rotation}deg)` }} draggable={false} />
                      <div class="absolute right-1 bottom-1 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                        <button type="button" aria-label="Rotate image 90 degrees" onClick={() => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, rotation: (x.rotation + 90) % 360 } : x)))} class="cursor-pointer rounded bg-black/80 p-1.5 text-white hover:bg-accent"><IconRotate size={12} /></button>
                        <button type="button" aria-label="Remove image" onClick={() => { URL.revokeObjectURL(it.url); setItems((prev) => prev.filter((x) => x.id !== it.id)); }} class="cursor-pointer rounded bg-black/80 p-1.5 text-white hover:bg-danger"><IconTrash size={12} /></button>
                      </div>
                    </div>
                    <p class="mt-1.5 truncate font-mono text-[10px] font-medium text-ink-muted tabular-nums">
                      {idx + 1}. {it.file.name} ({formatBytes(it.file.size)})
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <aside class="shadow-workbench h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-4">
              <div>
                <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Page Size</p>
                <div class="grid grid-cols-3 gap-1.5 text-xs">
                  {[
                    { id: 'a4', label: 'A4' },
                    { id: 'letter', label: 'Letter' },
                    { id: 'legal', label: 'Legal' },
                    { id: 'a3', label: 'A3' },
                    { id: 'fit', label: 'Fit Image' },
                  ].map((s) => (
                    <button key={s.id} type="button" onClick={() => setPageSize(s.id as PageSize)} class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-semibold ${pageSize === s.id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'} ${s.id === 'fit' ? 'col-span-2' : ''}`}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {pageSize !== 'fit' && (
                <>
                  <div>
                    <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Orientation</p>
                    <div class="grid grid-cols-3 gap-1.5 text-xs">
                      {(['auto', 'portrait', 'landscape'] as const).map((o) => (
                        <button key={o} type="button" onClick={() => setOrientation(o)} class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-medium capitalize ${orientation === o ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}>
                          {o}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Images per Sheet</p>
                    <div class="grid grid-cols-3 gap-1.5 text-xs">
                      {([1, 2, 4] as const).map((n) => (
                        <button key={n} type="button" onClick={() => setPerPage(n)} class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-mono font-semibold ${perPage === n ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}>
                          {n} / page
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                <span>Margins</span>
                <input type="range" min={0} max={72} step={6} value={marginPt} onInput={(e) => setMarginPt(Number(e.currentTarget.value))} class="w-28 accent-accent" />
                <span class="w-10 text-right font-mono tabular-nums">{marginPt} pt</span>
              </label>

              <CollapsibleSection title="Scaling, Quality & Backdrop">
                {pageSize !== 'fit' && perPage === 1 && (
                  <div class="grid grid-cols-2 gap-1.5 text-xs">
                    <button type="button" onClick={() => setFitMode('contain')} class={`min-h-[32px] cursor-pointer rounded-lg border py-1 font-medium ${fitMode === 'contain' ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2'}`}>Fit (Contain)</button>
                    <button type="button" onClick={() => setFitMode('cover')} class={`min-h-[32px] cursor-pointer rounded-lg border py-1 font-medium ${fitMode === 'cover' ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2'}`}>Fill (Cover)</button>
                  </div>
                )}
                <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                  <span>Image Quality</span>
                  <input type="range" min={60} max={100} value={Math.round(jpegQuality * 100)} onInput={(e) => setJpegQuality(Number(e.currentTarget.value) / 100)} class="w-24 accent-accent" />
                  <span class="w-14 text-right font-mono text-[11px] tabular-nums">{jpegQuality >= 0.98 ? 'Lossless' : `${Math.round(jpegQuality * 100)}%`}</span>
                </label>
                <div class="flex items-center justify-between text-xs text-ink-2">
                  <span>Page Color</span>
                  <div class="flex items-center gap-1.5">
                    {['#ffffff', '#f6f6f3', '#141413'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setBgColor(c)}
                        aria-label={`Set page color ${c}`}
                        class={`h-6 w-6 cursor-pointer rounded border ${bgColor === c ? 'border-accent ring-2 ring-accent/30' : 'border-line-strong'}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <input type="color" value={bgColor} onInput={(e) => setBgColor(e.currentTarget.value)} class="h-6 w-7 cursor-pointer rounded border-0" />
                  </div>
                </div>
              </CollapsibleSection>

              <button type="button" disabled={Boolean(progress)} onClick={handleBuild} class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50">
                <IconDownload size={16} />
                Create & Download PDF
              </button>
            </aside>
          </div>
        </div>
      )}

      {outputBytes && (
        <ChainBar sourceTool="jpg-to-pdf" targetSlugs={jpgToPdfManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], 'images-to-pdf-allmytools.pdf', { type: 'application/pdf' })]} />
      )}
    </div>
  );
}
