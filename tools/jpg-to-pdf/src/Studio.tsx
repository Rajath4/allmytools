import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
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
import { jpgToPdfManifest } from '../manifest';

export interface JpgToPdfStudioProps {
  initialConfig?: Record<string, unknown>;
}

interface ImgItem {
  id: string;
  file: File;
  url: string;
  rotation: number;
}

type PageSize = 'a4' | 'letter' | 'fit';
type Orientation = 'auto' | 'portrait' | 'landscape';

export default function JpgToPdfStudio({ initialConfig }: JpgToPdfStudioProps) {
  const [items, setItems] = useState<ImgItem[]>([]);
  const [pageSize, setPageSize] = useState<PageSize>(((initialConfig?.pageSize as PageSize) || 'a4'));
  const [orientation, setOrientation] = useState<Orientation>(((initialConfig?.orientation as Orientation) || 'auto'));
  const [marginPt, setMarginPt] = useState<number>(initialConfig?.marginPt !== undefined ? Number(initialConfig.marginPt) : 24);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const addRef = useRef<HTMLInputElement>(null);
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
  }, []);

  const addImages = (files: File[]) => {
    setError(null);
    setOutputBytes(null);
    const imgs = files.filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|bmp)$/i.test(f.name));
    if (!imgs.length) return setError('Please drop supported image files (JPG, PNG, WebP, AVIF, BMP).');
    setItems((prev) => [
      ...prev,
      ...imgs.slice(0, 50 - prev.length).map((f) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        file: f,
        url: URL.createObjectURL(f),
        rotation: 0,
      })),
    ]);
  };

  const handleBuild = async () => {
    if (!items.length) return;
    setError(null);
    setProgress({ percent: 15, message: 'Building PDF from images locally…' });

    try {
      const { PDFDocument } = await import('@allmytools/pdf-shared-engine');
      const doc = await PDFDocument.create();

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        setProgress({ percent: 15 + Math.round((i / items.length) * 75), message: `Embedding ${it.file.name} (${i + 1}/${items.length})…` });

        // Decode with automatic EXIF orientation + optional rotation
        const bmp = await createImageBitmap(it.file, { imageOrientation: 'from-image' });
        const rot = it.rotation % 360;
        const swap = rot === 90 || rot === 270;
        const cw = swap ? bmp.height : bmp.width;
        const ch = swap ? bmp.width : bmp.height;

        const isLosslessPng = it.file.type === 'image/png' && rot === 0;
        let embedded;

        if (isLosslessPng) {
          embedded = await doc.embedPng(new Uint8Array(await it.file.arrayBuffer()));
        } else if (it.file.type === 'image/jpeg' && rot === 0) {
          // Draw through canvas only if needed for EXIF normalization? Actually browser createImageBitmap already applies EXIF
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          canvas.getContext('2d')!.drawImage(bmp, 0, 0);
          const jpgBlob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/jpeg', 0.92));
          embedded = await doc.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
        } else {
          // Off-thread transcode WebP / AVIF / BMP / rotated images
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext('2d')!;
          ctx.translate(cw / 2, ch / 2);
          ctx.rotate((rot * Math.PI) / 180);
          ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
          const hasAlpha = it.file.type === 'image/png' || it.file.type === 'image/webp';
          if (hasAlpha) {
            const pngBlob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/png'));
            embedded = await doc.embedPng(new Uint8Array(await pngBlob.arrayBuffer()));
          } else {
            const jpgBlob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/jpeg', 0.92));
            embedded = await doc.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
          }
        }
        bmp.close();

        let pw: number;
        let ph: number;
        if (pageSize === 'fit') {
          pw = embedded.width + marginPt * 2;
          ph = embedded.height + marginPt * 2;
        } else {
          const base = pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
          const isLandscape = orientation === 'landscape' || (orientation === 'auto' && embedded.width > embedded.height);
          pw = isLandscape ? base[1] : base[0];
          ph = isLandscape ? base[0] : base[1];
        }

        const page = doc.addPage([pw, ph]);
        const availW = Math.max(10, pw - marginPt * 2);
        const availH = Math.max(10, ph - marginPt * 2);
        const scale = Math.min(availW / embedded.width, availH / embedded.height);
        const dw = embedded.width * scale;
        const dh = embedded.height * scale;
        page.drawImage(embedded, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
      }

      const bytes = new Uint8Array(await doc.save({ useObjectStreams: true }));
      setOutputBytes(bytes);
      setProgress(null);
      triggerBlobDownload(bytes, 'images-to-pdf-allmytools.pdf', 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'PDF creation failed.');
    }
  };

  const handleReset = () => {
    for (const it of items) URL.revokeObjectURL(it.url);
    setItems([]);
    setOutputBytes(null);
    setError(null);
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          items.length
            ? `${items.length} image(s) queued · ${pageSize.toUpperCase()} · ${marginPt}pt margin`
            : 'Auto-EXIF upright · WebP & AVIF decode · A4 / US Letter / Fit'
        }
        telemetryLabel={progress ? 'Local · Building PDF' : 'Local · PDF Builder Ready'}
        telemetryTone={progress ? 'compute' : 'ready'}
        onReset={items.length ? handleReset : undefined}
      />

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {items.length === 0 ? (
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp"
          multiple
          maxFileSizeMB={maxSizeMB}
          maxBatchCount={50}
          title="Drop up to 50 images to convert to PDF, or paste (Ctrl+V)"
          subtitle="JPG, PNG, WebP, AVIF, BMP · Auto-EXIF upright rotation and drag reordering."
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
              detail={`${items.length} page(s)`}
            />
          )}
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="space-y-3 lg:col-span-8">
            <div class="flex items-center justify-between">
              <button
                type="button"
                onClick={() => addRef.current?.click()}
                class="min-h-[34px] cursor-pointer rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors duration-100 hover:border-ink/40"
              >
                + Add Images ({items.length}/50)
              </button>
              <input ref={addRef} type="file" accept="image/*" multiple class="sr-only" onChange={(e) => { if (e.currentTarget.files?.length) addImages(Array.from(e.currentTarget.files)); e.currentTarget.value = ''; }} />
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
                    <img src={it.url} alt={it.file.name} class="max-h-full max-w-full object-contain" style={{ transform: `rotate(${it.rotation}deg)` }} draggable={false} />
                    <div class="absolute right-1 bottom-1 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                      <button type="button" aria-label="Rotate image 90 degrees" onClick={() => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, rotation: (x.rotation + 90) % 360 } : x)))} class="cursor-pointer rounded bg-black/80 p-1.5 text-white hover:bg-accent"><IconRotate size={12} /></button>
                      <button type="button" aria-label="Remove image" onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))} class="cursor-pointer rounded bg-black/80 p-1.5 text-white hover:bg-danger"><IconTrash size={12} /></button>
                    </div>
                  </div>
                  <p class="mt-1.5 truncate font-mono text-[10px] font-medium text-ink-muted tabular-nums">
                    {idx + 1}. {it.file.name} ({formatBytes(it.file.size)})
                  </p>
                </div>
              ))}
            </div>
          </div>

          <aside class="h-fit space-y-4 rounded-xl border border-line bg-surface p-4 lg:col-span-4">
            <div>
              <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Page Size</p>
              <div class="grid grid-cols-3 gap-1.5 text-xs">
                {[
                  { id: 'a4', label: 'A4' },
                  { id: 'letter', label: 'Letter' },
                  { id: 'fit', label: 'Fit Image' },
                ].map((s) => (
                  <button key={s.id} type="button" onClick={() => setPageSize(s.id as PageSize)} class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-semibold ${pageSize === s.id ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {pageSize !== 'fit' && (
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
            )}

            <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
              <span>Margins</span>
              <input type="range" min={0} max={72} step={6} value={marginPt} onInput={(e) => setMarginPt(Number(e.currentTarget.value))} class="w-28 accent-accent" />
              <span class="w-10 text-right font-mono tabular-nums">{marginPt} pt</span>
            </label>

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
