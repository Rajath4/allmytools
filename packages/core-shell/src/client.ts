export * from './model-manifest';
export * from './runtime-checksums';
export * from './device-guards';

export interface ToolLiteMeta {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  icon: string;
  maxFileSizeMB: number;
  mobileMaxFileSizeMB: number;
  maxBatchCount: number;
  chainTargets: string[];
}

export const TOOL_LITE_LIST: ToolLiteMeta[] = [
  { id: 'bg-remover', slug: 'remove-background', name: 'AI Background Remover', shortName: 'Remove Background', icon: 'cutout', maxFileSizeMB: 50, mobileMaxFileSizeMB: 25, maxBatchCount: 20, chainTargets: ['jpg-to-pdf'] },
  { id: 'pdf-merge', slug: 'merge-pdf', name: 'Merge PDF', shortName: 'Merge PDF', icon: 'merge', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 50, chainTargets: ['compress-pdf', 'protect-pdf', 'watermark-pdf', 'split-pdf'] },
  { id: 'pdf-split', slug: 'split-pdf', name: 'Split PDF', shortName: 'Split PDF', icon: 'split', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['compress-pdf', 'merge-pdf', 'protect-pdf', 'pdf-to-jpg'] },
  { id: 'pdf-compress', slug: 'compress-pdf', name: 'Compress PDF', shortName: 'Compress PDF', icon: 'compress', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['protect-pdf', 'watermark-pdf', 'merge-pdf', 'split-pdf'] },
  { id: 'pdf-organize', slug: 'organize-pdf', name: 'Organize / Rotate / Delete', shortName: 'Organize PDF', icon: 'organize', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['compress-pdf', 'protect-pdf', 'watermark-pdf', 'split-pdf'] },
  { id: 'pdf-to-jpg', slug: 'pdf-to-jpg', name: 'PDF to JPG / PNG / WebP', shortName: 'PDF to Image', icon: 'pdf-to-img', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['remove-background', 'jpg-to-pdf'] },
  { id: 'jpg-to-pdf', slug: 'jpg-to-pdf', name: 'Image to PDF', shortName: 'Image to PDF', icon: 'img-to-pdf', maxFileSizeMB: 50, mobileMaxFileSizeMB: 25, maxBatchCount: 50, chainTargets: ['compress-pdf', 'protect-pdf', 'watermark-pdf', 'merge-pdf'] },
  { id: 'pdf-protect', slug: 'protect-pdf', name: 'Protect PDF (AES-256)', shortName: 'Protect PDF', icon: 'lock', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['unlock-pdf', 'compress-pdf'] },
  { id: 'pdf-unlock', slug: 'unlock-pdf', name: 'Unlock PDF', shortName: 'Unlock PDF', icon: 'unlock', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['merge-pdf', 'compress-pdf', 'split-pdf', 'organize-pdf'] },
  { id: 'pdf-watermark', slug: 'watermark-pdf', name: 'Watermark & Page Numbers', shortName: 'Watermark PDF', icon: 'watermark', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['protect-pdf', 'compress-pdf', 'merge-pdf'] },
];

export function getToolLiteById(id: string): ToolLiteMeta | undefined {
  return TOOL_LITE_LIST.find((t) => t.id === id);
}

export function getToolLiteBySlug(slug: string): ToolLiteMeta | undefined {
  return TOOL_LITE_LIST.find((t) => t.slug === slug);
}
