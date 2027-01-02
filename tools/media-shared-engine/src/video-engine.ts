/**
 * Hardware-Accelerated Browser Video Probing, Trimming, Target-MB Bitrate Planning,
 * Transcoding, Frame Extraction & Procedural Sample Video Synthesis.
 */

export interface VideoMetadata {
  width: number;
  height: number;
  durationSec: number;
  sizeBytes: number;
  estimatedKbps: number;
  posterDataUrl: string;
}

export interface VideoTranscodeOptions {
  targetFormat: 'mp4' | 'webm';
  maxHeight?: number | null;
  videoBitsPerSecond: number;
  audioBitsPerSecond?: number;
  fps?: number;
  startSec?: number;
  endSec?: number;
  muteAudio?: boolean;
}

/**
 * Computes exact target video bitrate (bps) so output video fits cleanly beneath targetMB
 * (e.g., Discord 10 MB, WhatsApp 16 MB, Email 25 MB) with 6% container overhead safety margin.
 */
export function computeTargetVideoBitrate(
  targetMB: number,
  durationSec: number,
  audioKbps = 96
): { videoBps: number; audioBps: number; totalKbps: number; fitsEasily: boolean } {
  const safeDuration = Math.max(0.5, durationSec);
  const usableBits = targetMB * 1024 * 1024 * 8 * 0.94;
  const totalBps = usableBits / safeDuration;
  const effectiveAudioBps = Math.min(audioKbps * 1000, totalBps * 0.22);
  const videoBps = Math.min(12_000_000, Math.max(120_000, Math.floor(totalBps - effectiveAudioBps)));
  return {
    videoBps,
    audioBps: Math.max(32_000, Math.floor(effectiveAudioBps)),
    totalKbps: Math.round((videoBps + effectiveAudioBps) / 1000),
    fitsEasily: videoBps >= 350_000,
  };
}

export function formatTimecode(sec: number): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${tenths}`;
}

export function pickSupportedVideoMime(
  preferred: 'mp4' | 'webm',
  withAudio = true
): { mimeType: string; ext: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: preferred === 'mp4' ? 'video/mp4' : 'video/webm', ext: preferred };
  }
  const mp4Candidates = withAudio
    ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4']
    : ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4'];
  const webmCandidates = withAudio
    ? ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm']
    : ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm'];
  const ordered =
    preferred === 'mp4'
      ? [...mp4Candidates, ...webmCandidates]
      : [...webmCandidates, ...mp4Candidates];

  for (const mime of ordered) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return { mimeType: mime, ext: mime.startsWith('video/mp4') ? 'mp4' : 'webm' };
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

export async function probeVideoFile(file: File): Promise<VideoMetadata> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out reading video metadata.')), 10_000);
      video.onloadeddata = () => {
        clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timer);
        reject(new Error('Browser could not decode this video format locally.'));
      };
    });

    // Some WebM streams report Infinity duration until seeked once
    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      await new Promise<void>((res) => {
        const done = () => res();
        video.addEventListener('durationchange', done, { once: true });
        video.addEventListener('timeupdate', done, { once: true });
        video.addEventListener('seeked', done, { once: true });
        video.currentTime = 1e6;
        setTimeout(done, 700);
      });
      video.currentTime = 0;
      await new Promise<void>((res) => {
        video.addEventListener('seeked', () => res(), { once: true });
        setTimeout(res, 350);
      });
    }

    const probedDur = Number.isFinite(video.duration) && video.duration > 0.15 ? video.duration : 0;
    const durationSec = probedDur || Math.max(1.0, Math.round((file.size / 30_000) * 10) / 10);
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 360;

    // Render crisp poster thumbnail
    const c = document.createElement('canvas');
    const scale = Math.min(1, 480 / Math.max(width, height));
    c.width = Math.max(16, Math.round(width * scale));
    c.height = Math.max(16, Math.round(height * scale));
    c.getContext('2d')?.drawImage(video, 0, 0, c.width, c.height);
    const posterDataUrl = c.toDataURL('image/jpeg', 0.8);

    return {
      width,
      height,
      durationSec,
      sizeBytes: file.size,
      estimatedKbps: Math.round((file.size * 8) / Math.max(0.1, durationSec) / 1000),
      posterDataUrl,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function extractVideoFrames(
  file: File,
  opts: { startSec: number; endSec: number; fps: number; width: number },
  onProgress?: (pct: number) => void
): Promise<Array<{ rgba: Uint8ClampedArray; width: number; height: number; delayMs: number }>> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error('Unable to decode video frames.'));
    });

    const aspect = (video.videoHeight || 360) / Math.max(1, video.videoWidth || 640);
    const outW = Math.max(64, Math.round(opts.width));
    const outH = Math.max(64, Math.round(outW * aspect));
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

    const fps = Math.max(2, Math.min(20, opts.fps));
    const step = 1 / fps;
    const delayMs = Math.round(1000 / fps);
    const clipDuration = Math.max(0.2, opts.endSec - opts.startSec);
    const totalFrames = Math.min(180, Math.max(2, Math.ceil(clipDuration * fps)));

    const frames: Array<{ rgba: Uint8ClampedArray; width: number; height: number; delayMs: number }> = [];
    for (let i = 0; i < totalFrames; i++) {
      const t = Math.min(opts.endSec, opts.startSec + i * step);
      video.currentTime = t;
      await new Promise<void>((res) => {
        const done = () => res();
        video.addEventListener('seeked', done, { once: true });
        setTimeout(done, 250);
      });
      ctx.drawImage(video, 0, 0, outW, outH);
      const img = ctx.getImageData(0, 0, outW, outH);
      frames.push({ rgba: img.data, width: outW, height: outH, delayMs });
      onProgress?.(Math.round(((i + 1) / totalFrames) * 100));
    }
    return frames;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function transcodeVideoClip(
  file: File,
  opts: VideoTranscodeOptions,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; ext: 'mp4' | 'webm'; mimeType: string; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.playsInline = true;
  video.muted = true;
  video.preload = 'auto';
  video.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:2px;height:2px;opacity:0.001;pointer-events:none;';
  document.body.appendChild(video);
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error('Could not decode input video stream.'));
    });

    // Resolve duration for WebM containers missing cue duration headers
    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      await new Promise<void>((res) => {
        const done = () => res();
        video.addEventListener('durationchange', done, { once: true });
        video.addEventListener('seeked', done, { once: true });
        video.currentTime = 1e6;
        setTimeout(done, 500);
      });
      video.currentTime = 0;
      await new Promise<void>((res) => {
        video.addEventListener('seeked', () => res(), { once: true });
        setTimeout(res, 300);
      });
    }

    const srcW = video.videoWidth || 640;
    const srcH = video.videoHeight || 360;
    const targetH = opts.maxHeight && srcH > opts.maxHeight ? opts.maxHeight : srcH;
    const scale = targetH / srcH;
    const outW = Math.max(16, Math.round((srcW * scale) / 2) * 2);
    const outH = Math.max(16, Math.round(targetH / 2) * 2);

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    // Software backing store ensures drawImage(video) frames read back reliably into MediaRecorder across ANGLE/SwiftShader GPUs
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

    const fps = opts.fps || 24;
    const canvasStream = canvas.captureStream(fps);
    const videoTrack = canvasStream.getVideoTracks()[0] as MediaStreamTrack & { requestFrame?: () => void };

    // Cap video bitrate sensibly to pixel area so short clips never ask VP9/H.264 for impossible 4K bitrates on small frames
    const resolutionMaxBps = Math.min(10_000_000, Math.max(600_000, outW * outH * 8));
    const safeVideoBps = Math.min(resolutionMaxBps, Math.max(150_000, Math.round(opts.videoBitsPerSecond)));
    const { mimeType, ext } = pickSupportedVideoMime(opts.targetFormat, false);

    const recorder = new MediaRecorder(canvasStream, {
      mimeType,
      videoBitsPerSecond: safeVideoBps,
    });

    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    const startSec = Math.max(0, opts.startSec ?? 0);
    const probedDur = Number.isFinite(video.duration) && video.duration > 0.2 ? video.duration : 0;
    const dur = probedDur || Math.max(1.2, opts.endSec ?? 1.5);
    const endSec = Math.max(startSec + 0.3, Math.min(dur, opts.endSec !== undefined && opts.endSec > startSec ? opts.endSec : dur));
    const span = Math.max(0.5, endSec - startSec);

    video.currentTime = startSec;
    await new Promise<void>((res) => {
      video.addEventListener('seeked', () => res(), { once: true });
      setTimeout(res, 250);
    });

    // Paint initial frame before starting MediaRecorder
    ctx.drawImage(video, 0, 0, outW, outH);
    videoTrack?.requestFrame?.();

    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    recorder.start(150);
    await video.play().catch(() => {});

    const startedAt = performance.now();
    await new Promise<void>((resolve) => {
      const intervalMs = Math.max(20, Math.round(1000 / Math.min(60, fps)));
      const timer = window.setInterval(() => {
        ctx.drawImage(video, 0, 0, outW, outH);
        videoTrack?.requestFrame?.();
        const wallElapsed = (performance.now() - startedAt) / 1000;
        const vidElapsed = Math.max(0, video.currentTime - startSec);
        const elapsed = Math.max(wallElapsed, vidElapsed);
        onProgress?.(Math.min(99, Math.round((elapsed / span) * 100)));
        if (wallElapsed >= 0.4 && (video.ended || video.currentTime >= endSec - 0.03 || wallElapsed >= span + 0.3)) {
          clearInterval(timer);
          resolve();
        }
      }, intervalMs);
    });

    video.pause();
    if (recorder.state === 'recording') {
      try {
        recorder.requestData();
      } catch {
        // ignore if unsupported
      }
      recorder.stop();
    }
    await stopped;
    onProgress?.(100);

    return {
      blob: new Blob(chunks, { type: mimeType }),
      ext,
      mimeType,
      width: outW,
      height: outH,
    };
  } finally {
    video.remove();
    URL.revokeObjectURL(url);
  }
}

/** Synthesizes a smooth animated 2-second HD sample video clip locally in browser memory for instant 1-click demos & E2E. */
export async function generateSampleVideoFile(name = 'sample-motion-clip.webm', durationSec = 1.6): Promise<File> {
  const { mimeType, ext } = pickSupportedVideoMime('webm', false);
  const w = 480;
  const h = 270;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1_200_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };
  const done = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  const drawFrame = (elapsed: number) => {
    const p = Math.min(1, elapsed / durationSec);
    ctx.fillStyle = '#141413';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#292926';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const cx = 60 + p * (w - 120);
    const cy = h / 2 + Math.sin(p * Math.PI * 3) * 44;
    ctx.fillStyle = '#d9461f';
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f6f6f3';
    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.fillText(`allmytools.app · ${elapsed.toFixed(2)}s`, 20, 34);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(20, h - 22, (w - 40) * p, 6);
  };

  drawFrame(0);
  recorder.start(150);
  const start = performance.now();
  await new Promise<void>((resolve) => {
    const timer = window.setInterval(() => {
      const elapsed = (performance.now() - start) / 1000;
      drawFrame(elapsed);
      if (elapsed >= durationSec) {
        clearInterval(timer);
        resolve();
      }
    }, 40);
  });

  if (recorder.state === 'recording') {
    try {
      recorder.requestData();
    } catch {
      // ignore
    }
    recorder.stop();
  }
  await done;
  const finalName = name.replace(/\.(webm|mp4)$/i, `.${ext}`);
  return new File([new Blob(chunks, { type: mimeType })], finalName, { type: mimeType });
}
