import { useEffect, useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import {
  AlertBanner,
  ChainBar,
  Dropzone,
  ExportNotice,
  ProgressBanner,
  StudioHeader,
  TimelineScrubber,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import {
  computeTargetVideoBitrate,
  formatTimecode,
  generateSampleVideoFile,
  probeVideoFile,
  transcodeVideoClip,
  type VideoMetadata,
} from '@allmytools/media-shared-engine';

export interface VideoCompressStudioProps {
  initialConfig?: Record<string, unknown>;
}

export default function VideoCompressStudio({ initialConfig }: VideoCompressStudioProps) {
  const initialTargetMb = typeof initialConfig?.targetMB === 'number' ? initialConfig.targetMB : 10;
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [meta, setMeta] = useState<VideoMetadata | null>(null);
  const [targetMB, setTargetMB] = useState<number>(initialTargetMb);
  const [maxHeight, setMaxHeight] = useState<number>(720);
  const [fps, setFps] = useState<number>(24);
  const [format, setFormat] = useState<'mp4' | 'webm'>('webm');
  const [muteAudio, setMuteAudio] = useState(false);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<{ blob: Blob; name: string; width: number; height: number } | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const loadFile = async (f: File) => {
    setError(null);
    setOutput(null);
    setExportNotice(null);
    try {
      const m = await probeVideoFile(f);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFile(f);
      setPreviewUrl(URL.createObjectURL(f));
      setMeta(m);
      setStartSec(0);
      setEndSec(m.durationSec);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read video file.');
    }
  };

  const loadSample = async () => {
    setBusy(true);
    setError(null);
    try {
      const f = await generateSampleVideoFile('sample-compress-clip.webm', 1.6);
      await loadFile(f);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to synthesize sample clip.');
    } finally {
      setBusy(false);
    }
  };

  const clipSpan = Math.max(0.2, endSec - startSec);
  const plan = computeTargetVideoBitrate(targetMB, clipSpan, muteAudio ? 0 : 96);

  const runCompress = async () => {
    if (!file || !meta) return;
    setBusy(true);
    setProgress(0);
    setError(null);
    try {
      const res = await transcodeVideoClip(
        file,
        {
          targetFormat: format,
          maxHeight: maxHeight === 0 ? null : maxHeight,
          videoBitsPerSecond: plan.videoBps,
          audioBitsPerSecond: plan.audioBps,
          fps,
          startSec,
          endSec,
          muteAudio,
        },
        setProgress
      );
      const base = file.name.replace(/\.[^.]+$/, '') || 'video';
      const name = `${base}-${targetMB}mb.${res.ext}`;
      triggerBlobDownload(res.blob, name);
      setOutput({ blob: res.blob, name, width: res.width, height: res.height });
      setExportNotice({ name, bytes: res.blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Local video compression failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          meta && file
            ? `${file.name} · ${meta.width}×${meta.height} · ${formatTimecode(meta.durationSec)} · ${formatBytes(file.size)}`
            : 'Target-MB local video compressor for Discord (10MB), WhatsApp (16MB) & Email (25MB)'
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? `Encoding ${progress}%…` : 'Hardware Local · 0 B Uploaded'}
        onReset={
          file
            ? () => {
                setFile(null);
                setMeta(null);
                setOutput(null);
                setExportNotice(null);
                setError(null);
              }
            : undefined
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {busy && <ProgressBanner label="Transcoding video locally…" percent={progress} />}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {!file || !meta ? (
        <Dropzone
          accept="video/*,.mp4,.webm,.mov,.mkv"
          multiple={false}
          maxFileSizeMB={1024}
          maxBatchCount={1}
          title="Drop a video to compress to exact Discord, WhatsApp, or Email MB"
          subtitle="Calculates optimal bitrate automatically and transcodes locally in your browser with zero uploads or watermarks."
          ctaLabel="Select Video File"
          onFiles={(f) => f[0] && void loadFile(f[0])}
          onError={setError}
          testId="video-compress-dropzone"
          footerSlot={
            <button
              type="button"
              data-testid="video-compress-sample-btn"
              disabled={busy}
              onClick={() => void loadSample()}
              class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text disabled:opacity-50"
            >
              {busy ? 'Generating Sample…' : 'Try Sample Clip (HD)'}
            </button>
          }
        />
      ) : (
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="space-y-4 lg:col-span-7">
            <div class="overflow-hidden rounded-xl border border-line bg-surface">
              <video
                src={previewUrl || undefined}
                controls
                playsInline
                class="max-h-[360px] w-full bg-canvas object-contain"
              />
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

            {output && (
              <div class="grid grid-cols-3 gap-3 rounded-xl border border-verified/30 bg-verified-soft p-4 text-center font-mono text-xs">
                <div>
                  <p class="text-[10px] text-ink-muted uppercase">Original</p>
                  <p class="mt-0.5 font-bold text-ink">{formatBytes(file.size)}</p>
                </div>
                <div>
                  <p class="text-[10px] text-ink-muted uppercase">Compressed</p>
                  <p class="mt-0.5 font-bold text-verified-text">{formatBytes(output.blob.size)}</p>
                </div>
                <div>
                  <p class="text-[10px] text-ink-muted uppercase">Resolution</p>
                  <p class="mt-0.5 font-bold text-ink">{output.width}×{output.height}</p>
                </div>
              </div>
            )}
          </div>

          <aside class="space-y-4 lg:col-span-5">
            <div class="shadow-workbench space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
              <div>
                <p class="mb-2 font-mono text-[10px] font-semibold text-ink-muted uppercase">Target Size Preset</p>
                <div class="grid grid-cols-4 gap-1.5">
                  {[
                    [8, '8 MB'],
                    [10, 'Discord 10'],
                    [16, 'WhatsApp 16'],
                    [25, 'Email 25'],
                  ].map(([mb, label]) => (
                    <button
                      key={mb}
                      type="button"
                      onClick={() => setTargetMB(mb as number)}
                      class={`min-h-9 cursor-pointer rounded-lg border px-1.5 py-1 text-[11px] font-semibold ${
                        targetMB === mb
                          ? 'border-accent bg-accent-soft text-accent-text'
                          : 'border-line bg-surface-subtle text-ink-2 hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="mb-1 block font-semibold text-ink">Custom Target (MB)</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={targetMB}
                    onInput={(e) => setTargetMB(Math.max(1, Number((e.currentTarget as HTMLInputElement).value) || 10))}
                    class="h-9 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-xs text-ink"
                  />
                </div>
                <div>
                  <label class="mb-1 block font-semibold text-ink">Max Height</label>
                  <select
                    value={maxHeight}
                    onChange={(e) => setMaxHeight(Number((e.currentTarget as HTMLSelectElement).value))}
                    class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink"
                  >
                    <option value={0}>Keep Native ({meta.height}p)</option>
                    <option value={1080}>1080p Full HD</option>
                    <option value={720}>720p HD</option>
                    <option value={480}>480p Compact</option>
                    <option value={360}>360p Ultra-Light</option>
                  </select>
                </div>
                <div>
                  <label class="mb-1 block font-semibold text-ink">Frame Rate</label>
                  <select
                    value={fps}
                    onChange={(e) => setFps(Number((e.currentTarget as HTMLSelectElement).value))}
                    class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink"
                  >
                    <option value={15}>15 fps (Smallest)</option>
                    <option value={24}>24 fps (Cinema)</option>
                    <option value={30}>30 fps (Standard)</option>
                  </select>
                </div>
                <div>
                  <label class="mb-1 block font-semibold text-ink">Container</label>
                  <select
                    value={format}
                    onChange={(e) => setFormat((e.currentTarget as HTMLSelectElement).value as 'mp4' | 'webm')}
                    class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink"
                  >
                    <option value="webm">WebM (VP9/Opus)</option>
                    <option value="mp4">MP4 (H.264 if supported)</option>
                  </select>
                </div>
              </div>

              <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                <input
                  type="checkbox"
                  checked={muteAudio}
                  onChange={(e) => setMuteAudio((e.currentTarget as HTMLInputElement).checked)}
                  class="h-4 w-4 accent-accent"
                />
                Remove audio track (saves ~96 kbps)
              </label>

              <div class="rounded-lg border border-line bg-surface-subtle p-3 font-mono text-[11px] text-ink-2">
                Computed Bitrate: <strong class="text-ink">{plan.totalKbps.toLocaleString()} kbps</strong> for {formatTimecode(clipSpan)} clip
              </div>

              <button
                type="button"
                data-testid="video-compress-run-btn"
                disabled={busy}
                onClick={() => void runCompress()}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-40"
              >
                <IconDownload size={15} />
                {busy ? `Compressing (${progress}%)…` : `Compress to <= ${targetMB} MB`}
              </button>
            </div>
          </aside>
        </div>
      )}

      {output && (
        <ChainBar
          sourceTool="video-compress"
          targetSlugs={['video-to-gif', 'video-to-mp3', 'trim-video']}
          getFiles={async () => [new File([output.blob], output.name, { type: output.blob.type })]}
        />
      )}
    </div>
  );
}
