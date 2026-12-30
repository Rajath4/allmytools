import type { LocaleCode } from '@allmytools/core-shell';
import { I18N_STRINGS } from './dictionaries';
import { dropzoneCaptions } from './dropzone-captions';
import type { DropzoneCopy } from '../components/UniversalDropzoneIsland';

export function dropzoneBundle(locale: LocaleCode) {
  const t = I18N_STRINGS[locale] || I18N_STRINGS.en;
  const captions = dropzoneCaptions(locale);
  const copy: DropzoneCopy = {
    twoPdfsReady: t.twoPdfsReady,
    chooseAction: t.chooseAction,
    processedLocally: t.processedLocally,
    openFile: t.openFile,
    cancel: t.cancel,
    mergeIntoOne: t.mergeIntoOne,
    compareSideBySide: t.compareSideBySide,
    batchCompress: t.batchCompress,
    batchEncrypt: t.batchEncrypt,
    openingBackground: t.openingBackground,
    openingImageToPdf: t.openingImageToPdf,
    openingPdfToImage: t.openingPdfToImage,
    openingMerge: t.openingMerge,
    unableToRoute: t.unableToRoute,
  };
  return {
    t,
    copy,
    langPrefix: locale === 'en' ? '' : locale,
    labels: {
      maxFile: captions.maxFile,
      maxBatch: captions.maxBatch,
      offlineReady: captions.offlineReady,
      loadingSample: captions.loadingSample,
    },
  };
}
