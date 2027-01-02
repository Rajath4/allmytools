import {
  measureAudioMetrics,
  processPcmAudio,
  type AudioMetrics,
  type PcmAudioData,
} from '@allmytools/media-shared-engine';

export interface VoiceEnhanceOptions {
  /** 0..100 spectral noise suppression strength */
  denoiseStrength: number;
  /** High-pass rumble cutoff in Hz (0 to disable, typically 80-120 Hz) */
  highPassHz: number;
  /** Remove AC mains hum: 0 (off), 50 (EU/Asia), or 60 (US/Americas) */
  humNotchHz: 0 | 50 | 60;
  /** Voice presence clarity boost (0..6 dB around 3.2 kHz) */
  presenceBoostDb: number;
  /** Normalize output to broadcast loudness (null to keep level) */
  targetLufs: number | null;
}

export interface VoiceEnhanceResult {
  pcm: PcmAudioData;
  beforeMetrics: AudioMetrics;
  afterMetrics: AudioMetrics;
  estimatedNoiseReductionDb: number;
}

/** Standard RBJ Biquad filter processor */
function applyBiquad(
  input: Float32Array,
  b0: number,
  b1: number,
  b2: number,
  a0: number,
  a1: number,
  a2: number
): Float32Array {
  const out = new Float32Array(input.length);
  const nb0 = b0 / a0;
  const nb1 = b1 / a0;
  const nb2 = b2 / a0;
  const na1 = a1 / a0;
  const na2 = a2 / a0;

  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x0 = input[i];
    const y0 = nb0 * x0 + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
    out[i] = y0;
    x2 = x1; x1 = x0;
    y2 = y1; y1 = y0;
  }
  return out;
}

function highPassFilter(ch: Float32Array, sr: number, freq: number, q = 0.707): Float32Array {
  const w0 = (2 * Math.PI * freq) / sr;
  const cosw = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * q);
  return applyBiquad(ch, (1 + cosw) / 2, -(1 + cosw), (1 + cosw) / 2, 1 + alpha, -2 * cosw, 1 - alpha);
}

function notchFilter(ch: Float32Array, sr: number, freq: number, q = 12): Float32Array {
  const w0 = (2 * Math.PI * freq) / sr;
  const cosw = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * q);
  return applyBiquad(ch, 1, -2 * cosw, 1, 1 + alpha, -2 * cosw, 1 - alpha);
}

function peakingEq(ch: Float32Array, sr: number, freq: number, gainDb: number, q = 1.1): Float32Array {
  if (Math.abs(gainDb) < 0.05) return ch;
  const A = Math.pow(10, gainDb / 40);
  const w0 = (2 * Math.PI * freq) / sr;
  const cosw = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * q);
  return applyBiquad(
    ch,
    1 + alpha * A,
    -2 * cosw,
    1 - alpha * A,
    1 + alpha / A,
    -2 * cosw,
    1 - alpha / A
  );
}

/** In-place iterative Cooley-Tukey Radix-2 FFT (power-of-two N) */
function fftRadix2(re: Float32Array, im: Float32Array, inverse: boolean): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((inverse ? 2 : -2) * Math.PI) / len;
    const wlenRe = Math.cos(ang);
    const wlenIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      const half = len >> 1;
      for (let j = 0; j < half; j++) {
        const uRe = re[i + j];
        const uIm = im[i + j];
        const vRe = re[i + j + half] * wRe - im[i + j + half] * wIm;
        const vIm = re[i + j + half] * wIm + im[i + j + half] * wRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe;
        im[i + j + half] = uIm - vIm;
        const nextWRe = wRe * wlenRe - wIm * wlenIm;
        wIm = wRe * wlenIm + wIm * wlenRe;
        wRe = nextWRe;
      }
    }
  }
  if (inverse) {
    const inv = 1 / n;
    for (let i = 0; i < n; i++) {
      re[i] *= inv;
      im[i] *= inv;
    }
  }
}

/**
 * Overlap-Add STFT Wiener Spectral Denoiser.
 * Estimates stationary noise spectrum from the lowest-energy 15% frames, then applies smooth
 * Wiener attenuation with a musical-noise floor.
 */
function spectralDenoiseChannel(input: Float32Array, strength01: number): { out: Float32Array; reductionDb: number } {
  if (strength01 <= 0.01 || input.length < 1024) {
    return { out: input.slice(), reductionDb: 0 };
  }
  const N = 512;
  const hop = 256;
  const bins = (N >> 1) + 1;
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / N));

  const frameCount = Math.max(1, Math.floor((input.length - N) / hop) + 1);
  const frameEnergies = new Float32Array(frameCount);
  const mags: Float32Array[] = [];
  const re = new Float32Array(N);
  const im = new Float32Array(N);

  for (let f = 0; f < frameCount; f++) {
    const off = f * hop;
    let e = 0;
    for (let i = 0; i < N; i++) {
      const s = (input[off + i] || 0) * win[i];
      re[i] = s;
      im[i] = 0;
      e += s * s;
    }
    frameEnergies[f] = e;
    fftRadix2(re, im, false);
    const m = new Float32Array(bins);
    for (let k = 0; k < bins; k++) m[k] = Math.hypot(re[k], im[k]);
    mags.push(m);
  }

  // Pick quietest 15% of frames to estimate noise profile automatically
  const order = Array.from({ length: frameCount }, (_, i) => i).sort((a, b) => frameEnergies[a] - frameEnergies[b]);
  const noiseFrames = Math.max(1, Math.ceil(frameCount * 0.15));
  const noiseMag = new Float32Array(bins);
  for (let i = 0; i < noiseFrames; i++) {
    const m = mags[order[i]];
    for (let k = 0; k < bins; k++) noiseMag[k] += m[k] / noiseFrames;
  }

  // Overlap-add spectral Wiener filtering
  const out = new Float32Array(input.length);
  const norm = new Float32Array(input.length);
  const overSub = 1.0 + strength01 * 2.2;
  const minGain = Math.max(0.04, 1 - strength01 * 0.92);
  let noisePowerBefore = 0;
  let noisePowerAfter = 0;

  for (let f = 0; f < frameCount; f++) {
    const off = f * hop;
    for (let i = 0; i < N; i++) {
      re[i] = (input[off + i] || 0) * win[i];
      im[i] = 0;
    }
    fftRadix2(re, im, false);

    for (let k = 0; k < bins; k++) {
      const mag = Math.hypot(re[k], im[k]);
      const nEst = noiseMag[k] * overSub;
      const snr = mag > 1e-7 ? Math.max(0, (mag * mag - nEst * nEst) / (mag * mag)) : 0;
      const gain = Math.max(minGain, Math.min(1, Math.sqrt(snr)));

      if (f === order[0]) {
        noisePowerBefore += mag * mag;
        noisePowerAfter += (mag * gain) * (mag * gain);
      }

      re[k] *= gain;
      im[k] *= gain;
      if (k > 0 && k < bins - 1) {
        re[N - k] *= gain;
        im[N - k] *= gain;
      }
    }

    fftRadix2(re, im, true);
    for (let i = 0; i < N && off + i < out.length; i++) {
      out[off + i] += re[i] * win[i];
      norm[off + i] += win[i] * win[i];
    }
  }

  for (let i = 0; i < out.length; i++) {
    out[i] = norm[i] > 1e-5 ? out[i] / norm[i] : input[i];
  }

  const reductionDb =
    noisePowerBefore > 1e-9 && noisePowerAfter > 1e-9
      ? Math.max(0, Math.round(10 * Math.log10(noisePowerBefore / noisePowerAfter) * 10) / 10)
      : Math.round(strength01 * 12 * 10) / 10;

  return { out, reductionDb };
}

export function enhanceVoicePcm(input: PcmAudioData, opts: VoiceEnhanceOptions): VoiceEnhanceResult {
  const beforeMetrics = measureAudioMetrics(input);
  const strength01 = Math.max(0, Math.min(1, opts.denoiseStrength / 100));
  let totalReductionDb = 0;

  const processedChannels = input.channels.map((ch) => {
    let cur = ch.slice();
    if (opts.highPassHz >= 30) {
      cur = highPassFilter(cur, input.sampleRate, opts.highPassHz);
    }
    if (opts.humNotchHz === 50 || opts.humNotchHz === 60) {
      cur = notchFilter(cur, input.sampleRate, opts.humNotchHz, 10);
      cur = notchFilter(cur, input.sampleRate, opts.humNotchHz * 2, 12);
    }
    const { out, reductionDb } = spectralDenoiseChannel(cur, strength01);
    totalReductionDb += reductionDb;
    cur = out;
    if (opts.presenceBoostDb > 0) {
      cur = peakingEq(cur, input.sampleRate, 3200, opts.presenceBoostDb, 1.0);
    }
    return cur;
  });

  const normalized = processPcmAudio(
    { sampleRate: input.sampleRate, channels: processedChannels, durationSec: input.durationSec },
    { normalizeLufs: opts.targetLufs }
  );

  return {
    pcm: normalized,
    beforeMetrics,
    afterMetrics: measureAudioMetrics(normalized),
    estimatedNoiseReductionDb: Math.round((totalReductionDb / Math.max(1, input.channels.length)) * 10) / 10,
  };
}
