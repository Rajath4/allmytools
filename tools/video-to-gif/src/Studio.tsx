import { useEffect, useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import {
  AlertBanner,
  Dropzone,
  ExportNotice,
  ProgressBanner,
  StudioHeader,
  TimelineScrubber,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import {
  encodeAnimatedGif,
  extractVideoFrames,
  formatTimecode,
  generateSampleVideoFile,
  probeVideoFile,
  type VideoMetadata,
} from '@allmytools/media-shared-engine';

export default function VideoToGifStudio() {
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<VideoMetadata | null>(null);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [fps, setFps] = useState(10);
  const [width, setWidth] = useState(480);
  const [maxColors, setMaxColors] = useState<64 | 128 | 256>(256);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [gifResult, setGifResult] = useState<{ url: string; bytes: Uint8Array; frames: number; name: string } | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  useEffect(() => {
    return () => {
      if (gifResult) URL.revokeObjectURL(gifResult.url);
    };
  }, [gifResult]);

  const loadFile = async (f: File) => {
    setError(null);
    setExportNotice(null);
    try {
      const m = await probeVideoFile(f);
      setFile(f);
      setMeta(m);
      setStartSec(0);
      setEndSec(Math.min(m.durationSec, 8));
      setGifResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to probe video clip.');
    }
  };

  const loadSample = async () => {
    setBusy(true);
    setError(null);
    try {
      const f = await generateSampleVideoFile('sample-gif-source.webm', 1.4);
      await loadFile(f);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not synthesize sample clip.');
    } finally {
      setBusy(false);
    }
  };

  const buildGif = async () => {
    if (!file) return;
    setBusy(true);
    setProgress(0);
    setError(null);
    try {
      const frames = await extractVideoFrames(file, { startSec, endSec, fps, width }, (p) =>
        setProgress(Math.round(p * 0.8))
      );
      const gifBytes = encodeAnimatedGif(frames, { maxColors, loopCount: 0 });
      setProgress(100);
      const base = file.name.replace(/\.[^.]+$/, '') || 'animation';
      const name = `${base}-${width}px.gif`;
      const blob = new Blob([gifBytes as BlobPart], { type: 'image/gif' });
      const url = URL.createObjectURL(blob);
      if (gifResult) URL.revokeObjectURL(gifResult.url);
      setGifResult({ url, bytes: gifBytes, frames: frames.length, name });
      triggerBlobDownload(blob, name);
      setExportNotice({ name, bytes: gifBytes.byteLength });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GIF encoding failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          meta && file
            ? `${file.name} · ${meta.width}×${meta.height} · ${formatTimecode(endSec - startSec)} @ ${fps} fps → ${width}px GIF89a`
            : 'Convert MP4 / WebM / MOV clips into crisp looping GIF89a animations locally'
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? `Encoding GIF ${progress}%…` : 'Pure LZW GIF89a · 0 B Uploaded'}
        onReset={
          file
            ? () => {
                setFile(null);
                setMeta(null);
                setGifResult(null);
                setExportNotice(null);
                setError(null);
              }
            : undefined
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {busy && <ProgressBanner label="Extracting frames & encoding GIF89a locally…" percent={progress} />}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {!file || !meta ? (
        <Dropzone
          accept="video/*,.mp4,.webm,.mov,.mkv"
          multiple={false}
          maxFileSizeMB={500}
          maxBatchCount={1}
          title="Drop a video clip to convert into an animated GIF locally"
          subtitle="Tune FPS, width, palette size, and clip start/end — pure client-side GIF89a LZW encoding with zero watermarks."
          ctaLabel="Select Video"
          onFiles={(f) => f[0] && void loadFile(f[0])}
          onError={setError}
          testId="video-gif-dropzone"
          footerSlot={
            <button
              type="button"
              data-testid="video-gif-sample-btn"
              disabled={busy}
              onClick={() => void loadSample()}
              class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text disabled:opacity-50"
            >
              {busy ? 'Generating Sample…' : 'Try Sample Motion Clip'}
            </button>
          }
        />
      ) : (
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="space-y-4 lg:col-span-7">
            <div class="flex min-h-[260px] items-center justify-center overflow-hidden rounded-xl border border-line bg-surface p-4">
              {gifResult ? (
                <div class="space-y-2 text-center">
                  <img
                    src={gifResult.url}
                    alt="Generated animated GIF preview"
                    data-testid="gif-output-preview"
                    class="mx-auto max-h-[300px] rounded-lg border border-line shadow-sm"
                  />
                  <p class="font-mono text-[11px] text-verified-text">
                    {gifResult.frames} frames · {formatBytes(gifResult.bytes.byteLength)} · Infinite Loop GIF89a
                  </p>
                </div>
              ) : (
                <img
                  src={meta.posterDataUrl}
                  alt="Video source frame"
                  class="max-h-[300px] rounded-lg border border-line"
                />
              )}
            </div>

            <TimelineScrubber
              durationSec={meta.durationSec}
              startSec={startSec}
              endSec={endSec}
              onChangeRange={(s, e) => {
                setStartSec(s);
                setEndSec(e);
              }}
            />
          </div>

          <aside class="lg:col-span-5">
            <div class="shadow-workbench space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="mb-1 block font-semibold text-ink">Output Width</label>
                  <select
                    value={width}
                    onChange={(e) => setWidth(Number((e.currentTarget as HTMLSelectElement).value))}
                    class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink"
                  >
                    <option value={320}>320 px (Compact)</option>
                    <option value={480}>480 px (Standard)</option>
                    <option value={640}>640 px (Crisp)</option>
                    <option value={800}>800 px (HD)</option>
                  </select>
                </div>
                <div>
                  <label class="mb-1 block font-semibold text-ink">Frame Rate (FPS)</label>
                  <select
                    value={fps}
                    onChange={(e) => setFps(Number((e.currentTarget as HTMLSelectElement).value))}
                    class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink"
                  >
                    <option value={6}>6 fps (Tiny)</option>
                    <option value={10}>10 fps (Balanced)</option>
                    <option value={12}>12 fps (Smooth)</option>
                    <option value={15}>15 fps (Fluid)</option>
                  </select>
                </div>
                <div class="col-span-2">
                  <label class="mb-1 block font-semibold text-ink">Color Palette</label>
                  <div class="grid grid-cols-3 gap-1.5">
                    {([64, 128, 256] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setMaxColors(c)}
                        class={`min-h-8 cursor-pointer rounded-lg border font-mono text-[11px] font-semibold ${
                          maxColors === c
                            ? 'border-accent bg-accent-soft text-accent-text'
                            : 'border-line bg-surface-subtle text-ink-2 hover:text-ink'
                        }`}
                      >
                        {c} colors
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="video-gif-encode-btn"
                disabled={busy}
                onClick={() => void buildGif()}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-40"
              >
                <IconDownload size={15} />
                {busy ? `Building GIF (${progress}%)…` : 'Encode & Download .GIF'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
