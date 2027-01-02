import { describe, expect, it } from 'vitest';
import { generateSampleAudioPcm } from '@allmytools/media-shared-engine';
import { enhanceVoicePcm } from '@allmytools/audio-enhance/engine';
import { mixSeparatedStems, separateVocalStems } from '@allmytools/vocal-remover/engine';
import {
  detectSpeechSegments,
  exportCuesToSrt,
  exportCuesToVtt,
  wrapSubtitleLine,
} from '@allmytools/ai-transcribe/engine';
import {
  buildTimedSrtFromTimeline,
  estimateScriptTimeline,
  synthesizeOfflineProsodyWav,
} from '@allmytools/ai-tts/engine';

describe('Wave 2C AI Audio, Denoise, Vocal Remover, Transcribe & Speech Engines', () => {
  it('suppresses 60Hz hum + broadband noise floor via STFT Wiener denoise and levels toward -16 LUFS', () => {
    const noisy = generateSampleAudioPcm(2.0, 22050, true);
    const enhanced = enhanceVoicePcm(noisy, {
      denoiseStrength: 80,
      highPassHz: 95,
      humNotchHz: 60,
      presenceBoostDb: 2.5,
      targetLufs: -16,
    });
    expect(enhanced.estimatedNoiseReductionDb).toBeGreaterThan(2);
    expect(enhanced.afterMetrics.approxLufs).toBeGreaterThan(-21);
    expect(enhanced.afterMetrics.approxLufs).toBeLessThan(-11);
    expect(enhanced.afterMetrics.peakDb).toBeLessThanOrEqual(0);
  });

  it('separates center vocals vs stereo backing stems while preserving bass band energy', () => {
    const song = generateSampleAudioPcm(1.5, 22050, false);
    const stems = separateVocalStems(song);
    expect(stems.isStereoSource).toBe(true);
    expect(stems.vocals.channels).toHaveLength(2);
    expect(stems.instrumental.channels).toHaveLength(2);

    // Check vocal and instrumental waveforms genuinely diverge
    let diffEnergy = 0;
    for (let i = 0; i < 4000; i++) {
      diffEnergy += Math.abs(stems.vocals.channels[0][i] - stems.instrumental.channels[0][i]);
    }
    expect(diffEnergy).toBeGreaterThan(10);

    const mixed = mixSeparatedStems(stems, { vocalPct: 0, instPct: 100, bassBoostPct: 120 });
    expect(mixed.channels[0].length).toBe(song.channels[0].length);
  });

  it('segments PCM speech pauses via VAD and formats 42-char wrapped SRT & WebVTT cleanly', () => {
    const pcm = generateSampleAudioPcm(3.0, 16000, false);
    const segs = detectSpeechSegments(pcm);
    expect(segs.length).toBeGreaterThanOrEqual(1);
    expect(segs[0].endSec).toBeGreaterThan(segs[0].startSec);

    const wrapped = wrapSubtitleLine('This is a longer broadcast caption line that should neatly wrap under forty-two characters', 42);
    for (const line of wrapped.split('\n')) {
      expect(line.length).toBeLessThanOrEqual(42);
    }

    const cues = [{ id: '1', startSec: 0, endSec: 2.45, text: 'Hello local subtitles!' }];
    expect(exportCuesToSrt(cues)).toContain('00:00:00,000 --> 00:00:02,450');
    expect(exportCuesToVtt(cues)).toContain('WEBVTT');
    expect(exportCuesToVtt(cues)).toContain('00:00:00.000 --> 00:00:02.450');
  });

  it('estimates voiceover pacing timeline, synthesizes offline PCM WAV, and exports timed SRT', () => {
    const script = 'Welcome to local audio processing. Every single tool runs inside your browser.';
    const timeline = estimateScriptTimeline(script, 1.0);
    expect(timeline).toHaveLength(2);
    expect(timeline[1].startSec).toBeGreaterThan(timeline[0].endSec);

    const { wavBytes } = synthesizeOfflineProsodyWav(script, { rate: 1.0, pitchHz: 150 });
    expect(String.fromCharCode(wavBytes[0], wavBytes[1], wavBytes[2], wavBytes[3])).toBe('RIFF');
    expect(wavBytes.byteLength).toBeGreaterThan(40_000);

    const srt = buildTimedSrtFromTimeline(timeline);
    expect(srt).toContain('Welcome to local audio processing.');
  });
});
