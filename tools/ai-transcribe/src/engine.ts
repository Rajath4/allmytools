import type { PcmAudioData } from '@allmytools/media-shared-engine';

export interface SubtitleCue {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

/**
 * Energy-based Voice Activity Detection (VAD) segmenter.
 * Splits PCM audio into natural speech cue intervals based on RMS energy and pause gaps.
 */
export function detectSpeechSegments(pcm: PcmAudioData, minPauseSec = 0.28): Array<{ startSec: number; endSec: number }> {
  const ch = pcm.channels[0];
  const sr = pcm.sampleRate;
  if (!ch || ch.length === 0) return [];

  const frameSec = 0.05;
  const frameLen = Math.max(1, Math.floor(sr * frameSec));
  const numFrames = Math.ceil(ch.length / frameLen);
  const rmsArr = new Float32Array(numFrames);
  let maxRms = 0;

  for (let f = 0; f < numFrames; f++) {
    const start = f * frameLen;
    const end = Math.min(ch.length, start + frameLen);
    let sum = 0;
    for (let i = start; i < end; i++) sum += ch[i] * ch[i];
    const r = Math.sqrt(sum / Math.max(1, end - start));
    rmsArr[f] = r;
    if (r > maxRms) maxRms = r;
  }

  const threshold = Math.max(0.015, maxRms * 0.16);
  const pauseFrames = Math.max(2, Math.round(minPauseSec / frameSec));
  const segments: Array<{ startSec: number; endSec: number }> = [];

  let active = false;
  let segStart = 0;
  let silentRun = 0;

  for (let f = 0; f < numFrames; f++) {
    if (rmsArr[f] >= threshold) {
      if (!active) {
        active = true;
        segStart = f * frameSec;
      }
      silentRun = 0;
    } else if (active) {
      silentRun++;
      if (silentRun >= pauseFrames) {
        const endSec = Math.min(pcm.durationSec, (f - silentRun + 1) * frameSec);
        if (endSec - segStart >= 0.25) {
          segments.push({ startSec: roundT(segStart), endSec: roundT(endSec) });
        }
        active = false;
        silentRun = 0;
      }
    }
  }
  if (active) {
    segments.push({ startSec: roundT(segStart), endSec: roundT(pcm.durationSec) });
  }

  // Always return at least 1 cue spanning the track if continuous tone/music
  if (!segments.length && pcm.durationSec > 0) {
    const chunk = Math.min(3.5, pcm.durationSec);
    for (let t = 0; t < pcm.durationSec; t += chunk) {
      segments.push({ startSec: roundT(t), endSec: roundT(Math.min(pcm.durationSec, t + chunk)) });
    }
  }
  return segments;
}

function roundT(v: number): number {
  return Math.round(v * 100) / 100;
}

function formatSrtTime(sec: number): string {
  const s = Math.max(0, sec);
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = Math.floor(s % 60);
  const ms = Math.round((s % 1) * 1000);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
}

function formatVttTime(sec: number): string {
  return formatSrtTime(sec).replace(',', '.');
}

/** Auto-wraps long caption text cleanly at <= 42 chars per line (broadcast/YouTube readability standard). */
export function wrapSubtitleLine(text: string, maxChars = 42): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const lines: string[] = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    if (`${cur} ${words[i]}`.length <= maxChars) cur = `${cur} ${words[i]}`;
    else {
      lines.push(cur);
      cur = words[i];
    }
  }
  lines.push(cur);
  return lines.join('\n');
}

export function exportCuesToSrt(cues: SubtitleCue[]): string {
  return cues
    .map((c, idx) => `${idx + 1}\n${formatSrtTime(c.startSec)} --> ${formatSrtTime(c.endSec)}\n${wrapSubtitleLine(c.text)}`)
    .join('\n\n') + '\n';
}

export function exportCuesToVtt(cues: SubtitleCue[]): string {
  const body = cues
    .map((c) => `${formatVttTime(c.startSec)} --> ${formatVttTime(c.endSec)}\n${wrapSubtitleLine(c.text)}`)
    .join('\n\n');
  return `WEBVTT\n\n${body}\n`;
}

export function exportCuesToPlainText(cues: SubtitleCue[]): string {
  return cues.map((c) => c.text.trim()).filter(Boolean).join('\n') + '\n';
}
