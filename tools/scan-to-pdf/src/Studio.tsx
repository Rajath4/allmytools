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
  CollapsibleSection,
  triggerBlobDownload,
  getEarlyDroppedFiles,
  IconDownload,
  IconRotate,
  IconTrash,
  ToolIcon,
} from '@allmytools/ui-primitives';
import type { NormalizedQuad, ScanFilter } from './scan-engine';

const manifest = getToolLiteById('scan-to-pdf')!;

interface ScanPage {
  id: string;
  source: Blob;
  jpeg: Uint8Array;
  previewUrl: string;
  width: number;
  height: number;
  rotate: number;
  cropped: boolean;
  customQuad?: NormalizedQuad | null;
}

interface CropEditorState {
  pageId: string;
  rawUrl: string;
  quad: NormalizedQuad;
  detectedQuad: NormalizedQuad | null;
}

const FILTER_OPTIONS: Array<{ id: ScanFilter; label: string; hint: string }> = [
  { id: 'magic', label: 'Magic Color', hint: 'White paper + color ink' },
  { id: 'document', label: 'Clean Doc', hint: 'Crisp grayscale print' },
  { id: 'bw', label: 'Crisp B&W', hint: 'High-contrast receipts' },
  { id: 'contrast', label: 'High Contrast', hint: 'Deepened ink & tone' },
  { id: 'grayscale', label: 'Grayscale', hint: 'Natural monochrome' },
  { id: 'original', label: 'Original', hint: 'Unfiltered photo' },
];

export default function ScanToPdfStudio({ initialConfig }: { initialConfig?: Record<string, unknown> }) {
  const [pages, setPages] = useState<ScanPage[]>([]);
  const [filter, setFilter] = useState<ScanFilter>((initialConfig?.filter as ScanFilter) || 'magic');
  const [pageSize, setPageSize] = useState<'fit' | 'a4' | 'letter'>('a4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [marginPt, setMarginPt] = useState<0 | 18 | 36>(18);
  const [quality, setQuality] = useState<number>(0.88);
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [autoCrop, setAutoCrop] = useState(initialConfig?.autoCrop !== false);
  const [fileName, setFileName] = useState('scanned-document');

  const [cameraOn, setCameraOn] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [shutterFlash, setShutterFlash] = useState(false);
  const [cropEditor, setCropEditor] = useState<CropEditorState | null>(null);
  const [dragCornerIdx, setDragCornerIdx] = useState<number | null>(null);

  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number; detail?: string } | null>(null);
  const [output, setOutput] = useState<Uint8Array | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cropStageRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<ScanPage[]>([]);
  pagesRef.current = pages;

  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(manifest), []);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length) addFiles(early);
    const id = new URLSearchParams(location.search).get('handoff');
    if (id) readAndPurgeHandoff(id).then((r) => { if (r?.files?.length) addFiles(r.files); });
    return () => {
      stopCamera();
      pagesRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, []);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  const startCamera = async (nextFacing: 'environment' | 'user' = facingMode) => {
    setError(null);
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: nextFacing },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setFacingMode(nextFacing);
      setCameraOn(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setError('Camera permission is required to capture pages on this device. You can still drop or select photos below.');
    }
  };

  const processBlob = async (
    blob: Blob,
    opts?: {
      rotate?: number;
      nextFilter?: ScanFilter;
      nextCrop?: boolean;
      customQuad?: NormalizedQuad | null;
      nextBrightness?: number;
      nextContrast?: number;
      nextQuality?: number;
    }
  ) => {
    const { processScanImage } = await import('./scan-engine');
    return processScanImage(blob, {
      filter: opts?.nextFilter ?? filter,
      rotate: opts?.rotate ?? 0,
      autoCrop: opts?.nextCrop ?? autoCrop,
      customQuad: opts?.customQuad,
      brightness: opts?.nextBrightness ?? brightness,
      contrast: opts?.nextContrast ?? contrast,
      quality: opts?.nextQuality ?? quality,
    });
  };

  const addProcessed = async (blob: Blob) => {
    const processed = await processBlob(blob, { rotate: 0 });
    setOutput(null);
    setPages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        source: blob,
        jpeg: processed.jpeg,
        previewUrl: processed.previewUrl,
        width: processed.width,
        height: processed.height,
        rotate: 0,
        cropped: processed.cropped,
      },
    ]);
  };

  const addFiles = async (files: File[]) => {
    setError(null);
    setProgress({ percent: 15, message: `Detecting edges & enhancing ${files.length} scan(s)…` });
    try {
      for (let i = 0; i < files.length; i++) {
        setProgress({
          percent: Math.round(((i + 0.4) / files.length) * 90),
          message: `Processing scan ${i + 1} of ${files.length}…`,
        });
        await addProcessed(files[i]);
      }
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Could not read image.');
    }
  };

  const reprocessAll = async (overrides?: {
    filter?: ScanFilter;
    autoCrop?: boolean;
    brightness?: number;
    contrast?: number;
    quality?: number;
  }) => {
    if (!pages.length) return;
    setOutput(null);
    setProgress({ percent: 25, message: 'Applying scan enhancement locally…' });
    try {
      const nextFilter = overrides?.filter ?? filter;
      const nextCrop = overrides?.autoCrop ?? autoCrop;
      const nextBrightness = overrides?.brightness ?? brightness;
      const nextContrast = overrides?.contrast ?? contrast;
      const nextQuality = overrides?.quality ?? quality;
      const next: ScanPage[] = [];
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        setProgress({
          percent: Math.round(((i + 0.5) / pages.length) * 95),
          message: `Updating page ${i + 1} of ${pages.length}…`,
        });
        const processed = await processBlob(page.source, {
          rotate: page.rotate,
          nextFilter,
          nextCrop,
          customQuad: page.customQuad,
          nextBrightness,
          nextContrast,
          nextQuality,
        });
        URL.revokeObjectURL(page.previewUrl);
        next.push({
          ...page,
          jpeg: processed.jpeg,
          previewUrl: processed.previewUrl,
          width: processed.width,
          height: processed.height,
          cropped: processed.cropped,
        });
      }
      setPages(next);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Could not reprocess scans.');
    }
  };

  const capture = async () => {
    const video = videoRef.current;
    if (!video) return;
    setShutterFlash(true);
    setTimeout(() => setShutterFlash(false), 180);
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    canvas.getContext('2d')!.drawImage(video, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Capture failed'))), 'image/jpeg', 0.94)
    );
    await addProcessed(blob);
  };

  const rotatePage = async (id: string) => {
    const page = pages.find((p) => p.id === id);
    if (!page) return;
    const rotate = (page.rotate + 90) % 360;
    const processed = await processBlob(page.source, { rotate, customQuad: undefined });
    URL.revokeObjectURL(page.previewUrl);
    setOutput(null);
    setPages((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              rotate,
              customQuad: undefined,
              jpeg: processed.jpeg,
              previewUrl: processed.previewUrl,
              width: processed.width,
              height: processed.height,
              cropped: processed.cropped,
            }
          : p
      )
    );
  };

  const openCropEditor = async (page: ScanPage) => {
    if (cropEditor) URL.revokeObjectURL(cropEditor.rawUrl);
    setProgress({ percent: 35, message: 'Preparing 4-corner perspective editor…' });
    try {
      const { prepareCropStage, FULL_PAGE_QUAD } = await import('./scan-engine');
      const stage = await prepareCropStage(page.source, page.rotate);
      const initialQuad: NormalizedQuad =
        page.customQuad ||
        stage.detectedQuad ||
        (FULL_PAGE_QUAD.map((pt) => ({ ...pt })) as NormalizedQuad);
      setCropEditor({
        pageId: page.id,
        rawUrl: stage.rawUrl,
        quad: initialQuad,
        detectedQuad: stage.detectedQuad,
      });
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Unable to open crop editor.');
    }
  };

  const closeCropEditor = () => {
    if (cropEditor) URL.revokeObjectURL(cropEditor.rawUrl);
    setCropEditor(null);
    setDragCornerIdx(null);
  };

  const applyManualCrop = async () => {
    if (!cropEditor) return;
    const page = pages.find((p) => p.id === cropEditor.pageId);
    if (!page) return;
    setProgress({ percent: 45, message: 'Flattening perspective locally…' });
    try {
      const quadCopy = cropEditor.quad.map((pt) => ({ ...pt })) as NormalizedQuad;
      const processed = await processBlob(page.source, { rotate: page.rotate, customQuad: quadCopy });
      URL.revokeObjectURL(page.previewUrl);
      setOutput(null);
      setPages((prev) =>
        prev.map((p) =>
          p.id === page.id
            ? {
                ...p,
                customQuad: quadCopy,
                jpeg: processed.jpeg,
                previewUrl: processed.previewUrl,
                width: processed.width,
                height: processed.height,
                cropped: processed.cropped,
              }
            : p
        )
      );
      closeCropEditor();
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Perspective crop failed.');
    }
  };

  const removePage = (id: string) => {
    const target = pages.find((p) => p.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    if (cropEditor?.pageId === id) closeCropEditor();
    setOutput(null);
    setPages((prev) => prev.filter((x) => x.id !== id));
  };

  const movePage = (index: number, dir: -1 | 1) => {
    setOutput(null);
    setPages((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const exportPdf = async () => {
    if (!pages.length) return;
    setProgress({ percent: 50, message: 'Building multi-page scan PDF locally…' });
    try {
      const { imagesToScanPdf } = await import('./scan-engine');
      const pdf = await imagesToScanPdf(
        pages.map((p) => ({ bytes: p.jpeg, mime: 'image/jpeg' })),
        { pageSize, orientation, marginPt }
      );
      const cleanName = `${(fileName.trim() || 'scanned-document').replace(/\.pdf$/i, '')}.pdf`;
      setOutput(pdf);
      setLastExport({
        fileName: cleanName,
        sizeBytes: pdf.byteLength,
        detail: `${pages.length} page(s) · ${pageSize.toUpperCase()}`,
      });
      triggerBlobDownload(pdf, cleanName, 'application/pdf');
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const totalImageBytes = useMemo(() => pages.reduce((s, p) => s + p.jpeg.byteLength, 0), [pages]);

  return (
    <div class="space-y-4">
      {(pages.length > 0 || cameraOn) && (
        <StudioHeader
          meta={`${pages.length} scanned page(s)${totalImageBytes ? ` · ~${formatBytes(totalImageBytes)}` : ''}`}
          telemetryLabel={progress ? 'Local · Processing Scan' : 'Local · Scanner Ready'}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={() => {
            pages.forEach((p) => URL.revokeObjectURL(p.previewUrl));
            closeCropEditor();
            setPages([]);
            setOutput(null);
            setLastExport(null);
            setError(null);
            stopCamera();
          }}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!pages.length && !cameraOn ? (
        <div class="space-y-3">
          <Dropzone
            accept="image/jpeg,image/png,image/webp"
            multiple
            maxFileSizeMB={maxSizeMB}
            title="Drop photos of documents, or capture directly from camera"
            subtitle="Auto-detects page corners with manual 4-corner perspective flatten and Magic Color shadow removal."
            ctaLabel="Select Images"
            sampleLabel="Try Sample Scan"
            sampleUrl="/samples/sample-document-page.jpg"
            sampleName="sample-document-page.jpg"
            onFiles={addFiles}
            onError={setError}
            footerSlot={
              <button
                type="button"
                data-testid="scan-camera-btn"
                onClick={() => startCamera('environment')}
                class="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface-subtle px-5 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent-text"
              >
                <ToolIcon name="scan" size={16} />
                Open Device Camera
              </button>
            }
          />
        </div>
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={addFiles} label="Drop more document photos" />
          {lastExport && (
            <ExportNotice
              fileName={lastExport.fileName}
              sizeBytes={lastExport.sizeBytes}
              detail={lastExport.detail}
            />
          )}

          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Primary Workspace */}
            <div class="space-y-4 lg:col-span-8">
              {/* Live HD Camera Viewfinder */}
              {cameraOn && (
                <div class="space-y-2.5 rounded-xl border border-line bg-surface p-3">
                  <div class="relative overflow-hidden rounded-lg bg-canvas">
                    <video
                      ref={videoRef}
                      class="max-h-[420px] w-full object-contain"
                      playsInline
                      muted
                    />
                    {/* Viewfinder Alignment Reticle */}
                    <div class="pointer-events-none absolute inset-6 rounded-lg border border-white/45">
                      <span class="absolute -top-0.5 -left-0.5 h-5 w-5 border-t-2 border-l-2 border-accent" />
                      <span class="absolute -top-0.5 -right-0.5 h-5 w-5 border-t-2 border-r-2 border-accent" />
                      <span class="absolute -bottom-0.5 -left-0.5 h-5 w-5 border-b-2 border-l-2 border-accent" />
                      <span class="absolute -bottom-0.5 -right-0.5 h-5 w-5 border-b-2 border-r-2 border-accent" />
                    </div>
                    {shutterFlash && <div class="pointer-events-none absolute inset-0 bg-white/70" />}
                    <span class="absolute top-2.5 left-2.5 rounded bg-black/70 px-2 py-0.5 font-mono text-[10px] font-semibold text-white tabular-nums">
                      {pages.length} captured
                    </span>
                  </div>
                  <div class="flex flex-wrap gap-2">
                    <button
                      type="button"
                      data-testid="scan-capture-btn"
                      onClick={capture}
                      class="min-h-[42px] flex-1 cursor-pointer rounded-lg bg-action px-4 text-sm font-semibold text-action-ink hover:bg-action-hover"
                    >
                      Capture Page
                    </button>
                    <button
                      type="button"
                      onClick={() => startCamera(facingMode === 'environment' ? 'user' : 'environment')}
                      class="min-h-[42px] cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-3 text-xs font-semibold text-ink hover:border-ink/40"
                    >
                      Flip Camera
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      class="min-h-[42px] cursor-pointer rounded-lg border border-line px-3 text-xs font-semibold text-ink-2 hover:text-ink"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}

              {/* Interactive 4-Corner Perspective Crop Editor */}
              {cropEditor && (
                <div
                  data-testid="scan-crop-editor"
                  class="space-y-3 rounded-xl border border-accent/40 bg-surface p-4"
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 class="text-xs font-semibold text-ink">4-Corner Perspective Crop</h3>
                      <p class="text-[11px] text-ink-muted">Drag any corner handle to align with the document edges.</p>
                    </div>
                    <div class="flex flex-wrap gap-1.5 text-xs">
                      {cropEditor.detectedQuad && (
                        <button
                          type="button"
                          onClick={() =>
                            setCropEditor((prev) =>
                              prev && prev.detectedQuad
                                ? { ...prev, quad: prev.detectedQuad.map((pt) => ({ ...pt })) as NormalizedQuad }
                                : prev
                            )
                          }
                          class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 font-medium text-ink-2 hover:text-ink"
                        >
                          Auto-Detect
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setCropEditor((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  quad: [
                                    { x: 0, y: 0 },
                                    { x: 1, y: 0 },
                                    { x: 1, y: 1 },
                                    { x: 0, y: 1 },
                                  ],
                                }
                              : prev
                          )
                        }
                        class="min-h-[34px] cursor-pointer rounded-lg border border-line bg-surface-subtle px-2.5 font-medium text-ink-2 hover:text-ink"
                      >
                        Full Page
                      </button>
                      <button
                        type="button"
                        onClick={closeCropEditor}
                        class="min-h-[34px] cursor-pointer rounded-lg border border-line px-2.5 font-medium text-ink-2 hover:text-ink"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        data-testid="scan-apply-crop-btn"
                        onClick={applyManualCrop}
                        class="min-h-[34px] cursor-pointer rounded-lg bg-action px-3 font-semibold text-action-ink hover:bg-action-hover"
                      >
                        Apply Crop
                      </button>
                    </div>
                  </div>

                  <div class="flex justify-center rounded-lg bg-surface-subtle p-3">
                    <div
                      ref={cropStageRef}
                      onPointerMove={(e) => {
                        if (dragCornerIdx === null || !cropStageRef.current) return;
                        const rect = cropStageRef.current.getBoundingClientRect();
                        const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                        const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                        setCropEditor((prev) => {
                          if (!prev) return prev;
                          const nextQuad = prev.quad.map((pt, i) => (i === dragCornerIdx ? { x, y } : pt)) as NormalizedQuad;
                          return { ...prev, quad: nextQuad };
                        });
                      }}
                      onPointerUp={() => setDragCornerIdx(null)}
                      onPointerCancel={() => setDragCornerIdx(null)}
                      class="relative inline-block max-w-full touch-none select-none overflow-hidden rounded-lg"
                    >
                      <img
                        src={cropEditor.rawUrl}
                        alt="Adjust scan corners"
                        class="pointer-events-none block h-auto max-h-[56vh] max-w-full"
                        draggable={false}
                      />
                      <svg
                        class="pointer-events-none absolute inset-0 h-full w-full"
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                      >
                        <polygon
                          points={cropEditor.quad.map((pt) => `${pt.x * 100},${pt.y * 100}`).join(' ')}
                          fill="rgba(200, 62, 20, 0.14)"
                          stroke="var(--amt-accent)"
                          stroke-width="0.7"
                        />
                      </svg>
                      {cropEditor.quad.map((pt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          aria-label={`Drag corner ${idx + 1}`}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setDragCornerIdx(idx);
                            try {
                              (cropStageRef.current as HTMLDivElement)?.setPointerCapture(e.pointerId);
                            } catch {
                              /* ignore */
                            }
                          }}
                          style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
                          class="absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full border-2 border-white bg-accent shadow-md active:cursor-grabbing"
                        >
                          <span class="h-1.5 w-1.5 rounded-full bg-white" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Add More Bar */}
              <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2">
                <div class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => startCamera(facingMode)}
                    class="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface-subtle px-3 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
                  >
                    <ToolIcon name="scan" size={14} />
                    {cameraOn ? 'Camera Active' : 'Add Camera Page'}
                  </button>
                  <label class="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface-subtle px-3 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text">
                    + Add Photos
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      class="sr-only"
                      onChange={(e) => {
                        if (e.currentTarget.files?.length) void addFiles([...e.currentTarget.files]);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                </div>
                <span class="font-mono text-[11px] text-ink-muted tabular-nums">
                  {pages.length} page(s) ready
                </span>
              </div>

              {/* Scanned Pages Responsive Grid */}
              <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                {pages.map((p, i) => (
                  <div
                    key={p.id}
                    class="flex flex-col justify-between rounded-xl border border-line bg-surface p-2.5"
                  >
                    <div class="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg border border-line bg-surface-subtle p-1.5">
                      <img
                        src={p.previewUrl}
                        alt={`Scan page ${i + 1}`}
                        class="h-full w-full object-contain"
                      />
                      <span class="absolute top-2 left-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white tabular-nums">
                        {i + 1}
                      </span>
                      {p.cropped && (
                        <span class="absolute top-2 right-2 rounded bg-verified-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-verified-text">
                          {p.customQuad ? 'Manual Crop' : 'Auto-Cropped'}
                        </span>
                      )}
                    </div>

                    <div class="mt-2.5 flex items-center justify-between gap-1.5">
                      <span class="font-mono text-[10px] text-ink-muted tabular-nums">
                        {p.width}×{p.height} · {formatBytes(p.jpeg.byteLength)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove page ${i + 1}`}
                        onClick={() => removePage(p.id)}
                        class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-line text-ink-muted hover:border-danger/40 hover:text-danger-text"
                      >
                        <IconTrash size={14} />
                      </button>
                    </div>

                    <div class="mt-2 grid grid-cols-4 gap-1 text-[11px]">
                      <button
                        type="button"
                        data-testid={`scan-crop-btn-${i}`}
                        onClick={() => openCropEditor(p)}
                        class="min-h-[34px] cursor-pointer rounded-md border border-line bg-surface-subtle px-1.5 font-semibold text-ink hover:border-accent hover:text-accent-text"
                      >
                        Crop
                      </button>
                      <button
                        type="button"
                        aria-label={`Rotate page ${i + 1}`}
                        onClick={() => rotatePage(p.id)}
                        class="inline-flex min-h-[34px] cursor-pointer items-center justify-center rounded-md border border-line bg-surface-subtle text-ink-2 hover:border-ink/40 hover:text-ink"
                      >
                        <IconRotate size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={i === 0}
                        aria-label={`Move page ${i + 1} earlier`}
                        onClick={() => movePage(i, -1)}
                        class="min-h-[34px] cursor-pointer rounded-md border border-line bg-surface-subtle font-semibold text-ink-2 hover:text-ink disabled:opacity-35"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        disabled={i === pages.length - 1}
                        aria-label={`Move page ${i + 1} later`}
                        onClick={() => movePage(i, 1)}
                        class="min-h-[34px] cursor-pointer rounded-md border border-line bg-surface-subtle font-semibold text-ink-2 hover:text-ink disabled:opacity-35"
                      >
                        →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Sticky Inspector */}
            <aside class="shadow-workbench h-fit space-y-3.5 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:col-span-4">
              <div>
                <p class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  Scan Enhancement
                </p>
                <div class="grid grid-cols-2 gap-1.5 text-xs">
                  {FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setFilter(opt.id);
                        void reprocessAll({ filter: opt.id });
                      }}
                      class={`flex min-h-[40px] cursor-pointer flex-col items-start justify-center rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                        filter === opt.id
                          ? 'border-accent bg-accent-soft text-accent-text'
                          : 'border-line bg-surface-subtle text-ink-2 hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      <span class="font-semibold">{opt.label}</span>
                      <span class="text-[10px] opacity-80">{opt.hint}</span>
                    </button>
                  ))}
                </div>
              </div>

              <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                <span>Auto-crop & flatten perspective</span>
                <input
                  type="checkbox"
                  class="h-4 w-4 accent-accent"
                  checked={autoCrop}
                  onChange={(e) => {
                    const next = e.currentTarget.checked;
                    setAutoCrop(next);
                    void reprocessAll({ autoCrop: next });
                  }}
                />
              </label>

              <div class="text-xs">
                <span class="font-medium text-ink-2">Page Size</span>
                <div class="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(['a4', 'letter', 'fit'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setPageSize(s)}
                      class={`min-h-[34px] cursor-pointer rounded-lg border font-semibold uppercase ${
                        pageSize === s
                          ? 'border-accent bg-accent-soft text-accent-text'
                          : 'border-line bg-surface-subtle text-ink-2'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <CollapsibleSection title="Fine-Tune, Margins & Quality">
                <div class="space-y-3 text-xs">
                  {pageSize !== 'fit' && (
                    <div>
                      <span class="text-ink-2">Orientation</span>
                      <div class="mt-1 grid grid-cols-3 gap-1.5">
                        {(['auto', 'portrait', 'landscape'] as const).map((o) => (
                          <button
                            key={o}
                            type="button"
                            onClick={() => setOrientation(o)}
                            class={`min-h-[34px] cursor-pointer rounded-lg border capitalize font-medium ${
                              orientation === o
                                ? 'border-accent bg-accent-soft text-accent-text'
                                : 'border-line bg-surface-subtle text-ink-2'
                            }`}
                          >
                            {o}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <span class="text-ink-2">Margins</span>
                    <div class="mt-1 grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { val: 0, label: 'None' },
                          { val: 18, label: 'Small' },
                          { val: 36, label: 'Standard' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.val}
                          type="button"
                          onClick={() => setMarginPt(m.val)}
                          class={`min-h-[34px] cursor-pointer rounded-lg border font-medium ${
                            marginPt === m.val
                              ? 'border-accent bg-accent-soft text-accent-text'
                              : 'border-line bg-surface-subtle text-ink-2'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label class="block text-ink-2">
                    <span class="flex justify-between">
                      <span>Brightness</span>
                      <span class="font-mono tabular-nums">{brightness > 0 ? `+${brightness}` : brightness}</span>
                    </span>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      step={5}
                      value={brightness}
                      onChange={(e) => {
                        const v = Number(e.currentTarget.value);
                        setBrightness(v);
                        void reprocessAll({ brightness: v });
                      }}
                      class="mt-1 w-full accent-accent"
                    />
                  </label>

                  <label class="block text-ink-2">
                    <span class="flex justify-between">
                      <span>Contrast</span>
                      <span class="font-mono tabular-nums">{contrast > 0 ? `+${contrast}` : contrast}</span>
                    </span>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      step={5}
                      value={contrast}
                      onChange={(e) => {
                        const v = Number(e.currentTarget.value);
                        setContrast(v);
                        void reprocessAll({ contrast: v });
                      }}
                      class="mt-1 w-full accent-accent"
                    />
                  </label>

                  <label class="block text-ink-2">
                    Output Quality
                    <select
                      value={quality}
                      onChange={(e) => {
                        const q = Number(e.currentTarget.value);
                        setQuality(q);
                        void reprocessAll({ quality: q });
                      }}
                      class="mt-1 min-h-[36px] w-full rounded-lg border border-line-strong bg-canvas px-2.5 text-xs text-ink focus:border-accent focus:outline-none"
                    >
                      <option value={0.93}>High (93% — Archival)</option>
                      <option value={0.88}>Balanced (88% — Recommended)</option>
                      <option value={0.72}>Compact (72% — Small File)</option>
                    </select>
                  </label>

                  <label class="block text-ink-2">
                    Filename
                    <input
                      type="text"
                      value={fileName}
                      onInput={(e) => setFileName(e.currentTarget.value)}
                      class="mt-1 min-h-[36px] w-full rounded-lg border border-line-strong bg-canvas px-2.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </label>
                </div>
              </CollapsibleSection>

              <button
                type="button"
                disabled={Boolean(progress) || pages.length === 0}
                data-testid="scan-to-pdf-download-btn"
                onClick={exportPdf}
                class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                Create & Download PDF
              </button>
            </aside>
          </div>

          {output && (
            <ChainBar
              sourceTool={manifest.id}
              targetSlugs={manifest.chainTargets}
              getFiles={async () => [
                new File(
                  [output as BlobPart],
                  `${(fileName.trim() || 'scanned-document').replace(/\.pdf$/i, '')}.pdf`,
                  { type: 'application/pdf' }
                ),
              ]}
            />
          )}
        </div>
      )}
    </div>
  );
}
