import { useEffect, useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import {
  AlertBanner,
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

export interface AudioConvertTrimStudioProps {
  initialConfig?: Record<string, unknown>;
}

export default function AudioConvertTrimStudio({ initialConfig }: AudioConvertTrimStudioProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [pcm, setPcm] = useState<PcmAudioData | null>(null);
  const [metrics, setMetrics] = useState<AudioMetrics | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [fadeInSec, setFadeInSec] = useState(0.2);
  const [fadeOutSec, setFadeOutSec] = useState(0.3);
  const [gainDb, setGainDb] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [lufsTarget, setLufsTarget] = useState<'none' | '-16' | '-14'>(
    initialConfig?.mode === 'trim' ? 'none' : '-16'
  );
  const [bitDepth, setBitDepth] = useState<16 | 24>(16);
  const [forceMono, setForceMono] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const loadAudio = async (file: File) => {
    setBusy(true);
    setError(null);
    setExportNotice(null);
    try {
      const decoded = await decodeBrowserAudioFile(file);
      const m = measureAudioMetrics(decoded);
      const p = extractWaveformPeaks(decoded, 140);
      const wav = encodeWavBytes(decoded, 16);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(new Blob([wav as BlobPart], { type: 'audio/wav' })));
      setFileName(file.name);
      setPcm(decoded);
      setMetrics(m);
      setPeaks(p);
      setStartSec(0);
      setEndSec(decoded.durationSec);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode audio file locally.');
    } finally {
      setBusy(false);
    }
  };

  const loadSample = () => {
    void loadAudio(generateSampleWavFile('sample-podcast-clip.wav', 4.0));
  };

  const renderProcessedPreviewAndDownload = (download: boolean) => {
    if (!pcm || !fileName) return;
    const processed = processPcmAudio(pcm, {
      startSec,
      endSec,
      fadeInSec,
      fadeOutSec,
      gainDb,
      speed,
      normalizeLufs: lufsTarget === 'none' ? null : Number(lufsTarget),
      forceMono,
    });
    const wavBytes = encodeWavBytes(processed, bitDepth);
    const blob = new Blob([wavBytes as BlobPart], { type: 'audio/wav' });
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(blob));
    setMetrics(measureAudioMetrics(processed));

    if (download) {
      const base = fileName.replace(/\.[^.]+$/, '') || 'audio';
      const name = `${base}-edited-${bitDepth}bit.wav`;
      triggerBlobDownload(blob, name);
      setExportNotice({ name, bytes: wavBytes.byteLength });
    }
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          metrics && fileName
            ? `${fileName} · ${formatTimecode(metrics.durationSec)} · ${(metrics.sampleRate / 1000).toFixed(1)} kHz · Peak ${metrics.peakDb} dBFS · ${metrics.approxLufs} LUFS`
            : 'Trim, fade, speed-adjust, LUFS-normalize & export 16/24-bit WAV audio locally'
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={busy ? 'Decoding PCM…' : 'Studio DSP Local · 0 B Uploaded'}
        onReset={
          pcm
            ? () => {
                setFileName(null);
                setPcm(null);
                setMetrics(null);
                setPeaks([]);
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
          accept="audio/*,.wav,.mp3,.m4a,.ogg,.flac,.aac,.webm"
          multiple={false}
          maxFileSizeMB={500}
          maxBatchCount={1}
          title="Drop an audio file (MP3, WAV, FLAC, M4A, OGG) to edit locally"
          subtitle="Visual waveform trimmer with smooth cosine fades, -16/-14 LUFS loudness normalization, speed shift & studio PCM export."
          ctaLabel="Select Audio File"
          onFiles={(f) => f[0] && void loadAudio(f[0])}
          onError={setError}
          testId="audio-studio-dropzone"
          footerSlot={
            <button
              type="button"
              data-testid="audio-studio-sample-btn"
              onClick={loadSample}
              class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
            >
              Try Sample Audio (4s Stereo)
            </button>
          }
        />
      ) : (
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="space-y-4 lg:col-span-7">
            <div class="rounded-xl border border-line bg-surface p-4">
              <audio src={previewUrl || undefined} controls class="w-full" />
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

            <div class="grid grid-cols-3 gap-3 rounded-xl border border-line bg-surface p-4 text-center font-mono text-xs">
              <div>
                <p class="text-[10px] text-ink-muted uppercase">Peak Level</p>
                <p class="mt-0.5 font-bold text-ink">{metrics.peakDb} dBFS</p>
              </div>
              <div>
                <p class="text-[10px] text-ink-muted uppercase">Loudness</p>
                <p class="mt-0.5 font-bold text-accent-text">{metrics.approxLufs} LUFS</p>
              </div>
              <div>
                <p class="text-[10px] text-ink-muted uppercase">Channels</p>
                <p class="mt-0.5 font-bold text-ink">{metrics.numChannels === 1 ? 'Mono' : 'Stereo'}</p>
              </div>
            </div>
          </div>

          <aside class="lg:col-span-5">
            <div class="shadow-workbench space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
              <div class="grid grid-cols-2 gap-3">
                <label class="flex flex-col gap-1">
                  <span class="font-semibold text-ink">Fade In ({fadeInSec.toFixed(1)}s)</span>
                  <input type="range" min={0} max={3} step={0.1} value={fadeInSec} onInput={(e) => setFadeInSec(Number((e.currentTarget as HTMLInputElement).value))} class="accent-accent" />
                </label>
                <label class="flex flex-col gap-1">
                  <span class="font-semibold text-ink">Fade Out ({fadeOutSec.toFixed(1)}s)</span>
                  <input type="range" min={0} max={3} step={0.1} value={fadeOutSec} onInput={(e) => setFadeOutSec(Number((e.currentTarget as HTMLInputElement).value))} class="accent-accent" />
                </label>
                <label class="flex flex-col gap-1">
                  <span class="font-semibold text-ink">Gain ({gainDb > 0 ? `+${gainDb}` : gainDb} dB)</span>
                  <input type="range" min={-12} max={12} step={0.5} value={gainDb} onInput={(e) => setGainDb(Number((e.currentTarget as HTMLInputElement).value))} class="accent-accent" />
                </label>
                <label class="flex flex-col gap-1">
                  <span class="font-semibold text-ink">Speed ({speed.toFixed(2)}×)</span>
                  <input type="range" min={0.5} max={2} step={0.05} value={speed} onInput={(e) => setSpeed(Number((e.currentTarget as HTMLInputElement).value))} class="accent-accent" />
                </label>
              </div>

              <div class="grid grid-cols-2 gap-3 border-t border-line pt-3">
                <div>
                  <label class="mb-1 block font-semibold text-ink">Loudness Target</label>
                  <select value={lufsTarget} onChange={(e) => setLufsTarget((e.currentTarget as HTMLSelectElement).value as 'none' | '-16' | '-14')} class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink">
                    <option value="none">Original Dynamics</option>
                    <option value="-16">-16 LUFS (Podcasts)</option>
                    <option value="-14">-14 LUFS (YouTube / Spotify)</option>
                  </select>
                </div>
                <div>
                  <label class="mb-1 block font-semibold text-ink">Output WAV</label>
                  <select value={bitDepth} onChange={(e) => setBitDepth(Number((e.currentTarget as HTMLSelectElement).value) as 16 | 24)} class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink">
                    <option value={16}>16-bit PCM WAV</option>
                    <option value={24}>24-bit Master WAV</option>
                  </select>
                </div>
              </div>

              <label class="flex cursor-pointer items-center gap-2 text-ink-2">
                <input type="checkbox" checked={forceMono} onChange={(e) => setForceMono((e.currentTarget as HTMLInputElement).checked)} class="h-4 w-4 accent-accent" />
                Mixdown stereo to mono (halves file size)
              </label>

              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => renderProcessedPreviewAndDownload(false)}
                  class="min-h-11 cursor-pointer rounded-xl border border-line-strong bg-surface px-3 text-xs font-semibold text-ink hover:border-accent"
                >
                  Apply to Preview
                </button>
                <button
                  type="button"
                  data-testid="audio-studio-export-btn"
                  onClick={() => renderProcessedPreviewAndDownload(true)}
                  class="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-action px-3 text-xs font-semibold text-action-ink hover:bg-action-hover"
                >
                  <IconDownload size={14} />
                  Export .WAV ({formatBytes(Math.round(((endSec - startSec) / speed) * pcm.sampleRate * (forceMono ? 1 : pcm.channels.length) * (bitDepth / 8)))})
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
