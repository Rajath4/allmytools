import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  AlertBanner,
  ExportNotice,
  StudioHeader,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import { formatTimecode } from '@allmytools/media-shared-engine';
import {
  buildTimedSrtFromTimeline,
  estimateScriptTimeline,
  synthesizeOfflineProsodyWav,
} from './engine';

const DEFAULT_SCRIPT = `Welcome to allmytools.app Voiceover Studio.
Every word you write is spoken and timed directly inside your browser with zero cloud API keys or character paywalls.
Adjust rate and pitch below to audition with your system's neural voices, or export an offline WAV guide track and timed SRT captions instantly.`;

export default function AiTtsStudio() {
  const [script, setScript] = useState(DEFAULT_SCRIPT);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState('');
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [speaking, setSpeaking] = useState(false);
  const [wavUrl, setWavUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (list.length && !selectedVoiceUri) {
        const pref = list.find((v) => v.lang.startsWith('en')) || list[0];
        setSelectedVoiceUri(pref.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [selectedVoiceUri]);

  useEffect(() => {
    return () => {
      if (wavUrl) URL.revokeObjectURL(wavUrl);
    };
  }, [wavUrl]);

  const timeline = useMemo(() => estimateScriptTimeline(script, rate), [script, rate]);
  const totalEstSec = timeline.length ? timeline[timeline.length - 1].endSec : 0;
  const wordCount = script.trim() ? script.trim().split(/\s+/).length : 0;

  const speakNow = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setError('Web Speech Synthesis is unavailable in this environment — use Offline WAV Export below.');
      return;
    }
    setError(null);
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(script);
    const chosen = voices.find((v) => v.voiceURI === selectedVoiceUri);
    if (chosen) utt.voice = chosen;
    utt.rate = rate;
    utt.pitch = pitch;
    utt.onstart = () => setSpeaking(true);
    utt.onend = () => setSpeaking(false);
    utt.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utt);
  };

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const exportWav = () => {
    const pitchHz = Math.round(110 + (pitch - 0.5) * 110);
    const { wavBytes } = synthesizeOfflineProsodyWav(script, { rate, pitchHz });
    const blob = new Blob([wavBytes as BlobPart], { type: 'audio/wav' });
    if (wavUrl) URL.revokeObjectURL(wavUrl);
    setWavUrl(URL.createObjectURL(blob));
    const name = 'voiceover-guide.wav';
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: wavBytes.byteLength });
  };

  const exportSrt = () => {
    const srt = buildTimedSrtFromTimeline(timeline);
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const name = 'voiceover-script.srt';
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={`${wordCount} words · Est. ${formatTimecode(totalEstSec)} · ${voices.length} local OS voice${voices.length === 1 ? '' : 's'} detected`}
        telemetryTone={speaking ? 'compute' : 'ready'}
        telemetryLabel={speaking ? 'Speaking Locally…' : 'Local Neural Speech · 0 B Uploaded'}
        onReset={() => {
          stopSpeech();
          setScript(DEFAULT_SCRIPT);
          setRate(1.0);
          setPitch(1.0);
          setExportNotice(null);
        }}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div class="space-y-4 lg:col-span-7">
          <div class="overflow-hidden rounded-xl border border-line bg-surface">
            <div class="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-2 font-mono text-[11px] font-semibold text-ink uppercase">
              <span>Voiceover Script (Unlimited Characters)</span>
              <span class="text-ink-muted">{script.length.toLocaleString()} chars</span>
            </div>
            <textarea
              data-testid="tts-script-input"
              rows={9}
              value={script}
              onInput={(e) => setScript((e.currentTarget as HTMLTextAreaElement).value)}
              class="w-full resize-y bg-surface p-4 text-sm leading-relaxed text-ink outline-none"
            />
          </div>

          {wavUrl && (
            <div class="rounded-xl border border-line bg-surface p-4 text-xs">
              <p class="mb-1.5 font-mono text-[10px] font-semibold text-verified-text uppercase">Offline Synthesized WAV Guide Track</p>
              <audio src={wavUrl} controls class="w-full" />
            </div>
          )}

          {/* Timed Script Breakdown */}
          <div class="overflow-hidden rounded-xl border border-line bg-surface">
            <div class="border-b border-line bg-surface-subtle px-4 py-2 font-mono text-[11px] font-semibold text-ink uppercase">
              Estimated Pacing Timeline ({timeline.length} sentences)
            </div>
            <div class="max-h-52 divide-y divide-line overflow-auto text-xs">
              {timeline.map((line) => (
                <div key={line.index} class="flex items-start gap-3 px-4 py-2">
                  <span class="shrink-0 font-mono text-[10px] text-accent-text tabular-nums">
                    {formatTimecode(line.startSec)} – {formatTimecode(line.endSec)}
                  </span>
                  <span class="text-ink-2">{line.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside class="lg:col-span-5">
          <div class="shadow-workbench space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
            <div>
              <label for="tts-voice-select" class="mb-1 block font-semibold text-ink">Local System / Neural Voice</label>
              <select
                id="tts-voice-select"
                value={selectedVoiceUri}
                onChange={(e) => setSelectedVoiceUri((e.currentTarget as HTMLSelectElement).value)}
                class="h-10 w-full rounded-lg border border-line-strong bg-surface-subtle px-2.5 text-xs text-ink"
              >
                {voices.length === 0 ? (
                  <option value="">Default Local Speech Engine</option>
                ) : (
                  voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <label class="flex flex-col gap-1">
                <span class="font-semibold text-ink">Rate ({rate.toFixed(2)}×)</span>
                <input type="range" min={0.5} max={2.0} step={0.05} value={rate} onInput={(e) => setRate(Number((e.currentTarget as HTMLInputElement).value))} class="accent-accent" />
              </label>
              <label class="flex flex-col gap-1">
                <span class="font-semibold text-ink">Pitch ({pitch.toFixed(2)})</span>
                <input type="range" min={0.5} max={1.8} step={0.05} value={pitch} onInput={(e) => setPitch(Number((e.currentTarget as HTMLInputElement).value))} class="accent-accent" />
              </label>
            </div>

            <div class="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                data-testid="tts-speak-btn"
                onClick={speaking ? stopSpeech : speakNow}
                class="min-h-11 cursor-pointer rounded-xl bg-action px-4 text-sm font-semibold text-action-ink hover:bg-action-hover"
              >
                {speaking ? 'Stop Playback' : 'Speak Aloud'}
              </button>
              <button
                type="button"
                data-testid="tts-export-wav-btn"
                disabled={!script.trim()}
                onClick={exportWav}
                class="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text disabled:opacity-40"
              >
                <IconDownload size={14} />
                Export .WAV
              </button>
            </div>

            <button
              type="button"
              data-testid="tts-export-srt-btn"
              disabled={!timeline.length}
              onClick={exportSrt}
              class="flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line bg-surface-subtle px-3 font-semibold text-ink-2 hover:text-ink disabled:opacity-40"
            >
              <IconDownload size={13} />
              Export Timed Captions (.SRT)
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
