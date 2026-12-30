import { describe, expect, it } from 'vitest';
import { SUPPORTED_LOCALES } from '@allmytools/core-shell';
import { DROPZONE_CAPTIONS } from '../../apps/web/src/i18n/dropzone-captions';

describe('Localized dropzone captions', () => {
  it('covers every supported locale with complete caption keys', () => {
    expect(Object.keys(DROPZONE_CAPTIONS).sort()).toEqual([...SUPPORTED_LOCALES].sort());
    const keys = Object.keys(DROPZONE_CAPTIONS.en);
    for (const locale of SUPPORTED_LOCALES) {
      const captions = DROPZONE_CAPTIONS[locale];
      expect(Object.keys(captions).sort()).toEqual([...keys].sort());
      for (const key of keys) {
        expect(captions[key as keyof typeof captions].trim().length).toBeGreaterThan(0);
      }
      expect(captions.maxFile).toContain('{n}');
      expect(captions.maxBatch).toContain('{n}');
    }
  });

  it('keeps non-English captions distinct from English for primary markets', () => {
    for (const locale of ['zh', 'es', 'ar', 'ja', 'hi', 'he'] as const) {
      expect(DROPZONE_CAPTIONS[locale].offlineReady).not.toBe(DROPZONE_CAPTIONS.en.offlineReady);
      expect(DROPZONE_CAPTIONS[locale].dropImages).not.toBe(DROPZONE_CAPTIONS.en.dropImages);
    }
  });
});
