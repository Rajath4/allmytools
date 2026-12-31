import { useEffect, useRef, useState } from 'preact/hooks';
import {
  formatBytes,
  getAdaptiveMaxFileSizeMB,
  getToolLiteById,
} from '@allmytools/core-shell/client';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  AlertBanner,
  ChainBar,
  CollapsibleSection,
  Dropzone,
  ExportNotice,
  ProgressBanner,
  StudioHeader,
  WindowDropOverlay,
  getEarlyDroppedFiles,
  stripExt,
  triggerBlobDownload,
  IconCheck,
  IconCopy,
  IconDownload,
  IconRotate,
} from '@allmytools/ui-primitives';
import type { ImageOcrResult } from './ocr-image-engine';

const toolLite = getToolLiteById('image-to-text')!;

export interface ImageToTextStudioProps {
  initialConfig?: Record<string, unknown>;
}

const LANGS = [
  { code: 'eng', label: 'English' },
  { code: 'spa', label: 'Español' },
  { code: 'fra', label: 'Français' },
  { code: 'deu', label: 'Deutsch' },
  { code: 'por', label: 'Português' },
  { code: 'hin', label: 'हिन्दी (Hindi)' },
  { code: 'jpn', label: '日本語 (Japanese)' },
];

export default function ImageToTextStudio({ initialConfig }: ImageToTextStudioProps) {
  const maxFileMB = getAdaptiveMaxFileSizeMB(toolLite);

  const [file, setFile] = useState<File | null>(null);
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [lang, setLang] = useState('eng');
  const [secondaryLang, setSecondaryLang] = useState('none');
  const [enhanceContrast, setEnhanceContrast] = useState(
    initialConfig?.receiptMode !== undefined ? Boolean(initialConfig.receiptMode) : true
  );
  const [rotateDeg, setRotateDeg] = useState(0);
  const [showBoxes, setShowBoxes] = useState(true);
  const [result, setResult] = useState<ImageOcrResult | null>(null);
  const [editedText, setEditedText] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ pct: number; label: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const runSeqRef = useRef(0);
  const imgUrlRef = useRef<string | null>(null);
  imgUrlRef.current = imgUrl;

  useEffect(() => {
    return () => {
      if (imgUrlRef.current) URL.revokeObjectURL(imgUrlRef.current);
    };
  }, []);

  const executeOcr = async (
    targetFile: File,
    opts: { lang: string; secondaryLang: string; enhanceContrast: boolean; rotateDeg: number }
  ) => {
    const seq = ++runSeqRef.current;
    setBusy(true);
    setError(null);
    setExportNotice(null);
    setProgress({ pct: 5, label: 'Initializing local OCR worker…' });

    try {
      const { runLocalImageOcr } = await import('./ocr-image-engine');
      const res = await runLocalImageOcr(targetFile, {
        ...opts,
        onProgress: (pct, label) => {
          if (seq === runSeqRef.current) setProgress({ pct, label });
        },
      });
      if (seq !== runSeqRef.current) return;
      setResult(res);
      setEditedText(res.text);
    } catch (err) {
      if (seq === runSeqRef.current) {
        setError(err instanceof Error ? err.message : 'OCR failed on this image.');
      }
    } finally {
      if (seq === runSeqRef.current) {
        setBusy(false);
        setProgress(null);
      }
    }
  };

  const loadFile = (f: File) => {
    if (imgUrlRef.current) URL.revokeObjectURL(imgUrlRef.current);
    const url = URL.createObjectURL(f);
    setFile(f);
    setImgUrl(url);
    setResult(null);
    setEditedText('');
    setRotateDeg(0);
    void executeOcr(f, { lang, secondaryLang, enhanceContrast, rotateDeg: 0 });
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
  }, []);

  const resetAll = () => {
    runSeqRef.current++;
    if (imgUrlRef.current) URL.revokeObjectURL(imgUrlRef.current);
    setFile(null);
    setImgUrl(null);
    setResult(null);
    setEditedText('');
    setBusy(false);
    setProgress(null);
    setError(null);
    setExportNotice(null);
  };

  const downloadFormat = (ext: 'txt' | 'md' | 'json') => {
    if (!file) return;
    let content = editedText;
    let mime = 'text/plain;charset=utf-8';
    if (ext === 'md') {
      content = `# Extracted Text — ${file.name}\n\n${editedText}\n`;
      mime = 'text/markdown;charset=utf-8';
    } else if (ext === 'json') {
      content = JSON.stringify(
        {
          fileName: file.name,
          language: lang,
          confidence: result?.avgConfidence ?? 0,
          text: editedText,
          entities: result?.entities || {},
          words: result?.words || [],
        },
        null,
        2
      );
      mime = 'application/json;charset=utf-8';
    }
    const blob = new Blob([content], { type: mime });
    const name = `${stripExt(file.name)}-ocr.${ext}`;
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  if (!file || !imgUrl) {
    return (
      <div class="space-y-3">
        {error && <AlertBanner tone="error">{error}</AlertBanner>}
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp"
          multiple={false}
          maxFileSizeMB={maxFileMB}
          maxBatchCount={1}
          title="Drop a screenshot, receipt, or photo to extract text locally"
          subtitle="7 offline OCR language packs · Visual word bounding boxes · Smart receipt & contact extraction · Copy, TXT, MD & JSON"
          ctaLabel="Select Image"
          sampleLabel="Try Sample Document"
          sampleUrl="/samples/sample-document-page.jpg"
          sampleName="sample-document-page.jpg"
          onFiles={(f) => f[0] && loadFile(f[0])}
          onError={setError}
          testId="image-ocr-dropzone"
        />
      </div>
    );
  }

  const wordCount = editedText.trim() ? editedText.trim().split(/\s+/).length : 0;
  const charCount = editedText.length;
  const hasEntities =
    result &&
    (result.entities.amounts.length ||
      result.entities.dates.length ||
      result.entities.emails.length ||
      result.entities.urls.length ||
      result.entities.phones.length);

  return (
    <div class="space-y-4">
      <WindowDropOverlay onFiles={(f) => f[0] && loadFile(f[0])} label="Drop an image to extract text locally" />

      <StudioHeader
        meta={`${file.name} · ${formatBytes(file.size)}${result ? ` · ${result.words.length} words · ${result.avgConfidence}% avg confidence · ${(result.durationMs / 1000).toFixed(1)}s` : ''}`}
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? 'Recognizing locally…' : `Local · Tesseract SIMD (${lang.toUpperCase()})`}
        onReset={resetAll}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {progress && <ProgressBanner label={progress.label} pct={progress.pct} />}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Source image + optional SVG bounding boxes */}
        <div class="space-y-4 lg:col-span-5">
          <div class="overflow-hidden rounded-xl border border-line bg-surface">
            <div class="flex items-center justify-between border-b border-line bg-surface-subtle px-3.5 py-2 text-xs">
              <span class="font-mono text-[11px] font-semibold text-ink uppercase">Source Image</span>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextRot = (rotateDeg + 90) % 360;
                    setRotateDeg(nextRot);
                    void executeOcr(file, { lang, secondaryLang, enhanceContrast, rotateDeg: nextRot });
                  }}
                  class="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded border border-line bg-surface px-2 text-[11px] text-ink-2 hover:text-ink"
                >
                  <IconRotate size={12} />
                  90°
                </button>
                <label class="flex cursor-pointer items-center gap-1.5 text-[11px] text-ink-2">
                  <input type="checkbox" checked={showBoxes} onChange={(e) => setShowBoxes((e.currentTarget as HTMLInputElement).checked)} class="h-3.5 w-3.5 accent-accent" />
                  Word Boxes
                </label>
              </div>
            </div>
            <div class="relative flex max-h-[500px] items-center justify-center overflow-auto bg-surface-subtle p-3">
              <div class="relative inline-block">
                <img
                  src={imgUrl}
                  alt={file.name}
                  style={{ transform: rotateDeg ? `rotate(${rotateDeg}deg)` : undefined }}
                  class="block max-h-[460px] max-w-full rounded object-contain"
                />
                {showBoxes && result && rotateDeg === 0 && (
                  <svg
                    viewBox={`0 0 ${result.width} ${result.height}`}
                    class="pointer-events-none absolute inset-0 h-full w-full"
                    preserveAspectRatio="none"
                  >
                    {result.words.map((w, idx) => (
                      <rect
                        key={idx}
                        x={w.x0}
                        y={w.y0}
                        width={Math.max(1, w.x1 - w.x0)}
                        height={Math.max(1, w.y1 - w.y0)}
                        fill="rgba(226, 74, 43, 0.12)"
                        stroke={w.confidence >= 80 ? '#16a34a' : '#e24a2b'}
                        stroke-width={Math.max(1, result.width / 600)}
                      />
                    ))}
                  </svg>
                )}
              </div>
            </div>
          </div>

          <CollapsibleSection title="OCR Language & Preprocessing">
            <div class="space-y-3 text-xs">
              <div>
                <label for="ocr-lang-primary" class="mb-1 block font-semibold text-ink">Primary Language</label>
                <select
                  id="ocr-lang-primary"
                  value={lang}
                  onChange={(e) => {
                    const next = (e.currentTarget as HTMLSelectElement).value;
                    setLang(next);
                    void executeOcr(file, { lang: next, secondaryLang, enhanceContrast, rotateDeg });
                  }}
                  class="h-9 w-full rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
                >
                  {LANGS.map((l) => (
                    <option key={l.code} value={l.code}>{l.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label for="ocr-lang-secondary" class="mb-1 block font-semibold text-ink">Secondary Language (Mixed Docs)</label>
                <select
                  id="ocr-lang-secondary"
                  value={secondaryLang}
                  onChange={(e) => {
                    const next = (e.currentTarget as HTMLSelectElement).value;
                    setSecondaryLang(next);
                    void executeOcr(file, { lang, secondaryLang: next, enhanceContrast, rotateDeg });
                  }}
                  class="h-9 w-full rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
                >
                  <option value="none">None</option>
                  {LANGS.map((l) => (
                    <option key={l.code} value={l.code}>{l.label}</option>
                  ))}
                </select>
              </div>
              <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                <input
                  type="checkbox"
                  checked={enhanceContrast}
                  onChange={(e) => {
                    const next = (e.currentTarget as HTMLInputElement).checked;
                    setEnhanceContrast(next);
                    void executeOcr(file, { lang, secondaryLang, enhanceContrast: next, rotateDeg });
                  }}
                  class="h-4 w-4 accent-accent"
                />
                Normalize uneven lighting &amp; boost receipt contrast
              </label>
            </div>
          </CollapsibleSection>
        </div>

        {/* Right: Editable Extracted Text + Smart Entities + Exports */}
        <div class="space-y-4 lg:col-span-7">
          <div class="overflow-hidden rounded-xl border border-line bg-surface">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-subtle px-4 py-2.5">
              <div class="flex items-center gap-3 font-mono text-[11px] text-ink-muted tabular-nums">
                <span class="font-semibold text-ink uppercase">Extracted Text</span>
                <span>{wordCount} words</span>
                <span>{charCount} chars</span>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="image-ocr-copy-btn"
                  disabled={!editedText}
                  onClick={async () => {
                    await navigator.clipboard.writeText(editedText);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1600);
                  }}
                  class="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md bg-action px-3 py-1 text-xs font-semibold text-action-ink hover:bg-action-hover disabled:opacity-40"
                >
                  {copied ? <IconCheck size={13} /> : <IconCopy size={13} />}
                  {copied ? 'Copied' : 'Copy All'}
                </button>
                <button
                  type="button"
                  data-testid="image-ocr-download-txt-btn"
                  disabled={!editedText}
                  onClick={() => downloadFormat('txt')}
                  class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-line-strong bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold text-ink hover:border-accent hover:text-accent-text disabled:opacity-40"
                >
                  <IconDownload size={12} />
                  .TXT
                </button>
                <button
                  type="button"
                  disabled={!editedText}
                  onClick={() => downloadFormat('md')}
                  class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-line-strong bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold text-ink hover:border-accent hover:text-accent-text disabled:opacity-40"
                >
                  .MD
                </button>
                <button
                  type="button"
                  disabled={!editedText}
                  onClick={() => downloadFormat('json')}
                  class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-line-strong bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold text-ink hover:border-accent hover:text-accent-text disabled:opacity-40"
                >
                  .JSON
                </button>
              </div>
            </div>
            <textarea
              data-testid="image-ocr-output"
              value={editedText}
              onInput={(e) => setEditedText((e.currentTarget as HTMLTextAreaElement).value)}
              placeholder={busy ? 'Running local neural OCR…' : 'Recognized text will appear here…'}
              rows={15}
              class="w-full resize-y bg-surface p-4 font-mono text-xs leading-relaxed text-ink outline-none"
            />
          </div>

          {Boolean(hasEntities) && result && (
            <div class="rounded-xl border border-line bg-surface p-4">
              <p class="mb-3 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Detected Structured Fields (Local Pattern Extract)
              </p>
              <div class="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                {result.entities.amounts.length > 0 && (
                  <div class="rounded-lg border border-line bg-surface-subtle p-3">
                    <p class="font-mono text-[10px] font-semibold text-ink-muted uppercase">Totals / Amounts</p>
                    <p class="mt-1 font-mono text-ink">{result.entities.amounts.join(' · ')}</p>
                  </div>
                )}
                {result.entities.dates.length > 0 && (
                  <div class="rounded-lg border border-line bg-surface-subtle p-3">
                    <p class="font-mono text-[10px] font-semibold text-ink-muted uppercase">Dates</p>
                    <p class="mt-1 font-mono text-ink">{result.entities.dates.join(' · ')}</p>
                  </div>
                )}
                {result.entities.emails.length > 0 && (
                  <div class="rounded-lg border border-line bg-surface-subtle p-3">
                    <p class="font-mono text-[10px] font-semibold text-ink-muted uppercase">Emails</p>
                    <p class="mt-1 font-mono text-ink">{result.entities.emails.join(', ')}</p>
                  </div>
                )}
                {result.entities.urls.length > 0 && (
                  <div class="rounded-lg border border-line bg-surface-subtle p-3">
                    <p class="font-mono text-[10px] font-semibold text-ink-muted uppercase">URLs</p>
                    <p class="mt-1 truncate font-mono text-ink">{result.entities.urls.join(', ')}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <ChainBar
        sourceTool="image-to-text"
        targetSlugs={toolLite.chainTargets}
        getFiles={async () => [file]}
      />
    </div>
  );
}
