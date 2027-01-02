import { encodeWavBytes, type PcmAudioData } from '@allmytools/media-shared-engine';

export interface TtsSynthOptions {
  rate: number; // 0.5..2.0
  pitchHz: number; // 90..260 Hz base fundamental
  sampleRate?: number;
}

export interface TimedScriptLine {
  index: number;
  startSec: number;
  endSec: number;
  text: string;
}

// Formant frequency pairs (F1, F2 Hz) for basic English vowel approximation
const VOWEL_FORMANTS: Record<string, [number, number]> = {
  a: [730, 1090],
  e: [530, 1840],
  i: [270, 2290],
  o: [570, 840],
  u: [300, 870],
};

export function estimateScriptTimeline(script: string, rate = 1.0): TimedScriptLine[] {
  const sentences = script
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const wpm = 155 * Math.max(0.4, Math.min(2.5, rate));
  const out: TimedScriptLine[] = [];
  let cursor = 0;
  sentences.forEach((text, i) => {
    const words = Math.max(1, text.split(/\s+/).length);
    const dur = Math.max(0.8, (words / wpm) * 60);
    out.push({
      index: i + 1,
      startSec: Math.round(cursor * 100) / 100,
      endSec: Math.round((cursor + dur) * 100) / 100,
      text,
    });
    cursor += dur + 0.25;
  });
  return out;
}

/**
 * Pure-TS Formant Prosody Audio Synthesizer -> downloadable 16-bit PCM WAV.
 * Guarantees 100% offline local WAV generation alongside live OS neural Web Speech playback.
 */
export function synthesizeOfflineProsodyWav(script: string, opts: TtsSynthOptions): {
  wavBytes: Uint8Array;
  pcm: PcmAudioData;
  timeline: TimedScriptLine[];
} {
  const sr = opts.sampleRate || 22050;
  const timeline = estimateScriptTimeline(script, opts.rate);
  const cleanChars = script.toLowerCase().replace(/[^a-z0-9 .,!?]/g, ' ');
  const charDurSec = Math.max(0.032, 0.062 / Math.max(0.5, Math.min(2.2, opts.rate)));
  const maxChars = Math.min(cleanChars.length, 480);
  const totalSamples = Math.max(sr * 0.5, Math.ceil(maxChars * charDurSec * sr));
  const buf = new Float32Array(totalSamples);

  let phase = 0;
  let f1Phase = 0;
  let f2Phase = 0;
  let seed = 0x51a7b3c9;
  const noise = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sr;
    const charIdx = Math.min(maxChars - 1, Math.floor(t / charDurSec));
    const ch = cleanChars[charIdx] || ' ';
    const localPos = (t % charDurSec) / charDurSec;

    if (ch === ' ' || ch === '.' || ch === ',' || ch === '!' || ch === '?') {
      buf[i] = 0;
      continue;
    }

    // Gentle natural intonation contour across phrase
    const f0 = opts.pitchHz * (1 + 0.08 * Math.sin(t * 2.4));
    phase += (2 * Math.PI * f0) / sr;

    const env = Math.sin(Math.PI * localPos);
    const vowel = VOWEL_FORMANTS[ch];
    if (vowel) {
      f1Phase += (2 * Math.PI * vowel[0]) / sr;
      f2Phase += (2 * Math.PI * vowel[1]) / sr;
      const glottal = 0.55 * Math.sin(phase) + 0.28 * Math.sin(2 * phase) + 0.14 * Math.sin(3 * phase);
      const formants = 0.55 * Math.sin(f1Phase) + 0.3 * Math.sin(f2Phase);
      buf[i] = (0.45 * glottal + 0.4 * formants) * 0.42 * env;
    } else if ('sxzfsh'.includes(ch)) {
      buf[i] = noise() * 0.16 * env;
    } else {
      buf[i] = (0.5 * Math.sin(phase) + 0.18 * noise()) * 0.25 * env;
    }
  }

  const pcm: PcmAudioData = { sampleRate: sr, channels: [buf], durationSec: totalSamples / sr };
  return { wavBytes: encodeWavBytes(pcm, 16), pcm, timeline };
}

export function buildTimedSrtFromTimeline(timeline: TimedScriptLine[]): string {
  const fmt = (sec: number) => {
    const hh = Math.floor(sec / 3600);
    const mm = Math.floor((sec % 3600) / 60);
    const ss = Math.floor(sec % 60);
    const ms = Math.round((sec % 1) * 1000) % 1000;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
  };
  return timeline.map((l) => `${l.index}\n${fmt(l.startSec)} --> ${fmt(l.endSec)}\n${l.text}`).join('\n\n') + '\n';
}
