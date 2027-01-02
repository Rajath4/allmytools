import { useEffect, useRef, useState } from 'preact/hooks';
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
import {
  detectSpeechSegments,
  exportCuesToPlainText,
  exportCuesToSrt,
  exportCuesToVtt,
  type SubtitleCue,
} from './engine';

const SAMPLE_LINES = [
  'Welcome to allmytools.app — local browser transcription and subtitle authoring.',
  'Every audio waveform, timestamp, and SRT caption stays strictly on your device.',
  'Click any cue below to jump playback or export clean SRT, WebVTT, and plain text.',
];

export default function AiTranscribeStudio() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const recRef = useRef<{ stop: () => void } | null>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [durationSec, setDurationSec] = useState(0);
  const [cues, setCues] = useState<SubtitleCue[]>([]);
  const [dictating, setDictating] = useState(false);
  const [lang, setLang] = useState('en-US');
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      recRef.current?.stop();
    };
  }, [audioUrl]);

  const loadAudioFile = async (file: File, populateDemoText = false) => {
    setError(null);
    setExportNotice(null);
    try {
      const pcm = await decodeBrowserAudioFile(file);
      const segs = detectSpeechSegments(pcm);
      const wav = encodeWavBytes(pcm, 16);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(URL.createObjectURL(new Blob([wav as BlobPart], { type: 'audio/wav' })));
      setFileName(file.name);
      setDurationSec(pcm.durationSec);

      const built: SubtitleCue[] =
        populateDemoText
          ? SAMPLE_LINES.map((text, idx) => ({
              id: `cue-${idx + 1}`,
              startSec: Math.round((idx * (pcm.durationSec / SAMPLE_LINES.length)) * 100) / 100,
              endSec: Math.round(((idx + 1) * (pcm.durationSec / SAMPLE_LINES.length)) * 100) / 100,
              text,
            }))
          : segs.map((seg, idx) => ({
              id: `cue-${idx + 1}`,
              startSec: seg.startSec,
              endSec: seg.endSec,
              text: `[Segment ${idx + 1} · ${formatTimecode(seg.startSec)} – ${formatTimecode(seg.endSec)}]`,
            }));
      setCues(built);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode audio for cue segmentation.');
    }
  };

  const toggleLiveDictation = () => {
    if (dictating) {
      recRef.current?.stop();
      setDictating(false);
      return;
    }
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setError('Live Web Speech dictation is not available in this browser — edit timed cues manually or upload audio for automatic VAD segmentation.');
      return;
    }

    setError(null);
    const rec = new SpeechRec() as {
      continuous: boolean;
      interimResults: boolean;
      lang: string;
      start: () => void;
      stop: () => void;
      onresult: (ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void;
      onerror: (ev: { error: string }) => void;
      onend: () => void;
    };
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = lang;
    const startedAt = performance.now();

    rec.onresult = (ev) => {
      const last = ev.results[ev.results.length - 1];
      if (!last?.isFinal) return;
      const text = last[0].transcript.trim();
      if (!text) return;
      const nowSec = Math.round(((performance.now() - startedAt) / 1000) * 100) / 100;
      setCues((prev) => {
        const startSec = prev.length ? prev[prev.length - 1].endSec : Math.max(0, nowSec - 2.5);
        return [...prev, { id: `dict-${Date.now()}`, startSec, endSec: Math.max(startSec + 0.5, nowSec), text }];
      });
    };
    rec.onerror = (ev) => {
      setError(`Microphone dictation error: ${ev.error}`);
      setDictating(false);
    };
    rec.onend = () => setDictating(false);

    recRef.current = rec;
    rec.start();
    setDictating(true);
    if (!fileName) setFileName('live-dictation.srt');
  };

  const doExport = (fmt: 'srt' | 'vtt' | 'txt' | 'json') => {
    if (!cues.length) return;
    const content =
      fmt === 'srt'
        ? exportCuesToSrt(cues)
        : fmt === 'vtt'
          ? exportCuesToVtt(cues)
          : fmt === 'txt'
            ? exportCuesToPlainText(cues)
            : JSON.stringify(cues, null, 2);
    const base = (fileName || 'transcript').replace(/\.[^.]+$/, '');
    const name = `${base}.${fmt}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          fileName
            ? `${fileName} · ${cues.length} timed subtitle cues · ${formatTimecode(durationSec)}`
            : 'Auto-VAD audio segmentation, live mic dictation & SRT / WebVTT subtitle studio'
        }
        telemetryTone={dictating ? 'compute' : 'ready'}
        telemetryLabel={dictating ? 'Listening (Mic Active)…' : 'Local VAD & SRT/VTT · 0 B Uploaded'}
        onReset={
          fileName || cues.length
            ? () => {
                setFileName(null);
                setCues([]);
                setDurationSec(0);
                setExportNotice(null);
                setError(null);
              }
            : undefined
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {!fileName && cues.length === 0 ? (
        <Dropzone
          accept="audio/*,video/*,.mp3,.wav,.m4a,.ogg,.flac,.mp4,.webm"
          multiple={false}
          maxFileSizeMB={500}
          maxBatchCount={1}
          title="Drop audio/video for automatic VAD cue timing, or start Live Dictation"
          subtitle="Detects speech segments locally in browser RAM and exports broadcast-wrapped .SRT, .VTT, .TXT, and .JSON."
          ctaLabel="Select Audio / Video"
          onFiles={(f) => f[0] && void loadAudioFile(f[0], false)}
          onError={setError}
          testId="transcribe-dropzone"
          footerSlot={
            <div class="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                data-testid="transcribe-sample-btn"
                onClick={() => void loadAudioFile(generateSampleWavFile('sample-podcast-episode.wav', 6.0), true)}
                class="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
              >
                Try Sample Podcast &amp; Cues
              </button>
              <button
                type="button"
                onClick={toggleLiveDictation}
                class="min-h-9 cursor-pointer rounded-lg border border-line bg-surface-subtle px-4 text-xs font-semibold text-ink-2 hover:text-ink"
              >
                Start Live Mic Dictation
              </button>
            </div>
          }
        />
      ) : (
        <div class="space-y-4">
          {audioUrl && (
            <div class="rounded-xl border border-line bg-surface p-4">
              <audio ref={audioRef} src={audioUrl} controls class="w-full" />
            </div>
          )}

          {/* Toolbar */}
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3.5 text-xs">
            <div class="flex flex-wrap items-center gap-2">
              <select value={lang} onChange={(e) => setLang((e.currentTarget as HTMLSelectElement).value)} class="h-9 rounded-lg border border-line bg-surface-subtle px-2.5 font-mono text-xs text-ink">
                <option value="en-US">English (US)</option>
                <option value="es-ES">Spanish</option>
                <option value="fr-FR">French</option>
                <option value="de-DE">German</option>
                <option value="ja-JP">Japanese</option>
                <option value="hi-IN">Hindi</option>
              </select>
              <button
                type="button"
                onClick={toggleLiveDictation}
                class={`min-h-9 cursor-pointer rounded-lg border px-3.5 font-semibold ${
                  dictating ? 'border-danger bg-danger-soft text-danger-text' : 'border-line-strong bg-surface text-ink hover:border-accent'
                }`}
              >
                {dictating ? 'Stop Dictation' : 'Dictate via Mic'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setCues((prev) => {
                    const lastEnd = prev.length ? prev[prev.length - 1].endSec : 0;
                    return [...prev, { id: `cue-${Date.now()}`, startSec: lastEnd, endSec: lastEnd + 2.5, text: '' }];
                  })
                }
                class="min-h-9 cursor-pointer rounded-lg border border-line bg-surface-subtle px-3 font-semibold text-ink-2 hover:text-ink"
              >
                + Add Cue
              </button>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              {(['srt', 'vtt', 'txt', 'json'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  data-testid={`transcribe-export-${fmt}`}
                  onClick={() => doExport(fmt)}
                  class={`inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg px-3 font-mono text-[11px] font-semibold uppercase ${
                    fmt === 'srt' ? 'bg-action text-action-ink hover:bg-action-hover' : 'border border-line-strong bg-surface text-ink hover:border-accent'
                  }`}
                >
                  <IconDownload size={12} />
                  .{fmt}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Cue List */}
          <div data-testid="transcribe-cue-list" class="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {cues.map((cue, idx) => (
              <div key={cue.id} class="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-start">
                <div class="flex shrink-0 items-center gap-2 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      if (audioRef.current) {
                        audioRef.current.currentTime = cue.startSec;
                        void audioRef.current.play().catch(() => {});
                      }
                    }}
                    class="rounded border border-line bg-surface-subtle px-2 py-1 font-semibold text-accent-text hover:border-accent"
                  >
                    #{idx + 1} · {formatTimecode(cue.startSec)}
                  </button>
                  <span class="text-ink-muted">→ {formatTimecode(cue.endSec)}</span>
                </div>
                <textarea
                  rows={2}
                  value={cue.text}
                  onInput={(e) => {
                    const val = (e.currentTarget as HTMLTextAreaElement).value;
                    setCues((prev) => prev.map((c) => (c.id === cue.id ? { ...c, text: val } : c)));
                  }}
                  class="flex-1 rounded-lg border border-line bg-surface-subtle px-3 py-1.5 text-xs text-ink outline-none focus:border-accent"
                />
                <button
                  type="button"
                  onClick={() => setCues((prev) => prev.filter((c) => c.id !== cue.id))}
                  class="shrink-0 cursor-pointer self-start text-[11px] font-medium text-danger-text hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
