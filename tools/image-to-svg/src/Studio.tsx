import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  detectDeviceProfile,
  formatBytes,
  getAdaptiveMaxFileSizeMB,
  getToolLiteById,
} from '@allmytools/core-shell/client';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  AlertBanner,
  ChainBar,
  CompareLoupe,
  Dropzone,
  ExportNotice,
  StudioHeader,
  WindowDropOverlay,
  getEarlyDroppedFiles,
  stripExt,
  triggerBlobDownload,
  IconCheck,
  IconCopy,
  IconDownload,
} from '@allmytools/ui-primitives';

const toolLite = getToolLiteById('image-to-svg')!;

export interface ImageToSvgStudioProps {
  initialConfig?: Record<string, unknown>;
}

export default function ImageToSvgStudio({ initialConfig }: ImageToSvgStudioProps) {
  const device = useMemo(() => detectDeviceProfile(), []);
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);

  const [file, setFile] = useState<File | null>(null);
  const [isSvgInput, setIsSvgInput] = useState(false);
  const [origUrl, setOrigUrl] = useState<string | null>(null);
  const [svgUrl, setSvgUrl] = useState<string | null>(null);
  const [svgMarkup, setSvgMarkup] = useState('');
  const [rawSvgInput, setRawSvgInput] = useState('');
  const [metaStats, setMetaStats] = useState<{
    w: number;
    h: number;
    paths: number;
    colors: number;
    outBytes: number;
  } | null>(null);

  // Vectorizer settings
  const [maxColors, setMaxColors] = useState<number>(
    typeof initialConfig?.colors === 'number' ? initialConfig.colors : 8
  );
  const [monochrome, setMonochrome] = useState<boolean>(Boolean(initialConfig?.monochrome));
  const [smoothCurves, setSmoothCurves] = useState<boolean>(true);
  const [simplifyTol, setSimplifyTol] = useState<number>(1.2);
  const [speckleArea, setSpeckleArea] = useState<number>(8);

  // Optimizer settings (for SVG input or post-vector optimize)
  const [precision, setPrecision] = useState<number>(2);
  const [useCurrentColor, setUseCurrentColor] = useState<boolean>(false);
  const [outputTab, setOutputTab] = useState<'preview' | 'svg' | 'tsx'>('preview');

  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const decodedRef = useRef<{ rgba: Uint8ClampedArray; width: number; height: number } | null>(null);
  const origUrlRef = useRef<string | null>(null);
  const svgUrlRef = useRef<string | null>(null);
  origUrlRef.current = origUrl;
  svgUrlRef.current = svgUrl;

  useEffect(() => {
    return () => {
      if (origUrlRef.current) URL.revokeObjectURL(origUrlRef.current);
      if (svgUrlRef.current) URL.revokeObjectURL(svgUrlRef.current);
    };
  }, []);

  const updateSvgOutput = (markup: string, stats: { w: number; h: number; paths: number; colors: number; outBytes: number }) => {
    if (svgUrlRef.current) URL.revokeObjectURL(svgUrlRef.current);
    const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
    setSvgMarkup(markup);
    setSvgUrl(url);
    setMetaStats(stats);
  };

  const runVectorize = async (opts: {
    maxColors: number;
    monochrome: boolean;
    smoothCurves: boolean;
    simplifyTol: number;
    speckleArea: number;
  }) => {
    const dec = decodedRef.current;
    if (!dec) return;
    setBusy(true);
    setError(null);
    try {
      const { vectorizeRgbaToSvg } = await import('./vectorizer');
      const res = vectorizeRgbaToSvg(dec.rgba, dec.width, dec.height, {
        maxColors: opts.maxColors,
        monochrome: opts.monochrome,
        smoothCurves: opts.smoothCurves,
        simplifyTolerance: opts.simplifyTol,
        minSpeckleArea: opts.speckleArea,
      });
      updateSvgOutput(res.svg, {
        w: res.width,
        h: res.height,
        paths: res.pathCount,
        colors: res.colorCount,
        outBytes: res.bytes,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Vectorization failed.');
    } finally {
      setBusy(false);
    }
  };

  const runOptimizeSvg = async (raw: string, opts: { precision: number; useCurrentColor: boolean }) => {
    setBusy(true);
    setError(null);
    try {
      const { optimizeSvgMarkup } = await import('./vectorizer');
      const res = optimizeSvgMarkup(raw, {
        precision: opts.precision,
        useCurrentColor: opts.useCurrentColor,
      });
      const pathMatches = res.svg.match(/<(?:path|circle|rect|polygon|ellipse|line)\b/gi)?.length || 0;
      updateSvgOutput(res.svg, {
        w: 512,
        h: 512,
        paths: pathMatches,
        colors: 0,
        outBytes: res.optimizedBytes,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'SVG optimization failed.');
    } finally {
      setBusy(false);
    }
  };

  const loadFile = async (f: File) => {
    setError(null);
    setExportNotice(null);
    if (origUrlRef.current) URL.revokeObjectURL(origUrlRef.current);
    const url = URL.createObjectURL(f);
    setFile(f);
    setOrigUrl(url);

    if (f.type === 'image/svg+xml' || f.name.toLowerCase().endsWith('.svg')) {
      setIsSvgInput(true);
      decodedRef.current = null;
      const raw = await f.text();
      setRawSvgInput(raw);
      void runOptimizeSvg(raw, { precision, useCurrentColor });
      return;
    }

    setIsSvgInput(false);
    setBusy(true);
    try {
      const { decodeImageFileToRgba } = await import('@allmytools/image-shared-engine');
      const dec = await decodeImageFileToRgba(f, { isSafari: device.isSafari });
      decodedRef.current = { rgba: dec.rgba, width: dec.width, height: dec.height };
      await runVectorize({ maxColors, monochrome, smoothCurves, simplifyTol, speckleArea });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to decode image for vector tracing.');
      setBusy(false);
    }
  };

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length) {
      void loadFile(early[0]);
      return;
    }
    readAndPurgeHandoff().then((h) => {
      if (h?.files.length) void loadFile(h.files[0]);
    });
  }, []);

  const resetAll = () => {
    if (origUrlRef.current) URL.revokeObjectURL(origUrlRef.current);
    if (svgUrlRef.current) URL.revokeObjectURL(svgUrlRef.current);
    decodedRef.current = null;
    setFile(null);
    setOrigUrl(null);
    setSvgUrl(null);
    setSvgMarkup('');
    setRawSvgInput('');
    setMetaStats(null);
    setExportNotice(null);
    setError(null);
  };

  const tsxCode = useMemo(() => {
    if (!svgMarkup) return '';
    // Inline lightweight transform for instant code preview
    const jsx = svgMarkup
      .replace(/class=/g, 'className=')
      .replace(/fill-rule=/g, 'fillRule=')
      .replace(/clip-rule=/g, 'clipRule=')
      .replace(/stroke-width=/g, 'strokeWidth=')
      .replace(/<svg\b([^>]*)>/i, '<svg$1 {...props}>');
    return `import type { SVGProps } from 'react';\n\nexport function VectorGraphic(props: SVGProps<SVGSVGElement>) {\n  return (\n    ${jsx}\n  );\n}\n`;
  }, [svgMarkup]);

  const downloadSvg = () => {
    if (!file || !svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const name = `${stripExt(file.name)}${isSvgInput ? '-optimized' : ''}.svg`;
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  if (!file || !origUrl) {
    return (
      <div class="space-y-3">
        {error && <AlertBanner tone="error">{error}</AlertBanner>}
        <Dropzone
          accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg"
          multiple={false}
          maxFileSizeMB={maxFileMB}
          maxBatchCount={1}
          title={
            initialConfig?.optimizeMode
              ? 'Drop an SVG to minify, strip editor bloat & export React TSX'
              : 'Drop PNG, JPG, or SVG to vectorize or optimize locally'
          }
          subtitle="Multi-color & monochrome Bézier SVG tracer · SVG minifier · Instant React TSX & Data URI output · Zero subscription."
          ctaLabel="Select Image or SVG"
          sampleLabel="Try Sample Product"
          sampleUrl="/samples/sample-product.jpg"
          sampleName="sample-product.jpg"
          secondarySampleLabel="Try Sample Portrait"
          secondarySampleUrl="/samples/sample-portrait.jpg"
          secondarySampleName="sample-portrait.jpg"
          onFiles={(f) => f[0] && void loadFile(f[0])}
          onError={setError}
          testId="image-to-svg-dropzone"
        />
      </div>
    );
  }

  const savedPct =
    metaStats && file.size > 0
      ? Math.round(((file.size - metaStats.outBytes) / file.size) * 100)
      : 0;

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => f[0] && void loadFile(f[0])} label="Drop an image or SVG to vectorize" />

      <StudioHeader
        meta={`${file.name} · ${formatBytes(file.size)}${metaStats ? ` → ${formatBytes(metaStats.outBytes)} · ${metaStats.paths} path${metaStats.paths === 1 ? '' : 's'}` : ''}`}
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? 'Tracing Bézier paths…' : isSvgInput ? 'Local · SVG Minifier' : `Local · ${monochrome ? 'B&W' : `${maxColors}-Color`} Vector`}
        onReset={resetAll}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Stage */}
        <div class="space-y-3 lg:col-span-8">
          <div class="flex items-center justify-between gap-2">
            <div class="inline-flex rounded-lg border border-line bg-surface p-0.5 text-xs">
              {(
                [
                  ['preview', 'Visual Split'],
                  ['svg', 'SVG Markup'],
                  ['tsx', 'React TSX'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setOutputTab(id)}
                  class={`min-h-8 cursor-pointer rounded-md px-3 py-1 font-semibold ${
                    outputTab === id ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {metaStats && (
              <span data-testid="svg-path-stats" class="font-mono text-xs text-ink-muted tabular-nums">
                {metaStats.paths} paths · {formatBytes(metaStats.outBytes)}
              </span>
            )}
          </div>

          {outputTab === 'preview' ? (
            <CompareLoupe
              beforeSrc={origUrl}
              afterSrc={svgUrl || origUrl}
              beforeLabel={`Original (${formatBytes(file.size)})`}
              afterLabel={metaStats ? `SVG (${formatBytes(metaStats.outBytes)})` : 'Tracing…'}
              imageAspectRatio={metaStats && !isSvgInput ? metaStats.w / Math.max(1, metaStats.h) : undefined}
              telemetry={metaStats ? `${metaStats.paths} vector layers` : undefined}
            />
          ) : (
            <div class="overflow-hidden rounded-xl border border-line bg-surface">
              <div class="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-2">
                <span class="font-mono text-[11px] font-semibold text-ink uppercase">
                  {outputTab === 'tsx' ? 'React TypeScript Component (.tsx)' : 'Clean Vector Markup (.svg)'}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(outputTab === 'tsx' ? tsxCode : svgMarkup);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1600);
                  }}
                  class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink-2 hover:text-ink"
                >
                  {copied ? <IconCheck size={12} /> : <IconCopy size={12} />}
                  {copied ? 'Copied' : 'Copy Code'}
                </button>
              </div>
              <pre class="max-h-[460px] overflow-auto p-4 font-mono text-xs leading-relaxed text-ink-2">
                {outputTab === 'tsx' ? tsxCode : svgMarkup}
              </pre>
            </div>
          )}
        </div>

        {/* Sticky Inspector */}
        <aside class="lg:col-span-4">
          <div class="shadow-workbench sticky top-[68px] space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
            {metaStats && (
              <div class="grid grid-cols-2 gap-2">
                <div class="rounded-lg border border-line bg-surface-subtle p-3">
                  <p class="font-mono text-[10px] font-semibold text-ink-muted uppercase">SVG Size</p>
                  <p class="mt-1 font-mono text-base font-bold text-ink tabular-nums">{formatBytes(metaStats.outBytes)}</p>
                </div>
                <div class="rounded-lg border border-verified/25 bg-verified-soft p-3">
                  <p class="font-mono text-[10px] font-semibold text-verified-text uppercase">
                    {isSvgInput ? 'Saved' : 'Layers'}
                  </p>
                  <p class="mt-1 font-mono text-base font-bold text-verified-text tabular-nums">
                    {isSvgInput ? (savedPct >= 0 ? `−${savedPct}%` : `+${Math.abs(savedPct)}%`) : `${metaStats.paths} paths`}
                  </p>
                </div>
              </div>
            )}

            {!isSvgInput ? (
              <div class="space-y-3">
                <div class="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMonochrome(false);
                      void runVectorize({ maxColors, monochrome: false, smoothCurves, simplifyTol, speckleArea });
                    }}
                    class={`min-h-9 cursor-pointer rounded-lg border font-semibold ${
                      !monochrome ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    Multi-Color
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMonochrome(true);
                      void runVectorize({ maxColors, monochrome: true, smoothCurves, simplifyTol, speckleArea });
                    }}
                    class={`min-h-9 cursor-pointer rounded-lg border font-semibold ${
                      monochrome ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                    }`}
                  >
                    B&amp;W Logo
                  </button>
                </div>

                {!monochrome && (
                  <div>
                    <div class="mb-1 flex justify-between">
                      <span class="font-semibold text-ink">Color Layers</span>
                      <span class="font-mono font-semibold text-ink tabular-nums">{maxColors}</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={20}
                      value={maxColors}
                      onChange={(e) => {
                        const v = Number((e.currentTarget as HTMLInputElement).value);
                        setMaxColors(v);
                        void runVectorize({ maxColors: v, monochrome, smoothCurves, simplifyTol, speckleArea });
                      }}
                      class="w-full accent-accent"
                    />
                  </div>
                )}

                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="font-semibold text-ink">Path Simplification</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{simplifyTol.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={3.5}
                    step={0.1}
                    value={simplifyTol}
                    onChange={(e) => {
                      const v = Number((e.currentTarget as HTMLInputElement).value);
                      setSimplifyTol(v);
                      void runVectorize({ maxColors, monochrome, smoothCurves, simplifyTol: v, speckleArea });
                    }}
                    class="w-full accent-accent"
                  />
                </div>

                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="font-semibold text-ink">Despeckle Filter</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{speckleArea} px²</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={40}
                    step={2}
                    value={speckleArea}
                    onChange={(e) => {
                      const v = Number((e.currentTarget as HTMLInputElement).value);
                      setSpeckleArea(v);
                      void runVectorize({ maxColors, monochrome, smoothCurves, simplifyTol, speckleArea: v });
                    }}
                    class="w-full accent-accent"
                  />
                </div>

                <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                  <input
                    type="checkbox"
                    checked={smoothCurves}
                    onChange={(e) => {
                      const v = (e.currentTarget as HTMLInputElement).checked;
                      setSmoothCurves(v);
                      void runVectorize({ maxColors, monochrome, smoothCurves: v, simplifyTol, speckleArea });
                    }}
                    class="h-4 w-4 accent-accent"
                  />
                  Smooth Cubic Bézier Curves
                </label>
              </div>
            ) : (
              <div class="space-y-3">
                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="font-semibold text-ink">Coordinate Precision</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">{precision} decimals</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    value={precision}
                    onChange={(e) => {
                      const p = Number((e.currentTarget as HTMLInputElement).value);
                      setPrecision(p);
                      void runOptimizeSvg(rawSvgInput, { precision: p, useCurrentColor });
                    }}
                    class="w-full accent-accent"
                  />
                </div>
                <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                  <input
                    type="checkbox"
                    checked={useCurrentColor}
                    onChange={(e) => {
                      const v = (e.currentTarget as HTMLInputElement).checked;
                      setUseCurrentColor(v);
                      void runOptimizeSvg(rawSvgInput, { precision, useCurrentColor: v });
                    }}
                    class="h-4 w-4 accent-accent"
                  />
                  Convert fills &amp; strokes to currentColor
                </label>
              </div>
            )}

            <div class="space-y-2 border-t border-line pt-3">
              <button
                type="button"
                data-testid="image-to-svg-download-btn"
                disabled={busy || !svgMarkup}
                onClick={downloadSvg}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                Download Clean .SVG
              </button>
              <button
                type="button"
                disabled={!svgMarkup}
                onClick={async () => {
                  await navigator.clipboard.writeText(tsxCode);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                }}
                class="flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-2 hover:text-ink"
              >
                {copied ? <IconCheck size={13} /> : <IconCopy size={13} />}
                {copied ? 'Copied React TSX' : 'Copy React TSX Component'}
              </button>
            </div>
          </div>
        </aside>
      </div>

      <ChainBar
        sourceTool="image-to-svg"
        targetSlugs={toolLite.chainTargets}
        getFiles={async () =>
          svgMarkup
            ? [new File([svgMarkup], `${stripExt(file.name)}.svg`, { type: 'image/svg+xml' })]
            : []
        }
      />
    </div>
  );
}
