import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  detectDeviceProfile,
  formatBytes,
  getAdaptiveMaxFileSizeMB,
  getToolLiteById,
} from '@allmytools/core-shell/client';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  AlertBanner,
  Dropzone,
  ExportNotice,
  StudioHeader,
  WindowDropOverlay,
  getEarlyDroppedFiles,
  triggerBlobDownload,
  IconCheck,
  IconCopy,
  IconDownload,
} from '@allmytools/ui-primitives';

const toolLite = getToolLiteById('favicon-icon-generator')!;

export interface FaviconGeneratorStudioProps {
  initialConfig?: Record<string, unknown>;
}

const HEAD_SNIPPET = `<link rel="icon" href="/favicon.ico" sizes="32x32" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />`;

export default function FaviconGeneratorStudio({ initialConfig }: FaviconGeneratorStudioProps) {
  const device = useMemo(() => detectDeviceProfile(), []);
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [appName, setAppName] = useState('My Web App');
  const [bgHex, setBgHex] = useState('#141413');
  const [transparentBg, setTransparentBg] = useState(false);
  const [paddingPct, setPaddingPct] = useState(12);
  const [radiusPct, setRadiusPct] = useState(20);
  const [icoOnly] = useState(Boolean(initialConfig?.icoOnly));
  const [busy, setBusy] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const loadFile = (f: File) => {
    setError(null);
    setExportNotice(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  };

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length) {
      loadFile(early[0]);
      return;
    }
    readAndPurgeHandoff().then((h) => {
      if (h?.files.length) loadFile(h.files[0]);
    });
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, []);

  const renderIconCanvas = async (
    srcRgba: Uint8ClampedArray,
    srcW: number,
    srcH: number,
    size: number,
    opts: { bg: string | null; padPct: number; radPct: number }
  ): Promise<Uint8Array> => {
    const { resampleRgba } = await import('@allmytools/image-shared-engine');
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    if (opts.radPct > 0) {
      const r = (size * opts.radPct) / 100;
      ctx.beginPath();
      ctx.roundRect(0, 0, size, size, r);
      ctx.closePath();
      ctx.clip();
    }

    if (opts.bg) {
      ctx.fillStyle = opts.bg;
      ctx.fillRect(0, 0, size, size);
    }

    const innerBox = Math.max(4, Math.round(size * (1 - (opts.padPct * 2) / 100)));
    const scale = Math.min(innerBox / srcW, innerBox / srcH);
    const drawW = Math.max(1, Math.round(srcW * scale));
    const drawH = Math.max(1, Math.round(srcH * scale));
    const resampled = resampleRgba(srcRgba, srcW, srcH, drawW, drawH, 'lanczos3');

    const tmp = document.createElement('canvas');
    tmp.width = drawW;
    tmp.height = drawH;
    tmp.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(resampled), drawW, drawH), 0, 0);

    ctx.drawImage(tmp, Math.round((size - drawW) / 2), Math.round((size - drawH) / 2));

    const blob = await new Promise<Blob>((resolve, reject) =>
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed.'))), 'image/png')
    );
    return new Uint8Array(await blob.arrayBuffer());
  };

  const handleExport = async (mode: 'pack' | 'ico') => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const eng = await import('@allmytools/image-shared-engine');
      const decoded = await eng.decodeImageFileToRgba(file, { svgScale: 4, isSafari: device.isSafari });
      const bg = transparentBg ? null : bgHex;

      const [p16, p32, p48] = await Promise.all([
        renderIconCanvas(decoded.rgba, decoded.width, decoded.height, 16, { bg, padPct: paddingPct, radPct: radiusPct }),
        renderIconCanvas(decoded.rgba, decoded.width, decoded.height, 32, { bg, padPct: paddingPct, radPct: radiusPct }),
        renderIconCanvas(decoded.rgba, decoded.width, decoded.height, 48, { bg, padPct: paddingPct, radPct: radiusPct }),
      ]);
      const icoBytes = eng.encodeMultiSizeIco([
        { width: 16, height: 16, pngBytes: p16 },
        { width: 32, height: 32, pngBytes: p32 },
        { width: 48, height: 48, pngBytes: p48 },
      ]);

      if (mode === 'ico') {
        triggerBlobDownload(new Blob([icoBytes as BlobPart], { type: 'image/x-icon' }), 'favicon.ico');
        setExportNotice({ name: 'favicon.ico', bytes: icoBytes.byteLength });
        return;
      }

      const [p180, p192, p512, pMask512] = await Promise.all([
        renderIconCanvas(decoded.rgba, decoded.width, decoded.height, 180, { bg: bgHex, padPct: Math.max(10, paddingPct), radPct: 0 }),
        renderIconCanvas(decoded.rgba, decoded.width, decoded.height, 192, { bg, padPct: paddingPct, radPct: radiusPct }),
        renderIconCanvas(decoded.rgba, decoded.width, decoded.height, 512, { bg, padPct: paddingPct, radPct: radiusPct }),
        renderIconCanvas(decoded.rgba, decoded.width, decoded.height, 512, { bg: bgHex, padPct: 18, radPct: 0 }),
      ]);

      const manifestJson = JSON.stringify(
        {
          name: appName.trim() || 'My Web App',
          short_name: (appName.trim() || 'App').slice(0, 14),
          icons: [
            { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icon-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
          theme_color: bgHex,
          background_color: bgHex,
          display: 'standalone',
        },
        null,
        2
      );

      const zipBlob = eng.buildBatchZipBlob([
        { name: 'favicon.ico', bytes: icoBytes },
        { name: 'favicon-16x16.png', bytes: p16 },
        { name: 'favicon-32x32.png', bytes: p32 },
        { name: 'apple-touch-icon.png', bytes: p180 },
        { name: 'android-chrome-192x192.png', bytes: p192 },
        { name: 'android-chrome-512x512.png', bytes: p512 },
        { name: 'icon-maskable-512x512.png', bytes: pMask512 },
        { name: 'site.webmanifest', bytes: new TextEncoder().encode(manifestJson) },
        { name: 'head-tags.html', bytes: new TextEncoder().encode(HEAD_SNIPPET) },
      ]);

      const name = 'favicon-pwa-pack.zip';
      triggerBlobDownload(zipBlob, name);
      setExportNotice({ name, bytes: zipBlob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Icon generation failed.');
    } finally {
      setBusy(false);
    }
  };

  const resetAll = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setExportNotice(null);
    setError(null);
  };

  if (!file || !previewUrl) {
    return (
      <div class="space-y-3">
        {error && <AlertBanner tone="error">{error}</AlertBanner>}
        <Dropzone
          accept="image/png,image/svg+xml,image/jpeg,image/webp,.svg"
          multiple={false}
          maxFileSizeMB={maxFileMB}
          maxBatchCount={1}
          title="Drop your logo to generate a complete Favicon & PWA icon pack"
          subtitle="Lanczos-3 crisp scaling · Multi-size favicon.ico (16/32/48px), apple-touch-icon, maskable 512px & site.webmanifest"
          ctaLabel="Select Logo"
          sampleLabel="Try Sample Product"
          sampleUrl="/samples/sample-product.jpg"
          sampleName="sample-product.jpg"
          onFiles={(f) => f[0] && loadFile(f[0])}
          onError={setError}
          testId="favicon-dropzone"
        />
      </div>
    );
  }

  const tabIconStyle = {
    backgroundColor: transparentBg ? 'transparent' : bgHex,
    borderRadius: `${Math.round((20 * radiusPct) / 100)}px`,
    padding: `${Math.max(1, Math.round((20 * paddingPct) / 100))}px`,
  };
  const iosIconPadPx = Math.max(4, Math.round((64 * Math.max(10, paddingPct)) / 100));

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => f[0] && loadFile(f[0])} label="Drop a logo to replace" />

      <StudioHeader
        meta={`${file.name} · ${formatBytes(file.size)} · 9 Production Assets`}
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? 'Building Pack…' : 'Local · Lanczos-3 + ICO'}
        onReset={resetAll}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Live Cross-Platform Previews */}
        <div class="space-y-4 lg:col-span-8">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Light & Dark Browser Tab Preview */}
            <div class="rounded-xl border border-line bg-surface p-4">
              <p class="mb-3 font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
                Browser Tab Preview (16px / 32px)
              </p>
              <div class="space-y-2.5">
                <div class="flex items-center gap-2 rounded-lg border border-line bg-[#f3f3f0] px-3 py-2 text-[#111110]">
                  <div class="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden" style={tabIconStyle}>
                    <img src={previewUrl} alt="" class="h-full w-full object-contain" />
                  </div>
                  <span class="truncate text-xs font-medium">{appName || 'My Web App'}</span>
                </div>
                <div class="flex items-center gap-2 rounded-lg border border-[#282825] bg-[#141413] px-3 py-2 text-[#f2f2ee]">
                  <div class="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden" style={tabIconStyle}>
                    <img src={previewUrl} alt="" class="h-full w-full object-contain" />
                  </div>
                  <span class="truncate text-xs font-medium">{appName || 'My Web App'}</span>
                </div>
              </div>
            </div>

            {/* iOS & Maskable Safe Zone Preview */}
            <div class="rounded-xl border border-line bg-surface p-4">
              <p class="mb-3 font-mono text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
                iOS Home Screen &amp; PWA Maskable
              </p>
              <div class="flex items-center justify-around py-2">
                <div class="flex flex-col items-center gap-1.5">
                  <div
                    class="flex h-16 w-16 items-center justify-center overflow-hidden rounded-[22%] shadow-sm"
                    style={{ backgroundColor: bgHex, padding: `${iosIconPadPx}px` }}
                  >
                    <img src={previewUrl} alt="" class="h-full w-full object-contain" />
                  </div>
                  <span class="font-mono text-[10px] text-ink-muted">iOS 180px</span>
                </div>
                <div class="flex flex-col items-center gap-1.5">
                  <div
                    class="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full shadow-sm"
                    style={{ backgroundColor: bgHex, padding: '11px' }}
                  >
                    <img src={previewUrl} alt="" class="h-full w-full object-contain" />
                    <span class="pointer-events-none absolute inset-[10%] rounded-full border border-dashed border-white/45" />
                  </div>
                  <span class="font-mono text-[10px] text-ink-muted">Maskable 512px</span>
                </div>
              </div>
            </div>
          </div>

          {/* Ready-to-Paste HTML <head> Tags */}
          <div class="overflow-hidden rounded-xl border border-line bg-surface">
            <div class="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-2">
              <span class="font-mono text-[11px] font-semibold tracking-wider text-ink uppercase">
                HTML &lt;head&gt; Tags
              </span>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(HEAD_SNIPPET);
                  setCopiedHtml(true);
                  setTimeout(() => setCopiedHtml(false), 1600);
                }}
                class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-2 hover:text-ink"
              >
                {copiedHtml ? <IconCheck size={12} /> : <IconCopy size={12} />}
                {copiedHtml ? 'Copied' : 'Copy HTML'}
              </button>
            </div>
            <pre class="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-ink-2">{HEAD_SNIPPET}</pre>
          </div>
        </div>

        {/* Inspector */}
        <aside class="lg:col-span-4">
          <div class="shadow-workbench sticky top-[68px] space-y-4 rounded-xl border border-line bg-surface p-5">
            <div>
              <label for="fav-app-name" class="mb-1.5 block text-xs font-semibold text-ink">
                App Name (site.webmanifest)
              </label>
              <input
                id="fav-app-name"
                type="text"
                value={appName}
                onInput={(e) => setAppName((e.currentTarget as HTMLInputElement).value)}
                class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink outline-none focus:border-accent"
              />
            </div>

            <div class="space-y-2.5 text-xs">
              <div class="flex items-center justify-between">
                <span class="font-semibold text-ink">Icon Background</span>
                <div class="flex items-center gap-2">
                  <input
                    type="color"
                    value={bgHex}
                    onInput={(e) => setBgHex((e.currentTarget as HTMLInputElement).value)}
                    class="h-8 w-10 cursor-pointer rounded border border-line bg-surface p-0.5"
                  />
                  <span class="font-mono text-[11px] text-ink-muted">{bgHex}</span>
                </div>
              </div>
              <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                <input
                  type="checkbox"
                  checked={transparentBg}
                  onChange={(e) => setTransparentBg((e.currentTarget as HTMLInputElement).checked)}
                  class="h-4 w-4 accent-accent"
                />
                Transparent favicon &amp; standard PNGs
              </label>
            </div>

            <div class="space-y-3 text-xs">
              <div>
                <div class="mb-1 flex justify-between">
                  <span class="text-ink-2">Inner Padding</span>
                  <span class="font-mono font-semibold text-ink tabular-nums">{paddingPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={28}
                  value={paddingPct}
                  onInput={(e) => setPaddingPct(Number((e.currentTarget as HTMLInputElement).value))}
                  class="w-full accent-accent"
                />
              </div>
              <div>
                <div class="mb-1 flex justify-between">
                  <span class="text-ink-2">Corner Radius</span>
                  <span class="font-mono font-semibold text-ink tabular-nums">{radiusPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={50}
                  value={radiusPct}
                  onInput={(e) => setRadiusPct(Number((e.currentTarget as HTMLInputElement).value))}
                  class="w-full accent-accent"
                />
              </div>
            </div>

            <div class="space-y-2 border-t border-line pt-3">
              <button
                type="button"
                data-testid="favicon-download-pack-btn"
                disabled={busy}
                onClick={() => void handleExport(icoOnly ? 'ico' : 'pack')}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors hover:bg-action-hover disabled:opacity-50"
              >
                <IconDownload size={16} />
                {busy
                  ? 'Generating…'
                  : icoOnly
                    ? 'Download Multi-Size favicon.ico'
                    : 'Download Complete Pack (.ZIP)'}
              </button>
              <button
                type="button"
                data-testid="favicon-download-ico-btn"
                disabled={busy}
                onClick={() => void handleExport(icoOnly ? 'pack' : 'ico')}
                class="flex min-h-9 w-full cursor-pointer items-center justify-center rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text disabled:opacity-50"
              >
                {icoOnly ? 'Download Full PWA Pack (.ZIP)' : 'Download favicon.ico Only (16/32/48px)'}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
