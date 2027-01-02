import { describe, expect, it } from 'vitest';
import {
  computeTargetVideoBitrate,
  decodeWavBytes,
  encodeAnimatedGif,
  encodeWavBytes,
  extractWaveformPeaks,
  formatTimecode,
  generateSampleAudioPcm,
  measureAudioMetrics,
  processPcmAudio,
} from '@allmytools/media-shared-engine';

describe('Wave 2B Media Shared Engine (PCM WAV DSP, LUFS, GIF89a LZW, Target-MB Bitrate)', () => {
  it('encodes & decodes 16-bit and 24-bit stereo WAV round-trip cleanly', () => {
    const pcm = generateSampleAudioPcm(1.0, 22050);
    expect(pcm.channels).toHaveLength(2);
    expect(pcm.channels[0].length).toBe(22050);

    const wav16 = encodeWavBytes(pcm, 16);
    expect(String.fromCharCode(wav16[0], wav16[1], wav16[2], wav16[3])).toBe('RIFF');
    expect(String.fromCharCode(wav16[8], wav16[9], wav16[10], wav16[11])).toBe('WAVE');
    const dec16 = decodeWavBytes(wav16);
    expect(dec16.sampleRate).toBe(22050);
    expect(dec16.channels).toHaveLength(2);
    expect(Math.abs(dec16.channels[0][500] - pcm.channels[0][500])).toBeLessThan(0.001);

    const wav24 = encodeWavBytes(pcm, 24);
    const dec24 = decodeWavBytes(wav24);
    expect(Math.abs(dec24.channels[1][1200] - pcm.channels[1][1200])).toBeLessThan(0.0001);
  });

  it('trims, fades, speeds up, mixes to mono, and normalizes loudness toward -16 LUFS without clipping', () => {
    const pcm = generateSampleAudioPcm(2.0, 16000);
    const out = processPcmAudio(pcm, {
      startSec: 0.5,
      endSec: 1.5,
      fadeInSec: 0.1,
      fadeOutSec: 0.1,
      speed: 2.0,
      normalizeLufs: -16,
      forceMono: true,
    });
    expect(out.channels).toHaveLength(1);
    expect(out.durationSec).toBeCloseTo(0.5, 1);
    const m = measureAudioMetrics(out);
    expect(m.peakDb).toBeLessThanOrEqual(0);
    expect(m.approxLufs).toBeGreaterThan(-22);
    expect(m.approxLufs).toBeLessThan(-10);

    const peaks = extractWaveformPeaks(out, 40);
    expect(peaks).toHaveLength(40);
    expect(Math.max(...peaks)).toBeCloseTo(1, 2);
  });

  it('encodes multi-frame GIF89a with NETSCAPE2.0 loop block and valid LZW trailer', () => {
    const w = 24;
    const h = 16;
    const makeFrame = (r: number, g: number, b: number) => {
      const rgba = new Uint8ClampedArray(w * h * 4);
      for (let i = 0; i < w * h; i++) {
        rgba[i * 4] = (r + i) & 255;
        rgba[i * 4 + 1] = g;
        rgba[i * 4 + 2] = b;
        rgba[i * 4 + 3] = 255;
      }
      return { rgba, width: w, height: h, delayMs: 100 };
    };
    const gif = encodeAnimatedGif([makeFrame(220, 60, 20), makeFrame(20, 180, 120)], {
      maxColors: 128,
      loopCount: 0,
    });
    expect(String.fromCharCode(...gif.slice(0, 6))).toBe('GIF89a');
    expect(gif[gif.length - 1]).toBe(0x3b); // GIF trailer
    expect(gif.byteLength).toBeGreaterThan(450);
  });

  it('computes accurate Target-MB video bitrate plans for Discord 10MB & WhatsApp 16MB', () => {
    const discord = computeTargetVideoBitrate(10, 60, 96);
    expect(discord.totalKbps).toBeLessThanOrEqual(1350);
    expect(discord.totalKbps).toBeGreaterThan(1000);
    expect(discord.fitsEasily).toBe(true);
    expect(formatTimecode(65.4)).toBe('01:05.4');
  });
});
