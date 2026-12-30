export interface DropzoneCaptions {
  maxFile: string;
  maxBatch: string;
  offlineReady: string;
  loadingSample: string;
  trySample: string;
  dropImages: string;
  dropFiles: string;
  processedLocally: string;
  selectImages: string;
  imageFormats: string;
  realLocalOutput: string;
  portrait: string;
  product: string;
  hairEdges: string;
  studioContour: string;
  localEngine: string;
  cutoutPreview: string;
  originalPreview: string;
  samplePortrait: string;
  sampleProduct: string;
  samplePet: string;
  trySamplePortrait: string;
  trySampleProduct: string;
  trySamplePet: string;
  original: string;
  cutout: string;
  preview: string;
  bgLabel: string;
  checkerboard: string;
  pureWhite: string;
  carbonDark: string;
  studioGray: string;
  birefnetReady: string;
  ormbgReady: string;
}

/**
 * Slim English fallback captions imported by client-side ToolStudioRouter (~1.2 KB)
 * so the browser never downloads translations for 55 unused locales.
 */
export const EN_DROPZONE_CAPTIONS: DropzoneCaptions = {
  maxFile: 'Max {n} MB/file',
  maxBatch: 'Up to {n} files',
  offlineReady: 'Offline-ready',
  loadingSample: 'Loading sample…',
  trySample: 'Try a sample:',
  dropImages: 'Drop images here, or paste (Ctrl+V)',
  dropFiles: 'Drop files here, or paste (Ctrl+V)',
  processedLocally: 'Processed locally in your browser. Zero uploads.',
  selectImages: 'Select Images',
  imageFormats: 'JPG, PNG, WebP, AVIF, BMP · Full native resolution with hair & edge matting',
  realLocalOutput: 'Real Local Output',
  portrait: 'Portrait',
  product: 'Product',
  hairEdges: 'Hair strands & edge decontamination',
  studioContour: 'Studio contour isolation',
  localEngine: 'Local Engine',
  cutoutPreview: 'Cutout preview',
  originalPreview: 'Original preview',
  samplePortrait: 'Portrait',
  sampleProduct: 'Product',
  samplePet: 'Pet',
  trySamplePortrait: 'Try Sample Portrait',
  trySampleProduct: 'Try Sample Product',
  trySamplePet: 'Try Sample Pet',
  original: 'Original',
  cutout: 'Cutout',
  preview: 'Preview',
  bgLabel: 'Bg',
  checkerboard: 'Transparent checkerboard',
  pureWhite: 'Pure white (#FFFFFF)',
  carbonDark: 'Carbon dark (#141413)',
  studioGray: 'Studio gray (#E8E8E3)',
  birefnetReady: 'BiRefNet Ready',
  ormbgReady: 'ORMBG Ready',
};
