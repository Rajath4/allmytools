import { useEffect, useRef, useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import {
  AlertBanner,
  ChainBar,
  ExportNotice,
  StudioHeader,
  triggerBlobDownload,
  IconDownload,
} from '@allmytools/ui-primitives';
import { formatTimecode, generateSampleVideoFile, pickSupportedVideoMime } from '@allmytools/media-shared-engine';

export default function ScreenRecorderStudio() {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedBytes, setRecordedBytes] = useState(0);
  const [includeMic, setIncludeMic] = useState(true);
  const [includeSystemAudio, setIncludeSystemAudio] = useState(true);
  const [fps, setFps] = useState(30);
  const [qualityMbps, setQualityMbps] = useState(6);
  const [preferredFormat, setPreferredFormat] = useState<'webm' | 'mp4'>('webm');
  const [error, setError] = useState<string | null>(null);
  const [recordingFile, setRecordingFile] = useState<{ file: File; url: string } | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (recordingFile) URL.revokeObjectURL(recordingFile.url);
    };
  }, [recordingFile]);

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setRecording(false);
  };

  const startScreenCapture = async () => {
    setError(null);
    setExportNotice(null);
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        throw new Error('Screen recording requires a desktop browser supporting Display Capture API.');
      }
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: fps },
        audio: includeSystemAudio,
      });

      const tracks: MediaStreamTrack[] = [...displayStream.getVideoTracks()];
      const audioTracks: MediaStreamTrack[] = [...displayStream.getAudioTracks()];

      if (includeMic && navigator.mediaDevices?.getUserMedia) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          audioTracks.push(...micStream.getAudioTracks());
        } catch {
          // User declined mic — continue screen capture cleanly
        }
      }

      const combined = new MediaStream([...tracks, ...audioTracks]);
      streamRef.current = combined;

      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = combined;
        await liveVideoRef.current.play().catch(() => {});
      }

      const { mimeType, ext } = pickSupportedVideoMime(preferredFormat);
      const rec = new MediaRecorder(combined, {
        mimeType,
        videoBitsPerSecond: qualityMbps * 1_000_000,
      });

      chunksRef.current = [];
      setRecordedBytes(0);
      setElapsedSec(0);

      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          chunksRef.current.push(ev.data);
          setRecordedBytes((b) => b + ev.data.size);
        }
      };

      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
        const name = `screen-recording-${stamp}.${ext}`;
        const file = new File([blob], name, { type: mimeType });
        const url = URL.createObjectURL(blob);
        if (recordingFile) URL.revokeObjectURL(recordingFile.url);
        setRecordingFile({ file, url });
        setRecording(false);
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      };

      // Stop gracefully if user clicks browser's native "Stop sharing" bar
      displayStream.getVideoTracks()[0]?.addEventListener('ended', () => {
        stopRecording();
      });

      recorderRef.current = rec;
      rec.start(400);
      setRecording(true);

      const started = performance.now();
      timerRef.current = window.setInterval(() => {
        setElapsedSec((performance.now() - started) / 1000);
      }, 200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Screen capture was cancelled or unavailable.');
    }
  };

  const runDemoCapture = async () => {
    setError(null);
    setRecording(true);
    try {
      const f = await generateSampleVideoFile('screen-capture-demo.webm', 1.5);
      const url = URL.createObjectURL(f);
      if (recordingFile) URL.revokeObjectURL(recordingFile.url);
      setRecordingFile({ file: f, url });
      setRecordedBytes(f.size);
      setElapsedSec(1.5);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo capture failed.');
    } finally {
      setRecording(false);
    }
  };

  const downloadRecording = () => {
    if (!recordingFile) return;
    triggerBlobDownload(recordingFile.file, recordingFile.file.name);
    setExportNotice({ name: recordingFile.file.name, bytes: recordingFile.file.size });
  };

  const negotiated = pickSupportedVideoMime(preferredFormat);

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          recording
            ? `RECORDING LIVE · ${formatTimecode(elapsedSec)} · ${formatBytes(recordedBytes)} captured locally`
            : recordingFile
              ? `${recordingFile.file.name} · ${formatBytes(recordingFile.file.size)} ready to save`
              : `Zero-watermark screen, window & tab capture up to 60fps · ${negotiated.mimeType.split(';')[0]}`
        }
        telemetryTone={recording ? 'compute' : 'ready'}
        telemetryLabel={recording ? `LIVE ${formatTimecode(elapsedSec)}` : 'Zero Watermark · 0 B Uploaded'}
        onReset={
          recordingFile && !recording
            ? () => {
                URL.revokeObjectURL(recordingFile.url);
                setRecordingFile(null);
                setExportNotice(null);
                setRecordedBytes(0);
                setElapsedSec(0);
              }
            : undefined
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div class="space-y-4 lg:col-span-8">
          <div class="flex min-h-[300px] items-center justify-center overflow-hidden rounded-xl border border-line bg-surface">
            {recording ? (
              <video ref={liveVideoRef} muted playsInline class="max-h-[380px] w-full bg-canvas object-contain" />
            ) : recordingFile ? (
              <video
                src={recordingFile.url}
                controls
                playsInline
                data-testid="screen-rec-playback"
                class="max-h-[380px] w-full bg-canvas object-contain"
              />
            ) : (
              <div class="p-8 text-center">
                <p class="text-sm font-semibold text-ink">Ready to Record Your Screen Locally</p>
                <p class="mt-1 max-w-md text-xs text-ink-2">
                  No 5-minute Loom cap, no watermarks, no cloud upload wait. Streams straight to local browser memory.
                </p>
                <div class="mt-5 flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    data-testid="screen-rec-start-btn"
                    onClick={() => void startScreenCapture()}
                    class="min-h-11 cursor-pointer rounded-xl bg-action px-6 text-sm font-semibold text-action-ink hover:bg-action-hover"
                  >
                    Start Screen Recording
                  </button>
                  <button
                    type="button"
                    data-testid="screen-rec-demo-btn"
                    onClick={() => void runDemoCapture()}
                    class="min-h-11 cursor-pointer rounded-xl border border-line-strong bg-surface-subtle px-4 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
                  >
                    Test Canvas Capture (1.5s)
                  </button>
                </div>
              </div>
            )}
          </div>

          {recording && (
            <div class="flex items-center justify-between rounded-xl border border-danger/40 bg-danger-soft px-4 py-3 text-xs">
              <span class="font-mono font-semibold text-danger-text">
                ● RECORDING · {formatTimecode(elapsedSec)} · {formatBytes(recordedBytes)}
              </span>
              <button
                type="button"
                onClick={stopRecording}
                class="min-h-9 cursor-pointer rounded-lg border border-danger bg-danger px-4 font-semibold text-action-ink"
              >
                Stop Recording
              </button>
            </div>
          )}
        </div>

        <aside class="lg:col-span-4">
          <div class="shadow-workbench space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
            <p class="font-mono text-[10px] font-semibold text-ink-muted uppercase">Capture Settings</p>

            <div class="space-y-2.5">
              <label class="flex cursor-pointer items-center justify-between gap-2 text-ink-2">
                <span>Include Microphone Voice</span>
                <input
                  type="checkbox"
                  checked={includeMic}
                  disabled={recording}
                  onChange={(e) => setIncludeMic((e.currentTarget as HTMLInputElement).checked)}
                  class="h-4 w-4 accent-accent"
                />
              </label>
              <label class="flex cursor-pointer items-center justify-between gap-2 text-ink-2">
                <span>Include System / Tab Audio</span>
                <input
                  type="checkbox"
                  checked={includeSystemAudio}
                  disabled={recording}
                  onChange={(e) => setIncludeSystemAudio((e.currentTarget as HTMLInputElement).checked)}
                  class="h-4 w-4 accent-accent"
                />
              </label>
            </div>

            <div class="grid grid-cols-2 gap-3 border-t border-line pt-3">
              <div>
                <label class="mb-1 block font-semibold text-ink">Frame Rate</label>
                <select
                  value={fps}
                  disabled={recording}
                  onChange={(e) => setFps(Number((e.currentTarget as HTMLSelectElement).value))}
                  class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink"
                >
                  <option value={24}>24 fps</option>
                  <option value={30}>30 fps</option>
                  <option value={60}>60 fps</option>
                </select>
              </div>
              <div>
                <label class="mb-1 block font-semibold text-ink">Bitrate</label>
                <select
                  value={qualityMbps}
                  disabled={recording}
                  onChange={(e) => setQualityMbps(Number((e.currentTarget as HTMLSelectElement).value))}
                  class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink"
                >
                  <option value={3}>3 Mbps (Compact)</option>
                  <option value={6}>6 Mbps (HD Crisp)</option>
                  <option value={12}>12 Mbps (4K Sharp)</option>
                </select>
              </div>
              <div class="col-span-2">
                <label class="mb-1 block font-semibold text-ink">Output Container</label>
                <select
                  value={preferredFormat}
                  disabled={recording}
                  onChange={(e) => setPreferredFormat((e.currentTarget as HTMLSelectElement).value as 'webm' | 'mp4')}
                  class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink"
                >
                  <option value="webm">WebM (VP9/Opus — Universal Desktop)</option>
                  <option value="mp4">MP4 (H.264 where supported)</option>
                </select>
              </div>
            </div>

            {recordingFile && !recording && (
              <button
                type="button"
                data-testid="screen-rec-download-btn"
                onClick={downloadRecording}
                class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-action px-4 text-sm font-semibold text-action-ink hover:bg-action-hover"
              >
                <IconDownload size={15} />
                Download Recording ({formatBytes(recordingFile.file.size)})
              </button>
            )}
          </div>
        </aside>
      </div>

      {recordingFile && !recording && (
        <ChainBar
          sourceTool="screen-recorder"
          targetSlugs={['trim-video', 'compress-video', 'video-to-gif']}
          getFiles={async () => [recordingFile.file]}
        />
      )}
    </div>
  );
}
