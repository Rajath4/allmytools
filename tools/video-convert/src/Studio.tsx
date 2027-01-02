import { useEffect, useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import {
  AlertBanner,
  ChainBar,
  Dropzone,
  ExportNotice,
  ProgressBanner,
  StudioHeader,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import {
  formatTimecode,
  generateSampleVideoFile,
  pickSupportedVideoMime,
  probeVideoFile,
  transcodeVideoClip,
  type VideoMetadata,
} from '@allmytools/media-shared-engine';

export interface VideoConvertStudioProps {
  initialConfig?: Record<string, unknown>;
}

export default function VideoConvertStudio({ initialConfig }: VideoConvertStudioProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [meta, setMeta] = useState<VideoMetadata | null>(null);
  const [targetFormat, setTargetFormat] = useState<'mp4' | 'webm'>(
    initialConfig?.format === 'mp4' ? 'mp4' : 'webm'
  );
  const [qualityMbps, setQualityMbps] = useState<number>(4);
  const [maxHeight, setMaxHeight] = useState<number>(0);
  const [muteAudio, setMuteAudio] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<{ blob: Blob; name: string; ext: string } | null>(null);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode video file locally.');
    }
  };

  const loadSample = async () => {
    setBusy(true);
    setError(null);
    try {
      const f = await generateSampleVideoFile('sample-convert-source.webm', 1.5);
      await loadFile(f);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not synthesize sample clip.');
    } finally {
      setBusy(false);
    }
  };

  const negotiated = pickSupportedVideoMime(targetFormat);

  const convertNow = async () => {
    if (!file) return;
    setBusy(true);
    setProgress(0);
    setError(null);
    try {
      const res = await transcodeVideoClip(
        file,
        {
          targetFormat,
          maxHeight: maxHeight === 0 ? null : maxHeight,
          videoBitsPerSecond: qualityMbps * 1_000_000,
          muteAudio,
        },
        setProgress
      );
      const base = file.name.replace(/\.[^.]+$/, '') || 'converted-video';
      const name = `${base}-converted.${res.ext}`;
      triggerBlobDownload(res.blob, name);
      setOutput({ blob: res.blob, name, ext: res.ext });
      setExportNotice({ name, bytes: res.blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video conversion failed.');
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
            : 'Convert MP4, WebM, MOV & MKV videos locally with hardware-accelerated MediaRecorder'
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? `Converting ${progress}%…` : `Encoder: ${negotiated.mimeType.split(';')[0]}`}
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
      {busy && <ProgressBanner label="Transcoding video container locally…" percent={progress} />}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {!file || !meta ? (
        <Dropzone
          accept="video/*,.mp4,.webm,.mov,.mkv,.m4v"
          multiple={false}
          maxFileSizeMB={1024}
          maxBatchCount={1}
          title="Drop a MOV, MP4, WebM, or MKV video to convert locally"
          subtitle="Hardware-accelerated browser transcoding with zero daily minute limits and zero file uploads."
          ctaLabel="Select Video"
          onFiles={(f) => f[0] && void loadFile(f[0])}
          onError={setError}
          testId="video-convert-dropzone"
          footerSlot={
            <button
              type="button"
              data-testid="video-convert-sample-btn"
              disabled={busy}
              onClick={() => void loadSample()}
              class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text disabled:opacity-50"
            >
              {busy ? 'Preparing Sample…' : 'Try Sample Clip'}
            </button>
          }
        />
      ) : (
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="overflow-hidden rounded-xl border border-line bg-surface lg:col-span-7">
            <video src={previewUrl || undefined} controls playsInline class="max-h-[380px] w-full bg-canvas object-contain" />
          </div>

          <aside class="lg:col-span-5">
            <div class="shadow-workbench space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
              <div>
                <p class="mb-2 font-mono text-[10px] font-semibold text-ink-muted uppercase">Target Format</p>
                <div class="grid grid-cols-2 gap-2">
                  {(['mp4', 'webm'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setTargetFormat(fmt)}
                      class={`min-h-10 cursor-pointer rounded-lg border font-mono font-bold uppercase ${
                        targetFormat === fmt
                          ? 'border-accent bg-accent-soft text-accent-text'
                          : 'border-line bg-surface-subtle text-ink-2 hover:text-ink'
                      }`}
                    >
                      .{fmt}
                    </button>
                  ))}
                </div>
                <p class="mt-1.5 font-mono text-[10px] text-ink-muted">
                  Active codec: {negotiated.mimeType}
                </p>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="mb-1 block font-semibold text-ink">Quality Tier</label>
                  <select
                    value={qualityMbps}
                    onChange={(e) => setQualityMbps(Number((e.currentTarget as HTMLSelectElement).value))}
                    class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink"
                  >
                    <option value={8}>High (8 Mbps)</option>
                    <option value={4}>Balanced (4 Mbps)</option>
                    <option value={2}>Web Fast (2 Mbps)</option>
                  </select>
                </div>
                <div>
                  <label class="mb-1 block font-semibold text-ink">Resolution</label>
                  <select
                    value={maxHeight}
                    onChange={(e) => setMaxHeight(Number((e.currentTarget as HTMLSelectElement).value))}
                    class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink"
                  >
                    <option value={0}>Native ({meta.width}×{meta.height})</option>
                    <option value={1080}>1080p HD</option>
                    <option value={720}>720p HD</option>
                    <option value={480}>480p SD</option>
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
                Strip audio track (silent clip)
              </label>

              <button
                type="button"
                data-testid="video-convert-run-btn"
                disabled={busy}
                onClick={() => void convertNow()}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-40"
              >
                <IconDownload size={15} />
                {busy ? `Converting (${progress}%)…` : `Convert & Download .${negotiated.ext.toUpperCase()}`}
              </button>
            </div>
          </aside>
        </div>
      )}

      {output && (
        <ChainBar
          sourceTool="video-convert"
          targetSlugs={['compress-video', 'trim-video', 'video-to-gif']}
          getFiles={async () => [new File([output.blob], output.name, { type: output.blob.type })]}
        />
      )}
    </div>
  );
}
