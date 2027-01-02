/**
 * Pure TypeScript Audio DSP & PCM WAV codec (16-bit & 24-bit).
 * Zero external dependencies — 100% MIT, runs in both Node (Vitest) and Browser.
 */

export interface PcmAudioData {
  sampleRate: number;
  channels: Float32Array[];
  durationSec: number;
}

export interface AudioMetrics {
  durationSec: number;
  sampleRate: number;
  numChannels: number;
  peakDb: number;
  rmsDb: number;
  approxLufs: number;
}

export interface AudioProcessOptions {
  startSec?: number;
  endSec?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  gainDb?: number;
  normalizeLufs?: number | null;
  speed?: number;
  forceMono?: boolean;
}

export function measureAudioMetrics(data: PcmAudioData): AudioMetrics {
  let peak = 0;
  let sumSq = 0;
  let count = 0;
  for (const ch of data.channels) {
    for (let i = 0; i < ch.length; i++) {
      const a = Math.abs(ch[i]);
      if (a > peak) peak = a;
      sumSq += ch[i] * ch[i];
      count++;
    }
  }
  const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
  const peakDb = peak > 1e-6 ? 20 * Math.log10(peak) : -96;
  const rmsDb = rms > 1e-6 ? 20 * Math.log10(rms) : -96;
  // ITU-R BS.1770 approximate integrated loudness offset (-0.691 dB for un-weighted broadband)
  const approxLufs = Math.max(-70, Math.round((rmsDb - 0.691) * 10) / 10);
  return {
    durationSec: data.durationSec,
    sampleRate: data.sampleRate,
    numChannels: data.channels.length,
    peakDb: Math.round(peakDb * 10) / 10,
    rmsDb: Math.round(rmsDb * 10) / 10,
    approxLufs,
  };
}

export function extractWaveformPeaks(data: PcmAudioData, barCount = 120): number[] {
  const ch0 = data.channels[0];
  if (!ch0 || ch0.length === 0) return new Array(barCount).fill(0);
  const step = Math.max(1, Math.floor(ch0.length / barCount));
  const peaks: number[] = [];
  let maxPeak = 0.001;
  for (let b = 0; b < barCount; b++) {
    const start = b * step;
    const end = Math.min(ch0.length, start + step);
    let p = 0;
    for (let i = start; i < end; i++) {
      const v = Math.abs(ch0[i]);
      if (v > p) p = v;
    }
    peaks.push(p);
    if (p > maxPeak) maxPeak = p;
  }
  return peaks.map((p) => Math.min(1, p / maxPeak));
}

export function processPcmAudio(input: PcmAudioData, opts: AudioProcessOptions = {}): PcmAudioData {
  const sr = input.sampleRate;
  const totalLen = input.channels[0]?.length || 0;
  const startSample = Math.max(0, Math.min(totalLen, Math.floor((opts.startSec ?? 0) * sr)));
  const endSample = Math.max(
    startSample + 1,
    Math.min(totalLen, opts.endSec !== undefined ? Math.floor(opts.endSec * sr) : totalLen)
  );

  // Mixdown to mono if requested, otherwise preserve channel count
  let working: Float32Array[];
  if (opts.forceMono && input.channels.length > 1) {
    const len = endSample - startSample;
    const mono = new Float32Array(len);
    const inv = 1 / input.channels.length;
    for (let i = 0; i < len; i++) {
      let s = 0;
      for (const ch of input.channels) s += ch[startSample + i];
      mono[i] = s * inv;
    }
    working = [mono];
  } else {
    working = input.channels.map((ch) => ch.slice(startSample, endSample));
  }

  // Speed resampling (linear interpolation)
  const speed = opts.speed && opts.speed > 0.2 && opts.speed <= 4 ? opts.speed : 1;
  if (Math.abs(speed - 1) > 0.005) {
    working = working.map((ch) => {
      const outLen = Math.max(1, Math.floor(ch.length / speed));
      const out = new Float32Array(outLen);
      for (let i = 0; i < outLen; i++) {
        const srcPos = i * speed;
        const idx = Math.floor(srcPos);
        const frac = srcPos - idx;
        const a = ch[Math.min(ch.length - 1, idx)];
        const b = ch[Math.min(ch.length - 1, idx + 1)];
        out[i] = a + (b - a) * frac;
      }
      return out;
    });
  }

  // Gain / LUFS loudness normalization
  let gainLinear = Math.pow(10, (opts.gainDb ?? 0) / 20);
  if (opts.normalizeLufs !== null && opts.normalizeLufs !== undefined) {
    const metrics = measureAudioMetrics({
      sampleRate: sr,
      channels: working,
      durationSec: working[0].length / sr,
    });
    if (metrics.rmsDb > -65) {
      const deltaDb = opts.normalizeLufs - metrics.approxLufs;
      gainLinear *= Math.pow(10, Math.max(-24, Math.min(24, deltaDb)) / 20);
    }
  }

  const fadeInSamples = Math.max(0, Math.floor((opts.fadeInSec ?? 0) * sr));
  const fadeOutSamples = Math.max(0, Math.floor((opts.fadeOutSec ?? 0) * sr));

  // Apply gain, soft-clip limiter (-0.3 dBFS ceiling), and cosine fades
  for (const ch of working) {
    const n = ch.length;
    for (let i = 0; i < n; i++) {
      let s = ch[i] * gainLinear;
      if (fadeInSamples > 0 && i < fadeInSamples) {
        s *= 0.5 * (1 - Math.cos((Math.PI * i) / fadeInSamples));
      }
      if (fadeOutSamples > 0 && i >= n - fadeOutSamples) {
        const rem = n - 1 - i;
        s *= 0.5 * (1 - Math.cos((Math.PI * rem) / fadeOutSamples));
      }
      // Transparent soft-limiter preventing digital clipping
      if (s > 0.96) s = 0.96 + 0.03 * Math.tanh((s - 0.96) * 8);
      else if (s < -0.96) s = -0.96 + 0.03 * Math.tanh((s + 0.96) * 8);
      ch[i] = Math.max(-1, Math.min(1, s));
    }
  }

  return {
    sampleRate: sr,
    channels: working,
    durationSec: (working[0]?.length || 0) / sr,
  };
}

export function encodeWavBytes(data: PcmAudioData, bitDepth: 16 | 24 = 16): Uint8Array {
  const numChannels = Math.max(1, data.channels.length);
  const numSamples = data.channels[0]?.length || 0;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = data.sampleRate * blockAlign;
  const dataSize = numSamples * blockAlign;

  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, data.sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, data.channels[c][i] || 0));
      if (bitDepth === 16) {
        view.setInt16(offset, sample < 0 ? Math.round(sample * 32768) : Math.round(sample * 32767), true);
        offset += 2;
      } else {
        const v = sample < 0 ? Math.round(sample * 8388608) : Math.round(sample * 8388607);
        view.setUint8(offset, v & 0xff);
        view.setUint8(offset + 1, (v >> 8) & 0xff);
        view.setUint8(offset + 2, (v >> 16) & 0xff);
        offset += 3;
      }
    }
  }
  return new Uint8Array(buf);
}

export function decodeWavBytes(bytes: Uint8Array): PcmAudioData {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 44) throw new Error('Invalid WAV header.');
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const wave = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff !== 'RIFF' || wave !== 'WAVE') throw new Error('Not a valid RIFF WAVE file.');

  let numChannels = 1;
  let sampleRate = 44100;
  let bitDepth = 16;
  let dataStart = 44;
  let dataLength = bytes.byteLength - 44;

  let pos = 12;
  while (pos + 8 <= bytes.byteLength) {
    const id = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
    const size = view.getUint32(pos + 4, true);
    if (id === 'fmt ') {
      numChannels = view.getUint16(pos + 10, true);
      sampleRate = view.getUint32(pos + 12, true);
      bitDepth = view.getUint16(pos + 22, true);
    } else if (id === 'data') {
      dataStart = pos + 8;
      dataLength = Math.min(size, bytes.byteLength - dataStart);
      break;
    }
    pos += 8 + size + (size % 2);
  }

  const bytesPerSample = Math.max(1, Math.floor(bitDepth / 8));
  const numSamples = Math.floor(dataLength / (numChannels * bytesPerSample));
  const channels = Array.from({ length: numChannels }, () => new Float32Array(numSamples));

  let off = dataStart;
  for (let i = 0; i < numSamples; i++) {
    for (let c = 0; c < numChannels; c++) {
      if (bitDepth === 16) {
        channels[c][i] = view.getInt16(off, true) / 32768;
        off += 2;
      } else if (bitDepth === 24) {
        let v = bytes[off] | (bytes[off + 1] << 8) | (bytes[off + 2] << 16);
        if (v & 0x800000) v |= ~0xffffff;
        channels[c][i] = v / 8388608;
        off += 3;
      } else {
        channels[c][i] = (bytes[off] - 128) / 128;
        off += 1;
      }
    }
  }

  return { sampleRate, channels, durationSec: numSamples / sampleRate };
}

/** Synthesizes a clean stereo musical studio sample (chord arpeggio + warm bass + soft noise floor) for instant offline demos. */
export function generateSampleAudioPcm(durationSec = 4, sampleRate = 44100, addNoiseFloor = false): PcmAudioData {
  const n = Math.floor(durationSec * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const notes = [261.63, 329.63, 392.0, 523.25]; // C4 major arpeggio

  // Deterministic PRNG for optional noise floor (testing denoise/enhance studios)
  let seed = 0x1337beef;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.floor(t * 2) % notes.length;
    const localT = (t * 2) % 1;
    const env = Math.min(1, localT * 18) * Math.exp(-localT * 3.2);
    const freq = notes[noteIdx];

    // Center voice/melody + stereo pad separation (also demonstrates vocal/center isolation)
    const centerMelody = Math.sin(2 * Math.PI * freq * t) * 0.38 * env;
    const stereoPadL = Math.sin(2 * Math.PI * (freq * 0.5) * t) * 0.18 + Math.sin(2 * Math.PI * (freq * 1.5) * t + 0.7) * 0.1;
    const stereoPadR = Math.sin(2 * Math.PI * (freq * 0.5) * t + 1.4) * 0.18 - Math.sin(2 * Math.PI * (freq * 1.5) * t) * 0.1;
    const noise = addNoiseFloor ? rand() * 0.055 + Math.sin(2 * Math.PI * 60 * t) * 0.04 : 0;

    left[i] = Math.max(-0.95, Math.min(0.95, centerMelody + stereoPadL + noise));
    right[i] = Math.max(-0.95, Math.min(0.95, centerMelody + stereoPadR + noise));
  }

  return { sampleRate, channels: [left, right], durationSec };
}

export function generateSampleWavFile(name = 'sample-studio-clip.wav', durationSec = 4, addNoiseFloor = false): File {
  const pcm = generateSampleAudioPcm(durationSec, 44100, addNoiseFloor);
  const bytes = encodeWavBytes(pcm, 16);
  return new File([bytes as BlobPart], name, { type: 'audio/wav' });
}

export async function decodeBrowserAudioFile(file: File): Promise<PcmAudioData> {
  const ab = await file.arrayBuffer();
  const u8 = new Uint8Array(ab);
  // Fast zero-AudioContext path for PCM WAV files
  if (u8.byteLength >= 44 && u8[0] === 0x52 && u8[1] === 0x49 && u8[8] === 0x57 && u8[9] === 0x41) {
    try {
      return decodeWavBytes(u8);
    } catch {
      // fall through to Web Audio decoder
    }
  }
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(ab.slice(0));
    const channels: Float32Array[] = [];
    for (let c = 0; c < decoded.numberOfChannels; c++) {
      channels.push(new Float32Array(decoded.getChannelData(c)));
    }
    return {
      sampleRate: decoded.sampleRate,
      channels,
      durationSec: decoded.duration,
    };
  } finally {
    await ctx.close();
  }
}
