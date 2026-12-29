import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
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
  UnlockPdfModal,
  triggerBlobDownload,
  stripExt,
  getEarlyDroppedFiles,
  IconDownload,
} from '@allmytools/ui-primitives';
import { pdfWatermarkManifest } from '../manifest';

export interface PdfWatermarkStudioProps {
  initialConfig?: Record<string, unknown>;
}

type AnchorPos = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

export default function PdfWatermarkStudio({ initialConfig }: PdfWatermarkStudioProps) {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [watermarkEnabled, setWatermarkEnabled] = useState(initialConfig?.watermarkEnabled !== false);
  const [wmType, setWmType] = useState<'text' | 'logo'>('text');
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmLayout, setWmLayout] = useState<'center' | 'tiled'>('center');
  const [wmOpacity, setWmOpacity] = useState(0.22);
  const [wmAngle, setWmAngle] = useState(35);
  const [wmSize, setWmSize] = useState(44);
  const [wmColor, setWmColor] = useState('#0f172a');
  const [logoFile, setLogoFile] = useState<File | null>(null);

  const [numbersEnabled, setNumbersEnabled] = useState(Boolean(initialConfig?.pageNumbersEnabled ?? true));
  const [numFormat, setNumFormat] = useState((initialConfig?.format as string) || 'Page {n} of {total}');
  const [numPos, setNumPos] = useState<AnchorPos>((initialConfig?.position as AnchorPos) || 'bottom-center');
  const [skipCover, setSkipCover] = useState<boolean>(Boolean(initialConfig?.skipCover ?? false));
  const [startNum, setStartNum] = useState(1);

  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [pendingLocked, setPendingLocked] = useState<{ file: File; error?: string } | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfWatermarkManifest), []);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) loadFile(early[0]);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.[0]) loadFile(res.files[0]);
      });
    }
  }, []);

  const loadFile = async (f: File, password?: string) => {
    setError(null);
    setOutputBytes(null);
    setProgress({ percent: 25, message: `Rendering live preview for ${f.name}…` });
    try {
      const { loadPdfResilient } = await import('@allmytools/pdf-shared-engine');
      const { PdfThumbnailPool } = await import('@allmytools/pdf-shared-engine/thumbnails');
      const raw = new Uint8Array(await f.arrayBuffer());
      const { doc, normalizedBytes } = await loadPdfResilient(raw, { password, allowQpdfRepair: true });
      setFile(f);
      setBytes(normalizedBytes);
      setPageCount(doc.getPageCount());
      setPendingLocked(null);

      const pool = new PdfThumbnailPool();
      await pool.load(normalizedBytes);
      const url = await pool.renderThumbnail(1, 560);
      setPreviewUrl(url);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('PDF_ENCRYPTED')) return setPendingLocked({ file: f });
      if (msg.includes('WRONG_PASSWORD')) return setPendingLocked({ file: f, error: 'Incorrect password.' });
      setError(msg);
    }
  };

  const handleApply = async () => {
    if (!bytes || !file) return;
    setError(null);
    setProgress({ percent: 20, message: 'Stamping Unicode watermark & page numbers…' });

    try {
      const { PDFDocument, degrees, drawUnicodeText } = await import('@allmytools/pdf-shared-engine');
      const doc = await PDFDocument.load(bytes, { updateMetadata: false });
      const pages = doc.getPages();

      let embeddedLogo: Awaited<ReturnType<typeof doc.embedPng>> | null = null;
      if (watermarkEnabled && wmType === 'logo' && logoFile) {
        const lBytes = new Uint8Array(await logoFile.arrayBuffer());
        embeddedLogo = logoFile.type === 'image/png' ? await doc.embedPng(lBytes) : await doc.embedJpg(lBytes);
      }

      const numberedTotal = skipCover ? Math.max(1, pages.length - 1) : pages.length;

      for (let i = 0; i < pages.length; i++) {
        setProgress({ percent: 25 + Math.round((i / pages.length) * 65), message: `Stamping page ${i + 1} of ${pages.length}…` });
        const page = pages[i];
        const { width, height } = page.getSize();
        const isCoverSkipped = skipCover && i === 0;

        if (watermarkEnabled && !isCoverSkipped) {
          if (wmType === 'logo' && embeddedLogo) {
            const targetW = Math.min(width * 0.45, embeddedLogo.width * (wmSize / 44));
            const targetH = (embeddedLogo.height / Math.max(1, embeddedLogo.width)) * targetW;
            if (wmLayout === 'center') {
              page.drawImage(embeddedLogo, {
                x: width / 2 - targetW / 2,
                y: height / 2 - targetH / 2,
                width: targetW,
                height: targetH,
                opacity: wmOpacity,
                rotate: degrees(wmAngle),
              });
            } else {
              for (let y = 80; y < height; y += height / 3) {
                for (let x = 60; x < width; x += width / 2.2) {
                  page.drawImage(embeddedLogo, { x, y, width: targetW * 0.6, height: targetH * 0.6, opacity: wmOpacity, rotate: degrees(wmAngle) });
                }
              }
            }
          } else if (wmText.trim()) {
            if (wmLayout === 'center') {
              await drawUnicodeText(doc, page, wmText.trim(), {
                x: width / 2,
                y: height / 2,
                size: wmSize,
                colorHex: wmColor,
                opacity: wmOpacity,
                angleDeg: wmAngle,
                align: 'center',
                bold: true,
              });
            } else {
              for (let y = 90; y < height; y += 220) {
                for (let x = 110; x < width; x += 260) {
                  await drawUnicodeText(doc, page, wmText.trim(), {
                    x,
                    y,
                    size: Math.max(16, Math.round(wmSize * 0.65)),
                    colorHex: wmColor,
                    opacity: wmOpacity,
                    angleDeg: wmAngle,
                    align: 'center',
                    bold: true,
                  });
                }
              }
            }
          }
        }

        if (numbersEnabled && !isCoverSkipped) {
          const displayNum = (skipCover ? i - 1 : i) + startNum;
          const label = numFormat.replace(/\{n\}/g, String(displayNum)).replace(/\{total\}/g, String(numberedTotal + startNum - 1));
          const isTop = numPos.startsWith('top');
          const align = numPos.endsWith('left') ? 'left' : numPos.endsWith('right') ? 'right' : 'center';
          const x = align === 'left' ? 36 : align === 'right' ? width - 36 : width / 2;
          const y = isTop ? height - 28 : 22;
          await drawUnicodeText(doc, page, label, {
            x,
            y,
            size: 10,
            colorHex: '#334155',
            opacity: 0.9,
            align,
          });
        }
      }

      const saved = new Uint8Array(await doc.save({ useObjectStreams: true }));
      setOutputBytes(saved);
      setProgress(null);
      triggerBlobDownload(saved, `${stripExt(file.name)}-annotated.pdf`, 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Watermark failed.');
    }
  };

  const posCss: Record<AnchorPos, string> = {
    'top-left': 'top-3 left-4 text-left',
    'top-center': 'top-3 left-1/2 -translate-x-1/2 text-center',
    'top-right': 'top-3 right-4 text-right',
    'bottom-left': 'bottom-3 left-4 text-left',
    'bottom-center': 'bottom-3 left-1/2 -translate-x-1/2 text-center',
    'bottom-right': 'bottom-3 right-4 text-right',
  };

  const handleReset = () => {
    setFile(null);
    setBytes(null);
    setPageCount(0);
    setPreviewUrl(null);
    setOutputBytes(null);
    setError(null);
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          file
            ? `${file.name} · ${pageCount} pages · ${formatBytes(file.size)}`
            : 'Unicode text · PNG logo stamps · Page X of Y numbering'
        }
        telemetryLabel={progress ? 'Local · Stamping' : 'Local · Unicode Engine'}
        telemetryTone={progress ? 'compute' : 'ready'}
        onReset={file ? handleReset : undefined}
      />

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a PDF to watermark or number pages"
          subtitle="Live page preview, centered or tiled Unicode text, PNG logos, and Page X of Y numbering."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => loadFile(f[0])}
          onError={setError}
        />
      ) : (
        <div class="space-y-4">
          <WindowDropOverlay onFiles={(f) => loadFile(f[0])} label="Drop a PDF to annotate locally" />
          {outputBytes && (
            <ExportNotice
              fileName={`${stripExt(file.name)}-annotated.pdf`}
              sizeBytes={outputBytes.byteLength}
              detail={`${pageCount} page(s)`}
            />
          )}
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Live Page 1 Visual Placement Preview */}
          <div class="flex items-center justify-center rounded-xl border border-line bg-surface-subtle p-6 lg:col-span-7">
            <div class="relative w-full max-w-md overflow-hidden rounded-lg bg-white shadow-lg">
              {previewUrl && <img src={previewUrl} alt="Live page 1 preview" class="block w-full" />}
              {watermarkEnabled && !skipCover && wmText.trim() && wmType === 'text' && (
                <div class="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                  {wmLayout === 'center' ? (
                    <span
                      class="font-bold whitespace-nowrap select-none"
                      style={{
                        color: wmColor,
                        opacity: wmOpacity,
                        fontSize: `${Math.max(14, wmSize * 0.65)}px`,
                        transform: `rotate(${-wmAngle}deg)`,
                      }}
                    >
                      {wmText}
                    </span>
                  ) : (
                    <div class="grid h-[140%] w-[140%] grid-cols-2 place-items-center" style={{ transform: `rotate(${-wmAngle}deg)` }}>
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <span key={i} class="font-bold whitespace-nowrap" style={{ color: wmColor, opacity: wmOpacity, fontSize: `${Math.max(12, wmSize * 0.4)}px` }}>
                          {wmText}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {numbersEnabled && !skipCover && (
                <span class={`pointer-events-none absolute text-[11px] font-medium text-neutral-700 ${posCss[numPos]}`}>
                  {numFormat.replace(/\{n\}/g, String(startNum)).replace(/\{total\}/g, String(pageCount))}
                </span>
              )}
            </div>
          </div>

          {/* Right Controls Drawer */}
          <aside class="h-fit space-y-2 rounded-xl border border-line bg-surface p-4 lg:col-span-5">
            <CollapsibleSection title="Watermark" badge={watermarkEnabled ? 'ON' : 'OFF'} defaultOpen={watermarkEnabled}>
              <label class="flex cursor-pointer items-center justify-between text-xs font-medium text-ink-2">
                <span>Enable Watermark</span>
                <input type="checkbox" checked={watermarkEnabled} onChange={(e) => setWatermarkEnabled(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
              </label>
              <div class="grid grid-cols-2 gap-1.5 text-xs">
                <button type="button" onClick={() => setWmType('text')} class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-medium ${wmType === 'text' ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}>Text</button>
                <button type="button" onClick={() => { setWmType('logo'); logoInputRef.current?.click(); }} class={`min-h-[34px] cursor-pointer rounded-lg border py-1.5 font-medium ${wmType === 'logo' ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}>{logoFile ? logoFile.name.slice(0, 12) : 'PNG Logo'}</button>
              </div>
              <input ref={logoInputRef} type="file" accept="image/png,image/jpeg" class="sr-only" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) setLogoFile(f); }} />
              {wmType === 'text' && (
                <input type="text" value={wmText} onInput={(e) => setWmText(e.currentTarget.value)} placeholder="CONFIDENTIAL / गोपनीय / 社外秘" class="w-full rounded-lg border border-line-strong bg-canvas px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none" />
              )}
              <div class="grid grid-cols-2 gap-1.5 text-xs">
                <button type="button" onClick={() => setWmLayout('center')} class={`min-h-[32px] cursor-pointer rounded-lg border py-1 ${wmLayout === 'center' ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}>Centered</button>
                <button type="button" onClick={() => setWmLayout('tiled')} class={`min-h-[32px] cursor-pointer rounded-lg border py-1 ${wmLayout === 'tiled' ? 'border-accent bg-accent-soft text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}>Tiled</button>
              </div>
              <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                <span>Opacity</span>
                <input type="range" min={5} max={80} value={Math.round(wmOpacity * 100)} onInput={(e) => setWmOpacity(Number(e.currentTarget.value) / 100)} class="w-28 accent-accent" />
                <span class="w-9 text-right font-mono tabular-nums">{Math.round(wmOpacity * 100)}%</span>
              </label>
              <label class="flex items-center justify-between gap-2 text-xs text-ink-2">
                <span>Angle</span>
                <input type="range" min={-90} max={90} value={wmAngle} onInput={(e) => setWmAngle(Number(e.currentTarget.value))} class="w-28 accent-accent" />
                <span class="w-9 text-right font-mono tabular-nums">{wmAngle}°</span>
              </label>
              <div class="flex items-center justify-between text-xs text-ink-2">
                <span>Color & Size</span>
                <div class="flex items-center gap-2">
                  <input type="color" value={wmColor} onInput={(e) => setWmColor(e.currentTarget.value)} class="h-6 w-8 cursor-pointer rounded border-0" />
                  <input type="number" min={14} max={96} value={wmSize} onInput={(e) => setWmSize(Number(e.currentTarget.value))} class="w-16 rounded border border-line-strong bg-canvas px-2 py-0.5 text-right font-mono text-ink tabular-nums focus:border-accent focus:outline-none" />
                </div>
              </div>
            </CollapsibleSection>

            <CollapsibleSection title="Page Numbers" badge={numbersEnabled ? 'ON' : 'OFF'} defaultOpen={numbersEnabled}>
              <label class="flex cursor-pointer items-center justify-between text-xs font-medium text-ink-2">
                <span>Enable Page Numbers</span>
                <input type="checkbox" checked={numbersEnabled} onChange={(e) => setNumbersEnabled(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
              </label>
              <select value={numFormat} onChange={(e) => setNumFormat(e.currentTarget.value)} class="w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none">
                <option value="Page {n} of {total}">Page X of Y</option>
                <option value="{n} / {total}">X / Y</option>
                <option value="{n}">X (Number only)</option>
              </select>
              <div class="grid grid-cols-3 gap-1 text-[10px]">
                {(['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'] as AnchorPos[]).map((p) => (
                  <button key={p} type="button" onClick={() => setNumPos(p)} class={`min-h-[30px] cursor-pointer rounded border py-1 capitalize ${numPos === p ? 'border-accent bg-accent-soft font-semibold text-accent-text' : 'border-line text-ink-2 hover:border-line-strong'}`}>
                    {p.replace('-', ' ')}
                  </button>
                ))}
              </div>
              <label class="flex cursor-pointer items-center justify-between text-xs text-ink-2">
                <span>Skip Cover Page (Page 1)</span>
                <input type="checkbox" checked={skipCover} onChange={(e) => setSkipCover(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
              </label>
              <label class="flex items-center justify-between text-xs text-ink-2">
                <span>Starting number</span>
                <input type="number" min={1} max={9999} value={startNum} onInput={(e) => setStartNum(Number(e.currentTarget.value))} class="w-20 rounded border border-line-strong bg-canvas px-2 py-0.5 text-right font-mono text-ink tabular-nums focus:border-accent focus:outline-none" />
              </label>
            </CollapsibleSection>

            <button
              type="button"
              disabled={Boolean(progress) || (!watermarkEnabled && !numbersEnabled)}
              onClick={handleApply}
              class="mt-3 flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
            >
              <IconDownload size={16} />
              Apply & Download PDF
            </button>
          </aside>
        </div>
        </div>
      )}

      {outputBytes && (
        <ChainBar sourceTool="pdf-watermark" targetSlugs={pdfWatermarkManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], `${stripExt(file!.name)}-annotated.pdf`, { type: 'application/pdf' })]} />
      )}

      {pendingLocked && (
        <UnlockPdfModal fileName={pendingLocked.file.name} error={pendingLocked.error} onCancel={() => setPendingLocked(null)} onSubmit={(pw) => loadFile(pendingLocked.file, pw)} />
      )}
    </div>
  );
}
