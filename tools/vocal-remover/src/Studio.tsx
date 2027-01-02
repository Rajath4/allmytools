import { useEffect, useState } from 'preact/hooks';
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
} from '@allmytools/media-shared-engine';
import { mixSeparatedStems, separateVocalStems, type StemSeparationResult } from './engine';

export interface VocalRemoverStudioProps {
  initialConfig?: Record<string, unknown>;
}

export default function VocalRemoverStudio({ initialConfig }: VocalRemoverStudioProps) {
  const defaultVocals = initialConfig?.mode === 'acapella' ? 100 : 0;
  const defaultInst = initialConfig?.mode === 'acapella' ? 0 : 100;

  const [fileName, setFileName] = useState<string | null>(null);
  const [stems, setStems] = useState<StemSeparationResult | null>(null);
  const [vocalPct, setVocalPct] = useState(defaultVocals);
  const [instPct, setInstPct] = useState(defaultInst);
  const [bassPct, setBassPct] = useState(100);
  const [mixUrl, setMixUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  useEffect(() => {
    return () => {
      if (mixUrl) URL.revokeObjectURL(mixUrl);
    };
  }, [mixUrl]);

  const rebuildMixUrl = (s: StemSeparationResult, v = vocalPct, ins = instPct, b = bassPct) => {
    const mixed = mixSeparatedStems(s, { vocalPct: v, instPct: ins, bassBoostPct: b });
    const wav = encodeWavBytes(mixed, 16);
    if (mixUrl) URL.revokeObjectURL(mixUrl);
    setMixUrl(URL.createObjectURL(new Blob([wav as BlobPart], { type: 'audio/wav' })));
  };

  const loadTrack = async (file: File) => {
    setBusy(true);
    setError(null);
    setExportNotice(null);
    try {
      const pcm = await decodeBrowserAudioFile(file);
      const separated = separateVocalStems(pcm);
      setFileName(file.name);
      setStems(separated);
      rebuildMixUrl(separated, vocalPct, instPct, bassPct);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode track locally.');
    } finally {
      setBusy(false);
    }
  };

  const downloadStem = (kind: 'vocals' | 'instrumental' | 'custom') => {
    if (!stems || !fileName) return;
    const pcm =
      kind === 'vocals'
        ? stems.vocals
        : kind === 'instrumental'
          ? stems.instrumental
          : mixSeparatedStems(stems, { vocalPct, instPct, bassBoostPct: bassPct });
    const bytes = encodeWavBytes(pcm, 16);
    const base = fileName.replace(/\.[^.]+$/, '') || 'track';
    const name = `${base}-${kind}.wav`;
    triggerBlobDownload(new Blob([bytes as BlobPart], { type: 'audio/wav' }), name);
    setExportNotice({ name, bytes: bytes.byteLength });
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          stems && fileName
            ? `${fileName} · ${formatTimecode(stems.vocals.durationSec)} · 3-Band Mid/Side Stem Separator`
            : 'Split Vocals (Acapella) & Karaoke Instrumental tracks locally with bass preservation'
        }
        telemetryTone={busy ? 'compute' : 'ready'}
        telemetryLabel="3-Band Stem Mixer · 0 B Uploaded"
        onReset={
          stems
            ? () => {
                setFileName(null);
                setStems(null);
                setExportNotice(null);
              }
            : undefined
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {stems && !stems.isStereoSource && (
        <AlertBanner tone="warn">Mono track detected — stereo tracks yield significantly stronger vocal/backing separation.</AlertBanner>
      )}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {!stems ? (
        <Dropzone
          accept="audio/*,.mp3,.wav,.flac,.m4a,.ogg"
          multiple={false}
          maxFileSizeMB={300}
          maxBatchCount={1}
          title="Drop a stereo song (MP3, WAV, FLAC, M4A) to separate vocals & backing"
          subtitle="Uses 3-band Linkwitz-style Mid/Side separation so kick drums and sub-bass stay punchy in Karaoke exports."
          ctaLabel="Select Song"
          onFiles={(f) => f[0] && void loadTrack(f[0])}
          onError={setError}
          testId="vocal-remover-dropzone"
          footerSlot={
            <button
              type="button"
              data-testid="vocal-remover-sample-btn"
              onClick={() => void loadTrack(generateSampleWavFile('sample-stereo-song.wav', 4.0))}
              class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
            >
              Try Stereo Demo Track (4s)
            </button>
          }
        />
      ) : (
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="space-y-4 rounded-xl border border-line bg-surface p-5 text-xs lg:col-span-7">
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="stem-preset-karaoke"
                onClick={() => {
                  setVocalPct(0); setInstPct(100); setBassPct(100);
                  rebuildMixUrl(stems, 0, 100, 100);
                }}
                class={`min-h-9 cursor-pointer rounded-lg px-3.5 font-semibold ${
                  vocalPct === 0 && instPct === 100 ? 'bg-action text-action-ink' : 'border border-line bg-surface-subtle text-ink-2 hover:text-ink'
                }`}
              >
                Karaoke (No Vocals)
              </button>
              <button
                type="button"
                data-testid="stem-preset-acapella"
                onClick={() => {
                  setVocalPct(100); setInstPct(0); setBassPct(100);
                  rebuildMixUrl(stems, 100, 0, 100);
                }}
                class={`min-h-9 cursor-pointer rounded-lg px-3.5 font-semibold ${
                  vocalPct === 100 && instPct === 0 ? 'bg-action text-action-ink' : 'border border-line bg-surface-subtle text-ink-2 hover:text-ink'
                }`}
              >
                Acapella (Vocals Only)
              </button>
              <button
                type="button"
                onClick={() => {
                  setVocalPct(100); setInstPct(100); setBassPct(100);
                  rebuildMixUrl(stems, 100, 100, 100);
                }}
                class="min-h-9 cursor-pointer rounded-lg border border-line bg-surface-subtle px-3.5 font-semibold text-ink-2 hover:text-ink"
              >
                Full Original Mix
              </button>
            </div>

            <div class="space-y-3 border-t border-line pt-4">
              <label class="flex flex-col gap-1">
                <span class="font-mono font-semibold text-ink">Center Vocals ({vocalPct}%)</span>
                <input type="range" min={0} max={150} step={5} value={vocalPct} onInput={(e) => setVocalPct(Number((e.currentTarget as HTMLInputElement).value))} class="accent-accent" />
              </label>
              <label class="flex flex-col gap-1">
                <span class="font-mono font-semibold text-ink">Instrumental / Backing ({instPct}%)</span>
                <input type="range" min={0} max={150} step={5} value={instPct} onInput={(e) => setInstPct(Number((e.currentTarget as HTMLInputElement).value))} class="accent-accent" />
              </label>
              <label class="flex flex-col gap-1">
                <span class="font-mono font-semibold text-ink">Sub-Bass Punch (&lt;180 Hz: {bassPct}%)</span>
                <input type="range" min={50} max={160} step={5} value={bassPct} onInput={(e) => setBassPct(Number((e.currentTarget as HTMLInputElement).value))} class="accent-accent" />
              </label>
              <button
                type="button"
                onClick={() => rebuildMixUrl(stems)}
                class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-4 font-semibold text-ink hover:border-accent"
              >
                Update Live Preview Mix
              </button>
            </div>

            <div class="border-t border-line pt-4">
              <p class="mb-1.5 font-mono text-[10px] font-semibold text-ink-muted uppercase">Live Audition Player</p>
              <audio src={mixUrl || undefined} controls class="w-full" />
            </div>
          </div>

          <aside class="lg:col-span-5">
            <div class="shadow-workbench space-y-3 rounded-xl border border-line bg-surface p-5 text-xs">
              <p class="font-mono text-[10px] font-semibold text-ink-muted uppercase">Export Isolated Stems (.WAV)</p>
              <button
                type="button"
                data-testid="vocal-download-inst-btn"
                onClick={() => downloadStem('instrumental')}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 text-sm font-semibold text-action-ink hover:bg-action-hover"
              >
                <IconDownload size={15} />
                Download Instrumental / Karaoke (.WAV)
              </button>
              <button
                type="button"
                data-testid="vocal-download-vocals-btn"
                onClick={() => downloadStem('vocals')}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:border-accent hover:text-accent-text"
              >
                <IconDownload size={15} />
                Download Isolated Vocals (.WAV)
              </button>
              <button
                type="button"
                onClick={() => downloadStem('custom')}
                class="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface-subtle px-4 font-semibold text-ink-2 hover:text-ink"
              >
                <IconDownload size={14} />
                Download Custom Mixer Balance (.WAV)
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
