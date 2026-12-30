export * from './model-manifest';
export * from './runtime-checksums';
export * from './device-guards';
import type { CommandPaletteItem } from './manifest';

export interface ToolLiteMeta {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  category: 'image' | 'pdf';
  acceptsExt: string[];
  icon: string;
  maxFileSizeMB: number;
  mobileMaxFileSizeMB: number;
  maxBatchCount: number;
  chainTargets: string[];
}

export const TOOL_LITE_LIST: ToolLiteMeta[] = [
  { id: 'bg-remover', slug: 'remove-background', name: 'AI Background Remover', shortName: 'Remove Background', tagline: 'Native-resolution cutouts with WebGPU BiRefNet', category: 'image', acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp'], icon: 'cutout', maxFileSizeMB: 50, mobileMaxFileSizeMB: 25, maxBatchCount: 50, chainTargets: ['jpg-to-pdf'] },
  { id: 'pdf-merge', slug: 'merge-pdf', name: 'Merge PDF', shortName: 'Merge PDF', tagline: 'Visual cross-file page reorder & bookmark remap', category: 'pdf', acceptsExt: ['.pdf', '.jpg', '.png', '.webp'], icon: 'merge', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 50, chainTargets: ['compress-pdf', 'protect-pdf', 'watermark-pdf', 'split-pdf'] },
  { id: 'pdf-split', slug: 'split-pdf', name: 'Split PDF', shortName: 'Split PDF', tagline: 'Custom ranges, every N pages, max MB & scissors', category: 'pdf', acceptsExt: ['.pdf'], icon: 'split', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['compress-pdf', 'merge-pdf', 'protect-pdf', 'pdf-to-jpg'] },
  { id: 'pdf-compress', slug: 'compress-pdf', name: 'Compress PDF', shortName: 'Compress PDF', tagline: 'QPDF lossless, Balanced 150 DPI & exact Target-KB', category: 'pdf', acceptsExt: ['.pdf'], icon: 'compress', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['protect-pdf', 'watermark-pdf', 'merge-pdf', 'split-pdf'] },
  { id: 'pdf-organize', slug: 'organize-pdf', name: 'Organize / Rotate / Delete', shortName: 'Organize PDF', tagline: 'Reorder, rotate 90°/180°/270° & delete pages', category: 'pdf', acceptsExt: ['.pdf'], icon: 'organize', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['compress-pdf', 'protect-pdf', 'watermark-pdf', 'split-pdf'] },
  { id: 'pdf-to-jpg', slug: 'pdf-to-jpg', name: 'PDF to JPG / PNG / WebP', shortName: 'PDF to Image', tagline: 'Vector pages rendered at exact 72 / 150 / 300 DPI', category: 'pdf', acceptsExt: ['.pdf'], icon: 'pdf-to-img', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['remove-background', 'jpg-to-pdf'] },
  { id: 'jpg-to-pdf', slug: 'jpg-to-pdf', name: 'Image to PDF', shortName: 'Image to PDF', tagline: 'Up to 50 photos with auto-EXIF & A4 sizing', category: 'pdf', acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp'], icon: 'img-to-pdf', maxFileSizeMB: 50, mobileMaxFileSizeMB: 25, maxBatchCount: 50, chainTargets: ['compress-pdf', 'protect-pdf', 'watermark-pdf', 'merge-pdf'] },
  { id: 'pdf-protect', slug: 'protect-pdf', name: 'Protect PDF (AES-256)', shortName: 'Protect PDF', tagline: 'PDF 2.0 AES-256 R=6 encryption & XMP scrub', category: 'pdf', acceptsExt: ['.pdf'], icon: 'lock', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['unlock-pdf', 'compress-pdf'] },
  { id: 'pdf-unlock', slug: 'unlock-pdf', name: 'Unlock PDF', shortName: 'Unlock PDF', tagline: 'Decrypt protected PDFs locally in browser RAM', category: 'pdf', acceptsExt: ['.pdf'], icon: 'unlock', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['merge-pdf', 'compress-pdf', 'split-pdf', 'organize-pdf'] },
  { id: 'pdf-watermark', slug: 'watermark-pdf', name: 'Watermark & Page Numbers', shortName: 'Watermark PDF', tagline: 'Unicode text/logo watermarks & Page X of Y', category: 'pdf', acceptsExt: ['.pdf'], icon: 'watermark', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['protect-pdf', 'compress-pdf', 'merge-pdf'] },
  { id: 'pdf-sign', slug: 'sign-pdf', name: 'Sign PDF (e-Sign)', shortName: 'Sign PDF', tagline: 'Draw, type, or scan signatures & date stamps', category: 'pdf', acceptsExt: ['.pdf'], icon: 'sign', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['protect-pdf', 'compress-pdf', 'repair-pdf'] },
  { id: 'pdf-edit', slug: 'edit-pdf', name: 'Edit & Annotate PDF', shortName: 'Edit PDF', tagline: 'Text, whiteout, highlight, draw, shapes & forms', category: 'pdf', acceptsExt: ['.pdf'], icon: 'edit', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['sign-pdf', 'compress-pdf', 'protect-pdf', 'repair-pdf'] },
  { id: 'pdf-crop', slug: 'crop-pdf', name: 'Crop PDF & Trim Margins', shortName: 'Crop PDF', tagline: 'Visual crop box & auto-trim whitespace', category: 'pdf', acceptsExt: ['.pdf'], icon: 'crop', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['compress-pdf', 'merge-pdf', 'pdf-to-jpg'] },
  { id: 'pdf-redact', slug: 'redact-pdf', name: 'Redact PDF (Permanent)', shortName: 'Redact PDF', tagline: 'Local PII detector & irreversible pixel-burn', category: 'pdf', acceptsExt: ['.pdf'], icon: 'redact', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['protect-pdf', 'compress-pdf', 'repair-pdf'] },
  { id: 'pdf-to-markdown', slug: 'pdf-to-markdown', name: 'PDF to Markdown & Text', shortName: 'PDF to Markdown', tagline: 'Markdown, Plain Text, HTML, JSON & CSV tables', category: 'pdf', acceptsExt: ['.pdf'], icon: 'markdown', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: [] },
  { id: 'pdf-compare', slug: 'compare-pdf', name: 'Compare PDF (Visual Diff)', shortName: 'Compare PDF', tagline: 'Pixel overlay diff, side-by-side & LCS text diff', category: 'pdf', acceptsExt: ['.pdf'], icon: 'compare', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 2, chainTargets: [] },
  { id: 'pdf-repair', slug: 'repair-pdf', name: 'Repair, Flatten & Inspect PDF', shortName: 'Repair & Flatten', tagline: 'QPDF XRef repair, form flatten & XMP metadata', category: 'pdf', acceptsExt: ['.pdf'], icon: 'repair', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['compress-pdf', 'protect-pdf', 'merge-pdf'] },
  { id: 'scan-to-pdf', slug: 'scan-to-pdf', name: 'Scan to PDF', shortName: 'Scan to PDF', tagline: 'Camera capture, auto-crop, and multi-page PDF', category: 'pdf', acceptsExt: ['.jpg', '.jpeg', '.png', '.webp'], icon: 'scan', maxFileSizeMB: 50, mobileMaxFileSizeMB: 25, maxBatchCount: 50, chainTargets: ['ocr-pdf', 'compress-pdf', 'jpg-to-pdf'] },
  { id: 'pdf-forms', slug: 'pdf-forms', name: 'PDF Forms', shortName: 'PDF Forms', tagline: 'Fill AcroForms on the page or create fields', category: 'pdf', acceptsExt: ['.pdf'], icon: 'forms', maxFileSizeMB: 250, mobileMaxFileSizeMB: 80, maxBatchCount: 1, chainTargets: ['sign-pdf', 'edit-pdf', 'protect-pdf'] },
  { id: 'ocr-pdf', slug: 'ocr-pdf', name: 'OCR PDF', shortName: 'OCR PDF', tagline: 'Searchable PDFs with word-positioned OCR', category: 'pdf', acceptsExt: ['.pdf'], icon: 'ocr', maxFileSizeMB: 120, mobileMaxFileSizeMB: 40, maxBatchCount: 1, chainTargets: ['pdf-to-markdown', 'compress-pdf', 'pdf-forms'] },
];

export interface PresetLiteMeta {
  slug: string;
  parentToolId: string;
  label: string;
  shortLabel: string;
  badge: string;
}

export const PRESET_LITE_LIST: PresetLiteMeta[] = [
  { slug: 'compress-pdf-to-50kb', parentToolId: 'pdf-compress', label: 'Compress PDF to 50KB', shortLabel: 'To 50KB', badge: 'TARGET: <= 50 KB' },
  { slug: 'compress-pdf-to-100kb', parentToolId: 'pdf-compress', label: 'Compress PDF to 100KB', shortLabel: 'To 100KB', badge: 'TARGET: <= 100 KB' },
  { slug: 'compress-pdf-to-200kb', parentToolId: 'pdf-compress', label: 'Compress PDF to 200KB', shortLabel: 'To 200KB', badge: 'TARGET: <= 200 KB' },
  { slug: 'compress-pdf-to-500kb', parentToolId: 'pdf-compress', label: 'Compress PDF to 500KB', shortLabel: 'To 500KB', badge: 'TARGET: <= 500 KB' },
  { slug: 'compress-pdf-to-1mb', parentToolId: 'pdf-compress', label: 'Compress PDF to 1MB', shortLabel: 'To 1MB', badge: 'TARGET: <= 1 MB' },
  { slug: 'remove-background-hd-free', parentToolId: 'bg-remover', label: 'Native Resolution Cutout', shortLabel: 'Native HD', badge: 'FULL NATIVE HD · LOCAL EXPORT' },
  { slug: 'remove-background-white', parentToolId: 'bg-remover', label: 'White Background Maker', shortLabel: 'White BG', badge: 'BG: PURE #FFFFFF' },
  { slug: 'remove-background-passport', parentToolId: 'bg-remover', label: 'Passport Photo Background', shortLabel: 'Passport', badge: 'PRESET: PASSPORT 2x2 / 35x45mm' },
  { slug: 'remove-background-amazon', parentToolId: 'bg-remover', label: 'Amazon Product Photo', shortLabel: 'Amazon 2000px', badge: 'AMAZON 2000×2000 · 85% FILL' },
  { slug: 'remove-background-linkedin', parentToolId: 'bg-remover', label: 'LinkedIn Headshot Studio', shortLabel: 'LinkedIn', badge: 'LINKEDIN 800×800 STUDIO' },
  { slug: 'transparent-background-maker', parentToolId: 'bg-remover', label: 'Transparent Background Maker', shortLabel: 'Transparent PNG', badge: 'AUTO-TRIM · TRANSPARENT PNG' },
  { slug: 'blur-photo-background', parentToolId: 'bg-remover', label: 'Blur Photo Background (Bokeh)', shortLabel: 'Blur BG', badge: 'MODE: OPTICAL BOKEH BLUR' },
  { slug: 'change-photo-background', parentToolId: 'bg-remover', label: 'Change Photo Background', shortLabel: 'Change BG', badge: 'STUDIO BACKGROUND REPLACER' },
  { slug: 'add-outline-to-image', parentToolId: 'bg-remover', label: 'Add White Outline & Sticker Border', shortLabel: 'Sticker Outline', badge: 'OUTLINE · STICKER BORDER' },
  { slug: 'remove-background-shopify', parentToolId: 'bg-remover', label: 'Shopify Product Photo Studio', shortLabel: 'Shopify WebP', badge: 'SHOPIFY 2000×2000 · WEBP + SHADOW' },
  { slug: 'remove-background-youtube-thumbnail', parentToolId: 'bg-remover', label: 'YouTube Thumbnail Cutout Maker', shortLabel: 'YouTube 16:9', badge: 'YOUTUBE 1280×720 · OUTLINE' },
  { slug: 'remove-background-instagram', parentToolId: 'bg-remover', label: 'Instagram Photo Background Remover', shortLabel: 'Instagram 1:1', badge: 'INSTAGRAM 1080×1080 · 1:1' },
  { slug: 'remove-background-black', parentToolId: 'bg-remover', label: 'Black Background Maker', shortLabel: 'Black BG', badge: 'BG: LUXURY DARK STUDIO' },
  { slug: 'pdf-to-png', parentToolId: 'pdf-to-jpg', label: 'PDF to PNG', shortLabel: 'PDF to PNG', badge: 'FORMAT: PNG · 300 DPI' },
  { slug: 'pdf-to-webp', parentToolId: 'pdf-to-jpg', label: 'PDF to WebP', shortLabel: 'PDF to WebP', badge: 'FORMAT: WEBP · 150 DPI' },
  { slug: 'png-to-pdf', parentToolId: 'jpg-to-pdf', label: 'PNG to PDF', shortLabel: 'PNG to PDF', badge: 'PNG -> LOSSLESS PDF' },
  { slug: 'jpg-to-pdf-a4', parentToolId: 'jpg-to-pdf', label: 'JPG to PDF (A4 Print)', shortLabel: 'JPG to A4', badge: 'PAGE SIZE: A4 (210×297mm)' },
  { slug: 'rotate-pdf', parentToolId: 'pdf-organize', label: 'Rotate PDF Pages', shortLabel: 'Rotate PDF', badge: 'MODE: ROTATE PAGES' },
  { slug: 'delete-pdf-pages', parentToolId: 'pdf-organize', label: 'Delete PDF Pages', shortLabel: 'Delete Pages', badge: 'MODE: DELETE PAGES' },
  { slug: 'add-page-numbers', parentToolId: 'pdf-watermark', label: 'Add Page Numbers to PDF', shortLabel: 'Page Numbers', badge: 'PRESET: PAGE X OF Y' },
  { slug: 'merge-pdf-offline', parentToolId: 'pdf-merge', label: 'Merge PDF Offline', shortLabel: 'Merge Offline', badge: '100% OFFLINE · PWA READY' },
  { slug: 'extract-pdf-pages', parentToolId: 'pdf-split', label: 'Extract PDF Pages', shortLabel: 'Extract Pages', badge: 'MODE: EXTRACT SELECTED PAGES' },
  { slug: 'flatten-pdf', parentToolId: 'pdf-repair', label: 'Flatten PDF Forms & Pages', shortLabel: 'Flatten PDF', badge: 'MODE: FLATTEN PDF' },
  { slug: 'edit-pdf-metadata', parentToolId: 'pdf-repair', label: 'Edit & Scrub PDF Metadata', shortLabel: 'PDF Metadata', badge: 'MODE: METADATA & XMP' },
  { slug: 'pdf-to-text', parentToolId: 'pdf-to-markdown', label: 'PDF to Plain Text (.TXT)', shortLabel: 'PDF to TXT', badge: 'FORMAT: PLAIN TEXT (.TXT)' },
  { slug: 'compress-pdf-to-300kb', parentToolId: 'pdf-compress', label: 'Compress PDF to 300KB', shortLabel: 'To 300KB', badge: 'TARGET: <= 300 KB' },
  { slug: 'compress-pdf-to-2mb', parentToolId: 'pdf-compress', label: 'Compress PDF to 2MB', shortLabel: 'To 2MB', badge: 'TARGET: <= 2 MB' },
  { slug: 'split-pdf-by-size', parentToolId: 'pdf-split', label: 'Split PDF by File Size (MB)', shortLabel: 'Split by MB', badge: 'MODE: SPLIT BY MAX MB' },
  { slug: 'pdf-to-html', parentToolId: 'pdf-to-markdown', label: 'PDF to Semantic HTML', shortLabel: 'PDF to HTML', badge: 'FORMAT: SEMANTIC HTML' },
  { slug: 'pdf-to-json', parentToolId: 'pdf-to-markdown', label: 'PDF to Structured JSON', shortLabel: 'PDF to JSON', badge: 'FORMAT: STRUCTURED JSON' },
  { slug: 'make-pdf-searchable', parentToolId: 'ocr-pdf', label: 'Make PDF Searchable (OCR)', shortLabel: 'Searchable PDF', badge: 'MODE: SEARCHABLE OCR LAYER' },
  { slug: 'create-fillable-pdf', parentToolId: 'pdf-forms', label: 'Create Fillable PDF Form', shortLabel: 'Create Form', badge: 'MODE: CREATE ACROFORM FIELDS' },
  { slug: 'fill-pdf-form', parentToolId: 'pdf-forms', label: 'Fill PDF Form Online', shortLabel: 'Fill Form', badge: 'MODE: WYSIWYG FORM FILL' },
  { slug: 'scan-receipts-to-pdf', parentToolId: 'scan-to-pdf', label: 'Scan Receipts to PDF', shortLabel: 'Scan Receipts', badge: 'FILTER: CRISP B&W + AUTO-CROP' },
  { slug: 'webp-to-pdf', parentToolId: 'jpg-to-pdf', label: 'WebP to PDF Converter', shortLabel: 'WebP to PDF', badge: 'FORMAT: WEBP -> PDF' },
  { slug: 'jpg-to-pdf-letter', parentToolId: 'jpg-to-pdf', label: 'JPG to PDF (US Letter)', shortLabel: 'JPG to Letter', badge: 'PAGE SIZE: US LETTER (8.5×11")' },
  { slug: 'remove-background-ebay', parentToolId: 'bg-remover', label: 'eBay Product Photo Studio', shortLabel: 'eBay White BG', badge: 'EBAY 2000×2000 · PURE #FFFFFF' },
];

export function getToolLiteById(id: string): ToolLiteMeta | undefined {
  return TOOL_LITE_LIST.find((t) => t.id === id);
}

export function getToolLiteBySlug(slug: string): ToolLiteMeta | undefined {
  return TOOL_LITE_LIST.find((t) => t.slug === slug);
}

export interface CommandPaletteLiteLabels {
  paths?: Record<string, string>;
  names?: Record<string, string>;
  taglines?: Record<string, string>;
  hubs?: { home?: string; pdf?: string; image?: string; pdfPath?: string; imagePath?: string };
  trust?: { privacy?: string; offline?: string };
}

/**
 * Slim client-only Command Palette index builder (~3 KB gz instead of importing
 * 150 KB of full multi-locale slug tables and long-form SEO prose into the browser).
 */
export function buildCommandPaletteIndexLite(
  localePrefix = '',
  labels?: CommandPaletteLiteLabels
): CommandPaletteItem[] {
  const prefix = localePrefix ? `/${localePrefix}` : '';
  const items: CommandPaletteItem[] = [];

  for (const t of TOOL_LITE_LIST) {
    const href = labels?.paths?.[t.slug] || (prefix ? `${prefix}/${t.slug}` : `/${t.slug}`);
    items.push({
      id: `tool:${t.id}`,
      title: labels?.names?.[t.slug] || t.name,
      subtitle: labels?.taglines?.[t.slug] || t.tagline,
      href,
      group: 'Tools',
      keywords: [t.id, t.slug, t.shortName, t.category, t.name, ...t.acceptsExt],
      icon: t.icon,
    });
  }

  for (const p of localePrefix ? [] : PRESET_LITE_LIST) {
    const parent = getToolLiteById(p.parentToolId);
    items.push({
      id: `preset:${p.slug}`,
      title: p.label,
      subtitle: p.badge,
      href: `/${p.slug}`,
      group: 'Presets',
      keywords: [p.slug, p.shortLabel, parent?.name || '', p.badge],
      icon: parent?.icon || 'sparkles',
    });
  }

  const homeHref = prefix || '/';
  const pdfHubHref = labels?.hubs?.pdfPath || labels?.paths?.['pdf-tools'] || (prefix ? `${prefix}/pdf-tools` : '/pdf-tools');
  const imgHubHref = labels?.hubs?.imagePath || labels?.paths?.['image-tools'] || (prefix ? `${prefix}/image-tools` : '/image-tools');

  items.push(
    {
      id: 'hub:home',
      title: labels?.hubs?.home || 'Home',
      subtitle: homeHref,
      href: homeHref,
      group: 'Hubs',
      keywords: ['home', 'all'],
      icon: 'merge',
    },
    {
      id: 'hub:pdf-tools',
      title: labels?.hubs?.pdf || 'PDF Tools',
      subtitle: pdfHubHref,
      href: pdfHubHref,
      group: 'Hubs',
      keywords: ['pdf-tools', 'pdf', 'PDF Tools'],
      icon: 'merge',
    },
    {
      id: 'hub:image-tools',
      title: labels?.hubs?.image || 'Image Tools',
      subtitle: imgHubHref,
      href: imgHubHref,
      group: 'Hubs',
      keywords: ['image-tools', 'image', 'Image Tools'],
      icon: 'cutout',
    },
    {
      id: 'trust:privacy-architecture',
      title: labels?.trust?.privacy || 'Privacy Architecture',
      subtitle: '/privacy-architecture',
      href: '/privacy-architecture',
      group: 'Trust',
      keywords: ['privacy-architecture', 'privacy', 'security', 'csp', 'sha256'],
      icon: 'lock',
    },
    {
      id: 'trust:offline-mode',
      title: labels?.trust?.offline || 'Offline Mode',
      subtitle: '/offline-mode',
      href: '/offline-mode',
      group: 'Trust',
      keywords: ['offline-mode', 'offline', 'opfs', 'pwa', 'cache'],
      icon: 'lock',
    },
    {
      id: 'hub:guides',
      title: 'Technical & Format Guides',
      subtitle: '/guides',
      href: '/guides',
      group: 'Trust',
      keywords: ['guides', 'visa', 'passport', 'amazon', 'redaction', 'ocr', 'aes-256', 'how-to'],
      icon: 'markdown',
    },
    {
      id: 'hub:alternatives',
      title: 'Local Alternatives (vs remove.bg, iLovePDF, Smallpdf)',
      subtitle: '/alternatives',
      href: '/alternatives',
      group: 'Trust',
      keywords: ['alternatives', 'compare', 'remove.bg', 'ilovepdf', 'smallpdf', 'adobe', 'acrobat'],
      icon: 'compare',
    },
    {
      id: 'hub:languages',
      title: '56 Languages Directory',
      subtitle: '/languages',
      href: '/languages',
      group: 'Hubs',
      keywords: ['languages', 'i18n', 'translate', 'international', 'rtl'],
      icon: 'organize',
    }
  );

  return items;
}
