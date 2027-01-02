import { useEffect, useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import {
  AlertBanner,
  ChainBar,
  Dropzone,
  ExportNotice,
  StudioHeader,
  TimelineScrubber,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import {
  decodeBrowserAudioFile,
  encodeWavBytes,
  extractWaveformPeaks,
  formatTimecode,
  generateSampleWavFile,
  measureAudioMetrics,
  processPcmAudio,
  type AudioMetrics,
  type PcmAudioData,
} from '@allmytools/media-shared-engine';

export default function VideoToAudioStudio() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [pcm, setPcm] = useState<PcmAudioData | null>(null);
  const [metrics, setMetrics] = useState<AudioMetrics | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [bitDepth, setBitDepth] = useState<16 | 24>(16);
  const [normalize, setNormalize] = useState(true);
  const [forceMono, setForceMono] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outFile, setOutFile] = useState<File | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const loadMedia = async (file: File) => {
    setBusy(true);
    setError(null);
    setExportNotice(null);
    try {
      const decoded = await decodeBrowserAudioFile(file);
      const m = measureAudioMetrics(decoded);
      const wPeaks = extractWaveformPeaks(decoded, 120);
      const previewWav = encodeWavBytes(decoded, 16);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(URL.createObjectURL(new Blob([previewWav as BlobPart], { type: 'audio/wav' })));
      setFileName(file.name);
      setPcm(decoded);
      setMetrics(m);
      setPeaks(wPeaks);
      setStartSec(0);
      setEndSec(decoded.durationSec);
      setOutFile(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} (Ensure the video contains a browser-decodable audio track.)`
          : 'Could not decode audio track from this file.'
      );
    } finally {
      setBusy(false);
    }
  };

  const loadSample = () => {
    const f = generateSampleWavFile('sample-video-soundtrack.wav', 4.0);
    void loadMedia(f);
  };

  const exportAudio = () => {
    if (!pcm || !fileName) return;
    const processed = processPcmAudio(pcm, {
      startSec,
      endSec,
      normalizeLufs: normalize ? -16 : null,
      forceMono,
    });
    const wavBytes = encodeWavBytes(processed, bitDepth);
    const base = fileName.replace(/\.[^.]+$/, '') || 'extracted-audio';
    const name = `${base}-${bitDepth}bit.wav`;
    const blob = new Blob([wavBytes as BlobPart], { type: 'audio/wav' });
    triggerBlobDownload(blob, name);
    setOutFile(new File([blob], name, { type: 'audio/wav' }));
    setExportNotice({ name, bytes: wavBytes.byteLength });
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          metrics && fileName
            ? `${fileName} · ${formatTimecode(metrics.durationSec)} · ${(metrics.sampleRate / 1000).toFixed(1)} kHz · ${metrics.numChannels === 1 ? 'Mono' : 'Stereo'} · ${metrics.approxLufs} LUFS`
            : 'Extract crisp studio audio from MP4, MOV, WebM & audio files locally'
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? 'Decoding Audio Track…' : 'Web Audio PCM · 0 B Uploaded'}
        onReset={
          pcm
            ? () => {
                setFileName(null);
                setPcm(null);
                setMetrics(null);
                setPeaks([]);
                setOutFile(null);
                setExportNotice(null);
                setError(null);
              }
            : undefined
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {!pcm || !metrics ? (
        <Dropzone
          accept="video/*,audio/*,.mp4,.mov,.webm,.mkv,.mp3,.wav,.m4a,.ogg"
          multiple={false}
          maxFileSizeMB={1024}
          maxBatchCount={1}
          title="Drop a video or audio file to extract clean studio sound locally"
          subtitle="Demuxes audio directly inside browser memory with waveform trim, -16 LUFS broadcast normalization, and 16/24-bit WAV export."
          ctaLabel="Select Video / Audio"
          onFiles={(f) => f[0] && void loadMedia(f[0])}
          onError={setError}
          testId="video-audio-dropzone"
          footerSlot={
            <button
              type="button"
              data-testid="video-audio-sample-btn"
              onClick={loadSample}
              class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
            >
              Try Sample Soundtrack (4s Stereo)
            </button>
          }
        />
      ) : (
        <div class="space-y-4">
          <div class="rounded-xl border border-line bg-surface p-4">
            <audio src={audioUrl || undefined} controls class="w-full" />
          </div>

          <TimelineScrubber
            durationSec={pcm.durationSec}
            startSec={startSec}
            endSec={endSec}
            waveformPeaks={peaks}
            onChangeRange={(s, e) => {
              setStartSec(s);
              setEndSec(e);
            }}
          />

          <div class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4 text-xs">
            <div class="flex flex-wrap items-center gap-4">
              <select
                aria-label="PCM bit depth"
                value={bitDepth}
                onChange={(e) => setBitDepth(Number((e.currentTarget as HTMLSelectElement).value) as 16 | 24)}
                class="h-9 rounded-lg border border-line bg-surface-subtle px-3 font-mono text-xs text-ink"
              >
                <option value={16}>16-bit PCM WAV (CD Quality)</option>
                <option value={24}>24-bit PCM WAV (Studio Master)</option>
              </select>

              <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                <input
                  type="checkbox"
                  checked={normalize}
                  onChange={(e) => setNormalize((e.currentTarget as HTMLInputElement).checked)}
                  class="h-4 w-4 accent-accent"
                />
                Normalize to -16 LUFS
              </label>

              <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                <input
                  type="checkbox"
                  checked={forceMono}
                  onChange={(e) => setForceMono((e.currentTarget as HTMLInputElement).checked)}
                  class="h-4 w-4 accent-accent"
                />
                Downmix to Mono (Podcasts)
              </label>
            </div>

            <button
              type="button"
              data-testid="video-audio-export-btn"
              onClick={exportAudio}
              class="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-action px-5 text-sm font-semibold text-action-ink hover:bg-action-hover"
            >
              <IconDownload size={14} />
              Extract &amp; Download .WAV ({formatBytes(Math.round((endSec - startSec) * pcm.sampleRate * (forceMono ? 1 : pcm.channels.length) * (bitDepth / 8)))})
            </button>
          </div>
        </div>
      )}

      {outFile && (
        <ChainBar
          sourceTool="video-to-audio"
          targetSlugs={['convert-audio', 'compress-video']}
          getFiles={async () => [outFile]}
        />
      )}
    </div>
  );
}
