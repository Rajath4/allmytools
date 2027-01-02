import { useEffect, useRef, useState } from 'preact/hooks';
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
  formatTimecode,
  generateSampleVideoFile,
  probeVideoFile,
  transcodeVideoClip,
  type VideoMetadata,
} from '@allmytools/media-shared-engine';

export default function VideoTrimMergeStudio() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [meta, setMeta] = useState<VideoMetadata | null>(null);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [currentSec, setCurrentSec] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<{ blob: Blob; name: string } | null>(null);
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
      setCurrentSec(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load video clip.');
    }
  };

  const loadSample = async () => {
    setBusy(true);
    setError(null);
    try {
      const f = await generateSampleVideoFile('sample-trim-clip.webm', 2.0);
      await loadFile(f);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not synthesize sample clip.');
    } finally {
      setBusy(false);
    }
  };

  const capturePngFrame = () => {
    const v = videoRef.current;
    if (!v || !meta) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth || meta.width;
    c.height = v.videoHeight || meta.height;
    c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height);
    c.toBlob((blob) => {
      if (!blob) return;
      const name = `frame-${formatTimecode(v.currentTime).replace(/[:.]/g, '-')}.png`;
      triggerBlobDownload(blob, name);
      setExportNotice({ name, bytes: blob.size });
    }, 'image/png');
  };

  const exportTrimmed = async () => {
    if (!file || !meta) return;
    setBusy(true);
    setProgress(0);
    setError(null);
    try {
      const res = await transcodeVideoClip(
        file,
        {
          targetFormat: 'webm',
          videoBitsPerSecond: 4_000_000,
          startSec,
          endSec,
        },
        setProgress
      );
      const base = file.name.replace(/\.[^.]+$/, '') || 'clip';
      const name = `${base}-trimmed.${res.ext}`;
      triggerBlobDownload(res.blob, name);
      setOutput({ blob: res.blob, name });
      setExportNotice({ name, bytes: res.blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export trimmed clip.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          meta && file
            ? `${file.name} · ${meta.width}×${meta.height} · Selection ${formatTimecode(startSec)} – ${formatTimecode(endSec)} (${formatBytes(file.size)})`
            : 'Trim video clips with interactive In/Out timeline scrubbing & 1-click PNG frame capture'
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? `Exporting ${progress}%…` : 'Frame-Accurate Local · 0 B Uploaded'}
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
      {busy && <ProgressBanner label="Rendering trimmed video clip locally…" percent={progress} />}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {!file || !meta ? (
        <Dropzone
          accept="video/*,.mp4,.webm,.mov,.mkv"
          multiple={false}
          maxFileSizeMB={1024}
          maxBatchCount={1}
          title="Drop a video to trim In/Out points or extract crisp HD frames"
          subtitle="Scrub visually, set exact start/end marks, capture PNG frames, and export with zero watermarks."
          ctaLabel="Select Video"
          onFiles={(f) => f[0] && void loadFile(f[0])}
          onError={setError}
          testId="video-trim-dropzone"
          footerSlot={
            <button
              type="button"
              data-testid="video-trim-sample-btn"
              disabled={busy}
              onClick={() => void loadSample()}
              class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text disabled:opacity-50"
            >
              {busy ? 'Generating Sample…' : 'Try Sample Clip (2s)'}
            </button>
          }
        />
      ) : (
        <div class="space-y-4">
          <div class="overflow-hidden rounded-xl border border-line bg-surface">
            <video
              ref={videoRef}
              src={previewUrl || undefined}
              controls
              playsInline
              onTimeUpdate={(e) => setCurrentSec((e.currentTarget as HTMLVideoElement).currentTime)}
              class="max-h-[420px] w-full bg-canvas object-contain"
            />
          </div>

          <TimelineScrubber
            durationSec={meta.durationSec}
            startSec={startSec}
            endSec={endSec}
            currentSec={currentSec}
            onChangeRange={(s, e) => {
              setStartSec(s);
              setEndSec(e);
            }}
            onSeek={(sec) => {
              if (videoRef.current) videoRef.current.currentTime = sec;
              setCurrentSec(sec);
            }}
          />

          <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 text-xs">
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setStartSec(Math.min(currentSec, Math.max(0, endSec - 0.2)))}
                class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-3 font-mono font-semibold text-ink hover:border-accent"
              >
                Set In ({formatTimecode(currentSec)})
              </button>
              <button
                type="button"
                onClick={() => setEndSec(Math.max(currentSec, Math.min(meta.durationSec, startSec + 0.2)))}
                class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-3 font-mono font-semibold text-ink hover:border-accent"
              >
                Set Out ({formatTimecode(currentSec)})
              </button>
              <button
                type="button"
                data-testid="video-capture-frame-btn"
                onClick={capturePngFrame}
                class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-3 font-semibold text-ink hover:border-accent hover:text-accent-text"
              >
                Capture PNG Frame
              </button>
            </div>

            <button
              type="button"
              data-testid="video-trim-export-btn"
              disabled={busy}
              onClick={() => void exportTrimmed()}
              class="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-action px-5 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-40"
            >
              <IconDownload size={14} />
              {busy ? `Trimming (${progress}%)…` : 'Export Trimmed Clip'}
            </button>
          </div>
        </div>
      )}

      {output && (
        <ChainBar
          sourceTool="video-trim-merge"
          targetSlugs={['compress-video', 'video-to-gif', 'video-to-mp3']}
          getFiles={async () => [new File([output.blob], output.name, { type: output.blob.type })]}
        />
      )}
    </div>
  );
}
