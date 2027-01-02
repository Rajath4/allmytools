import { useEffect, useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import {
  AlertBanner,
  Dropzone,
  ExportNotice,
  StudioHeader,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import {
  decodeBrowserAudioFile,
  encodeWavBytes,
  formatTimecode,
  generateSampleWavFile,
  type PcmAudioData,
} from '@allmytools/media-shared-engine';
import { enhanceVoicePcm, type VoiceEnhanceResult } from './engine';

export interface AudioEnhanceStudioProps {
  initialConfig?: Record<string, unknown>;
}

export default function AudioEnhanceStudio({ initialConfig }: AudioEnhanceStudioProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [sourcePcm, setSourcePcm] = useState<PcmAudioData | null>(null);
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);
  const [result, setResult] = useState<VoiceEnhanceResult | null>(null);

  const [denoiseStrength, setDenoiseStrength] = useState<number>(
    typeof initialConfig?.denoiseStrength === 'number' ? initialConfig.denoiseStrength : 75
  );
  const [highPassHz, setHighPassHz] = useState<number>(95);
  const [humNotchHz, setHumNotchHz] = useState<0 | 50 | 60>(60);
  const [presenceBoostDb, setPresenceBoostDb] = useState<number>(2.5);
  const [targetLufs, setTargetLufs] = useState<'none' | '-16' | '-14'>('-16');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  useEffect(() => {
    return () => {
      if (beforeUrl) URL.revokeObjectURL(beforeUrl);
      if (afterUrl) URL.revokeObjectURL(afterUrl);
    };
  }, [beforeUrl, afterUrl]);

  const runEnhance = (pcm: PcmAudioData, ds = denoiseStrength, hp = highPassHz, hum = humNotchHz, pres = presenceBoostDb, lufs = targetLufs) => {
    const res = enhanceVoicePcm(pcm, {
      denoiseStrength: ds,
      highPassHz: hp,
      humNotchHz: hum,
      presenceBoostDb: pres,
      targetLufs: lufs === 'none' ? null : Number(lufs),
    });
    const wav = encodeWavBytes(res.pcm, 16);
    if (afterUrl) URL.revokeObjectURL(afterUrl);
    setAfterUrl(URL.createObjectURL(new Blob([wav as BlobPart], { type: 'audio/wav' })));
    setResult(res);
  };

  const loadFile = async (file: File) => {
    setBusy(true);
    setError(null);
    setExportNotice(null);
    try {
      const decoded = await decodeBrowserAudioFile(file);
      const origWav = encodeWavBytes(decoded, 16);
      if (beforeUrl) URL.revokeObjectURL(beforeUrl);
      setBeforeUrl(URL.createObjectURL(new Blob([origWav as BlobPart], { type: 'audio/wav' })));
      setFileName(file.name);
      setSourcePcm(decoded);
      runEnhance(decoded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode audio file.');
    } finally {
      setBusy(false);
    }
  };

  const loadNoisySample = () => {
    const f = generateSampleWavFile('sample-noisy-60hz-mic.wav', 3.5, true);
    void loadFile(f);
  };

  const downloadCleanWav = () => {
    if (!result || !fileName) return;
    const wavBytes = encodeWavBytes(result.pcm, 16);
    const base = fileName.replace(/\.[^.]+$/, '') || 'audio';
    const name = `${base}-denoised.wav`;
    triggerBlobDownload(new Blob([wavBytes as BlobPart], { type: 'audio/wav' }), name);
    setExportNotice({ name, bytes: wavBytes.byteLength });
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          sourcePcm && fileName
            ? `${fileName} · ${formatTimecode(sourcePcm.durationSec)} · Spectral Wiener Denoise + ${humNotchHz ? `${humNotchHz}Hz Hum Notch` : 'No Notch'} + ${highPassHz}Hz HPF`
            : 'Remove fan noise, static hiss, 50/60Hz AC hum & level podcasts to -16 LUFS locally'
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel={result ? `-${result.estimatedNoiseReductionDb} dB Noise Floor · 0 B Uploaded` : 'STFT Spectral DSP · 0 B Uploaded'}
        onReset={
          sourcePcm
            ? () => {
                setFileName(null);
                setSourcePcm(null);
                setResult(null);
                setExportNotice(null);
              }
            : undefined
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {!sourcePcm || !result ? (
        <Dropzone
          accept="audio/*,video/*,.wav,.mp3,.m4a,.ogg,.flac,.mp4,.webm"
          multiple={false}
          maxFileSizeMB={500}
          maxBatchCount={1}
          title="Drop a noisy voice recording, podcast, or video to denoise locally"
          subtitle="Runs STFT Wiener spectral subtraction, 50/60Hz hum notch filters, rumble high-pass, and -16 LUFS broadcast leveling in RAM."
          ctaLabel="Select Audio / Video"
          onFiles={(f) => f[0] && void loadFile(f[0])}
          onError={setError}
          testId="audio-enhance-dropzone"
          footerSlot={
            <button
              type="button"
              data-testid="audio-enhance-sample-btn"
              onClick={loadNoisySample}
              class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
            >
              Try Noisy Mic Sample (60Hz Hum + Static)
            </button>
          }
        />
      ) : (
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="space-y-4 lg:col-span-7">
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div class="rounded-xl border border-line bg-surface p-4 text-center font-mono text-xs">
                <p class="text-[10px] text-ink-muted uppercase">Noise Suppressed</p>
                <p data-testid="enhance-noise-db" class="mt-1 text-lg font-bold text-verified-text">
                  -{result.estimatedNoiseReductionDb} dB
                </p>
              </div>
              <div class="rounded-xl border border-line bg-surface p-4 text-center font-mono text-xs">
                <p class="text-[10px] text-ink-muted uppercase">Before Loudness</p>
                <p class="mt-1 text-lg font-bold text-ink-2">{result.beforeMetrics.approxLufs} LUFS</p>
              </div>
              <div class="rounded-xl border border-line bg-surface p-4 text-center font-mono text-xs">
                <p class="text-[10px] text-ink-muted uppercase">After Loudness</p>
                <p class="mt-1 text-lg font-bold text-accent-text">{result.afterMetrics.approxLufs} LUFS</p>
              </div>
            </div>

            <div class="space-y-3 rounded-xl border border-line bg-surface p-4 text-xs">
              <div>
                <p class="mb-1.5 font-mono text-[10px] font-semibold text-ink-muted uppercase">A · Original Noisy Input</p>
                <audio src={beforeUrl || undefined} controls class="w-full" />
              </div>
              <div class="border-t border-line pt-3">
                <p class="mb-1.5 font-mono text-[10px] font-semibold text-verified-text uppercase">B · Cleaned &amp; Enhanced Output</p>
                <audio src={afterUrl || undefined} controls class="w-full" />
              </div>
            </div>
          </div>

          <aside class="lg:col-span-5">
            <div class="shadow-workbench space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
              <label class="flex flex-col gap-1">
                <span class="font-semibold text-ink">Spectral Noise Reduction ({denoiseStrength}%)</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={denoiseStrength}
                  onInput={(e) => setDenoiseStrength(Number((e.currentTarget as HTMLInputElement).value))}
                  class="accent-accent"
                />
              </label>

              <label class="flex flex-col gap-1">
                <span class="font-semibold text-ink">Voice Presence Clarity (+{presenceBoostDb.toFixed(1)} dB @ 3.2 kHz)</span>
                <input
                  type="range"
                  min={0}
                  max={6}
                  step={0.5}
                  value={presenceBoostDb}
                  onInput={(e) => setPresenceBoostDb(Number((e.currentTarget as HTMLInputElement).value))}
                  class="accent-accent"
                />
              </label>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="mb-1 block font-semibold text-ink">Rumble High-Pass</label>
                  <select value={highPassHz} onChange={(e) => setHighPassHz(Number((e.currentTarget as HTMLSelectElement).value))} class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink">
                    <option value={0}>Off</option>
                    <option value={80}>80 Hz (Warm)</option>
                    <option value={95}>95 Hz (Podcast)</option>
                    <option value={120}>120 Hz (Wind Cut)</option>
                  </select>
                </div>
                <div>
                  <label class="mb-1 block font-semibold text-ink">AC Hum Notch</label>
                  <select value={humNotchHz} onChange={(e) => setHumNotchHz(Number((e.currentTarget as HTMLSelectElement).value) as 0 | 50 | 60)} class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink">
                    <option value={0}>Off</option>
                    <option value={60}>60 Hz (US/Americas)</option>
                    <option value={50}>50 Hz (EU/Asia/UK)</option>
                  </select>
                </div>
                <div class="col-span-2">
                  <label class="mb-1 block font-semibold text-ink">Broadcast Loudness Level</label>
                  <select value={targetLufs} onChange={(e) => setTargetLufs((e.currentTarget as HTMLSelectElement).value as 'none' | '-16' | '-14')} class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink">
                    <option value="-16">-16 LUFS (Apple Podcasts / Voice)</option>
                    <option value="-14">-14 LUFS (YouTube / Broadcast)</option>
                    <option value="none">Keep Original Level</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => runEnhance(sourcePcm)}
                  class="min-h-11 cursor-pointer rounded-xl border border-line-strong bg-surface px-3 text-xs font-semibold text-ink hover:border-accent"
                >
                  Re-Process A/B
                </button>
                <button
                  type="button"
                  data-testid="audio-enhance-download-btn"
                  onClick={downloadCleanWav}
                  class="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-action px-3 text-xs font-semibold text-action-ink hover:bg-action-hover"
                >
                  <IconDownload size={14} />
                  Download .WAV ({formatBytes(result.pcm.channels[0].length * result.pcm.channels.length * 2)})
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
