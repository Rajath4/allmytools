import type { PcmAudioData } from '@allmytools/media-shared-engine';

export interface StemSeparationResult {
  vocals: PcmAudioData;
  instrumental: PcmAudioData;
  bass: PcmAudioData;
  isStereoSource: boolean;
}

/** 1-pole crossover splitter returning low-pass + complementary high-pass bands */
function splitCrossover(input: Float32Array, sr: number, cutoffHz: number): { low: Float32Array; high: Float32Array } {
  const low = new Float32Array(input.length);
  const high = new Float32Array(input.length);
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / sr;
  const alpha = dt / (rc + dt);
  let y = 0;
  for (let i = 0; i < input.length; i++) {
    y += alpha * (input[i] - y);
    low[i] = y;
    high[i] = input[i] - y;
  }
  return { low, high };
}

/**
 * 3-Band Frequency-Aware Mid/Side Vocal & Instrumental Stem Separator.
 * Preserves punchy sub-bass (< 180 Hz) and air shimmer (> 5.5 kHz) in the Karaoke/Instrumental stem
 * while cleanly isolating center-panned vocals (180 Hz – 5.5 kHz) from stereo backing tracks.
 */
export function separateVocalStems(input: PcmAudioData): StemSeparationResult {
  const sr = input.sampleRate;
  const len = input.channels[0]?.length || 0;
  const isStereoSource = input.channels.length >= 2;
  const L = input.channels[0];
  const R = isStereoSource ? input.channels[1] : input.channels[0];

  const mid = new Float32Array(len);
  const side = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    mid[i] = 0.5 * (L[i] + R[i]);
    side[i] = 0.5 * (L[i] - R[i]);
  }

  // Split Mid into Bass (<180Hz), Vocal Presence (180Hz..5500Hz), and Air (>5500Hz)
  const { low: midBass, high: midAboveBass } = splitCrossover(mid, sr, 180);
  const { low: midVocalBand, high: midAir } = splitCrossover(midAboveBass, sr, 5500);

  // Adaptive center-dominance mask: boost vocal separation when |mid| > |side|
  const vocalL = new Float32Array(len);
  const vocalR = new Float32Array(len);
  const instL = new Float32Array(len);
  const instR = new Float32Array(len);

  for (let i = 0; i < len; i++) {
    const mAbs = Math.abs(midVocalBand[i]);
    const sAbs = Math.abs(side[i]);
    const centerWeight = isStereoSource ? mAbs / (mAbs + sAbs + 1e-5) : 0.75;
    const vSample = midVocalBand[i] * centerWeight;
    const residualMid = midVocalBand[i] * (1 - centerWeight);

    vocalL[i] = Math.max(-1, Math.min(1, vSample));
    vocalR[i] = vocalL[i];

    // Instrumental retains punchy bass, crisp air, stereo side tracks, and non-center mid energy
    instL[i] = Math.max(-1, Math.min(1, midBass[i] + midAir[i] + residualMid + side[i]));
    instR[i] = Math.max(-1, Math.min(1, midBass[i] + midAir[i] + residualMid - side[i]));
  }

  return {
    vocals: { sampleRate: sr, channels: [vocalL, vocalR], durationSec: input.durationSec },
    instrumental: { sampleRate: sr, channels: [instL, instR], durationSec: input.durationSec },
    bass: { sampleRate: sr, channels: [midBass, midBass.slice()], durationSec: input.durationSec },
    isStereoSource,
  };
}

export function mixSeparatedStems(
  stems: StemSeparationResult,
  gains: { vocalPct: number; instPct: number; bassBoostPct: number }
): PcmAudioData {
  const sr = stems.vocals.sampleRate;
  const len = stems.vocals.channels[0].length;
  const vG = gains.vocalPct / 100;
  const iG = gains.instPct / 100;
  const bG = (gains.bassBoostPct - 100) / 100;

  const outL = new Float32Array(len);
  const outR = new Float32Array(len);
  const vL = stems.vocals.channels[0];
  const vR = stems.vocals.channels[1];
  const iL = stems.instrumental.channels[0];
  const iR = stems.instrumental.channels[1];
  const bL = stems.bass.channels[0];

  for (let i = 0; i < len; i++) {
    outL[i] = Math.max(-1, Math.min(1, vL[i] * vG + iL[i] * iG + bL[i] * bG * 0.6));
    outR[i] = Math.max(-1, Math.min(1, vR[i] * vG + iR[i] * iG + bL[i] * bG * 0.6));
  }
  return { sampleRate: sr, channels: [outL, outR], durationSec: stems.vocals.durationSec };
}
