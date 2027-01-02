import type {
  CommandPaletteItem,
  HubDefinition,
  LocaleCode,
  RouteDescriptor,
  ToolCategory,
  ToolManifest,
  ToolPreset,
} from './manifest';
import { LOCALE_META, SUPPORTED_LOCALES, isLocaleCode } from './locales';
import { LOCALIZED_SLUGS } from './localized-slugs';
import { MODEL_MANIFEST } from './model-manifest';
import { RUNTIME_CHECKSUMS } from './runtime-checksums';
import { PRESET_DEFINITIONS } from './presets';
import { buildCanonicalUrl } from './seo';

export { LOCALIZED_SLUGS };

export const TOOL_REGISTRY: ToolManifest[] = [
  {
    id: 'bg-remover',
    slug: 'remove-background',
    name: 'AI Background Remover',
    shortName: 'Remove Background',
    tagline: 'Native-resolution cutouts with WebGPU BiRefNet, hair matting, and edge brush',
    description:
      'Remove image backgrounds at full native resolution locally via WebGPU BiRefNet Lite HD + ORMBG q8 fallback. Features multi-level hair decontamination, native-res guided edge snap, edge-aware brush refinement, drop shadows, outlines, and up to 50-image batch ZIP.',
    category: 'image',
    phase: 1,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/bmp'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp'],
    maxFileSizeMB: 50,
    mobileMaxFileSizeMB: 25,
    maxBatchCount: 50,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-portrait.jpg',
    sampleAssetName: 'sample-portrait.jpg',
    icon: 'cutout',
    engines: [
      {
        name: 'birefnet-lite-fp16',
        url: MODEL_MANIFEST['birefnet-lite-fp16'].localUrl,
        localUrl: MODEL_MANIFEST['birefnet-lite-fp16'].localUrl,
        sha256: MODEL_MANIFEST['birefnet-lite-fp16'].sha256,
        sizeBytes: MODEL_MANIFEST['birefnet-lite-fp16'].sizeBytes,
        kind: 'onnx',
      },
      {
        name: 'ormbg-q8',
        url: MODEL_MANIFEST['ormbg-q8'].localUrl,
        localUrl: MODEL_MANIFEST['ormbg-q8'].localUrl,
        sha256: MODEL_MANIFEST['ormbg-q8'].sha256,
        sizeBytes: MODEL_MANIFEST['ormbg-q8'].sha256 ? MODEL_MANIFEST['ormbg-q8'].sizeBytes : 0,
        kind: 'onnx',
      },
    ],
    chainTargets: ['compress-image', 'resize-image', 'convert-image', 'jpg-to-pdf'],
    defaultConfig: { model: 'auto', background: 'transparent', decontamination: true, format: 'png', cropPreset: 'original' },
    seo: {
      title: 'Remove Background Free HD — No Upload | allmytools.app',
      h1: 'AI Background Remover',
      metaDescription:
        'Remove image backgrounds in full native HD inside your browser with WebGPU BiRefNet AI, hair decontamination, edge brush, shadows, outlines, and batch ZIP.',
      highlights: ['BiRefNet WebGPU Hair & Fur Matting', 'Multi-Level Color Decontamination', 'Edge-Aware Brush, Shadows & Outlines', 'Full Native Resolution · 50-Image Batch'],
      howToSteps: [
        { title: 'Drop, paste, or try a real photo', body: 'Accepts JPG, PNG, WebP, AVIF, and BMP up to 50 MB desktop (25 MB mobile) with automatic EXIF upright handling.' },
        { title: 'BiRefNet WebGPU AI + Matting Engine', body: 'Runs MIT BiRefNet Lite HD on hardware WebGPU (~2s) or Apache-2.0 ORMBG q8 on WASM SIMD, followed by native-resolution guided edge snap and multi-level color decontamination.' },
        { title: 'Style, refine & export full HD', body: 'Inspect edges on light, dark, and chroma backdrops, refine with Erase, Restore, and Edge-Aware brushes, apply Quick Styles, shadows, or outlines, and download or copy PNG (⌘C).' },
      ],
      edgeCases: [
        { title: 'Zero color spill around hair & fur', body: 'Multi-level foreground estimation locally solves C = αF + (1−α)B across multi-colored backgrounds, eliminating pink, green, or gray edge halos.' },
        { title: 'Adaptive WebGPU + WASM resilience', body: 'Detects real hardware GPUs (skipping slow software adapters), enforces Safari 16 MP safe mode, and falls back seamlessly to ORMBG WASM SIMD on CPU-only devices.' },
      ],
      qa: [
        { q: 'Is it really free at full resolution?', a: 'Yes. Because inference runs on your own device GPU/CPU, there are zero server costs, zero credits, and no 500px paywalls.' },
        { q: 'Does removing a background add an "AI-generated" metadata tag?', a: 'No. Exported PNG, WebP, and JPG files are rendered directly from clean browser Canvas buffers with zero C2PA AI-content labels, watermarks, or vendor EXIF tags—safe for Amazon, Shopify, TikTok, and Instagram.' },
        { q: 'Can I bulk-remove backgrounds from up to 50 product photos?', a: 'Yes. Drop up to 50 images on desktop (20 on mobile), apply consistent white, gradient, shadow, or 2000×2000px framing across the batch, and download a single local ZIP archive.' },
        { q: 'Are my photos uploaded anywhere?', a: 'Never. Strict Content-Security-Policy headers block all third-party network traffic and zero bytes of your image leave your browser.' },
      ],
    },
    presets: [
      { slug: 'remove-background-hd-free', defaultConfig: { model: 'auto', decontamination: true, format: 'png' }, seoKey: 'preset.bg_hd' },
      { slug: 'remove-background-white', defaultConfig: { background: '#ffffff', format: 'jpg' }, seoKey: 'preset.bg_white' },
      { slug: 'remove-background-passport', defaultConfig: { background: '#ffffff', cropPreset: 'passport-us' }, seoKey: 'preset.bg_passport' },
      { slug: 'remove-background-amazon', defaultConfig: { background: '#ffffff', cropPreset: 'amazon' }, seoKey: 'preset.bg_amazon' },
      { slug: 'remove-background-linkedin', defaultConfig: { background: '#e2e8f0', cropPreset: 'linkedin' }, seoKey: 'preset.bg_linkedin' },
      { slug: 'transparent-background-maker', defaultConfig: { background: 'transparent', cropPreset: 'auto-trim', paddingPct: 4, format: 'png' }, seoKey: 'preset.bg_transparent' },
      { slug: 'blur-photo-background', defaultConfig: { bgTab: 'blur', blurAmount: 18, format: 'jpg' }, seoKey: 'preset.bg_blur' },
      { slug: 'change-photo-background', defaultConfig: { bgTab: 'gradient', gradientId: 'sky', gradientAngle: 135, format: 'png' }, seoKey: 'preset.bg_change' },
      { slug: 'add-outline-to-image', defaultConfig: { background: 'transparent', outlineEnabled: true, outlineSize: 12, outlineColor: '#ffffff', shadowPreset: 'soft', format: 'png' }, seoKey: 'preset.bg_outline' },
      { slug: 'remove-background-shopify', defaultConfig: { background: '#ffffff', cropPreset: 'amazon', paddingPct: 12, shadowPreset: 'contact', format: 'webp' }, seoKey: 'preset.bg_shopify' },
      { slug: 'remove-background-youtube-thumbnail', defaultConfig: { bgTab: 'gradient', gradientId: 'indigo', outlineEnabled: true, outlineSize: 10, shadowPreset: 'elevated', cropPreset: 'youtube', format: 'png' }, seoKey: 'preset.bg_youtube' },
      { slug: 'remove-background-instagram', defaultConfig: { bgTab: 'gradient', gradientId: 'sunset', cropPreset: 'instagram', shadowPreset: 'soft', format: 'png' }, seoKey: 'preset.bg_instagram' },
      { slug: 'remove-background-black', defaultConfig: { background: '#0f172a', format: 'jpg' }, seoKey: 'preset.bg_black' },
      { slug: 'remove-background-ebay', defaultConfig: { background: '#ffffff', cropPreset: 'amazon', paddingPct: 8, format: 'jpg' }, seoKey: 'preset.bg_ebay' },
    ],
  },
  {
    id: 'pdf-merge',
    slug: 'merge-pdf',
    name: 'Merge PDF',
    shortName: 'Merge PDF',
    tagline: 'Visual cross-file page reorder, images-as-pages & bookmark remap',
    description:
      'Merge up to 50 PDFs and images with silky drag-and-drop page reordering, blank page insertion, bookmark (/Outlines) remapping, and optional QPDF compression + AES-256 locking.',
    category: 'pdf',
    phase: 1,
    acceptsMime: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
    acceptsExt: ['.pdf', '.jpg', '.jpeg', '.png', '.webp'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 50,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    secondarySampleUrl: '/samples/sample-appendix.pdf',
    secondarySampleName: 'sample-appendix.pdf',
    icon: 'merge',
    engines: [
      {
        name: 'qpdf-wasm',
        url: RUNTIME_CHECKSUMS['qpdf-wasm'].url,
        localUrl: RUNTIME_CHECKSUMS['qpdf-wasm'].url,
        sha256: RUNTIME_CHECKSUMS['qpdf-wasm'].sha256,
        sizeBytes: RUNTIME_CHECKSUMS['qpdf-wasm'].sizeBytes,
        kind: 'wasm',
      },
    ],
    chainTargets: ['compress-pdf', 'protect-pdf', 'watermark-pdf', 'split-pdf'],
    seo: {
      title: 'Merge PDF Free Online — No Upload | allmytools.app',
      h1: 'Merge PDF Files',
      metaDescription:
        'Combine PDFs and images in your browser with page-level drag-and-drop reorder, blank pages, bookmark remapping, and optional compression. Zero uploads.',
      highlights: ['Page-Level Drag & Drop', '/Outlines Bookmark Remapper', 'Drop Images Directly as Pages', 'Optional Compress + AES-256'],
      howToSteps: [
        { title: 'Add PDFs or image sheets', body: 'Drop up to 50 PDF files—or mix in JPG, PNG, and WebP images directly into the page grid.' },
        { title: 'Arrange visually across files', body: 'Drag pages anywhere, sort A–Z, rotate all 90°, insert blank separators, or select Even/Odd pages.' },
        { title: 'Merge with full output pipeline', body: 'Keep bookmarks, optionally scrub XMP metadata, compress with QPDF, or lock with AES-256 before downloading.' },
      ],
      edgeCases: [
        { title: 'Preserves PDF bookmarks', body: 'Our custom /Outlines remapper preserves chapter trees and internal page destinations dropped by standard pdf-lib merges.' },
        { title: 'Handles broken XRef tables', body: 'Malformed PDF exports are automatically repaired in-memory via QPDF 12.4.4 WASM before merging.' },
      ],
      qa: [
        { q: 'Can I merge password-protected PDFs?', a: 'Yes. Dropping a locked PDF opens an inline password prompt that decrypts locally in RAM.' },
        { q: 'How large can my combined PDF be?', a: 'Up to 250 MB on desktop and 80 MB on mobile using an OPFS scratchpad to prevent heap spikes.' },
      ],
    },
    presets: [{ slug: 'merge-pdf-offline', defaultConfig: { keepBookmarks: true }, seoKey: 'preset.merge_offline' }],
  },
  {
    id: 'pdf-split',
    slug: 'split-pdf',
    name: 'Split PDF',
    shortName: 'Split PDF',
    tagline: 'Custom ranges, every N pages, max MB chunks & visual scissors',
    description:
      'Split PDFs by custom ranges (1-3, 5, 8-end), every N pages, max file size chunks (e.g. < 5 MB for email), or click-to-toggle visual scissor cuts. Exports single PDF or ZIP.',
    category: 'pdf',
    phase: 1,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'split',
    engines: [],
    chainTargets: ['compress-pdf', 'merge-pdf', 'protect-pdf', 'pdf-to-jpg'],
    seo: {
      title: 'Split PDF Free — Custom Ranges & MB | allmytools.app',
      h1: 'Split PDF',
      metaDescription:
        'Split PDFs by custom page ranges, fixed intervals, visual scissor clicks, or max MB file size chunks locally in your browser. Zero uploads, instant ZIP export.',
      highlights: ['Custom Ranges (1-3, 5, 8-end)', 'Split by Max File Size (MB)', 'Visual Scissor Toggle Grid', 'Zero-Upload ZIP Bundling'],
      howToSteps: [
        { title: 'Open your PDF privately', body: 'Thumbnails render off-thread via pdfjs-dist up to 500 pages cleanly.' },
        { title: 'Choose your split rule', body: 'Toggle visual cuts between thumbnails, enter custom ranges, split every N pages, or auto-chunk by max MB.' },
        { title: 'Download PDF or .ZIP', body: 'Single extractions save directly as PDF; multiple parts stream into a clean local .ZIP archive.' },
      ],
      edgeCases: [
        { title: 'Email attachment limits', body: 'Use Split by Max Size (e.g. 5 MB) to divide huge scanned binders automatically for Outlook or portal caps.' },
        { title: 'Out-of-bounds range guards', body: 'Invalid ranges show inline validation before processing starts.' },
      ],
      qa: [
        { q: 'Are output files watermarked?', a: 'Never. Every split PDF matches the exact original vector quality.' },
        { q: 'Can I extract just one chapter?', a: 'Yes, enter its range (e.g. 4-9) and download as a single PDF without unzipping.' },
      ],
    },
    presets: [
      { slug: 'extract-pdf-pages', defaultConfig: { mode: 'extract' }, seoKey: 'preset.extract_pages' },
      { slug: 'split-pdf-by-size', defaultConfig: { mode: 'max-mb' }, seoKey: 'preset.split_by_size' },
    ],
  },
  {
    id: 'pdf-compress',
    slug: 'compress-pdf',
    name: 'Compress PDF',
    shortName: 'Compress PDF',
    tagline: 'QPDF lossless, Balanced 150 DPI & Target-KB binary search',
    description:
      '3-tier local PDF compression: Lossless QPDF + --linearize, Balanced 150 DPI, and Target-KB binary search (50KB–1MB) with in-place image XObject re-encoding, vector-floor detection, and optional raster fallback.',
    category: 'pdf',
    phase: 1,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'compress',
    engines: [
      {
        name: 'qpdf-wasm',
        url: RUNTIME_CHECKSUMS['qpdf-wasm'].url,
        localUrl: RUNTIME_CHECKSUMS['qpdf-wasm'].url,
        sha256: RUNTIME_CHECKSUMS['qpdf-wasm'].sha256,
        sizeBytes: RUNTIME_CHECKSUMS['qpdf-wasm'].sizeBytes,
        kind: 'wasm',
      },
    ],
    chainTargets: ['protect-pdf', 'watermark-pdf', 'merge-pdf', 'split-pdf'],
    seo: {
      title: 'Compress PDF Free — Target KB Local | allmytools.app',
      h1: 'Compress PDF to Exact KB',
      metaDescription:
        'Hit exact 50KB, 100KB, 200KB, 500KB, or 1MB PDF limits locally with QPDF WASM binary search while preserving vector text and image alpha.',
      highlights: ['Target-KB Binary Search', 'Vector-Floor Detection', 'Preserves Vector Text & /SMask', 'QPDF --linearize Fast Web View'],
      howToSteps: [
        { title: 'Drop your PDF privately', body: 'Inspect exact starting size, page count, and embedded raster image weight immediately.' },
        { title: 'Pick Lossless, Balanced, or Target KB', body: 'Enter any exact KB target (e.g. 200 KB) for visa, ATS, or government portals.' },
        { title: 'Review delta & download', body: 'Compare exact before/after KB savings, scrub Info/XMP metadata, and export linearized Fast Web View PDF.' },
      ],
      edgeCases: [
        { title: 'Vector-floor honesty', body: 'If pure text/fonts already exceed your target KB, we show the exact lossless floor and offer an optional Flatten to Raster Pages fallback.' },
        { title: 'Color-safe CMYK & /SMask handling', body: 'Embedded transparency masks and ICC/CMYK color spaces decode cleanly via pdfjs-dist so images never invert or lose alpha.' },
      ],
      qa: [
        { q: 'Does compression blur text?', a: 'No. Lossless, Balanced, and default Target-KB modes re-encode only embedded raster images while keeping vector text razor-sharp.' },
        { q: 'Is QPDF linearization included?', a: 'Yes, QPDF 12.4.4 WASM outputs Fast Web View PDFs that display page 1 immediately in browsers.' },
      ],
    },
    presets: [
      { slug: 'compress-pdf-to-50kb', defaultConfig: { mode: 'target-kb', targetKB: 50 }, seoKey: 'preset.compress_50kb' },
      { slug: 'compress-pdf-to-100kb', defaultConfig: { mode: 'target-kb', targetKB: 100 }, seoKey: 'preset.compress_100kb' },
      { slug: 'compress-pdf-to-200kb', defaultConfig: { mode: 'target-kb', targetKB: 200 }, seoKey: 'preset.compress_200kb' },
      { slug: 'compress-pdf-to-300kb', defaultConfig: { mode: 'target-kb', targetKB: 300, stripMetadata: true, linearize: true }, seoKey: 'preset.compress_300kb' },
      { slug: 'compress-pdf-to-500kb', defaultConfig: { mode: 'target-kb', targetKB: 500 }, seoKey: 'preset.compress_500kb' },
      { slug: 'compress-pdf-to-1mb', defaultConfig: { mode: 'target-kb', targetKB: 1024 }, seoKey: 'preset.compress_1mb' },
      { slug: 'compress-pdf-to-2mb', defaultConfig: { mode: 'target-kb', targetKB: 2048, stripMetadata: true, linearize: true }, seoKey: 'preset.compress_2mb' },
    ],
  },
  {
    id: 'pdf-organize',
    slug: 'organize-pdf',
    name: 'Organize / Rotate / Delete',
    shortName: 'Organize PDF',
    tagline: 'Reorder, rotate 90°/180°/270°, duplicate & bulk delete pages',
    description:
      'Single visual page studio to reorder via drag-and-drop, multi-select with Shift+Click, rotate 90/180/270°, duplicate, insert blank pages, and bulk delete with full Undo/Redo.',
    category: 'pdf',
    phase: 1,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'organize',
    engines: [],
    chainTargets: ['compress-pdf', 'protect-pdf', 'watermark-pdf', 'split-pdf'],
    seo: {
      title: 'Organize, Rotate & Delete PDF Free | allmytools.app',
      h1: 'Organize PDF Pages',
      metaDescription:
        'Reorder, rotate 90°/180°/270°, duplicate, and bulk delete PDF pages in one visual grid with Shift+Click multi-select and full Undo/Redo. Zero uploads.',
      highlights: ['Shift+Click Multi-Select', 'Drag-and-Drop Reorder', 'Lossless 90°/180°/270° Rotate', 'Multi-Step Undo / Redo'],
      howToSteps: [
        { title: 'Open your PDF grid', body: 'Pages render lazily inside a virtualized IntersectionObserver grid keeping RAM under ~30 MB.' },
        { title: 'Organize pages effortlessly', body: 'Drag to reorder, Shift+Click to multi-select, rotate selected or all pages, duplicate, insert blanks, or delete.' },
        { title: 'Export with preserved structure', body: 'Bookmarks are automatically remapped to match the new page sequence.' },
      ],
      edgeCases: [
        { title: 'Undo/Redo safety', body: 'Press Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z anytime to recover deleted or reordered pages.' },
        { title: 'Even/Odd duplex helpers', body: 'Select Even or Odd pages in one click to fix duplex scanner rotations rapidly.' },
      ],
      qa: [
        { q: 'Does reorganizing degrade PDF quality?', a: 'Never—page trees and rotation entries update losslessly without re-encoding images.' },
        { q: 'Can I handle 500-page PDFs?', a: 'Yes, thumbnail ObjectURLs recycle automatically so memory stays low.' },
      ],
    },
    presets: [
      { slug: 'rotate-pdf', defaultConfig: { initialMode: 'rotate' }, seoKey: 'preset.rotate_pdf' },
      { slug: 'delete-pdf-pages', defaultConfig: { initialMode: 'delete' }, seoKey: 'preset.delete_pdf_pages' },
    ],
  },
  {
    id: 'pdf-to-jpg',
    slug: 'pdf-to-jpg',
    name: 'PDF to JPG / PNG / WebP',
    shortName: 'PDF to Image',
    tagline: 'Vector pages rendered off-thread at exact 72 / 150 / 300 DPI',
    description:
      'Render PDF pages off-thread via pdfjs-dist at 72, 150, or 300 DPI into JPG, PNG, or WebP. Export individual pages, lightbox previews, or a full local ZIP archive.',
    category: 'pdf',
    phase: 1,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'pdf-to-img',
    engines: [],
    chainTargets: ['remove-background', 'jpg-to-pdf'],
    seo: {
      title: 'PDF to JPG, PNG & WebP Free | allmytools.app',
      h1: 'Convert PDF to JPG, PNG & WebP',
      metaDescription:
        'Extract PDF pages as crisp JPG, lossless PNG, or compact WebP images at exact 72, 150, or 300 print DPI directly in your browser. Single or batch ZIP.',
      highlights: ['Exact 72 / 150 / 300 DPI', 'JPG, PNG & WebP Export', 'Selective Page Picker', 'Off-Thread ZIP Bundling'],
      howToSteps: [
        { title: 'Drop your PDF', body: 'Preview thumbnails load locally inside your browser.' },
        { title: 'Choose format & exact DPI', body: 'Select JPG, PNG, or WebP, pick 72/150/300 DPI, and adjust compression quality.' },
        { title: 'Download or chain to BG Remover', body: 'Export selected pages individually, download a full ZIP, or send straight to AI Background Remover.' },
      ],
      edgeCases: [
        { title: 'Exact print scaling', body: 'Scale computes accurately against 72 pt PDF units (300 DPI = 4.167x) so print houses get exact pixels.' },
        { title: 'Sequential rendering', body: 'Large documents render page-by-page to keep RAM consumption predictable on laptops and phones.' },
      ],
      qa: [
        { q: 'Which format should I pick?', a: 'JPG for photos, PNG for crisp text/diagrams, and WebP for the smallest modern web embeds.' },
        { q: 'Can I convert just page 3?', a: 'Yes—click to select any subset before exporting.' },
      ],
    },
    presets: [
      { slug: 'pdf-to-png', defaultConfig: { format: 'png', dpi: 300 }, seoKey: 'preset.pdf_to_png' },
      { slug: 'pdf-to-webp', defaultConfig: { format: 'webp', dpi: 150 }, seoKey: 'preset.pdf_to_webp' },
    ],
  },
  {
    id: 'jpg-to-pdf',
    slug: 'jpg-to-pdf',
    name: 'Image to PDF',
    shortName: 'Image to PDF',
    tagline: 'Up to 50 JPG/PNG/WebP/AVIF photos with auto-EXIF & A4 sizing',
    description:
      'Turn up to 50 JPG, PNG, WebP, or AVIF images into a polished PDF with auto-EXIF rotation, off-thread WebP/AVIF transcoding, A4 / US Letter / Fit sizing, and custom margins.',
    category: 'pdf',
    phase: 1,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/bmp'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp'],
    maxFileSizeMB: 50,
    mobileMaxFileSizeMB: 25,
    maxBatchCount: 50,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-portrait.jpg',
    sampleAssetName: 'sample-portrait.jpg',
    icon: 'img-to-pdf',
    engines: [],
    chainTargets: ['compress-pdf', 'protect-pdf', 'watermark-pdf', 'merge-pdf'],
    seo: {
      title: 'JPG to PDF Free Online — A4 & Auto-EXIF | allmytools.app',
      h1: 'Convert Images to PDF',
      metaDescription:
        'Combine up to 50 photos and screenshots into one PDF with A4, US Letter, or Fit-to-Image sizing, auto-EXIF rotation, margins, and drag-and-drop reordering.',
      highlights: ['Up to 50 Images / Batch', 'Auto-EXIF Upright Rotation', 'WebP & AVIF Off-Thread Decode', 'A4, US Letter & Fit-to-Image'],
      howToSteps: [
        { title: 'Add images locally', body: 'Drop up to 50 JPG, PNG, WebP, AVIF, or BMP files—or paste straight from clipboard.' },
        { title: 'Reorder & set page geometry', body: 'Drag to rearrange, rotate 90°, choose A4 / US Letter / Fit-to-Image, orientation, and margins.' },
        { title: 'Export & chain', body: 'Download instantaneously or chain directly to Compress PDF or Protect PDF (AES-256).' },
      ],
      edgeCases: [
        { title: 'Zero sideways mobile scans', body: 'Auto-EXIF orientation corrects rotated iPhone and Android photos before embedding.' },
        { title: 'Modern WebP/AVIF support', body: 'Browsers transcode WebP/AVIF inside an OffscreenCanvas worker automatically.' },
      ],
      qa: [
        { q: 'Can I mix JPG and PNG together?', a: 'Yes, mix any supported image formats in the same PDF batch.' },
        { q: 'Is there a watermark on free exports?', a: 'Never. Clean, print-ready PDFs with zero branding.' },
      ],
    },
    presets: [
      { slug: 'png-to-pdf', defaultConfig: { pageSize: 'fit', marginPt: 0 }, seoKey: 'preset.png_to_pdf' },
      { slug: 'jpg-to-pdf-a4', defaultConfig: { pageSize: 'a4', marginPt: 24 }, seoKey: 'preset.jpg_to_pdf_a4' },
      { slug: 'jpg-to-pdf-letter', defaultConfig: { pageSize: 'letter', orientation: 'auto', marginPt: 24 }, seoKey: 'preset.jpg_to_pdf_letter' },
      { slug: 'webp-to-pdf', defaultConfig: { pageSize: 'a4', orientation: 'auto', marginPt: 24 }, seoKey: 'preset.webp_to_pdf' },
    ],
  },
  {
    id: 'pdf-protect',
    slug: 'protect-pdf',
    name: 'Protect PDF (AES-256)',
    shortName: 'Protect PDF',
    tagline: 'True PDF 2.0 AES-256 R=6 encryption & XMP metadata scrubbing',
    description:
      'Encrypt PDFs locally with spec-compliant QPDF 12.4.4 WASM AES-256 (R=6), separate user & owner passwords, granular print/copy/edit flags, and automatic Info + XMP scrubbing.',
    category: 'pdf',
    phase: 1,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'lock',
    engines: [
      {
        name: 'qpdf-wasm',
        url: RUNTIME_CHECKSUMS['qpdf-wasm'].url,
        localUrl: RUNTIME_CHECKSUMS['qpdf-wasm'].url,
        sha256: RUNTIME_CHECKSUMS['qpdf-wasm'].sha256,
        sizeBytes: RUNTIME_CHECKSUMS['qpdf-wasm'].sizeBytes,
        kind: 'wasm',
      },
    ],
    chainTargets: ['unlock-pdf', 'compress-pdf'],
    seo: {
      title: 'Protect PDF AES-256 Free — Local | allmytools.app',
      h1: 'Protect PDF with AES-256',
      metaDescription:
        'Encrypt PDFs with true PDF 2.0 AES-256 (R=6) using QPDF WASM in your browser. Passwords stay in RAM, with print/copy flags and XMP scrubbing.',
      highlights: ['True AES-256 (PDF 2.0 R=6)', 'Passwords Never Leave RAM', 'Print / Copy / Edit Flags', 'Info + XMP Metadata Scrub'],
      howToSteps: [
        { title: 'Drop your sensitive PDF', body: 'Contracts, payroll, and medical files stay cryptographically isolated inside your browser.' },
        { title: 'Set password & permissions', body: 'Choose a strong user password, optional owner password, and toggle print, copy, modify, and annotate permissions.' },
        { title: 'Encrypt via QPDF WASM', body: 'Scrubs hidden Info + XMP XML metadata by default, encrypts with 256-bit AES, and exports immediately.' },
      ],
      edgeCases: [
        { title: 'Real R=6 compliance', body: 'Many browser tools fall back to weak RC4 or fake locks. QPDF 12.4.4 WASM implements genuine PDF 2.0 AES-256 (R=6).' },
        { title: 'Zero logging or recovery backdoors', body: 'Because your password never leaves RAM, store it securely—we cannot reset forgotten passwords.' },
      ],
      qa: [
        { q: 'Does Adobe Acrobat open the encrypted file?', a: 'Yes—fully compliant with Adobe Acrobat, Apple Preview, Chrome, Firefox, and Edge.' },
        { q: 'What metadata gets scrubbed?', a: 'Both the Info dictionary (Author, Creator, Producer) and Catalog /Metadata XMP XML stream.' },
      ],
    },
  },
  {
    id: 'pdf-unlock',
    slug: 'unlock-pdf',
    name: 'Unlock PDF',
    shortName: 'Unlock PDF',
    tagline: 'Decrypt bank statements locally & auto-repair malformed XRef',
    description:
      'Remove password restrictions from PDFs you own using your valid user or owner password via QPDF 12.4.4 WASM—100% locally in RAM with automatic malformed XRef repair.',
    category: 'pdf',
    phase: 1,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-locked.pdf',
    sampleAssetName: 'sample-locked.pdf',
    icon: 'unlock',
    engines: [
      {
        name: 'qpdf-wasm',
        url: RUNTIME_CHECKSUMS['qpdf-wasm'].url,
        localUrl: RUNTIME_CHECKSUMS['qpdf-wasm'].url,
        sha256: RUNTIME_CHECKSUMS['qpdf-wasm'].sha256,
        sizeBytes: RUNTIME_CHECKSUMS['qpdf-wasm'].sizeBytes,
        kind: 'wasm',
      },
    ],
    chainTargets: ['merge-pdf', 'compress-pdf', 'split-pdf', 'organize-pdf'],
    seo: {
      title: 'Unlock PDF Free — Local AES Decrypt | allmytools.app',
      h1: 'Unlock Password-Protected PDF',
      metaDescription:
        'Remove password prompts from bank statements and PDFs you own directly in your browser using QPDF 12.4.4 WASM. Passwords stay in RAM + auto XRef repair.',
      highlights: ['100% In-RAM Decryption', 'Auto Malformed XRef Repair', 'Zero Bank Data Uploads', 'Instant Chaining to Merge/Compress'],
      howToSteps: [
        { title: 'Drop your locked PDF', body: 'Or click "Try Locked Sample" (password: demo) to test instant local decryption.' },
        { title: 'Enter the valid password', body: 'Passwords are passed strictly to the local QPDF WASM worker and wiped immediately after.' },
        { title: 'Download or chain directly', body: 'Export the unlocked PDF or hand off seamlessly to Merge, Compress, or Split PDF.' },
      ],
      edgeCases: [
        { title: 'Corrupt bank PDF XRef tables', body: 'QPDF normalizes damaged cross-reference tables automatically during decryption so downstream tools never crash.' },
        { title: 'Respectful authorized use', body: 'Unlocks user-owned PDFs using your known user/owner password—never cracks unknown passwords.' },
      ],
      qa: [
        { q: 'Is it safe for bank & tax statements?', a: 'Yes. This is the safest way to unlock financial statements because neither the PDF nor your password ever leaves your device.' },
        { q: 'What if I enter the wrong password?', a: 'You get an instant, clear error message without reloading or losing your file.' },
      ],
    },
  },
  {
    id: 'pdf-watermark',
    slug: 'watermark-pdf',
    name: 'Watermark & Page Numbers',
    shortName: 'Watermark PDF',
    tagline: 'Unicode text/logo watermarks, live preview & Page X of Y',
    description:
      'Stamp tiled or centered Unicode text or PNG logo watermarks plus customizable "Page X of Y" numbering with skip-cover support, live page 1 preview, opacity, and angle controls.',
    category: 'pdf',
    phase: 1,
    acceptsMime: ['application/pdf', 'image/png', 'image/jpeg'],
    acceptsExt: ['.pdf', '.png', '.jpg'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'watermark',
    engines: [],
    chainTargets: ['protect-pdf', 'compress-pdf', 'merge-pdf'],
    seo: {
      title: 'Watermark & Number PDF Free Local | allmytools.app',
      h1: 'Watermark PDF & Add Page Numbers',
      metaDescription:
        'Add tiled or centered Unicode text or logo watermarks and Page X of Y numbering with live preview, skip-cover, and custom opacity. Runs in your browser.',
      highlights: ['Full Unicode (fontkit + Fallback)', 'Text & PNG Logo Modes', 'Live Visual Page Preview', 'Page X of Y + Skip Cover'],
      howToSteps: [
        { title: 'Drop your PDF', body: 'Page 1 renders instantly as a live interactive preview canvas.' },
        { title: 'Design watermark & numbering', body: 'Choose centered, diagonal, or tiled text (Hindi, Japanese, European scripts supported) or PNG logo plus optional "Page X of Y" headers/footers.' },
        { title: 'Stamp & export cleanly', body: 'Vector stamps render crisply across every selected page with zero uploads.' },
      ],
      edgeCases: [
        { title: 'True multi-script Unicode', body: '@pdf-lib/fontkit embeds Unicode glyphs directly, falling back automatically to high-DPI transparent canvas stamps for complex Indic/CJK scripts.' },
        { title: 'Skip cover page toggle', body: 'Exclude page 1 from both watermarks and numbering cleanly for polished proposals and theses.' },
      ],
      qa: [
        { q: 'Can I upload a company PNG logo?', a: 'Yes, upload any transparent PNG or JPG logo and adjust opacity and scale live.' },
        { q: 'Can I only add page numbers without a watermark?', a: 'Yes—toggle Watermark off and Page Numbers on (or visit /add-page-numbers directly).' },
      ],
    },
    presets: [{ slug: 'add-page-numbers', defaultConfig: { pageNumbersEnabled: true, watermarkEnabled: false }, seoKey: 'preset.add_page_numbers' }],
  },
  {
    id: 'pdf-sign',
    slug: 'sign-pdf',
    name: 'Sign PDF (e-Sign)',
    shortName: 'Sign PDF',
    tagline: 'Draw, type, or scan signatures (auto paper cleanup) & date stamps',
    description:
      'Electronically sign PDF contracts and forms locally. Draw smooth ink signatures, type in 4 styles, upload a paper scan with automatic white-background removal, add date/initials stamps, drag/resize on any page, and export cleanly with zero uploads.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'sign',
    engines: [],
    chainTargets: ['protect-pdf', 'compress-pdf', 'repair-pdf'],
    seo: {
      title: 'Sign PDF Free Online — Draw, Type & Scan | allmytools.app',
      h1: 'Sign PDF Electronically',
      metaDescription:
        'Sign contracts and forms in your browser with drawn, typed, or scanned signatures, automatic paper cleanup, dates, and stamps. Zero uploads.',
      highlights: ['Draw, Type or Scan Signature', 'Auto Paper-Background Removal', 'Repeat Signature Across Pages', 'Zero Cloud Contract Uploads'],
      howToSteps: [
        { title: 'Open your contract locally', body: 'Drop your PDF into the workspace. Legal and HR files stay 100% inside browser RAM.' },
        { title: 'Create your signature & stamps', body: 'Draw with smooth ink, type in 4 styles, or upload a photo of your written signature with automatic white-paper cleanup.' },
        { title: 'Position, resize & download', body: 'Drag signatures, dates, checkmarks, or initials onto any page, repeat across pages if needed, and export immediately.' },
      ],
      edgeCases: [
        { title: 'Clean scanned paper signatures', body: 'Photos of ink on white paper are automatically unmixed to transparent RGBA PNG so no gray paper box covers contract lines.' },
        { title: 'Zero vendor tracking or branding', body: 'Exports clean standard PDFs with optional Info/XMP metadata scrubbing and zero "Signed with..." watermarks.' },
      ],
      qa: [
        { q: 'Are my signed contracts uploaded to any server?', a: 'Never. Signing runs 100% locally in your browser with zero account requirements and zero bytes uploaded.' },
        { q: 'Can I sign multiple pages with the same signature?', a: 'Yes—place your signature once and click Repeat All Pages, or navigate to any page and stamp again.' },
      ],
    },
  },
  {
    id: 'pdf-edit',
    slug: 'edit-pdf',
    name: 'Edit & Annotate PDF',
    shortName: 'Edit PDF',
    tagline: 'Add text, whiteout cover-ups, highlight, draw, shapes & fill forms',
    description:
      'Interactive local PDF editor: add formatted text, whiteout typos, highlight passages, draw freehand ink, place rectangles and images, and fill or flatten existing AcroForm fields with Undo/Redo.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'edit',
    engines: [],
    chainTargets: ['sign-pdf', 'compress-pdf', 'protect-pdf', 'repair-pdf'],
    seo: {
      title: 'Edit PDF Free Online — Text & Forms | allmytools.app',
      h1: 'Edit & Annotate PDF',
      metaDescription:
        'Edit PDFs locally: insert text, whiteout, highlight, draw, add images, and fill or flatten AcroForms. Zero uploads.',
      highlights: ['Text, Whiteout & Highlight', 'Freehand Draw, Shapes & Images', 'Interactive AcroForm Filler', 'Full Undo / Redo Stack'],
      howToSteps: [
        { title: 'Load your PDF privately', body: 'Renders crisp page previews locally and automatically detects any interactive AcroForm fields.' },
        { title: 'Annotate, whiteout & fill forms', body: 'Add text, mask typos with Whiteout, highlight clauses, draw ink, insert PNG/JPG graphics, or fill form inputs directly.' },
        { title: 'Save crisp vector PDF', body: 'All text, vector lines, and form values write natively into the PDF structure with optional form flattening.' },
      ],
      edgeCases: [
        { title: 'Whiteout + Text replacement', body: 'Cover outdated dates or figures with a clean opaque Whiteout box and place matching text directly on top.' },
        { title: 'Unicode & multilingual annotations', body: 'Supports Latin, Hindi, Japanese, and accented text via automatic high-DPI glyph stamping.' },
      ],
      qa: [
        { q: 'Does Edit PDF work on interactive government or HR forms?', a: 'Yes—AcroForm text inputs, checkboxes, radio buttons, and dropdowns appear in the sidebar and can optionally be flattened on export.' },
        { q: 'Is there a page or hourly task limit?', a: 'No. Edit unlimited PDFs locally with zero hourly throttles or paywalls.' },
      ],
    },
  },
  {
    id: 'pdf-crop',
    slug: 'crop-pdf',
    name: 'Crop PDF & Trim Margins',
    shortName: 'Crop PDF',
    tagline: '8-handle visual crop box, auto-trim whitespace & lossless CropBox',
    description:
      'Crop PDF pages visually with an interactive 8-handle overlay, 1-click Auto-Detect Content Margins to strip white borders, mm/in/pt readouts, and lossless CropBox + MediaBox updates.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'crop',
    engines: [],
    chainTargets: ['compress-pdf', 'merge-pdf', 'pdf-to-jpg'],
    seo: {
      title: 'Crop PDF Free — Visual & Auto-Trim | allmytools.app',
      h1: 'Crop PDF & Trim Margins',
      metaDescription:
        'Trim PDF whitespace and crop margins losslessly with 8-handle framing, 1-click Auto-Trim, and per-page or batch ranges. Zero uploads.',
      highlights: ['1-Click Auto-Trim Whitespace', '8-Handle Visual Framing', 'Lossless Vector CropBox', 'All / Current / Odd / Even Scope'],
      howToSteps: [
        { title: 'Open your PDF locally', body: 'Inspect exact page dimensions in millimeters, inches, or PDF points.' },
        { title: 'Drag handles or click Auto-Trim', body: 'Drag the Signal Vermilion crop box or click Auto-Trim Whitespace to snap tightly around page ink bounds.' },
        { title: 'Apply across chosen pages', body: 'Update All Pages, Current Page, Odd/Even spreads, or a custom range losslessly without re-encoding vector text.' },
      ],
      edgeCases: [
        { title: 'Zero quality loss on vector text', body: 'Updates both /CropBox and /MediaBox natively so typography and diagrams remain 100% vector-sharp.' },
        { title: 'Book & journal odd/even gutters', body: 'Crop odd and even pages separately to eliminate asymmetric binding margins on scanned books.' },
      ],
      qa: [
        { q: 'Does Auto-Trim work on academic papers and slides?', a: 'Yes—it scans rendered ink pixels to calculate tight whitespace margins automatically with clean breathing padding.' },
        { q: 'Does cropping reduce PDF print sharpness?', a: 'Never. Cropping adjusts PDF page boxes losslessly without rasterizing fonts or vector paths.' },
      ],
    },
  },
  {
    id: 'pdf-redact',
    slug: 'redact-pdf',
    name: 'Redact PDF (Permanent)',
    shortName: 'Redact PDF',
    tagline: 'Local PII auto-detector & irreversible pixel-burn sanitization',
    description:
      'Permanently redact confidential text and regions in PDFs locally. Auto-detect emails, phone numbers, SSNs, credit cards, and custom keywords, then irreversibly burn redacted pages to 200/300 DPI rasters + scrub XMP metadata so text cannot be copy-pasted.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'redact',
    engines: [],
    chainTargets: ['protect-pdf', 'compress-pdf', 'repair-pdf'],
    seo: {
      title: 'Redact PDF Permanently — Local PII Scan | allmytools.app',
      h1: 'Permanently Redact PDF',
      metaDescription:
        'Permanently black out confidential PDF data in your browser. Local PII detection, irreversible raster burn, and XMP scrub. Zero uploads.',
      highlights: ['True Irreversible Pixel Burn', 'Local PII Auto-Detector', 'Zero-Leak Text Verification', 'Full Info + XMP Scrub'],
      howToSteps: [
        { title: 'Load sensitive files strictly offline', body: 'Legal filings, medical records, and tax returns never leave your computer.' },
        { title: 'Auto-scan PII or draw blackout zones', body: 'Click Scan All PII or search any name/keyword across pages, or drag custom blackout rectangles directly on the page.' },
        { title: 'Burn & verify zero text leakage', body: 'Redacted pages flatten irreversibly at 200/300 DPI while untouched pages remain crisp vectors—verified to 0 leaked characters.' },
      ],
      edgeCases: [
        { title: 'Why fake black boxes leak secrets', body: 'Drawing a black rectangle in a basic editor leaves underlying text selectable via Ctrl+A. Selective pixel burn destroys the text layer completely.' },
        { title: 'Hidden metadata sanitization', body: 'Strips Author, Creator, Title, and XML /Metadata streams automatically so redacted identities cannot leak in document properties.' },
      ],
      qa: [
        { q: 'Can anyone highlight or copy text underneath a redaction?', a: 'No. Redacted pages are rendered to clean pixels with black bars burned in and verified to 0 extractable text bytes.' },
        { q: 'Do unredacted pages stay searchable vectors?', a: 'Yes! Selective raster burn only flattens pages that contain redactions, preserving vector crispness everywhere else.' },
      ],
    },
  },
  {
    id: 'pdf-to-markdown',
    slug: 'pdf-to-markdown',
    name: 'PDF to Markdown & Text',
    shortName: 'PDF to Markdown',
    tagline: 'LLM-ready Markdown, Plain Text, HTML, JSON & CSV tables locally',
    description:
      'Convert PDFs into structured Markdown (.md), Plain Text (.txt), HTML, JSON, and CSV tables directly in your browser. Automatically infers headings from font hierarchy, joins hyphenated line wraps, detects tables, and estimates LLM token counts.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'markdown',
    engines: [],
    chainTargets: ['pdf-to-jpg', 'compress-pdf', 'edit-pdf'],
    seo: {
      title: 'PDF to Markdown & Text Free — LLM Ready | allmytools.app',
      h1: 'Convert PDF to Markdown & Text',
      metaDescription:
        'Extract Markdown, plain text, HTML, JSON, and CSV tables from PDFs locally, with heading detection, de-hyphenation, and token counts.',
      highlights: ['Heading & List Reconstruction', 'Pipe Tables + CSV Export', 'Live LLM Token Counter', '1-Click Copy for AI Prompts'],
      howToSteps: [
        { title: 'Drop any text-based PDF', body: 'Research papers, manuals, and reports parse off-thread in your browser with zero uploads.' },
        { title: 'Tune layout heuristics live', body: 'Toggle heading inference, table extraction, wrapped line joining, and page separators with instant preview.' },
        { title: 'Copy or export .MD / .TXT / .CSV', body: 'Copy straight to Obsidian, Notion, or LLM prompts, or download Markdown, Plain Text, HTML, JSON, or CSV tables.' },
      ],
      edgeCases: [
        { title: 'De-hyphenation & wrap cleanup', body: 'Rejoins hard-wrapped PDF paragraphs and removes end-of-line split hyphens for clean prose.' },
        { title: 'Structured table CSV export', body: 'Multi-column aligned blocks convert to Markdown pipe tables and export cleanly as downloadable .CSV spreadsheets.' },
      ],
      qa: [
        { q: 'Why convert PDF to Markdown for AI workflows?', a: 'Clean Markdown preserves headings, lists, and tables while cutting noisy layout tokens—improving accuracy in RAG and LLM chats.' },
        { q: 'Does it work on password-protected PDFs?', a: 'Yes—enter your password locally in RAM to unlock and extract without uploading.' },
      ],
    },
    presets: [
      { slug: 'pdf-to-text', defaultConfig: { format: 'txt' }, seoKey: 'preset.pdf_to_text' },
      { slug: 'pdf-to-html', defaultConfig: { format: 'html' }, seoKey: 'preset.pdf_to_html' },
      { slug: 'pdf-to-json', defaultConfig: { format: 'json' }, seoKey: 'preset.pdf_to_json' },
    ],
  },
  {
    id: 'pdf-compare',
    slug: 'compare-pdf',
    name: 'Compare PDF (Visual Diff)',
    shortName: 'Compare PDF',
    tagline: 'Pixel overlay diff, side-by-side sync & LCS text diff report',
    description:
      'Compare two PDF versions privately inside your browser with pixel-by-pixel visual overlay highlighting, synchronized side-by-side page views, line-by-line LCS text diffs, and downloadable Markdown diff reports.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 2,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'compare',
    engines: [],
    chainTargets: ['merge-pdf', 'edit-pdf', 'compress-pdf'],
    seo: {
      title: 'Compare PDF Side-by-Side & Diff Free | allmytools.app',
      h1: 'Compare PDF Documents',
      metaDescription:
        'Compare two PDF versions locally with pixel overlay heatmaps, side-by-side sync, LCS text diff, and Markdown reports. Zero uploads.',
      highlights: ['Pixel Overlay Diff Heatmap', 'Side-by-Side Synced Viewer', 'Line-by-Line LCS Text Diff', 'Export Markdown Diff Report'],
      howToSteps: [
        { title: 'Load Original (A) and Revised (B)', body: 'Drop two contract, spec, or layout revisions—or click Try Sample Comparison to see a live v1 vs v2 diff.' },
        { title: 'Inspect visual & text changes', body: 'Switch between Pixel Overlay Diff (added emerald / removed vermilion), Side-by-Side, and Text Diff views.' },
        { title: 'Export shareable diff report', body: 'Tune pixel sensitivity and export a page-by-page Markdown diff changelog locally.' },
      ],
      edgeCases: [
        { title: 'Catches visual & font tweaks', body: 'Pixel overlay detects moved logos, changed figures, and subtle layout shifts that text-only comparators miss.' },
        { title: 'Safe for NDAs & legal redlines', body: 'Confidential M&A agreements and patent drafts never leave browser RAM.' },
      ],
      qa: [
        { q: 'What do the colors in Visual Overlay Diff mean?', a: 'Signal Vermilion marks content removed from Document A; Emerald marks newly added content in Document B; unchanged areas dim cleanly.' },
        { q: 'Can I compare PDFs with different page counts?', a: 'Yes—extra pages in either document are clearly flagged and included in the exported diff report.' },
      ],
    },
  },
  {
    id: 'pdf-repair',
    slug: 'repair-pdf',
    name: 'Repair, Flatten & Inspect PDF',
    shortName: 'Repair & Flatten',
    tagline: 'QPDF XRef repair, form/page flatten & Info/XMP metadata editor',
    description:
      'Repair corrupted PDF cross-reference tables via QPDF 12.4.4 WASM, inspect internal structure (version, images, bookmarks, forms, XMP), flatten interactive forms or pages, and edit or scrub metadata locally.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'repair',
    engines: [
      {
        name: 'qpdf-wasm',
        url: RUNTIME_CHECKSUMS['qpdf-wasm'].url,
        localUrl: RUNTIME_CHECKSUMS['qpdf-wasm'].url,
        sha256: RUNTIME_CHECKSUMS['qpdf-wasm'].sha256,
        sizeBytes: RUNTIME_CHECKSUMS['qpdf-wasm'].sizeBytes,
        kind: 'wasm',
      },
    ],
    chainTargets: ['compress-pdf', 'protect-pdf', 'merge-pdf'],
    seo: {
      title: 'Repair, Flatten & Inspect PDF Free | allmytools.app',
      h1: 'Repair, Flatten & Inspect PDF',
      metaDescription:
        'Repair damaged PDF XRef tables with QPDF WASM, flatten forms or pages, inspect diagnostics, and edit or scrub Info/XMP metadata locally.',
      highlights: ['QPDF 12.4.4 XRef Recovery', 'Form & Print-Safe Flattening', 'Deep Diagnostic Inspector', 'Info + XMP Metadata Editor'],
      howToSteps: [
        { title: 'Drop your PDF for instant diagnosis', body: 'Inspect PDF version, dimensions, linearization, embedded image weight, bookmarks, form fields, and XMP status locally.' },
        { title: 'Choose Repair, Flatten, or Metadata', body: 'Rebuild damaged streams via QPDF, flatten forms/pages so nothing shifts in print, or edit/scrub hidden document properties.' },
        { title: 'Export clean compliant PDF', body: 'Download a validated, Fast Web View–linearized PDF ready for portals, printers, or archives.' },
      ],
      edgeCases: [
        { title: 'Unreadable bank & portal exports', body: 'QPDF reconstructs broken trailer dictionaries and corrupted cross-reference streams automatically.' },
        { title: 'Print-safe flattening', body: 'Choose Vector Form Flatten to lock AcroForm values, or 150–300 DPI Raster Flatten to bake complex transparencies and fonts.' },
      ],
      qa: [
        { q: 'When should I flatten a PDF?', a: 'Flatten after filling out a tax or HR form so recipients cannot accidentally alter field inputs or see missing font substitutions.' },
        { q: 'Can I completely wipe Author and Creator tags?', a: 'Yes—open the Metadata tab and click Scrub All Info & XMP to strip both the Info dictionary and XML metadata stream.' },
      ],
    },
    presets: [
      { slug: 'flatten-pdf', defaultConfig: { mode: 'flatten' }, seoKey: 'preset.flatten_pdf' },
      { slug: 'edit-pdf-metadata', defaultConfig: { mode: 'metadata' }, seoKey: 'preset.edit_pdf_metadata' },
    ],
  },
  {
    id: 'scan-to-pdf',
    slug: 'scan-to-pdf',
    name: 'Scan to PDF',
    shortName: 'Scan to PDF',
    tagline: 'Camera capture, auto-crop, and multi-page PDF',
    description:
      'Scan documents with your camera or photos and build a multi-page PDF locally. Auto-detects page edges with draggable 4-corner perspective correction, Magic Color illumination cleanup, and zero cloud relays.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp'],
    maxFileSizeMB: 50,
    mobileMaxFileSizeMB: 25,
    maxBatchCount: 50,
    requiresCOI: false,
    permissions: ['camera'],
    sampleAssetUrl: '/samples/sample-document-page.jpg',
    sampleAssetName: 'sample-document-page.jpg',
    icon: 'scan',
    engines: [],
    chainTargets: ['ocr-pdf', 'compress-pdf', 'jpg-to-pdf'],
    seo: {
      title: 'Scan to PDF Free — Camera Local | allmytools.app',
      h1: 'Scan Documents to PDF',
      metaDescription:
        'Scan paper documents with your camera or photos into multi-page PDF locally. 4-corner perspective flatten, Magic Color cleanup, zero watermarks.',
      highlights: ['4-Corner Perspective Crop', 'Magic Color Shadow Removal', 'HD Camera & Photo Batch', 'Zero Watermarks'],
      howToSteps: [
        { title: 'Capture or drop photos', body: 'Open your device camera or drop up to 50 document photos directly in the browser.' },
        { title: 'Adjust corners & enhance', body: 'Auto-crop detects page boundaries; fine-tune all 4 corners manually and apply Magic Color, Clean Document, or Crisp B&W.' },
        { title: 'Export & optionally OCR', body: 'Download a multi-page A4, Letter, or fit-to-scan PDF, then chain straight into OCR PDF for searchable text.' },
      ],
      edgeCases: [
        { title: 'Manual 4-corner perspective refinement', body: 'On low-contrast desks or tilted pages, click Adjust Crop on any page to drag each corner handle precisely and re-flatten perspective.' },
        { title: 'Shadows & colored ink preservation', body: 'Magic Color normalizes uneven lighting into pure white paper while keeping blue signatures, logos, and colored stamps crisp.' },
      ],
      qa: [
        { q: 'Do I need a mobile app or QR cloud relay?', a: 'No. Capture straight from your browser camera or drop existing photos—zero cloud relays and zero CamScanner-style watermarks.' },
        { q: 'Can I make my scanned PDF searchable?', a: 'Yes. After exporting, click Continue in OCR PDF for instant zero-copy handoff to add a word-positioned searchable text layer.' },
      ],
    },
    presets: [{ slug: 'scan-receipts-to-pdf', defaultConfig: { filter: 'bw', autoCrop: true }, seoKey: 'preset.scan_receipts' }],
  },
  {
    id: 'pdf-forms',
    slug: 'pdf-forms',
    name: 'PDF Forms',
    shortName: 'PDF Forms',
    tagline: 'Fill AcroForms on the page or create interactive fields',
    description:
      'Fill existing PDF AcroForms directly on the page or drag to place interactive text, multiline, date, checkbox, radio, dropdown, and list fields locally—with JSON data import/export and optional flatten.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-form.pdf',
    sampleAssetName: 'sample-form.pdf',
    icon: 'forms',
    engines: [],
    chainTargets: ['sign-pdf', 'edit-pdf', 'protect-pdf'],
    seo: {
      title: 'PDF Forms Free — Fill & Create | allmytools.app',
      h1: 'Fill and Create PDF Forms',
      metaDescription:
        'Fill PDF AcroForms directly on the page or design interactive text, checkbox, radio, dropdown, and list fields locally. JSON import/export & flatten.',
      highlights: ['On-Page WYSIWYG Fill', 'Drag, Move & Resize Fields', 'JSON Data Import / Export', 'Optional Flatten Lock'],
      howToSteps: [
        { title: 'Drop any PDF form', body: 'Existing interactive AcroForm fields highlight directly on the page and sync with the side inspector.' },
        { title: 'Fill values or design fields', body: 'Type, check, or select directly on the document—or switch to Add Fields to drag, resize, and configure new interactive controls.' },
        { title: 'Save, flatten, or export JSON', body: 'Download an editable fillable PDF, lock values with Flatten, or export reusable form data as JSON.' },
      ],
      edgeCases: [
        { title: 'Non-interactive flat PDFs', body: 'For flat or scanned forms without existing AcroFields, switch to Add Fields and drag rectangles over each blank to build a fully fillable PDF.' },
        { title: 'Cross-viewer appearance streams', body: 'All filled values regenerate native PDF appearance streams so entries display consistently in Chrome, Safari, Apple Preview, and Adobe Reader.' },
      ],
      qa: [
        { q: 'Can I reuse my form entries across copies?', a: 'Yes. Use Export JSON to save filled field data locally and Import JSON anytime to auto-populate matching forms in one click.' },
        { q: 'Should I flatten the form before sending?', a: 'Enable Flatten after fill when submitting final applications so recipients see locked text that cannot be accidentally modified.' },
      ],
    },
    presets: [
      { slug: 'create-fillable-pdf', defaultConfig: { mode: 'create' }, seoKey: 'preset.create_fillable_pdf' },
      { slug: 'fill-pdf-form', defaultConfig: { mode: 'fill' }, seoKey: 'preset.fill_pdf_form' },
    ],
  },
  {
    id: 'ocr-pdf',
    slug: 'ocr-pdf',
    name: 'OCR PDF',
    shortName: 'OCR PDF',
    tagline: 'Searchable PDFs with word-positioned multi-language OCR',
    description:
      'Convert scanned PDFs into searchable, copy-pasteable documents locally with word-aligned Tesseract WASM OCR. Supports dual-language recognition, visual word overlay inspection, and zero uploads.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 120,
    mobileMaxFileSizeMB: 40,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-scanned.pdf',
    sampleAssetName: 'sample-scanned.pdf',
    icon: 'ocr',
    engines: [],
    chainTargets: ['pdf-to-markdown', 'compress-pdf', 'pdf-forms'],
    seo: {
      title: 'OCR PDF Free — Searchable Local | allmytools.app',
      h1: 'OCR PDF to Searchable Text',
      metaDescription:
        'Make scanned PDFs searchable locally with word-positioned multi-language OCR. Preserves original layout, visual overlay verification, zero uploads.',
      highlights: ['Pixel-Aligned Word Layer', 'Dual-Language Recognition', 'Visual Confidence Overlay', 'Native Pages Preserved'],
      howToSteps: [
        { title: 'Drop a scanned PDF', body: 'Pages are analyzed locally so image-only scans are detected automatically while native text pages stay crisp.' },
        { title: 'Select language & options', body: 'Pick a primary language plus an optional secondary language (e.g., English + Spanish or Japanese + English) and scan enhancement.' },
        { title: 'Inspect & download searchable PDF', body: 'Preview aligned word boxes, search or copy extracted text, download .txt, or save the searchable PDF.' },
      ],
      edgeCases: [
        { title: 'Mixed native & scanned documents', body: 'Pages that already contain selectable text are preserved untouched by default, or toggle Force OCR to re-recognize every page.' },
        { title: 'Self-hosted offline language packs', body: 'Language data loads strictly from same-origin encrypted storage with SHA-256 verified WASM binaries and caches locally for offline reuse.' },
      ],
      qa: [
        { q: 'Will my scanned PDF look the same after OCR?', a: 'Yes. Original page graphics, stamps, and bookmarks stay completely untouched while an invisible, horizontally scaled word layer is positioned beneath every word.' },
        { q: 'Can I OCR bilingual documents offline?', a: 'Yes. Choose both a primary and secondary language from 7 self-hosted packs (English, Spanish, German, French, Portuguese, Hindi, Japanese) with zero cloud uploads.' },
      ],
    },
    presets: [{ slug: 'make-pdf-searchable', defaultConfig: { lang: 'eng', dpi: 220, forceOcr: false }, seoKey: 'preset.make_pdf_searchable' }],
  },
  {
    id: 'image-compress',
    slug: 'compress-image',
    name: 'Compress Image',
    shortName: 'Compress Image',
    tagline: 'Exact Target-KB search, TinyPNG-class PNG-8, WebP/AVIF & live SSIM',
    description:
      'Compress JPG, PNG, WebP, and AVIF images locally with exact Target-KB binary search (20KB–500KB), 256-color quantized PNG-8 with alpha transparency, live perceptual SSIM scoring, split-loupe QA, and 100-image batch ZIP or folder export.',
    category: 'image',
    phase: 2,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/bmp', 'image/gif', 'image/svg+xml'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp', '.gif', '.svg'],
    maxFileSizeMB: 50,
    mobileMaxFileSizeMB: 25,
    maxBatchCount: 100,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-portrait.jpg',
    sampleAssetName: 'sample-portrait.jpg',
    icon: 'compress',
    engines: [],
    chainTargets: ['resize-image', 'convert-image', 'exif-viewer', 'jpg-to-pdf'],
    defaultConfig: { mode: 'smart', format: 'auto', quality: 82 },
    seo: {
      title: 'Compress Image Free — Target KB & SSIM | allmytools.app',
      h1: 'Compress Images to Exact KB',
      metaDescription:
        'Shrink JPG, PNG, WebP, and AVIF locally with Target-KB binary search, quantized PNG-8 alpha, live SSIM quality score, and 100-image batch export.',
      highlights: ['Exact Target-KB (20KB–500KB)', 'Quantized PNG-8 with Alpha', 'Live Perceptual SSIM Score', '100-Image Batch ZIP / Folder'],
      howToSteps: [
        { title: 'Drop up to 100 photos locally', body: 'Accepts JPG, PNG, WebP, AVIF, BMP, GIF, and SVG directly inside browser memory with zero uploads.' },
        { title: 'Pick Quality Slider or Target KB', body: 'Use exact Target-KB binary search for strict visa/form portals, or tune visual quality, PNG-8 palette size, and WebP/AVIF codec live.' },
        { title: 'Verify SSIM & export batch', body: 'Inspect pixel fidelity with the Split-Loupe comparator and SSIM score, then download individually, as a .ZIP, or straight into a local folder.' },
      ],
      edgeCases: [
        { title: 'True PNG-8 quantization with alpha', body: 'Standard browser canvas PNG exports often grow larger. Our 4D RGBA Median-Cut quantizer + Floyd-Steinberg dithering shrinks PNGs 60–80% while preserving crisp transparency.' },
        { title: 'Extreme 20KB–50KB portal ceilings', body: 'When quality alone hits a floor, optional smart Lanczos-3 downscaling guarantees landing cleanly underneath strict exam or government KB limits.' },
      ],
      qa: [
        { q: 'Does image compression upload my photos to a server?', a: 'Never. All encoding, PNG-8 quantization, and SSIM scoring execute strictly in local browser memory with 0 bytes uploaded.' },
        { q: 'How many images can I compress at once?', a: 'Up to 100 images per batch on desktop (20 on mobile) with single-click ZIP download or direct Save to Local Folder—no 20-file TinyPNG limits.' },
      ],
    },
    presets: [
      { slug: 'compress-image-to-20kb', defaultConfig: { mode: 'target-kb', targetKB: 20, format: 'jpeg' }, seoKey: 'preset.img_compress_20kb' },
      { slug: 'compress-image-to-50kb', defaultConfig: { mode: 'target-kb', targetKB: 50, format: 'jpeg' }, seoKey: 'preset.img_compress_50kb' },
      { slug: 'compress-image-to-100kb', defaultConfig: { mode: 'target-kb', targetKB: 100, format: 'jpeg' }, seoKey: 'preset.img_compress_100kb' },
      { slug: 'compress-image-to-200kb', defaultConfig: { mode: 'target-kb', targetKB: 200, format: 'jpeg' }, seoKey: 'preset.img_compress_200kb' },
      { slug: 'compress-jpg', defaultConfig: { mode: 'smart', format: 'jpeg', quality: 80 }, seoKey: 'preset.img_compress_jpg' },
      { slug: 'compress-png', defaultConfig: { mode: 'smart', format: 'png8', quality: 85 }, seoKey: 'preset.img_compress_png' },
      { slug: 'compress-webp', defaultConfig: { mode: 'smart', format: 'webp', quality: 80 }, seoKey: 'preset.img_compress_webp' },
    ],
  },
  {
    id: 'image-convert',
    slug: 'convert-image',
    name: 'Image Converter',
    shortName: 'Convert Image',
    tagline: 'Batch convert WebP, PNG, JPG, AVIF, SVG, BMP & multi-size ICO',
    description:
      'Convert up to 100 images locally between WebP, JPG, lossless PNG, quantized PNG-8, AVIF, BMP, multi-size ICO, and high-DPI SVG rasterization with custom transparency fill, print DPI headers, and zero uploads.',
    category: 'image',
    phase: 2,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/bmp', 'image/gif', 'image/svg+xml', 'image/x-icon'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp', '.gif', '.svg', '.ico'],
    maxFileSizeMB: 50,
    mobileMaxFileSizeMB: 25,
    maxBatchCount: 100,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-product.jpg',
    sampleAssetName: 'sample-product.jpg',
    icon: 'convert',
    engines: [],
    chainTargets: ['compress-image', 'resize-image', 'remove-background', 'jpg-to-pdf'],
    defaultConfig: { format: 'webp', quality: 90 },
    seo: {
      title: 'Image Converter Free — WebP, PNG, JPG | allmytools.app',
      h1: 'Convert Image Formats Locally',
      metaDescription:
        'Convert up to 100 images between WebP, JPG, PNG, PNG-8, AVIF, SVG, BMP, and multi-size ICO in your browser with zero uploads or daily caps.',
      highlights: ['WebP, JPG, PNG, AVIF, BMP & ICO', 'Crisp 1×–8× SVG Rasterizer', 'Custom Alpha Matte Fill', '100-Image Batch ZIP / Folder'],
      howToSteps: [
        { title: 'Drop any images or SVGs', body: 'Mix JPG, PNG, WebP, AVIF, BMP, GIF, and SVG files up to 100 items in one local batch.' },
        { title: 'Pick target format & fill', body: 'Choose WebP, JPG, PNG, PNG-8, AVIF, BMP, or multi-size ICO; pick a clean background matte when flattening transparency to JPG.' },
        { title: 'Download instantly or save folder', body: 'Save individual converted files, stream a local .ZIP archive, or write directly to a folder with zero server waits.' },
      ],
      edgeCases: [
        { title: 'Clean transparent-to-JPG conversion', body: 'Choose pure white, carbon black, or any custom hex fill so transparent PNGs never turn ugly solid black when saved as JPG.' },
        { title: 'Crisp high-DPI SVG rasterization', body: 'Scale vector SVGs up to 8× before rasterizing to PNG or WebP so logos stay razor-sharp on Retina displays.' },
      ],
      qa: [
        { q: 'Are there daily conversion limits like CloudConvert?', a: 'No. Convert unlimited batches of up to 100 images at a time locally with zero daily minutes or credit limits.' },
        { q: 'Does converting to JPG or PNG support 300 DPI print metadata?', a: 'Yes. Open Print DPI options in the inspector to embed exact 72, 150, 300, or 600 DPI into JFIF/pHYs headers.' },
      ],
    },
    presets: [
      { slug: 'webp-to-jpg', defaultConfig: { format: 'jpeg', quality: 92 }, seoKey: 'preset.conv_webp_to_jpg' },
      { slug: 'webp-to-png', defaultConfig: { format: 'png' }, seoKey: 'preset.conv_webp_to_png' },
      { slug: 'png-to-jpg', defaultConfig: { format: 'jpeg', quality: 92 }, seoKey: 'preset.conv_png_to_jpg' },
      { slug: 'jpg-to-png', defaultConfig: { format: 'png' }, seoKey: 'preset.conv_jpg_to_png' },
      { slug: 'png-to-webp', defaultConfig: { format: 'webp', quality: 88 }, seoKey: 'preset.conv_png_to_webp' },
      { slug: 'jpg-to-webp', defaultConfig: { format: 'webp', quality: 86 }, seoKey: 'preset.conv_jpg_to_webp' },
      { slug: 'svg-to-png', defaultConfig: { format: 'png', svgScale: 4 }, seoKey: 'preset.conv_svg_to_png' },
    ],
  },
  {
    id: 'image-resize',
    slug: 'resize-image',
    name: 'Resize Image (Lanczos-3)',
    shortName: 'Resize Image',
    tagline: 'Lanczos-3 sharp scaling, px/%/cm/mm/in, 300 DPI & social presets',
    description:
      'Resize up to 100 images locally with true separable Lanczos-3 and Mitchell-Netravali resampling, px/%/cm/mm/inch units, exact 300 DPI JFIF/pHYs injection, Unsharp Mask clarity, and social/e-commerce presets.',
    category: 'image',
    phase: 2,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/bmp', 'image/gif', 'image/svg+xml'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp', '.gif', '.svg'],
    maxFileSizeMB: 50,
    mobileMaxFileSizeMB: 25,
    maxBatchCount: 100,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-portrait.jpg',
    sampleAssetName: 'sample-portrait.jpg',
    icon: 'resize',
    engines: [],
    chainTargets: ['compress-image', 'crop-image', 'convert-image', 'jpg-to-pdf'],
    defaultConfig: { unit: 'px', width: 1080, height: 1080, lockAspect: true, fit: 'contain', dpi: 300 },
    seo: {
      title: 'Resize Image Free — Lanczos-3 & DPI | allmytools.app',
      h1: 'Resize Images with Lanczos-3 Precision',
      metaDescription:
        'Resize up to 100 images locally by px, %, cm, mm, or inches using sharp Lanczos-3 resampling, 300 DPI metadata injection, and social presets.',
      highlights: ['True Lanczos-3 Resampling', 'px, %, cm, mm & Inches + DPI', 'Fit, Fill, Pad & Exact Modes', '100-Image Batch ZIP / Folder'],
      howToSteps: [
        { title: 'Add up to 100 images', body: 'Drop photos, screenshots, or product catalogs locally with automatic EXIF orientation handling.' },
        { title: 'Set dimensions, units & fit', body: 'Pick a 1-click social/print preset or enter exact px, %, cm, mm, or inches with 72–600 DPI embedding.' },
        { title: 'Resample & download crisp files', body: 'Premultiplied-alpha Lanczos-3 + optional Unsharp Mask exports razor-sharp images with zero dark edge halos.' },
      ],
      edgeCases: [
        { title: 'Why Lanczos-3 beats canvas scaling', body: 'Default browser canvas downscaling blurs fine typography and product edges. Separable 2-pass Lanczos-3 preserves crisp detail cleanly.' },
        { title: 'Print-ready physical dimensions', body: 'Entering 35×45 mm at 300 DPI automatically computes exact pixels (413×531) and injects JFIF/pHYs DPI headers for print shops.' },
      ],
      qa: [
        { q: 'Does resizing transparent PNGs create dark borders?', a: 'No. Our Lanczos-3 resampler operates in premultiplied alpha space so transparent edges stay completely clean.' },
        { q: 'Can I batch resize 100 product photos to 2000×2000px?', a: 'Yes—select the Amazon 2000px preset (Pad mode), drop up to 100 files, and export one ZIP or save straight to a local folder.' },
      ],
    },
    presets: [
      { slug: 'resize-image-for-instagram', defaultConfig: { unit: 'px', width: 1080, height: 1080, lockAspect: false, fit: 'cover' }, seoKey: 'preset.resize_instagram' },
    ],
  },
  {
    id: 'image-crop',
    slug: 'crop-image',
    name: 'Crop, Rotate & Circle Mask',
    shortName: 'Crop Image',
    tagline: '8-handle visual crop, straighten, flip & transparent circle avatars',
    description:
      'Crop images locally with an interactive 8-handle frame, Rule of Thirds and Golden Ratio guides, locked social aspect ratios, micro-straightening (-45° to +45°), 90° rotation, flip, and transparent circle/rounded PNG masks.',
    category: 'image',
    phase: 2,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/bmp', 'image/gif'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp', '.gif'],
    maxFileSizeMB: 50,
    mobileMaxFileSizeMB: 25,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-portrait.jpg',
    sampleAssetName: 'sample-portrait.jpg',
    icon: 'crop',
    engines: [],
    chainTargets: ['resize-image', 'compress-image', 'remove-background', 'convert-image'],
    defaultConfig: { aspect: 'free', shape: 'rect' },
    seo: {
      title: 'Crop & Rotate Image Free — Circle PNG | allmytools.app',
      h1: 'Crop, Straighten & Mask Images',
      metaDescription:
        'Crop photos visually with 8 handles, locked aspect ratios, straighten slider, flip/rotate, and transparent circle avatar PNG export. Zero uploads.',
      highlights: ['8-Handle Interactive Frame', 'Circle & Rounded PNG Masks', 'Auto-Zoom Horizon Straighten', 'Rule of Thirds & Golden Grid'],
      howToSteps: [
        { title: 'Open your photo locally', body: 'Drop or paste an image directly into browser memory—zero uploads, native resolution.' },
        { title: 'Frame, straighten, or mask', body: 'Drag any of the 8 crop handles, lock an aspect ratio (1:1, 4:5, 16:9, 9:16), level tilted horizons, or select Circle PNG.' },
        { title: 'Export at full pixel clarity', body: 'Download crisp PNG, JPG, or WebP immediately or chain straight to Resize or Compress Image.' },
      ],
      edgeCases: [
        { title: 'Zero corner gaps when straightening', body: 'Fine horizon straightening automatically applies minimal inscribed zoom so rotated photos never show black corner wedges.' },
        { title: 'Transparent circle profile avatars', body: 'Circle and Rounded modes automatically switch export to lossless transparent RGBA PNG.' },
      ],
      qa: [
        { q: 'Does cropping reduce my image resolution outside the crop?', a: 'No. We slice exact native pixels from your original image with zero artificial downscaling.' },
        { q: 'Can I make a transparent circular profile picture?', a: 'Yes—select Circle PNG under Crop Mask Shape and download a crisp transparent PNG ready for LinkedIn, Slack, or GitHub.' },
      ],
    },
    presets: [
      { slug: 'crop-image-circle', defaultConfig: { aspect: '1:1', shape: 'circle' }, seoKey: 'preset.crop_circle' },
    ],
  },
  {
    id: 'image-exif',
    slug: 'exif-viewer',
    name: 'EXIF, GPS & C2PA Privacy Stripper',
    shortName: 'EXIF & GPS Stripper',
    tagline: 'Inspect hidden GPS/EXIF/C2PA tags & strip losslessly (0% re-encode)',
    description:
      'Inspect hidden camera EXIF, GPS coordinates, timestamps, IPTC, XMP, and AI C2PA labels locally, then strip all metadata losslessly at the binary container level (0% pixel re-encoding) while preserving ICC color profiles.',
    category: 'image',
    phase: 2,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp'],
    maxFileSizeMB: 50,
    mobileMaxFileSizeMB: 25,
    maxBatchCount: 100,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-portrait.jpg',
    sampleAssetName: 'sample-portrait.jpg',
    icon: 'exif',
    engines: [],
    chainTargets: ['compress-image', 'convert-image', 'resize-image'],
    defaultConfig: { autoStrip: false },
    seo: {
      title: 'EXIF Viewer & GPS Remover — Lossless | allmytools.app',
      h1: 'Inspect & Losslessly Strip EXIF & GPS',
      metaDescription:
        'View hidden EXIF, GPS location, XMP, and AI C2PA tags in JPG, PNG, and WebP, and wipe metadata losslessly without re-encoding pixels. Zero uploads.',
      highlights: ['100% Lossless Binary Scrub', 'GPS Coordinate Risk Audit', 'AI / C2PA Tag Detector', 'Keeps ICC Color & Print DPI'],
      howToSteps: [
        { title: 'Drop photos privately', body: 'Your photos and hidden GPS coordinates stay strictly inside browser RAM—zero third-party map tiles or server uploads.' },
        { title: 'Audit EXIF, GPS & AI labels', body: 'Review camera make/serial, capture timestamps, exact GPS latitude/longitude, XMP, IPTC, and C2PA Content Credentials.' },
        { title: 'Wipe metadata with 0% pixel loss', body: 'Remove sensitive binary container blocks while keeping compressed image data and Display-P3 ICC profiles intact.' },
      ],
      edgeCases: [
        { title: 'Why binary stripping beats canvas re-save', body: 'Re-saving a JPEG through Canvas decodes and re-compresses pixels, degrading sharpness. Binary segment stripping removes APP1/APP13/APP11 blocks with zero pixel alteration.' },
        { title: 'Color-safe Display-P3 preservation', body: 'Keep ICC Color Profile stays enabled by default so iPhone P3 photos never look washed out after metadata cleanup.' },
      ],
      qa: [
        { q: 'Does inspecting GPS load an external map that leaks my location?', a: 'Never. Coordinates are displayed strictly as offline text under our zero-egress CSP—zero map tiles or external API calls fire.' },
        { q: 'Can I strip EXIF from 100 photos at once?', a: 'Yes. Drop up to 100 JPG, PNG, or WebP photos and export a clean batch ZIP or save directly to a local folder.' },
      ],
    },
    presets: [
      { slug: 'remove-exif-data', defaultConfig: { autoStrip: true }, seoKey: 'preset.remove_exif' },
    ],
  },
  {
    id: 'favicon-icon-generator',
    slug: 'favicon-generator',
    name: 'Favicon & PWA Icon Generator',
    shortName: 'Favicon Generator',
    tagline: 'Multi-size favicon.ico (16/32/48), Apple 180px, maskable 512px & HTML',
    description:
      'Generate a complete production favicon and PWA app icon kit locally using Lanczos-3 scaling: multi-size favicon.ico (16/32/48px), apple-touch-icon.png, maskable 512px icons, site.webmanifest, live light/dark tab previews, and copy-ready HTML.',
    category: 'image',
    phase: 2,
    acceptsMime: ['image/png', 'image/svg+xml', 'image/jpeg', 'image/webp'],
    acceptsExt: ['.png', '.svg', '.jpg', '.jpeg', '.webp'],
    maxFileSizeMB: 25,
    mobileMaxFileSizeMB: 15,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-product.jpg',
    sampleAssetName: 'sample-product.jpg',
    icon: 'favicon',
    engines: [],
    chainTargets: ['convert-image', 'compress-image', 'resize-image'],
    defaultConfig: { icoOnly: false },
    seo: {
      title: 'Favicon & PWA Icon Generator Free | allmytools.app',
      h1: 'Favicon & PWA App Icon Generator',
      metaDescription:
        'Build multi-size favicon.ico (16/32/48px), apple-touch-icon, maskable 512px PWA icons, site.webmanifest, and HTML tags locally with Lanczos-3 scaling.',
      highlights: ['Multi-Size favicon.ico (16/32/48)', 'iOS 180px & Maskable 512px', 'Live Light/Dark Tab Preview', 'Ready-to-Paste HTML & Manifest'],
      howToSteps: [
        { title: 'Drop your PNG, SVG, or JPG logo', body: 'Vector SVGs rasterize cleanly at 4× before Lanczos-3 downscaling for razor-sharp 16px icons.' },
        { title: 'Preview tabs & safe zones live', body: 'Adjust background color, inner padding, and corner radius while inspecting Light/Dark browser tabs and iOS/Android masks.' },
        { title: 'Download complete pack or .ICO', body: 'Export the full 9-file production ZIP (with site.webmanifest and head-tags.html) or a standalone multi-size favicon.ico.' },
      ],
      edgeCases: [
        { title: 'True multi-entry ICO container', body: 'Packs 16×16, 32×32, and 48×48 PNG-compressed frames inside a single standards-compliant favicon.ico file.' },
        { title: 'Android adaptive maskable safe zone', body: 'The generated icon-maskable-512x512.png applies 18% safe padding on a solid backdrop so circle/squircle OS masks never clip your mark.' },
      ],
      qa: [
        { q: 'Are my brand logos uploaded to generate favicons?', a: 'Never. All Lanczos-3 scaling, binary .ico encoding, and ZIP bundling run 100% locally in your browser.' },
        { q: 'Can I convert a PNG directly to a standalone favicon.ico?', a: 'Yes—click Download favicon.ico Only (or visit /png-to-ico) to get a multi-resolution 16/32/48px .ico file immediately.' },
      ],
    },
    presets: [
      { slug: 'png-to-ico', defaultConfig: { icoOnly: true }, seoKey: 'preset.png_to_ico' },
    ],
  },
  {
    id: 'image-watermark-collage',
    slug: 'watermark-image',
    name: 'Watermark, Screenshot Frame & Collage',
    shortName: 'Watermark & Collage',
    tagline: 'Tiled text/logo watermarks, macOS screenshot beautifier & photo grids',
    description:
      'Batch watermark up to 100 photos with tiled anti-theft text or logo PNGs, wrap screenshots in studio macOS frames with drop shadows, or stitch photos into collages and horizontal/vertical strips locally.',
    category: 'image',
    phase: 2,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/bmp', 'image/svg+xml'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp', '.svg'],
    maxFileSizeMB: 50,
    mobileMaxFileSizeMB: 25,
    maxBatchCount: 100,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-portrait.jpg',
    sampleAssetName: 'sample-portrait.jpg',
    secondarySampleUrl: '/samples/sample-product.jpg',
    secondarySampleName: 'sample-product.jpg',
    icon: 'collage',
    engines: [],
    chainTargets: ['compress-image', 'resize-image', 'convert-image', 'jpg-to-pdf'],
    defaultConfig: { mode: 'watermark' },
    seo: {
      title: 'Watermark Images, Frame & Collage | allmytools.app',
      h1: 'Watermark, Frame & Stitch Images Locally',
      metaDescription:
        'Batch watermark up to 100 photos with text or logos, beautify screenshots with macOS frames, or create photo collages in your browser. Zero uploads.',
      highlights: ['Tiled & 9-Anchor Batch Watermarks', 'macOS Screenshot Beautifier', 'Horizontal, Vertical & Grid Collages', 'Copy PNG or Export ZIP/Folder'],
      howToSteps: [
        { title: 'Drop one or up to 100 images', body: 'All compositing, framing, and stitching execute locally on your browser Canvas at native resolution.' },
        { title: 'Pick Watermark, Frame, or Collage', body: 'Apply diagonal anti-theft watermarks, wrap UI screenshots in studio backdrops, or stitch multiple images side-by-side.' },
        { title: 'Copy PNG or batch export', body: 'Copy directly to clipboard or export individual PNG/JPG/WebP files, a batch ZIP, or straight to a local folder.' },
      ],
      edgeCases: [
        { title: 'Logo PNG transparency preserved', body: 'Upload any transparent PNG or SVG brand mark and stamp it cleanly across 100 photos with custom opacity and rotation.' },
        { title: 'Full-resolution screenshot framing', body: 'Screenshot Beautifier preserves crisp Retina pixel detail while letting you lock 16:9, 1:1, or X/Twitter 1200×675 ratios.' },
      ],
      qa: [
        { q: 'Does watermarking add an allmytools badge or limit batch count?', a: 'Never. Your exported photos contain strictly your own text or logo with up to 100 images per local batch.' },
        { q: 'Can I stitch long mobile screenshots vertically?', a: 'Yes—switch to Collage mode and select Vertical Stitch (or open /merge-images) to join screenshots cleanly.' },
      ],
    },
    presets: [
      { slug: 'merge-images', defaultConfig: { mode: 'collage', collageLayout: 'horizontal' }, seoKey: 'preset.merge_images' },
      { slug: 'photo-collage', defaultConfig: { mode: 'collage', collageLayout: 'grid-2' }, seoKey: 'preset.photo_collage' },
      { slug: 'screenshot-beautifier', defaultConfig: { mode: 'beautify' }, seoKey: 'preset.screenshot_beautifier' },
    ],
  },
  {
    id: 'image-privacy-blur',
    slug: 'blur-faces',
    name: 'Blur Faces, Plates & Censor Photo',
    shortName: 'Blur & Censor',
    tagline: 'Irreversible pixelation, Gaussian blur, solid redact & auto EXIF wipe',
    description:
      'Permanently blur faces, license plates, emails, and sensitive areas in photos or screenshots via irreversible pixel destruction, auto face detection, and automatic GPS/EXIF metadata stripping.',
    category: 'image',
    phase: 2,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/bmp'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp'],
    maxFileSizeMB: 50,
    mobileMaxFileSizeMB: 25,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-portrait.jpg',
    sampleAssetName: 'sample-portrait.jpg',
    icon: 'blur',
    engines: [],
    chainTargets: ['exif-viewer', 'compress-image', 'convert-image'],
    defaultConfig: { effect: 'pixelate', shape: 'ellipse' },
    seo: {
      title: 'Blur Faces & Pixelate Photos Locally | allmytools.app',
      h1: 'Blur Faces, License Plates & Censor Photos',
      metaDescription:
        'Irreversibly blur faces, pixelate license plates, and redact sensitive photo regions locally with automatic GPS/EXIF metadata stripping. Zero uploads.',
      highlights: ['Auto-Detect Faces Locally', 'Pixelate, Gaussian Blur & Solid Bar', 'Irreversible Pixel Destruction', 'Auto GPS & EXIF Strip on Export'],
      howToSteps: [
        { title: 'Open a photo or screenshot locally', body: 'Your uncensored photo never touches a remote server—critical for IDs, children, vehicles, and client data.' },
        { title: 'Auto-detect faces or drag to mask', body: 'Click Auto-Detect Faces or drag rectangles/ovals over plates, badges, or text blocks.' },
        { title: 'Export censored & EXIF-clean file', body: 'Burns pixelation or solid bars permanently into pixels and scrubs hidden GPS metadata automatically.' },
      ],
      edgeCases: [
        { title: 'Irreversible pixel destruction', body: 'Unlike reversible annotation layers, pixels inside masked areas are permanently replaced before export.' },
        { title: 'Zero location leakage', body: 'Automatic binary EXIF/GPS scrubbing ensures shared censored photos cannot leak home coordinates.' },
      ],
      qa: [
        { q: 'Are my uncensored photos uploaded to detect faces?', a: 'Never. Both local face detection and pixel blurring run strictly inside your browser with 0 bytes uploaded.' },
        { q: 'Which filter is safest for sensitive text or IDs?', a: 'Use Solid Bar redaction for maximum cryptographic irreversibility on text, account numbers, and ID cards.' },
      ],
    },
    presets: [
      { slug: 'pixelate-image', defaultConfig: { effect: 'pixelate', shape: 'rect' }, seoKey: 'preset.pixelate_image' },
      { slug: 'censor-photo', defaultConfig: { effect: 'solid', shape: 'rect' }, seoKey: 'preset.censor_photo' },
      { slug: 'blur-license-plate', defaultConfig: { effect: 'blur', shape: 'rect' }, seoKey: 'preset.blur_license_plate' },
    ],
  },
  {
    id: 'image-to-text',
    slug: 'image-to-text',
    name: 'Image to Text (Local OCR)',
    shortName: 'Image to Text',
    tagline: '7-language offline Tesseract SIMD OCR, word boxes & receipt fields',
    description:
      'Extract editable text from screenshots, photos, scans, and receipts locally using SHA-256 verified Tesseract SIMD WASM across 7 languages with visual word bounding boxes, structured entity detection, and TXT/MD/JSON export.',
    category: 'image',
    phase: 2,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/bmp'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp'],
    maxFileSizeMB: 35,
    mobileMaxFileSizeMB: 20,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document-page.jpg',
    sampleAssetName: 'sample-document-page.jpg',
    icon: 'ocr',
    engines: [],
    chainTargets: ['jpg-to-pdf', 'crop-image', 'compress-image'],
    defaultConfig: { receiptMode: false },
    seo: {
      title: 'Image to Text OCR Free — Local Offline | allmytools.app',
      h1: 'Extract Text from Images Locally (OCR)',
      metaDescription:
        'Convert screenshots, receipts, and photos into editable text with 7 offline OCR languages, word bounding boxes, and TXT/MD/JSON export. Zero uploads.',
      highlights: ['7 Offline Language Packs', 'Visual Word Bounding Boxes', 'Receipt & Contact Field Extract', 'Copy, .TXT, .MD & .JSON Export'],
      howToSteps: [
        { title: 'Drop a photo, scan, or screenshot', body: 'Stays strictly on your device—safe for invoices, receipts, contracts, and private notes.' },
        { title: 'Run verified local Tesseract SIMD OCR', body: 'Automatic uneven-lighting normalization sharpens faded receipts and tilted phone shots.' },
        { title: 'Copy or export structured output', body: 'Inspect word boxes, edit text inline, copy totals/emails/dates, or download .TXT, .MD, or .JSON.' },
      ],
      edgeCases: [
        { title: 'Mixed-language documents', body: 'Enable a Secondary Language (e.g. English + Spanish, German, Hindi, or Japanese) to recognize bilingual scans accurately.' },
        { title: 'Uneven receipt shadows', body: 'Integral-image background normalization flattens dark desk shadows before LSTM character recognition.' },
      ],
      qa: [
        { q: 'Does Image to Text send my screenshot to a cloud OCR API?', a: 'Never. All 7 language packs and the Tesseract SIMD WebAssembly binary are self-hosted and verified with SHA-256.' },
        { q: 'Can it extract totals and dates from receipts?', a: 'Yes—detected amounts, dates, emails, and URLs are automatically surfaced in the structured fields panel.' },
      ],
    },
    presets: [
      { slug: 'extract-text-from-image', defaultConfig: { receiptMode: false }, seoKey: 'preset.extract_text_from_image' },
      { slug: 'receipt-scanner', defaultConfig: { receiptMode: true }, seoKey: 'preset.receipt_scanner' },
    ],
  },
  {
    id: 'image-to-svg',
    slug: 'image-to-svg',
    name: 'Image to SVG Vectorizer & Optimizer',
    shortName: 'Image to SVG',
    tagline: 'Multi-color & B&W Bézier SVG tracer, SVG minifier & React TSX export',
    description:
      'Trace PNG, JPG, and WebP logos into clean multi-color or monochrome Cubic Bézier SVG vectors locally, or minify existing SVGs and copy ready-to-use React TypeScript components with zero subscription.',
    category: 'image',
    phase: 2,
    acceptsMime: ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'],
    acceptsExt: ['.png', '.jpg', '.jpeg', '.webp', '.svg'],
    maxFileSizeMB: 25,
    mobileMaxFileSizeMB: 15,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-product.jpg',
    sampleAssetName: 'sample-product.jpg',
    icon: 'vector',
    engines: [],
    chainTargets: ['favicon-generator', 'convert-image', 'compress-image'],
    defaultConfig: { colors: 8, monochrome: false },
    seo: {
      title: 'Image to SVG Vectorizer & Optimizer Free | allmytools.app',
      h1: 'Convert Images to Clean SVG & React TSX',
      metaDescription:
        'Trace PNG and JPG into editable multi-color or B&W Bézier SVG vectors, minify SVG files, and export React TSX components locally. Zero uploads.',
      highlights: ['Multi-Color & B&W Otsu Tracing', 'Smooth Cubic Bézier Path Fitting', 'Built-In SVG Minifier', '1-Click React TSX Export'],
      howToSteps: [
        { title: 'Drop a PNG, JPG, or existing SVG', body: 'Raster files launch the Bézier color vectorizer; SVG files launch the precision minifier automatically.' },
        { title: 'Tune layers, smoothness & despeckle', body: 'Inspect raster-vs-vector fidelity live in the Split-Loupe comparator.' },
        { title: 'Download .SVG or copy React TSX', body: 'Save clean standalone vector markup or copy a typed React SVGProps component in 1 click.' },
      ],
      edgeCases: [
        { title: 'Crisp B&W logo mode', body: 'Otsu adaptive thresholding cleanly isolates dark ink marks from light backgrounds into a single crisp path.' },
        { title: 'Stripping Illustrator & Figma bloat', body: 'Dropping an existing .svg strips XML comments, editor namespaces, and excess decimal precision cleanly.' },
      ],
      qa: [
        { q: 'Is there a subscription or download watermark like Vectorizer.ai?', a: 'No. Vector tracing, SVG minification, and React TSX generation are 100% free and execute locally in your browser.' },
        { q: 'Can I convert an SVG icon to use currentColor?', a: 'Yes—drop any .svg file (or visit /optimize-svg) and toggle Convert fills & strokes to currentColor.' },
      ],
    },
    presets: [
      { slug: 'png-to-svg', defaultConfig: { colors: 8, monochrome: false }, seoKey: 'preset.png_to_svg' },
      { slug: 'optimize-svg', defaultConfig: { optimizeMode: true }, seoKey: 'preset.optimize_svg' },
    ],
  },
  {
    id: 'image-upscale',
    slug: 'upscale-image',
    name: 'Upscale Image 2× / 4×',
    shortName: 'Upscale Image',
    tagline: 'Tiled 2×/4× super-resolution, JPEG denoise, edge clarity & 300 DPI',
    description:
      'Enlarge low-resolution photos, product shots, illustrations, and UI screenshots 2× or 4× locally using overlap-tiled edge-directed super-resolution, bilateral JPEG denoise, halo-free micro-clarity, and 300 DPI print export.',
    category: 'image',
    phase: 2,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/bmp'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp'],
    maxFileSizeMB: 40,
    mobileMaxFileSizeMB: 20,
    maxBatchCount: 20,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-product.jpg',
    sampleAssetName: 'sample-product.jpg',
    icon: 'upscale',
    engines: [],
    chainTargets: ['compress-image', 'resize-image', 'remove-background', 'convert-image'],
    defaultConfig: { scale: 2, profile: 'photo' },
    seo: {
      title: 'Upscale Image 2x & 4x Free — No Upload | allmytools.app',
      h1: 'Upscale Images 2× & 4× Locally',
      metaDescription:
        'Enlarge photos, artwork, and screenshots 2x or 4x with tiled edge-directed super-resolution, bilateral JPEG denoise, and 300 DPI print headers. Zero uploads.',
      highlights: ['Overlap-Tiled 2× & 4× Scaling', 'Bilateral JPEG Artifact Denoise', 'Photo, Artwork & Text/UI Profiles', '300 DPI Print Header & Batch ZIP'],
      howToSteps: [
        { title: 'Drop one or up to 20 images', body: 'Tiled processing handles high-resolution upscaling safely inside browser RAM without crashing mobile tabs.' },
        { title: 'Pick 2× or 4× & content profile', body: 'Calibrate Photo, Artwork, or Text/UI profiles plus bilateral denoise and edge micro-clarity.' },
        { title: 'Inspect in Split-Loupe & save', body: 'Compare original vs upscaled clarity side-by-side and export crisp 300 DPI PNG, JPG, or WebP.' },
      ],
      edgeCases: [
        { title: 'Zero tile seams via feather blending', body: 'Overlap-tiled accumulation blends tile edges smoothly so 4× enlargements never show grid lines.' },
        { title: 'Preventing JPEG ringing magnification', body: 'Bilateral edge-preserving pre-denoise cleans compression blocks before upscaling sharpens details.' },
      ],
      qa: [
        { q: 'Does upscaling add watermarks or cap free exports?', a: 'Never. Every 2× and 4× export is full native resolution with zero watermarks or credit limits.' },
        { q: 'Can I batch upscale multiple product photos for print?', a: 'Yes—drop up to 20 images, keep Embed 300 DPI checked, and download all upscaled files as a single ZIP or local folder.' },
      ],
    },
    presets: [
      { slug: 'upscale-image-4x', defaultConfig: { scale: 4, profile: 'photo' }, seoKey: 'preset.upscale_image_4x' },
    ],
  },
  {
    id: 'magic-eraser',
    slug: 'remove-object-from-photo',
    name: 'Magic Eraser (Object & Blemish Remover)',
    shortName: 'Magic Eraser',
    tagline: 'Brush-erase objects, text, dust & wires via Telea FMM inpainting',
    description:
      'Paint over unwanted objects, blemishes, wires, text stamps, or dust spots to seamlessly reconstruct surrounding pixels at full native resolution locally using Telea Fast-Marching inpainting with multi-pass undo.',
    category: 'image',
    phase: 2,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/bmp'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp'],
    maxFileSizeMB: 40,
    mobileMaxFileSizeMB: 20,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-product.jpg',
    sampleAssetName: 'sample-product.jpg',
    icon: 'eraser',
    engines: [],
    chainTargets: ['remove-background', 'compress-image', 'upscale-image', 'crop-image'],
    defaultConfig: { brushSize: 36 },
    seo: {
      title: 'Magic Eraser — Remove Objects Free HD | allmytools.app',
      h1: 'Remove Objects, Text & Blemishes Locally',
      metaDescription:
        'Brush over unwanted objects, text, dust, or wires and erase them at full native resolution locally using Fast-Marching inpainting. Zero uploads, no 720p cap.',
      highlights: ['Full Native-Res HD Export', 'Telea Fast-Marching Inpainting', 'Multi-Pass Erase & Undo Stack', 'Live Before / After Split Check'],
      howToSteps: [
        { title: 'Open any photo at native resolution', body: 'Unlike cloud cleanup sites that cap free exports to 720px, your full resolution stays intact.' },
        { title: 'Brush over unwanted objects or blemishes', body: 'Adjust brush diameter and paint over dust, wires, logos, or stray spots.' },
        { title: 'Erase, inspect split & download HD', body: 'Click Erase Highlighted Area for instant reconstruction, apply multiple passes if needed, and download.' },
      ],
      edgeCases: [
        { title: 'Tight bounding-box speed on 4K photos', body: 'Inpainting computes strictly inside the padded bounding box of your painted strokes so 4K retouching finishes in milliseconds.' },
        { title: 'Iterative multi-pass cleanup', body: 'Erase several small blemishes one by one with a 10-step undo history and live Before/After split slider.' },
      ],
      qa: [
        { q: 'Does Magic Eraser downgrade my photo to 720px like Cleanup.pictures?', a: 'Never. We export your original full pixel dimensions with zero resolution paywalls or watermarks.' },
        { q: 'Are my personal photos uploaded for retouching?', a: 'No—every pixel reconstruction pass executes strictly inside browser memory with 0 bytes uploaded.' },
      ],
    },
    presets: [
      { slug: 'remove-watermark-from-photo', defaultConfig: { brushSize: 28 }, seoKey: 'preset.remove_watermark_from_photo' },
    ],
  },
  // ── Wave 2D: Enterprise Developer, Security, Crypto & PDF Imposition Studios ──
  {
    id: 'json-yaml-workbench',
    slug: 'json-formatter',
    name: 'JSON, YAML & TypeScript Workbench',
    shortName: 'JSON Formatter',
    tagline: 'Format, auto-repair, JSONPath query, YAML/TOML/CSV/XML & Zod/TS gen',
    description:
      'Format, minify, deep-sort, and auto-repair JSON locally, query with JSONPath, convert seamlessly to YAML, TOML, CSV, or XML, and generate TypeScript interfaces and Zod schemas with zero uploads.',
    category: 'dev',
    phase: 2,
    acceptsMime: ['application/json', 'text/plain', 'application/x-yaml', 'text/yaml'],
    acceptsExt: ['.json', '.yaml', '.yml', '.txt'],
    maxFileSizeMB: 50,
    mobileMaxFileSizeMB: 20,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'code',
    engines: [],
    chainTargets: ['diff-checker', 'jwt-decoder', 'cyber-transform'],
    defaultConfig: { outputFormat: 'json' },
    seo: {
      title: 'JSON Formatter, YAML & TypeScript Gen | allmytools.app',
      h1: 'Format, Repair & Convert JSON Locally',
      metaDescription:
        'Format, minify, auto-repair, query JSONPath, convert JSON to YAML/TOML/CSV/XML, and generate TypeScript & Zod schemas offline in your browser. Zero uploads.',
      highlights: ['Auto-Repair Trailing Commas & JSON5', 'JSON ↔ YAML / TOML / CSV / XML', 'Live JSONPath Filter', 'TypeScript Interface & Zod Generator'],
      howToSteps: [
        { title: 'Paste or open any JSON or YAML file', body: 'Production API payloads, configs, and secrets stay strictly inside browser memory with 0 bytes uploaded.' },
        { title: 'Format, filter, or pick target format', body: 'Switch between Pretty JSON, Minify, YAML, TOML, CSV, XML, TypeScript interfaces, or Zod schemas live.' },
        { title: 'Copy or download cleanly', body: 'Auto-repair rescues trailing commas and single-quoted keys automatically without mutating source files.' },
      ],
      edgeCases: [
        { title: 'Zero API key or payload telemetry', body: 'Unlike ad-funded JSON formatters that log pasted API responses, our CSP enforces zero outbound requests.' },
        { title: 'Deterministic deep key sorting', body: 'Toggle Sort Keys before comparing configs in Diff Checker to eliminate noisy key-order diffs.' },
      ],
      qa: [
        { q: 'Is it safe to paste confidential API responses or .env configs?', a: 'Yes—100% of parsing, formatting, and schema inference executes locally in JavaScript with 0 bytes uploaded.' },
        { q: 'Can it convert JSON directly into TypeScript interfaces and Zod schemas?', a: 'Yes—click TypeScript or Zod Schema in the toolbar for instant typed output.' },
      ],
    },
    presets: [
      { slug: 'json-to-yaml', defaultConfig: { outputFormat: 'yaml' }, seoKey: 'preset.json_to_yaml' },
      { slug: 'json-to-typescript', defaultConfig: { outputFormat: 'typescript' }, seoKey: 'preset.json_to_typescript' },
    ],
  },
  {
    id: 'jwt-auth-inspector',
    slug: 'jwt-decoder',
    name: 'JWT Decoder & Web Crypto Verifier',
    shortName: 'JWT Decoder',
    tagline: 'Zero-leak JWT inspector, security audit & HS256/RS256/ES256 verify',
    description:
      'Decode OAuth2 and OIDC JSON Web Tokens locally without leaking bearer tokens to third-party servers. Inspect header/payload claims, audit alg=none or missing exp risks, and verify HS256/384/512 or RS256/ES256 JWK signatures via Web Crypto.',
    category: 'dev',
    phase: 2,
    acceptsMime: ['text/plain'],
    acceptsExt: ['.jwt', '.txt'],
    maxFileSizeMB: 5,
    mobileMaxFileSizeMB: 5,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'shield',
    engines: [],
    chainTargets: ['json-formatter', 'cyber-transform', 'password-generator'],
    defaultConfig: { autoVerify: false },
    seo: {
      title: 'JWT Decoder & Signature Verifier Local | allmytools.app',
      h1: 'Decode & Verify JWT Tokens Locally',
      metaDescription:
        'Inspect JWT headers, claims, and expiration timestamps offline with zero token leakage. Verify HS256/512 secrets and RS256/ES256 public JWKs via Web Crypto.',
      highlights: ['0 B Uploaded — Zero Token Leak', 'Live Expiration & alg=none Audit', 'Web Crypto HS256/384/512 Verify', 'Public JWK RS256 & ES256 Verify'],
      howToSteps: [
        { title: 'Paste any Bearer or OIDC JWT', body: 'Leading "Bearer " prefixes strip automatically while keeping production credentials 100% local.' },
        { title: 'Inspect decoded claims & security audit', body: 'Flags alg=none tokens, expired windows, missing exp claims, and accidentally embedded secret keys.' },
        { title: 'Verify cryptographic signature locally', body: 'Supply an HMAC shared secret or asymmetric public JWK to validate via SubtleCrypto.' },
      ],
      edgeCases: [
        { title: 'Why zero-egress matters for JWTs', body: 'Production bearer tokens grant live account access; inspecting them under strict zero-egress CSP prevents third-party analytics leakage.' },
        { title: 'Minting local test tokens', body: 'Click Mint Fresh Test JWT to sign an HS256 development token locally with your test secret.' },
      ],
      qa: [
        { q: 'Are my JWT tokens or HMAC secrets ever transmitted?', a: 'Never. Decoding and Web Crypto HMAC/RSA/ECDSA verification execute strictly inside browser RAM with zero network calls.' },
        { q: 'Does it verify RS256 and ES256 public keys?', a: 'Yes—switch to Public JWK mode and paste your JWKS key object to verify RS256/384/512 or ES256/384 signatures.' },
      ],
    },
    presets: [
      { slug: 'jwt-verifier', defaultConfig: { autoVerify: true }, seoKey: 'preset.jwt_verifier' },
    ],
  },
  {
    id: 'text-diff',
    slug: 'diff-checker',
    name: 'Diff Checker & Semantic JSON Diff',
    shortName: 'Diff Checker',
    tagline: 'Side-by-side text/code diff, semantic JSON compare & .patch export',
    description:
      'Compare code, configs, contracts, and JSON documents side-by-side or as unified .patch files locally with zero NDA leaks. Supports semantic JSON comparison ignoring key order, whitespace ignore, and instant file loading.',
    category: 'dev',
    phase: 2,
    acceptsMime: ['text/plain', 'application/json'],
    acceptsExt: ['.txt', '.json', '.md', '.ts', '.js', '.yaml', '.yml', '.env'],
    maxFileSizeMB: 25,
    mobileMaxFileSizeMB: 10,
    maxBatchCount: 2,
    requiresCOI: false,
    icon: 'diff',
    engines: [],
    chainTargets: ['json-formatter', 'compare-pdf'],
    defaultConfig: { semanticJson: false },
    seo: {
      title: 'Diff Checker & Semantic JSON Diff Local | allmytools.app',
      h1: 'Compare Text, Code & JSON Locally',
      metaDescription:
        'Side-by-side and unified diff checker for code, contracts, and configs with Semantic JSON mode ignoring key order and .patch export. Zero uploads.',
      highlights: ['Side-by-Side & Unified Patch Views', 'Semantic JSON (Ignore Key Order)', 'Ignore Whitespace & Case Toggles', 'Download Standard .PATCH File'],
      howToSteps: [
        { title: 'Paste or load original & modified text', body: 'Confidential source code, .env files, and legal clauses stay strictly on your machine.' },
        { title: 'Choose Split, Unified, or Semantic JSON', body: 'Enable Semantic JSON to canonicalize keys recursively and isolate true value changes.' },
        { title: 'Copy or download standard .patch', body: 'Export a unified diff patch ready for code reviews or issue trackers.' },
      ],
      edgeCases: [
        { title: 'Eliminating noisy key-order diffs', body: 'Semantic JSON mode parses and deep-sorts keys on both sides so reordered API fields never show as false diffs.' },
        { title: 'Need visual PDF comparison instead?', body: 'Use our Compare PDF studio (/compare-pdf) to diff two PDF documents visually side-by-side.' },
      ],
      qa: [
        { q: 'Is it safe to compare proprietary source code or legal drafts?', a: 'Yes—all LCS diff computation executes strictly in local browser memory with zero network uploads.' },
        { q: 'Can I export a standard Git-compatible unified patch?', a: 'Yes—click Copy Patch or Download .PATCH for a standard unified diff output.' },
      ],
    },
    presets: [
      { slug: 'json-diff', defaultConfig: { semanticJson: true }, seoKey: 'preset.json_diff' },
    ],
  },
  {
    id: 'password-crypto-vault',
    slug: 'password-generator',
    name: 'Password, SHA-256 & AES-256 File Vault',
    shortName: 'Crypto & Password',
    tagline: 'CSPRNG passwords, file SHA-256/512 checksums, AES-256-GCM & UUID/ULID',
    description:
      'Generate unbiased hardware-CSPRNG passwords and Diceware passphrases with live entropy bits, verify local file SHA-256/512 checksums, encrypt/decrypt any file with PBKDF2 + AES-256-GCM, and bulk generate UUID v4 / ULIDs locally.',
    category: 'dev',
    phase: 2,
    acceptsMime: ['application/octet-stream', 'text/plain'],
    acceptsExt: ['.txt', '.amtenc', '.zip', '.pdf', '.png', '.jpg'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 100,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'lock',
    engines: [],
    chainTargets: ['protect-pdf', 'jwt-decoder', 'cyber-transform'],
    defaultConfig: { tab: 'password' },
    seo: {
      title: 'Password Generator, SHA-256 & AES Vault | allmytools.app',
      h1: 'CSPRNG Passwords, File Hash & AES-256 Vault',
      metaDescription:
        'Generate unbiased CSPRNG passwords and Diceware passphrases, compute file SHA-256/512 checksums, and encrypt files locally with AES-256-GCM. Zero uploads.',
      highlights: ['Unbiased Web Crypto CSPRNG', 'SHA-256/384/512 File Checksum Match', 'PBKDF2 (600k) + AES-256-GCM Vault', 'Bulk UUID v4 & Sortable ULIDs'],
      howToSteps: [
        { title: 'Pick Password, Checksum, Vault, or IDs', body: 'All cryptographic primitives run on native hardware-accelerated Web Crypto SubtleCrypto.' },
        { title: 'Verify checksums or encrypt any file', body: 'Paste an expected publisher SHA-256 for instant verification, or wrap sensitive files into authenticated .amtenc vaults.' },
        { title: 'Copy or download cleanly offline', body: 'Zero secrets, passphrases, or files ever touch the network.' },
      ],
      edgeCases: [
        { title: 'Rejection-sampled zero modulo bias', body: 'Password generation uses 32-bit rejection sampling on crypto.getRandomValues so every symbol has mathematically equal probability.' },
        { title: 'Authenticated AES-256-GCM integrity', body: 'Encrypted .amtenc vaults include a 128-bit random salt, 96-bit IV, 600,000 PBKDF2-SHA256 iterations, and GCM tamper detection.' },
      ],
      qa: [
        { q: 'Can I decrypt my .amtenc file later completely offline?', a: 'Yes—open the AES-256-GCM File Vault tab in Decrypt mode (even in Airplane Mode) and enter your passphrase to restore the exact original bytes.' },
        { q: 'How large of a file can I SHA-256 hash?', a: 'Any local file up to browser RAM limits hashes in milliseconds via native SubtleCrypto.' },
      ],
    },
    presets: [
      { slug: 'sha256-file-checksum', defaultConfig: { tab: 'hash' }, seoKey: 'preset.sha256_file_checksum' },
      { slug: 'encrypt-file-aes256', defaultConfig: { tab: 'aes' }, seoKey: 'preset.encrypt_file_aes256' },
    ],
  },
  {
    id: 'regex-workbench',
    slug: 'regex-tester',
    name: 'Regex Tester & Cron Schedule Explainer',
    shortName: 'Regex & Cron',
    tagline: 'Live regex capture groups, replace preview, ReDoS guard & Cron runs',
    description:
      'Test JavaScript regular expressions with named capture groups, live replacement previews, built-in presets, and a 250ms ReDoS timeout guard—plus explain 5-field Cron schedules and compute the next 10 UTC run timestamps locally.',
    category: 'dev',
    phase: 2,
    acceptsMime: ['text/plain'],
    acceptsExt: ['.txt', '.log'],
    maxFileSizeMB: 10,
    mobileMaxFileSizeMB: 5,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'sliders',
    engines: [],
    chainTargets: ['diff-checker', 'json-formatter', 'cyber-transform'],
    defaultConfig: { tab: 'regex' },
    seo: {
      title: 'Regex Tester & Cron Schedule Explainer | allmytools.app',
      h1: 'Test Regular Expressions & Cron Locally',
      metaDescription:
        'Debug regex patterns with named capture groups, live replacement preview, and 250ms ReDoS guard—or explain 5-field Cron schedules with next 10 UTC runs.',
      highlights: ['Named & Indexed Capture Group Table', 'Live Replacement ($1 / $<name>)', '250ms ReDoS Freeze Guard', '5-Field Cron Next 10 UTC Runs'],
      howToSteps: [
        { title: 'Pick Regex Tester or Cron Explainer', body: 'Start with built-in Email, ISO Date, SemVer, IPv4, or common Cron presets in 1 click.' },
        { title: 'Inspect capture groups or next runs', body: 'See exact start..end match offsets, named groups, live replace output, or the next 10 UTC cron timestamps.' },
        { title: 'Iterate safely on private logs', body: 'Paste internal server logs or production patterns knowing 0 bytes leave your machine.' },
      ],
      edgeCases: [
        { title: 'Protecting browser tabs from ReDoS', body: 'Match enumeration enforces a 500-match / 250ms execution ceiling so catastrophic expressions never freeze your browser.' },
        { title: 'POSIX Cron day-of-month + day-of-week rule', body: 'Matches standard Vixie/POSIX cron OR-semantics when both day-of-month and day-of-week are constrained.' },
      ],
      qa: [
        { q: 'Does the regex tester support named capture groups?', a: 'Yes—named groups like `(?<year>\\d{4})` appear cleanly in both the match table and `$<year>` replacement previews.' },
        { q: 'Are Cron run times displayed in UTC?', a: 'Yes—all 10 upcoming execution timestamps compute deterministically in UTC to match cloud CI/CD and Kubernetes CronJobs.' },
      ],
    },
    presets: [
      { slug: 'cron-expression-generator', defaultConfig: { tab: 'cron' }, seoKey: 'preset.cron_expression_generator' },
    ],
  },
  {
    id: 'encode-transform-lab',
    slug: 'cyber-transform',
    name: 'Base64, Cyber Transform & OKLCH Color Lab',
    shortName: 'Encode & Color',
    tagline: 'Chainable Base64/URL/Hex/Gzip/Case pipeline + OKLCH & WCAG 2.2 checker',
    description:
      'Chain Base64, Base64URL, URL, HTML, Hex, Gzip, ROT13, and camel/snake/kebab case transformations locally, or convert Hex/RGB/HSL to Tailwind v4 OKLCH with live WCAG 2.2 AA/AAA contrast compliance badges.',
    category: 'dev',
    phase: 2,
    acceptsMime: ['text/plain'],
    acceptsExt: ['.txt'],
    maxFileSizeMB: 10,
    mobileMaxFileSizeMB: 5,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'sliders',
    engines: [],
    chainTargets: ['jwt-decoder', 'json-formatter', 'password-generator'],
    defaultConfig: { tab: 'pipeline', ops: ['base64-encode'] },
    seo: {
      title: 'Base64 Encoder, Cyber Transform & OKLCH | allmytools.app',
      h1: 'Chainable Encoding & OKLCH Color Studio',
      metaDescription:
        'Chain Base64, URL, Hex, HTML, Gzip, and case transforms offline—plus convert colors to Tailwind v4 OKLCH and verify WCAG 2.2 AA/AAA contrast locally.',
      highlights: ['16 Chainable Local Operations', 'Real Gzip ↔ Base64 via fflate', 'Exact sRGB → OKLCH Converter', 'Live WCAG 2.2 AA & AAA Ratio'],
      howToSteps: [
        { title: 'Build a transform chain or pick Color Lab', body: 'Stack Base64, URL, Hex, Gzip, and Case transforms sequentially with live output.' },
        { title: 'Verify OKLCH & WCAG 2.2 contrast', body: 'Inspect exact optical contrast ratios (AA 4.5:1, AAA 7:1) and copy Tailwind v4 `oklch()` tokens.' },
        { title: 'Copy results with zero telemetry', body: 'All UTF-8 encoding, gzip compression, and color math run locally.' },
      ],
      edgeCases: [
        { title: 'Full UTF-8 & emoji Base64 safety', body: 'Encodes strings via TextEncoder before Base64 so international scripts and emoji never throw Latin1 errors.' },
        { title: 'Exact Ottosson OKLab matrix', body: 'Computes perceptual OKLCH lightness, chroma, and hue directly from linearized sRGB channels.' },
      ],
      qa: [
        { q: 'Can I chain Gzip compression and Base64 decoding together?', a: 'Yes—add Gzip → Base64 or Base64 → Gunzip steps right inside the recipe bar.' },
        { q: 'Are WCAG 2.2 AA and AAA checks accurate?', a: 'Yes—uses official W3C sRGB linearization and relative luminance ratios with live pass/fail cards.' },
      ],
    },
    presets: [
      { slug: 'base64-encode-decode', defaultConfig: { tab: 'pipeline', ops: ['base64-encode'] }, seoKey: 'preset.base64_encode_decode' },
      { slug: 'color-converter', defaultConfig: { tab: 'color' }, seoKey: 'preset.color_converter' },
    ],
  },
  {
    id: 'pdf-impose-nup',
    slug: 'nup-pdf',
    name: 'PDF N-Up, Booklet & Bates Numbering',
    shortName: 'N-Up & Bates PDF',
    tagline: 'Vector 2/4/6/9-Up sheets, duplex saddle-stitch booklets & legal Bates',
    description:
      'Impose 2, 4, 6, or 9 PDF pages per sheet in pure vector fidelity, reorder spreads for double-sided saddle-stitch booklet folding, or stamp sequential Legal Bates Numbers (EXHIBIT-0001) locally with zero uploads.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['application/pdf'],
    acceptsExt: ['.pdf'],
    maxFileSizeMB: 150,
    mobileMaxFileSizeMB: 50,
    maxBatchCount: 1,
    requiresCOI: false,
    sampleAssetUrl: '/samples/sample-document.pdf',
    sampleAssetName: 'sample-document.pdf',
    icon: 'organize',
    engines: [],
    chainTargets: ['compress-pdf', 'protect-pdf', 'watermark-pdf', 'merge-pdf'],
    defaultConfig: { mode: 'nup', pagesPerSheet: 2 },
    seo: {
      title: 'PDF N-Up, Booklet & Bates Numbering Free | allmytools.app',
      h1: 'N-Up Sheets, Booklets & Legal Bates PDF',
      metaDescription:
        'Place 2, 4, 6, or 9 PDF pages per sheet, create duplex saddle-stitch booklets, or apply Legal Bates Numbering (EXHIBIT-0001) in pure vector locally.',
      highlights: ['Pure Vector 2/4/6/9-Up Sheets', 'Duplex Saddle-Stitch Booklet Order', 'Legal Bates Numbering (EXHIBIT-0001)', 'Zero Rasterization or Watermarks'],
      howToSteps: [
        { title: 'Drop any PDF locally', body: 'Legal exhibits, lecture slides, and zines stay strictly on your machine.' },
        { title: 'Choose N-Up Grid, Booklet, or Bates', body: 'Pick 2/4/6/9 pages per A4/Letter sheet, automatic 4-page booklet imposition, or Bates prefix/padding.' },
        { title: 'Download print-ready vector PDF', body: 'Preserves crisp selectable vector text and sharp graphics without raster blurring.' },
      ],
      edgeCases: [
        { title: 'Automatic booklet 4-page padding', body: 'Documents whose page count is not divisible by 4 are padded with clean blank inner backs so cover pages fold accurately.' },
        { title: 'Opaque backing on Legal Bates stamps', body: 'Bates labels include a subtle white backing pill so serial numbers remain legible over dense scanned exhibits.' },
      ],
      qa: [
        { q: 'Does N-Up imposition rasterize PDF text?', a: 'Never. Pages are embedded as true vector PDF XObjects so text stays razor-sharp at any print zoom.' },
        { q: 'Is Bates numbering free without Adobe Acrobat Pro?', a: 'Yes—stamp unlimited discovery pages locally with custom prefix, start number, padding, and corner alignment.' },
      ],
    },
    presets: [
      { slug: 'bates-numbering-pdf', defaultConfig: { mode: 'bates' }, seoKey: 'preset.bates_numbering_pdf' },
      { slug: 'booklet-pdf', defaultConfig: { mode: 'booklet' }, seoKey: 'preset.booklet_pdf' },
    ],
  },
  {
    id: 'data-explorer',
    slug: 'csv-explorer',
    name: 'CSV & JSON Data Explorer',
    shortName: 'Data Explorer',
    tagline: 'Column profiling, local SQL queries & CSV/JSON/NDJSON/SQL export',
    description:
      'Inspect, filter, sort, profile, and run local SQL queries on CSV, TSV, JSON, and NDJSON datasets directly inside browser memory with instant export to CSV, JSON, NDJSON, Markdown tables, and SQL INSERT statements.',
    category: 'data',
    phase: 2,
    acceptsMime: ['text/csv', 'text/tab-separated-values', 'application/json', 'text/plain'],
    acceptsExt: ['.csv', '.tsv', '.json', '.ndjson', '.jsonl'],
    maxFileSizeMB: 100,
    mobileMaxFileSizeMB: 25,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'sql',
    engines: [],
    chainTargets: ['json-formatter', 'diff-checker', 'unzip-online'],
    seo: {
      title: 'CSV & JSON Data Explorer — Local SQL | allmytools.app',
      h1: 'Explore CSV & JSON with Local SQL',
      metaDescription:
        'Open CSV, TSV, JSON, and NDJSON locally with column profiling, SQL queries, live sort/filter, and CSV/JSON/Markdown/SQL export. Zero uploads.',
      highlights: ['RFC-4180 CSV/TSV & JSON Parser', 'Automatic Column Type Profiling', 'Local SQL SELECT / WHERE / ORDER', 'CSV, JSON, NDJSON, MD & SQL Export'],
      howToSteps: [
        { title: 'Open a CSV, TSV, or JSON file', body: 'Drop financial exports, analytics dumps, or logs locally—zero bytes ever leave browser memory.' },
        { title: 'Profile, sort, filter, or run SQL', body: 'Inspect column min/max/avg/distinct stats automatically or write SELECT … WHERE … ORDER BY queries against `data`.' },
        { title: 'Export filtered results instantly', body: 'Download clean JSON, CSV, NDJSON, Markdown pipe tables, or SQL INSERT scripts in one click.' },
      ],
      edgeCases: [
        { title: 'Quoted commas & embedded newlines', body: 'Full RFC-4180 state-machine CSV parsing preserves quoted commas, escaped quotes, and multiline cells accurately.' },
        { title: 'Sensitive financial & HR spreadsheets', body: 'Because 0 bytes leave browser RAM, payroll exports and customer tables never touch third-party converters.' },
      ],
      qa: [
        { q: 'Does the SQL query engine require uploading my CSV?', a: 'Never. Parsing, column statistics, filtering, and SQL evaluation run 100% locally in TypeScript inside your browser.' },
        { q: 'Can I convert CSV to JSON or JSON arrays back to CSV?', a: 'Yes—open either format and click JSON or CSV in the export bar to convert immediately.' },
      ],
    },
    presets: [
      { slug: 'csv-to-json', defaultConfig: { exportFormat: 'json' }, seoKey: 'preset.csv_to_json' },
      { slug: 'json-to-csv', defaultConfig: { exportFormat: 'csv' }, seoKey: 'preset.json_to_csv' },
    ],
  },
  {
    id: 'archive-studio',
    slug: 'unzip-online',
    name: 'Archive & ZIP Studio',
    shortName: 'Unzip & ZIP',
    tagline: 'Inspect & extract .ZIP/.GZ inline or build multi-file .ZIP locally',
    description:
      'Browse and extract .ZIP and .GZ archives, preview text, code, JSON, and CSV files inline without unpacking everything, or compress multiple local files into a clean .ZIP archive using fflate in browser RAM.',
    category: 'data',
    phase: 2,
    acceptsMime: ['application/zip', 'application/gzip', 'application/x-gzip'],
    acceptsExt: ['.zip', '.gz'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 60,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'archive',
    engines: [],
    chainTargets: ['csv-explorer', 'json-formatter', 'password-generator'],
    seo: {
      title: 'Unzip & Create ZIP Online — Local Free | allmytools.app',
      h1: 'Unzip, Preview & Create ZIP Archives',
      metaDescription:
        'Extract and inspect .ZIP and .GZ archives, preview text/JSON/CSV inline, and compress multi-file ZIP bundles locally in your browser. Zero uploads.',
      highlights: ['Inspect .ZIP & .GZ Locally', 'Inline Text/Code/JSON Preview', 'Single-File Selective Extraction', 'Store / Balanced / Max ZIP Builder'],
      howToSteps: [
        { title: 'Drop a .ZIP/.GZ or click Sample', body: 'Unpacks archive headers instantly inside browser memory without uploading confidential bundles.' },
        { title: 'Inspect contents & preview inline', body: 'Click any text, JSON, CSV, or code file to read it directly before extracting individual files.' },
        { title: 'Or switch to Create .ZIP', body: 'Stage multiple files, pick compression level 0/6/9, and download a standard .ZIP archive immediately.' },
      ],
      edgeCases: [
        { title: 'Skipping noisy macOS metadata folders', body: 'Automatically filters `__MACOSX/` resource fork artifacts so archive trees stay clean and readable.' },
        { title: 'Zero file retention on corporate laptops', body: 'Inspect untrusted or confidential email ZIPs without uploading them to cloud extractors.' },
      ],
      qa: [
        { q: 'Are files inside my ZIP uploaded to unpack them?', a: 'Never. All decompression and ZIP packaging execute locally via `fflate` inside your browser.' },
        { q: 'Can I extract just one file from a large ZIP?', a: 'Yes—click Extract next to any single entry in the directory list to download only that file.' },
      ],
    },
    presets: [{ slug: 'create-zip', defaultConfig: { mode: 'create' }, seoKey: 'preset.create_zip' }],
  },
  {
    id: 'qr-barcode-studio',
    slug: 'qr-code-generator',
    name: 'Permanent QR Code Studio',
    shortName: 'QR Generator',
    tagline: 'Static ISO QR codes for URL, Wi-Fi & vCard — vector SVG & 2048px PNG',
    description:
      'Generate permanent, non-expiring ISO/IEC 18004 static QR codes for URLs, Wi-Fi networks, vCard contacts, and email locally with custom colors, rounded modules, L/M/Q/H error correction, clean vector SVG, and up to 2048px PNG export.',
    category: 'data',
    phase: 2,
    acceptsMime: ['text/plain'],
    acceptsExt: ['.txt'],
    maxFileSizeMB: 5,
    mobileMaxFileSizeMB: 5,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'qr',
    engines: [],
    chainTargets: ['image-to-svg', 'compress-image', 'markdown-to-pdf'],
    seo: {
      title: 'QR Code Generator Free — Static SVG/PNG | allmytools.app',
      h1: 'Generate Permanent Static QR Codes',
      metaDescription:
        'Generate permanent static QR codes for URLs, Wi-Fi, vCards, and email with crisp vector SVG and 2048px PNG export. Zero tracking redirects or expiry.',
      highlights: ['100% Permanent (Never Expires)', 'Zero Tracking Redirects', 'URL, Wi-Fi, vCard & Email Modes', 'Vector .SVG & 2048px .PNG'],
      howToSteps: [
        { title: 'Pick URL, Wi-Fi, vCard, or Email', body: 'Enter your link, Wi-Fi passphrase, or business card details strictly locally—passwords never touch a server.' },
        { title: 'Customize error correction & style', body: 'Choose L/M/Q/H Reed-Solomon recovery, foreground/backdrop colors, and crisp square or rounded dots.' },
        { title: 'Export print-ready SVG or PNG', body: 'Download infinite-resolution vector .SVG for print packaging or 512–2048px .PNG for digital sharing.' },
      ],
      edgeCases: [
        { title: 'Why "free" QR generators break printed signs', body: 'Many QR sites wrap your link in a tracking short-URL that expires after 14 days unless you pay. Our studio encodes your raw payload directly so it works forever.' },
        { title: 'Safe offline Wi-Fi QR sharing', body: 'Your home or office Wi-Fi passphrase never leaves your browser when encoding `WIFI:T:WPA;S:...;;`.' },
      ],
      qa: [
        { q: 'Will my generated QR code ever expire or show ads?', a: 'Never. Every QR code encodes your exact destination directly using ISO/IEC 18004 static matrices with zero middleman redirects.' },
        { q: 'Can I download vector SVG for large posters and menus?', a: 'Yes—click Download .SVG or Copy Clean SVG Markup for razor-sharp print scaling at any size.' },
      ],
    },
    presets: [
      { slug: 'wifi-qr-code', defaultConfig: { kind: 'wifi' }, seoKey: 'preset.wifi_qr_code' },
      { slug: 'vcard-qr-code', defaultConfig: { kind: 'vcard' }, seoKey: 'preset.vcard_qr_code' },
    ],
  },
  {
    id: 'markdown-to-pdf',
    slug: 'markdown-to-pdf',
    name: 'Markdown, Resume & Invoice to PDF',
    shortName: 'Markdown to PDF',
    tagline: 'Live Markdown editor with ATS Resume, Invoice & Tech Spec vector PDFs',
    description:
      'Write or open Markdown (.md) documents with live paper preview and publish crisp, selectable multi-page Vector PDFs or standalone HTML locally—complete with built-in ATS Resume, Client Invoice, and Technical Spec templates.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['text/markdown', 'text/plain'],
    acceptsExt: ['.md', '.markdown', '.txt'],
    maxFileSizeMB: 20,
    mobileMaxFileSizeMB: 10,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'markdown',
    engines: [],
    chainTargets: ['compress-pdf', 'protect-pdf', 'sign-pdf'],
    seo: {
      title: 'Markdown to PDF Free — Vector & Resume | allmytools.app',
      h1: 'Publish Markdown, Resumes & Invoices to PDF',
      metaDescription:
        'Write or open Markdown and export crisp vector PDFs or clean HTML locally. Includes ATS Resume, Client Invoice, and Technical Spec templates.',
      highlights: ['True Selectable Vector PDF', 'ATS Resume & Invoice Templates', 'GFM Tables, Code & Callouts', 'A4 / US Letter & Clean .HTML'],
      howToSteps: [
        { title: 'Pick a template or open a .MD file', body: 'Start with Technical Spec, ATS Resume, or Client Invoice—or paste your own Markdown locally.' },
        { title: 'Review live paper typography', body: 'Choose A4 or US Letter paper, margins, font scale, and optional page numbering with instant side-by-side preview.' },
        { title: 'Export crisp vector .PDF or .HTML', body: 'Publishes selectable, ATS-parseable vector typography with zero watermarks and zero server uploads.' },
      ],
      edgeCases: [
        { title: '100% ATS-parseable resumes', body: 'Unlike screenshot-based resume builders that turn text into unreadable images, vector PDF text parses cleanly in Workday, Greenhouse, and Lever.' },
        { title: 'Private billing & architectural specs', body: 'Internal RFCs, salary history, and client tax IDs remain strictly inside browser RAM.' },
      ],
      qa: [
        { q: 'Is the exported PDF selectable text or a blurry screenshot?', a: '100% true selectable vector PDF built locally with embedded standard fonts, tables, rules, and callout boxes.' },
        { q: 'Does it add a footer watermark on resumes or invoices?', a: 'Never. Clean, unbranded vector documents ready to send directly to recruiters or clients.' },
      ],
    },
    presets: [
      { slug: 'ats-resume-pdf', defaultConfig: { template: 'resume', pageSize: 'letter' }, seoKey: 'preset.ats_resume_pdf' },
      { slug: 'invoice-generator-pdf', defaultConfig: { template: 'invoice', pageSize: 'letter' }, seoKey: 'preset.invoice_generator_pdf' },
    ],
  },
  {
    id: 'epub-ebook-converter',
    slug: 'epub-to-pdf',
    name: 'EPUB to PDF & Reader',
    shortName: 'EPUB to PDF',
    tagline: 'Read DRM-free .EPUB chapters & typeset A4, Letter or 6×9 vector PDFs',
    description:
      'Open DRM-free .EPUB e-books locally to browse chapters in an inline reader, export clean Markdown, or typeset multi-chapter A4, US Letter, or 6×9" e-ink Vector PDFs with title page and page numbers—zero uploads.',
    category: 'pdf',
    phase: 2,
    acceptsMime: ['application/epub+zip'],
    acceptsExt: ['.epub'],
    maxFileSizeMB: 150,
    mobileMaxFileSizeMB: 50,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'markdown',
    engines: [],
    chainTargets: ['compress-pdf', 'nup-pdf', 'protect-pdf'],
    seo: {
      title: 'EPUB to PDF Converter Free — Local | allmytools.app',
      h1: 'Convert EPUB E-Books to Vector PDF',
      metaDescription:
        'Read DRM-free .EPUB e-books and convert chapters into paginated A4, Letter, or 6×9 e-ink vector PDFs and clean Markdown locally. Zero uploads.',
      highlights: ['OPF Spine & Chapter Parsing', 'A4, US Letter & 6×9" E-Ink Sizes', 'Inline Chapter Reader & TOC', 'Clean Markdown (.MD) Export'],
      howToSteps: [
        { title: 'Drop any DRM-free .EPUB file', body: 'Or click Try Sample E-Book to inspect instant local OPF spine parsing and chapter reading.' },
        { title: 'Browse chapters & set typography', body: 'Read chapters inline and pick A4 Print, US Letter, or 6×9" E-Ink paperback geometry plus font size.' },
        { title: 'Export Vector .PDF or .MD', body: 'Typesets a clean cover page, paginated serif chapters, and page numbers entirely inside browser memory.' },
      ],
      edgeCases: [
        { title: 'DRM-free personal manuscripts & books', body: 'Supports standard EPUB 2 & EPUB 3 files without vendor DRM encryption, protecting unpublished drafts completely offline.' },
        { title: 'E-ink tablet readability', body: 'Select the 6×9" E-Ink / Paperback layout with 11–12.5pt serif typography for effortless reading on Kindle Scribe, reMarkable, and Kobo.' },
      ],
      qa: [
        { q: 'Are my e-books or unpublished manuscripts uploaded?', a: 'Never. EPUB unzipping, chapter extraction, and PDF typesetting execute 100% locally inside your browser.' },
        { q: 'Can I convert EPUB chapters to Markdown for note-taking?', a: 'Yes—click Export .MD to download a clean single-file Markdown version of all chapters.' },
      ],
    },
  },
  // --- Wave 2B: Hardware-Accelerated Video & Core Audio Studios (7) ---
  {
    id: 'video-compress',
    slug: 'compress-video',
    name: 'Compress Video (Target MB)',
    shortName: 'Compress Video',
    tagline: 'Hit exact Discord 10MB, WhatsApp 16MB & Email 25MB limits locally',
    description:
      'Compress MP4, WebM, and MOV videos locally inside your browser with an automatic Target-MB bitrate planner (Discord 10MB, WhatsApp 16MB, Email 25MB), resolution scaling, frame rate capping, timeline trimming, and zero watermarks.',
    category: 'video',
    phase: 2,
    acceptsMime: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'],
    acceptsExt: ['.mp4', '.webm', '.mov', '.mkv'],
    maxFileSizeMB: 1024,
    mobileMaxFileSizeMB: 250,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'video',
    engines: [],
    chainTargets: ['trim-video', 'video-to-gif', 'video-to-mp3'],
    seo: {
      title: 'Compress Video Free — Discord & WhatsApp | allmytools.app',
      h1: 'Compress Video to Exact MB Locally',
      metaDescription:
        'Shrink videos for Discord (10MB), WhatsApp (16MB), and Email (25MB) inside your browser with automatic bitrate math, 720p/480p scaling, and zero uploads.',
      highlights: ['Exact 8/10/16/25 MB Bitrate Math', '1080p / 720p / 480p / 360p Scaling', 'Built-In In/Out Clip Trimmer', 'Zero Watermarks or 50MB Caps'],
      howToSteps: [
        { title: 'Drop any video locally', body: 'Accepts MP4, WebM, MOV, and MKV directly inside browser memory with zero upload wait.' },
        { title: 'Pick Discord, WhatsApp, or Custom MB', body: 'Automatically calculates target video + audio bitrates for your clip duration and optional resolution cap.' },
        { title: 'Transcode & download cleanly', body: 'Exports hardware-accelerated WebM or MP4 locally with before/after size metrics and zero watermarks.' },
      ],
      edgeCases: [
        { title: 'Beating Discord’s 10MB non-Nitro wall', body: 'Click Discord 10 MB and optionally trim dead intro seconds so your gameplay or screen clip uploads cleanly on the first try.' },
        { title: 'Removing unnecessary audio weight', body: 'Toggle Remove Audio Track on silent screen recordings to dedicate 100% of your byte budget to sharper video frames.' },
      ],
      qa: [
        { q: 'Does video compression upload my clips to a cloud transcode farm?', a: 'Never. Decoding, scaling, and MediaRecorder encoding run strictly on your device with 0 bytes uploaded.' },
        { q: 'Is there a 2-minute length limit or corner watermark?', a: 'No watermarks, no artificial caps, and no forced login screens.' },
      ],
    },
    presets: [
      { slug: 'compress-video-for-discord', defaultConfig: { targetMB: 10 }, seoKey: 'preset.video_discord' },
      { slug: 'compress-video-for-whatsapp', defaultConfig: { targetMB: 16 }, seoKey: 'preset.video_whatsapp' },
      { slug: 'compress-video-for-email', defaultConfig: { targetMB: 25 }, seoKey: 'preset.video_email' },
    ],
  },
  {
    id: 'video-convert',
    slug: 'convert-video',
    name: 'Video Converter (MP4 / WebM)',
    shortName: 'Convert Video',
    tagline: 'Hardware-accelerated MOV, MP4, WebM & MKV conversion locally',
    description:
      'Convert MOV, MP4, WebM, and MKV videos locally between modern web-ready WebM (VP9/Opus) and MP4 containers with bitrate quality tiers, resolution scaling, and optional silent audio stripping—zero daily minute limits.',
    category: 'video',
    phase: 2,
    acceptsMime: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'],
    acceptsExt: ['.mp4', '.webm', '.mov', '.mkv', '.m4v'],
    maxFileSizeMB: 1024,
    mobileMaxFileSizeMB: 250,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'convert',
    engines: [],
    chainTargets: ['compress-video', 'trim-video', 'video-to-gif'],
    seo: {
      title: 'Video Converter Free — MP4, WebM & MOV | allmytools.app',
      h1: 'Convert Video Formats Locally',
      metaDescription:
        'Convert MOV, MP4, WebM, and MKV videos directly in your browser with configurable bitrate, resolution scaling, and silent audio toggle. Zero uploads.',
      highlights: ['MP4 & WebM VP9/Opus Export', '2 / 4 / 8 Mbps Quality Tiers', 'Optional Resolution Downscale', 'Zero Daily Minute Quotas'],
      howToSteps: [
        { title: 'Open your MOV, MP4, or WebM clip', body: 'Probes exact resolution, duration, and bitrate instantly in local memory.' },
        { title: 'Choose output container & quality', body: 'Select MP4 or WebM, pick High/Balanced/Web bitrate, and optionally strip audio.' },
        { title: 'Transcode & save locally', body: 'Streams encoded output straight to a local download with zero server queues.' },
      ],
      edgeCases: [
        { title: 'Codec negotiation across browsers', body: 'Automatically selects the highest-compatibility hardware codec supported by your browser (H.264 MP4 or VP9 WebM).' },
        { title: 'Private demos & unreleased screen captures', body: 'Product launches and confidential walkthroughs never leave your workstation.' },
      ],
      qa: [
        { q: 'Are there daily conversion minute limits like CloudConvert?', a: 'Never. Convert unlimited videos locally using your own CPU/GPU.' },
        { q: 'Can I strip background microphone noise by muting the clip?', a: 'Yes—check Strip Audio Track to produce a lightweight silent video for docs or landing pages.' },
      ],
    },
    presets: [{ slug: 'mov-to-mp4', defaultConfig: { format: 'mp4' }, seoKey: 'preset.mov_to_mp4' }],
  },
  {
    id: 'video-trim-merge',
    slug: 'trim-video',
    name: 'Trim Video & Capture Frames',
    shortName: 'Trim Video',
    tagline: 'Interactive In/Out timeline scrubber & 1-click HD PNG frame capture',
    description:
      'Cut and trim videos with an interactive visual timeline scrubber, precise Set In / Set Out markers, 1-click lossless PNG frame snapshots, and instant local export with zero watermarks.',
    category: 'video',
    phase: 2,
    acceptsMime: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'],
    acceptsExt: ['.mp4', '.webm', '.mov', '.mkv'],
    maxFileSizeMB: 1024,
    mobileMaxFileSizeMB: 250,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'sliders',
    engines: [],
    chainTargets: ['compress-video', 'video-to-gif', 'video-to-mp3'],
    seo: {
      title: 'Trim Video Online Free — Frame Capture | allmytools.app',
      h1: 'Trim Videos & Capture HD Frames Locally',
      metaDescription:
        'Cut MP4, WebM, and MOV clips with visual In/Out timeline scrubbing, 1-click native-resolution PNG frame snapshots, and zero-upload local export.',
      highlights: ['Visual In/Out Timeline Scrubber', '1-Click Set In / Set Out Marks', 'Native-Res PNG Frame Capture', 'Zero Watermarks or Uploads'],
      howToSteps: [
        { title: 'Load your video privately', body: 'Drop any MP4, WebM, or MOV file—plays immediately from local browser memory.' },
        { title: 'Mark exact In and Out points', body: 'Drag the timeline sliders or pause at any frame and click Set In, Set Out, or Capture PNG Frame.' },
        { title: 'Export trimmed clip locally', body: 'Renders only your chosen span cleanly with zero corner branding.' },
      ],
      edgeCases: [
        { title: 'Pulling crisp YouTube thumbnails', body: 'Pause at the sharpest frame and click Capture PNG Frame to save a full native-resolution PNG instantly.' },
        { title: 'Chain straight to GIF or Compressor', body: 'After trimming, hand off your clip directly to Video to GIF or Compress Video without re-uploading.' },
      ],
      qa: [
        { q: 'Does trimming add a watermark like Kapwing or Clideo?', a: 'Never. Every trimmed clip and PNG snapshot exports completely clean and unbranded.' },
        { q: 'Can I trim long screen recordings offline?', a: 'Yes—all playback and export run locally inside your browser.' },
      ],
    },
  },
  {
    id: 'video-to-gif',
    slug: 'video-to-gif',
    name: 'Video to GIF Studio',
    shortName: 'Video to GIF',
    tagline: 'Pure-TS LZW GIF89a encoder with FPS, width, palette & timeline trim',
    description:
      'Turn MP4, WebM, or MOV video clips into crisp, infinitely looping animated GIF89a files locally with interactive clip trimming, configurable FPS (6–15), width (320–800px), and 64/128/256-color palettes.',
    category: 'video',
    phase: 2,
    acceptsMime: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'],
    acceptsExt: ['.mp4', '.webm', '.mov', '.mkv'],
    maxFileSizeMB: 500,
    mobileMaxFileSizeMB: 150,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'video',
    engines: [],
    chainTargets: ['compress-image', 'trim-video'],
    seo: {
      title: 'Video to GIF Converter Free — Local LZW | allmytools.app',
      h1: 'Convert Video Clips to Animated GIF Locally',
      metaDescription:
        'Convert MP4, WebM, and MOV clips into clean looping GIF89a animations with timeline trimming, FPS, width, and palette controls. Zero watermarks or uploads.',
      highlights: ['Pure Client-Side GIF89a LZW', '64 / 128 / 256 Color Palettes', '6–15 FPS & 320–800px Sizing', 'Live Looping Preview & Zero Ads'],
      howToSteps: [
        { title: 'Drop a video or try the sample clip', body: 'Decodes frames strictly in browser Canvas memory with zero cloud upload delays.' },
        { title: 'Trim clip range & tune FPS/width', body: 'Select exact start/end seconds, 6–15 FPS, output width, and 64–256 color palette.' },
        { title: 'Encode & preview looping .GIF', body: 'Generates a standards-compliant Netscape 2.0 looping GIF89a ready for GitHub PRs, Slack, and docs.' },
      ],
      edgeCases: [
        { title: 'Keeping GitHub & Slack GIFs lightweight', body: 'Use 480px width at 10 FPS with a 128-color palette for crisp software demos that stay well under 2 MB.' },
        { title: 'Zero ezgif-style ad clutter or upload waits', body: 'Internal product walkthroughs stay completely private inside browser RAM.' },
      ],
      qa: [
        { q: 'Will the exported GIF loop automatically in Slack, Discord, and GitHub?', a: 'Yes—includes the standard `NETSCAPE2.0` infinite-loop application extension.' },
        { q: 'Is there any watermark stamped onto the GIF?', a: 'Never. Clean, watermark-free GIF89a output every time.' },
      ],
    },
  },
  {
    id: 'video-to-audio',
    slug: 'video-to-mp3',
    name: 'Extract Audio from Video',
    shortName: 'Video to Audio',
    tagline: 'Demux soundtracks locally with waveform trim, -16 LUFS & 16/24-bit WAV',
    description:
      'Extract clean audio tracks from MP4, MOV, WebM, or audio files locally via Web Audio API with visual waveform trimming, optional -16 LUFS loudness normalization, mono podcast mixdown, and 16-bit/24-bit studio PCM WAV export.',
    category: 'audio',
    phase: 2,
    acceptsMime: ['video/mp4', 'video/webm', 'video/quicktime', 'audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg'],
    acceptsExt: ['.mp4', '.mov', '.webm', '.mkv', '.mp3', '.wav', '.m4a', '.ogg'],
    maxFileSizeMB: 1024,
    mobileMaxFileSizeMB: 250,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'audio',
    engines: [],
    chainTargets: ['convert-audio', 'compress-video'],
    seo: {
      title: 'Extract Audio from Video Free — WAV PCM | allmytools.app',
      h1: 'Extract Audio from Video Locally',
      metaDescription:
        'Strip soundtracks from MP4, MOV, and WebM videos in your browser with interactive waveform trim, -16 LUFS normalization, and 16/24-bit WAV export.',
      highlights: ['Instant Web Audio Demuxing', 'Interactive Waveform Trimmer', '-16 LUFS Broadcast Normalize', '16-Bit CD & 24-Bit Studio WAV'],
      howToSteps: [
        { title: 'Drop any video with audio', body: 'Interviews, lectures, and recordings decode locally in RAM without uploading gigabytes.' },
        { title: 'Trim waveform & toggle -16 LUFS', body: 'Select exact start/end bounds, normalize volume for podcasts, or mix down to mono.' },
        { title: 'Download studio .WAV immediately', body: 'Exports clean lossless 16-bit or 24-bit RIFF WAV ready for editing or transcription.' },
      ],
      edgeCases: [
        { title: 'Preparing podcast & lecture audio', body: 'Enable -16 LUFS normalization and Mono Mixdown to cut file size in half while hitting Apple Podcasts loudness targets.' },
        { title: 'Confidential meetings & interviews', body: 'Sensitive legal or executive recordings stay strictly offline on your device.' },
      ],
      qa: [
        { q: 'Does extracting audio lose sound fidelity?', a: 'No—exporting to 16-bit or 24-bit uncompressed PCM WAV preserves studio fidelity with zero lossy generation artifacts.' },
        { q: 'Can I trim the extracted audio before downloading?', a: 'Yes—drag the visual waveform In/Out handles to export only the exact segment you need.' },
      ],
    },
    presets: [
      { slug: 'extract-audio-from-video', defaultConfig: { mode: 'extract' }, seoKey: 'preset.extract_audio_video' },
    ],
  },
  {
    id: 'screen-recorder',
    slug: 'screen-recorder',
    name: 'Local Screen Recorder',
    shortName: 'Screen Recorder',
    tagline: 'Zero-watermark screen, window & tab capture up to 60fps + mic audio',
    description:
      'Record your screen, application window, or browser tab locally up to 60fps with optional microphone and system audio mixing, live byte counter, instant playback review, and zero Loom-style 5-minute caps or watermarks.',
    category: 'video',
    phase: 2,
    acceptsMime: ['video/webm', 'video/mp4'],
    acceptsExt: ['.webm', '.mp4'],
    maxFileSizeMB: 2048,
    mobileMaxFileSizeMB: 250,
    maxBatchCount: 1,
    requiresCOI: false,
    permissions: ['display-capture', 'microphone'],
    icon: 'record',
    engines: [],
    chainTargets: ['trim-video', 'compress-video', 'video-to-gif'],
    seo: {
      title: 'Free Screen Recorder — No Watermark | allmytools.app',
      h1: 'Record Your Screen Locally — Zero Watermarks',
      metaDescription:
        'Capture screen, window, or browser tab up to 60fps with microphone & system audio locally in your browser. No 5-minute cap, no login, zero uploads.',
      highlights: ['24 / 30 / 60 fps HD & 4K Capture', 'Mic + System Audio Mixing', 'Zero 5-Minute Loom Cap', 'Instant Chain to Trim / GIF'],
      howToSteps: [
        { title: 'Configure audio & bitrate', body: 'Toggle microphone narration, tab/system audio, 24–60fps, and 3–12 Mbps sharpness.' },
        { title: 'Click Start Screen Recording', body: 'Pick any monitor, window, or browser tab using your browser’s secure native picker.' },
        { title: 'Review, download, or trim immediately', body: 'Stop anytime to preview locally, download unbranded WebM/MP4, or chain straight into Trim Video or Video to GIF.' },
      ],
      edgeCases: [
        { title: 'Zero cloud account or link leakage', body: 'Unlike SaaS recorders that upload internal dashboards to shareable URLs, recordings remain strictly on your machine.' },
        { title: 'Instant bug-report GIF pipeline', body: 'Record a 10-second repro and click Continue in Video to GIF to drop a clean animated bug report into GitHub or Linear.' },
      ],
      qa: [
        { q: 'Is there a 5-minute recording limit or watermark?', a: 'Never. Record as long as local memory allows with zero watermarks and zero account requirements.' },
        { q: 'Can I record both my microphone and browser tab sound?', a: 'Yes—keep both Microphone Voice and System/Tab Audio toggled on before starting capture.' },
      ],
    },
  },
  {
    id: 'audio-convert-trim',
    slug: 'convert-audio',
    name: 'Audio Trimmer, Normalizer & WAV Studio',
    shortName: 'Audio Studio',
    tagline: 'Waveform trim, cosine fades, -16/-14 LUFS loudness, speed & 24-bit WAV',
    description:
      'Edit and master MP3, WAV, FLAC, M4A, and OGG audio locally with interactive waveform trimming, smooth cosine fade-in/out, broadcast -16/-14 LUFS loudness normalization, soft-clip protection, speed adjustment, and 16/24-bit WAV export.',
    category: 'audio',
    phase: 2,
    acceptsMime: ['audio/mpeg', 'audio/wav', 'audio/flac', 'audio/mp4', 'audio/ogg', 'audio/webm', 'audio/aac'],
    acceptsExt: ['.mp3', '.wav', '.flac', '.m4a', '.ogg', '.aac', '.webm'],
    maxFileSizeMB: 500,
    mobileMaxFileSizeMB: 150,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'waveform',
    engines: [],
    chainTargets: ['video-to-mp3'],
    seo: {
      title: 'Audio Trimmer, Normalizer & WAV Studio | allmytools.app',
      h1: 'Trim, Normalize & Master Audio Locally',
      metaDescription:
        'Trim MP3, WAV, FLAC, and M4A waveforms locally with smooth cosine fades, -16/-14 LUFS loudness leveling, speed control, and 16/24-bit WAV export.',
      highlights: ['Interactive Peak Waveform Trim', '-16 & -14 LUFS Broadcast Leveling', 'Cosine Fade-In/Out & Soft Limiter', '0.5×–2.0× Speed & 24-Bit WAV'],
      howToSteps: [
        { title: 'Drop any audio clip locally', body: 'Decodes MP3, WAV, FLAC, M4A, OGG, and AAC directly into browser PCM buffers with live peak & LUFS meters.' },
        { title: 'Trim, fade & normalize loudness', body: 'Drag waveform In/Out handles, dial cosine fade-in/out, adjust speed or gain, and lock -16 or -14 LUFS.' },
        { title: 'Audition & export studio .WAV', body: 'Click Apply to Preview to hear your mastered clip immediately, then download 16-bit or 24-bit PCM WAV.' },
      ],
      edgeCases: [
        { title: 'Built-in transparent soft limiter', body: 'When boosting quiet voice memos to -14 LUFS, our tanh soft-clip ceiling at -0.3 dBFS prevents harsh digital clipping.' },
        { title: 'Zero uploads for unreleased music & podcasts', body: 'Raw stems, voiceovers, and unreleased mixes stay strictly inside browser RAM.' },
      ],
      qa: [
        { q: 'What is the difference between -16 LUFS and -14 LUFS?', a: '-16 LUFS is the Apple Podcasts / spoken-word broadcast target; -14 LUFS matches YouTube and Spotify loudness standards.' },
        { q: 'Does trimming audio upload my track to a server?', a: 'Never. All PCM DSP, fading, loudness normalization, and WAV encoding run 100% locally in your browser.' },
      ],
    },
    presets: [{ slug: 'trim-audio', defaultConfig: { mode: 'trim' }, seoKey: 'preset.trim_audio' }],
  },
  // --- Wave 2C: AI Audio, Denoise, Stem Separation & Speech Studios (4) ---
  {
    id: 'audio-enhance',
    slug: 'remove-background-noise',
    name: 'Remove Background Noise & Enhance Voice',
    shortName: 'Audio Denoise',
    tagline: 'STFT Wiener spectral denoise, 50/60Hz hum notch, HPF & -16 LUFS A/B',
    description:
      'Remove fan noise, microphone static, room hiss, and 50/60Hz electrical hum from podcasts and voice memos locally using Overlap-Add STFT Wiener spectral subtraction, Butterworth high-pass filtering, voice presence EQ, and -16 LUFS broadcast leveling with instant A/B audition.',
    category: 'audio',
    phase: 2,
    acceptsMime: ['audio/mpeg', 'audio/wav', 'audio/flac', 'audio/mp4', 'audio/ogg', 'video/mp4', 'video/webm'],
    acceptsExt: ['.mp3', '.wav', '.flac', '.m4a', '.ogg', '.mp4', '.webm'],
    maxFileSizeMB: 500,
    mobileMaxFileSizeMB: 150,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'audio',
    engines: [],
    chainTargets: ['convert-audio', 'transcribe-audio'],
    seo: {
      title: 'Remove Background Noise from Audio Free | allmytools.app',
      h1: 'Remove Background Noise & Enhance Voice',
      metaDescription:
        'Clean microphone hiss, AC fan noise, and 50/60Hz electrical hum locally with STFT Wiener denoise, presence EQ, -16 LUFS leveling & A/B preview.',
      highlights: ['STFT Wiener Spectral Denoise', '50Hz / 60Hz Hum Notch + Rumble HPF', 'Live Original (A) vs Clean (B)', 'Broadcast -16/-14 LUFS Leveling'],
      howToSteps: [
        { title: 'Drop noisy voice or podcast audio', body: 'Processes MP3, WAV, M4A, FLAC, and video tracks strictly in browser RAM.' },
        { title: 'Tune spectral suppression & hum notch', body: 'Dial noise suppression (0–100%), cut 50Hz/60Hz electrical hum, add 3.2 kHz voice clarity, and lock -16 LUFS.' },
        { title: 'Audition A/B & download studio .WAV', body: 'Compare Original vs Cleaned live with measured dB noise reduction and export clean PCM WAV.' },
      ],
      edgeCases: [
        { title: 'Removing stubborn AC mains buzz', body: 'Select 60 Hz (North America) or 50 Hz (Europe/Asia/UK) in AC Hum Notch to target both the fundamental and 2nd harmonic cleanly.' },
        { title: 'Zero uploads for private interviews', body: 'Confidential medical dictation, executive calls, and journalism recordings stay 100% offline.' },
      ],
      qa: [
        { q: 'Does denoising require uploading my audio to Adobe Podcast or a cloud server?', a: 'Never. All FFT spectral filtering, notch filters, and loudness leveling run locally in your browser with 0 bytes uploaded.' },
        { q: 'Can I hear the difference before downloading?', a: 'Yes—both Original (A) and Cleaned (B) audio players render side-by-side alongside measured dB noise floor reduction.' },
      ],
    },
    presets: [
      { slug: 'enhance-voice-podcast', defaultConfig: { denoiseStrength: 80 }, seoKey: 'preset.enhance_voice_podcast' },
    ],
  },
  {
    id: 'vocal-remover',
    slug: 'vocal-remover',
    name: 'Vocal Remover & Karaoke Stem Mixer',
    shortName: 'Vocal Remover',
    tagline: '3-band Mid/Side vocal isolation & bass-preserving karaoke backing tracks',
    description:
      'Separate center-panned vocals (Acapella) and stereo backing tracks (Karaoke Instrumental) locally using 3-band frequency-aware Mid/Side separation that preserves punchy sub-bass (<180 Hz) and crisp hi-hat air (>5.5 kHz) with an interactive stem mixer.',
    category: 'audio',
    phase: 2,
    acceptsMime: ['audio/mpeg', 'audio/wav', 'audio/flac', 'audio/mp4', 'audio/ogg'],
    acceptsExt: ['.mp3', '.wav', '.flac', '.m4a', '.ogg'],
    maxFileSizeMB: 300,
    mobileMaxFileSizeMB: 100,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'waveform',
    engines: [],
    chainTargets: ['convert-audio', 'remove-background-noise'],
    seo: {
      title: 'Vocal Remover & Karaoke Stem Splitter | allmytools.app',
      h1: 'Separate Vocals & Instrumental Tracks Locally',
      metaDescription:
        'Remove vocals for karaoke or isolate acapella stems locally with 3-band Mid/Side bass preservation, live stem mixer sliders, and studio WAV export.',
      highlights: ['Bass-Preserving 3-Band Crossover', '1-Click Karaoke & Acapella Modes', 'Interactive Vocals / Backing / Bass Mixer', 'Zero Credit Limits or Uploads'],
      howToSteps: [
        { title: 'Drop any stereo song locally', body: 'Decodes MP3, WAV, FLAC, M4A, and OGG inside browser RAM with zero server queue.' },
        { title: 'Pick Karaoke, Acapella, or Custom Mix', body: 'Dial Center Vocals, Stereo Backing, and Sub-Bass Punch sliders and audition live.' },
        { title: 'Download isolated .WAV stems', body: 'Export Instrumental, Isolated Vocals, or your custom balance as uncompressed 16-bit WAV.' },
      ],
      edgeCases: [
        { title: 'Why 3-band separation keeps bass punchy', body: 'Naive L−R phase cancellation wipes out centered kick drums and bass guitar; isolating below 180 Hz keeps full low-end punch in karaoke tracks.' },
        { title: 'Stereo mixes vs mono recordings', body: 'Stereo studio recordings separate cleanly because lead vocals sit center-panned while guitars, synths, and reverb sit wide.' },
      ],
      qa: [
        { q: 'Are there 2-song daily limits or minute paywalls like LALAL.AI?', a: 'No. Separate unlimited tracks locally with zero account sign-ups and zero watermarks.' },
        { q: 'Can I download both the karaoke track and acapella vocals?', a: 'Yes—both stems export individually or as a custom blended WAV in one click.' },
      ],
    },
    presets: [
      { slug: 'extract-vocals-acapella', defaultConfig: { mode: 'acapella' }, seoKey: 'preset.extract_vocals_acapella' },
    ],
  },
  {
    id: 'ai-transcribe',
    slug: 'transcribe-audio',
    name: 'Audio Transcription & SRT Subtitle Studio',
    shortName: 'Transcribe & SRT',
    tagline: 'Auto-VAD speech timing, live mic dictation & 42-char wrapped SRT/VTT',
    description:
      'Analyze speech audio locally with Voice Activity Detection (VAD) cue timing, live browser microphone dictation, interactive click-to-seek subtitle editing, 42-character broadcast line wrapping, and instant .SRT, .VTT, .TXT, and .JSON export.',
    category: 'audio',
    phase: 2,
    acceptsMime: ['audio/mpeg', 'audio/wav', 'audio/flac', 'audio/mp4', 'audio/ogg', 'video/mp4', 'video/webm'],
    acceptsExt: ['.mp3', '.wav', '.flac', '.m4a', '.ogg', '.mp4', '.webm'],
    maxFileSizeMB: 500,
    mobileMaxFileSizeMB: 150,
    maxBatchCount: 1,
    requiresCOI: false,
    permissions: ['microphone'],
    icon: 'subtitles',
    engines: [],
    chainTargets: ['remove-background-noise', 'convert-audio'],
    seo: {
      title: 'Audio to SRT & Subtitle Studio Free | allmytools.app',
      h1: 'Transcribe Audio & Author SRT / WebVTT Subtitles',
      metaDescription:
        'Detect speech cue timestamps via local VAD, dictate via microphone, edit synchronized captions, and export 42-char wrapped .SRT, .VTT, and .TXT offline.',
      highlights: ['Automatic Local VAD Cue Timing', 'Live Browser Mic Dictation', 'Click-to-Seek Cue Editor', 'Broadcast .SRT, .VTT, .TXT & .JSON'],
      howToSteps: [
        { title: 'Drop audio/video or start Mic Dictation', body: 'Automatic Voice Activity Detection finds speech utterances and pauses strictly inside browser memory.' },
        { title: 'Review & refine synced captions', body: 'Click any timestamp pill to jump playback immediately, edit text, or insert new cue markers.' },
        { title: 'Export clean .SRT or .VTT', body: 'Auto-wraps lines at <= 42 characters for YouTube, Premiere Pro, DaVinci Resolve, and HTML5 video.' },
      ],
      edgeCases: [
        { title: 'Broadcast 42-character readability wrap', body: 'Long sentences automatically wrap cleanly at word boundaries to satisfy Netflix and YouTube caption guidelines.' },
        { title: 'Zero uploads for confidential depositions & podcasts', body: 'Audio tracks and edited scripts stay strictly inside browser RAM.' },
      ],
      qa: [
        { q: 'Does the exported .SRT import into YouTube, Premiere, and CapCut?', a: 'Yes—strict `HH:MM:SS,mmm --> HH:MM:SS,mmm` SubRip formatting plus standards-compliant `WEBVTT` export.' },
        { q: 'Are my audio recordings uploaded to an external transcription API?', a: 'Never. VAD segmentation and caption authoring run 100% locally in your browser.' },
      ],
    },
    presets: [
      { slug: 'audio-to-srt-subtitles', defaultConfig: { format: 'srt' }, seoKey: 'preset.audio_to_srt' },
    ],
  },
  {
    id: 'ai-tts',
    slug: 'text-to-speech',
    name: 'Local Text-to-Speech & Voiceover Studio',
    shortName: 'Text to Speech',
    tagline: 'Unlimited script neural OS playback, pacing timeline, .WAV & .SRT export',
    description:
      'Turn scripts into spoken voiceovers locally using your device’s built-in neural Web Speech voices with rate and pitch controls, live sentence pacing timeline, offline formant guide .WAV download, and synchronized .SRT caption export—zero character limits.',
    category: 'audio',
    phase: 2,
    acceptsMime: ['text/plain'],
    acceptsExt: ['.txt'],
    maxFileSizeMB: 10,
    mobileMaxFileSizeMB: 5,
    maxBatchCount: 1,
    requiresCOI: false,
    icon: 'audio',
    engines: [],
    chainTargets: ['convert-audio', 'transcribe-audio'],
    seo: {
      title: 'Free Text to Speech & Voiceover Studio | allmytools.app',
      h1: 'Local Text-to-Speech & Voiceover Pacing Studio',
      metaDescription:
        'Convert unlimited text scripts to speech locally using device neural voices with rate/pitch sliders, sentence pacing timeline, .WAV guide & .SRT export.',
      highlights: ['Zero Character Credit Paywalls', 'Native OS Neural Voice Picker', 'Live Sentence Pacing Timeline', 'Offline .WAV Guide & .SRT Export'],
      howToSteps: [
        { title: 'Paste any voiceover or narration script', body: 'Supports unlimited length with automatic word count and total spoken duration estimation.' },
        { title: 'Pick voice, rate & pitch', body: 'Select any installed local OS/browser voice and fine-tune reading speed (0.5×–2.0×) and pitch.' },
        { title: 'Speak aloud or export .WAV / .SRT', body: 'Audition instantly offline, save a timed .SRT subtitle track, or export an offline synthesized .WAV guide.' },
      ],
      edgeCases: [
        { title: 'No ElevenLabs-style character credit walls', body: 'Draft and time long explainer videos, courses, and scripts privately with zero monthly token billing.' },
        { title: 'Instant synced .SRT caption export', body: 'Download estimated sentence-level `.srt` timestamps matching your chosen speaking speed.' },
      ],
      qa: [
        { q: 'Is there a character limit per script?', a: 'Never. Paste short hooks or full lecture scripts locally with zero paywalls or uploads.' },
        { q: 'Does my script text get sent to an AI API?', a: 'No—speaking, timing calculation, WAV synthesis, and SRT generation all execute 100% locally inside your browser.' },
      ],
    },
    presets: [
      { slug: 'voiceover-generator', defaultConfig: { mode: 'voiceover' }, seoKey: 'preset.voiceover_generator' },
    ],
  },
  // --- Wave 2E: Visual Local Batch Workflow DAG Builder ---
  {
    id: 'workflow-builder',
    slug: 'workflows',
    name: 'Local Visual Workflow Pipelines',
    shortName: 'Workflows',
    tagline: 'Chain EXIF strip, Lanczos-3 resize, watermark, compress, Bates & N-Up',
    description:
      'Build reusable multi-step local file automation pipelines inside your browser. Chain EXIF stripping, Lanczos-3 resizing, watermarking, Target-KB WebP compression, PDF merging, Legal Bates numbering, and N-Up imposition into 1-click batch recipes with JSON export and 0 bytes uploaded.',
    category: 'workflow',
    phase: 2,
    acceptsMime: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    acceptsExt: ['.jpg', '.jpeg', '.png', '.webp', '.pdf'],
    maxFileSizeMB: 250,
    mobileMaxFileSizeMB: 80,
    maxBatchCount: 100,
    requiresCOI: false,
    icon: 'workflow',
    engines: [],
    chainTargets: ['compress-image', 'merge-pdf', 'unzip-online'],
    seo: {
      title: 'Local File Workflow Builder — Batch DAG | allmytools.app',
      h1: 'Build Local Multi-Step File Workflows',
      metaDescription:
        'Chain EXIF stripping, Lanczos-3 resize, watermarks, WebP compression, PDF merge, Bates stamping & N-Up into reusable JSON recipes locally. Zero uploads.',
      highlights: ['Multi-Step Local DAG Runner', '4 Ready Enterprise Recipes', 'Shareable .JSON Workflow Recipes', 'Live Per-Step Timing & Byte Delta'],
      howToSteps: [
        { title: 'Pick a recipe or compose nodes', body: 'Start from E-Commerce Image Pack, Client Proof Deck, or Litigation Bates Pack—add, toggle, and reorder nodes visually.' },
        { title: 'Drop a batch of images or PDFs', body: 'Queue dozens of files locally or click Load Sample Batch to test the full pipeline in one click.' },
        { title: 'Execute locally & download ZIP/PDF', body: 'Inspect step-by-step latency and byte savings live, then save outputs or export your reusable `.amt-workflow.json` recipe.' },
      ],
      edgeCases: [
        { title: 'Zero Zapier/Make task billing or cloud retention', body: 'Confidential legal exhibits and unreleased product catalogs automate strictly inside local RAM with zero per-task cloud fees.' },
        { title: 'Team-shareable JSON recipes', body: 'Export your configured step list as a tiny JSON file so teammates run the exact same resize, watermark, or Bates rules.' },
      ],
      qa: [
        { q: 'Does running a multi-step batch pipeline upload any files?', a: 'Never. Every node executes our local WebAssembly and Canvas engines directly inside browser memory with 0 bytes uploaded.' },
        { q: 'Can I save and reuse my custom workflow later?', a: 'Yes—click Export Recipe .JSON and re-import it anytime to restore every step and parameter immediately.' },
      ],
    },
    presets: [
      { slug: 'batch-image-pipeline', defaultConfig: { domain: 'image' }, seoKey: 'preset.batch_image_pipeline' },
      { slug: 'batch-pdf-pipeline', defaultConfig: { domain: 'pdf' }, seoKey: 'preset.batch_pdf_pipeline' },
    ],
  },
];

export const HUB_DEFINITIONS: HubDefinition[] = [
  {
    id: 'home',
    slug: '',
    path: '/',
    name: 'Home',
    title: 'Free Local Image & PDF Tools | allmytools.app',
    h1: 'Image and PDF tools that stay on your device.',
    metaDescription:
      'Local-first browser utilities. Remove image backgrounds, merge, compress, sign, edit, redact, compare, and encrypt PDFs with zero uploads.',
    toolIds: TOOL_REGISTRY.map((t) => t.id),
  },
  {
    id: 'pdf-tools',
    slug: 'pdf-tools',
    path: '/pdf-tools',
    name: 'PDF Tools',
    title: 'Free Offline PDF Suite — Local Tools | allmytools.app',
    h1: 'Complete PDF Suite — Local Tools, Zero Uploads',
    metaDescription:
      'Merge, split, compress, OCR, scan, fill forms, edit, sign, redact, compare, repair, and encrypt PDFs locally.',
    category: 'pdf',
    toolIds: TOOL_REGISTRY.filter((t) => t.category === 'pdf').map((t) => t.id),
  },
  {
    id: 'image-tools',
    slug: 'image-tools',
    path: '/image-tools',
    name: 'Image Tools',
    title: 'Free Local Image Studio — No Upload | allmytools.app',
    h1: 'Image & AI Vision Studio — Local, Zero Uploads',
    metaDescription:
      'Remove backgrounds in HD, compress to exact KB, convert WebP/PNG/JPG/AVIF/ICO, resize with Lanczos-3, crop, strip EXIF, and build favicons locally.',
    category: 'image',
    toolIds: [
      'bg-remover',
      'image-compress',
      'image-convert',
      'image-resize',
      'image-crop',
      'image-exif',
      'favicon-icon-generator',
      'image-watermark-collage',
      'image-privacy-blur',
      'image-to-text',
      'image-to-svg',
      'image-upscale',
      'magic-eraser',
      'jpg-to-pdf',
      'pdf-to-jpg',
    ],
  },
  {
    id: 'dev-tools',
    slug: 'dev-tools',
    path: '/dev-tools',
    name: 'Dev Tools',
    title: 'Free Local Developer & Crypto Tools | allmytools.app',
    h1: 'Developer, JSON, Diff & Crypto Workbench',
    metaDescription:
      'Format & repair JSON/YAML, decode & verify JWTs via Web Crypto, compare diffs, test regex/cron, hash & AES-256 encrypt files locally. Zero uploads.',
    category: 'dev',
    toolIds: TOOL_REGISTRY.filter((t) => t.category === 'dev').map((t) => t.id),
  },
  {
    id: 'data-tools',
    slug: 'data-tools',
    path: '/data-tools',
    name: 'Data Tools',
    title: 'Free Local Data, CSV, ZIP & QR Tools | allmytools.app',
    h1: 'Data Explorer, Archive & QR Studio',
    metaDescription:
      'Explore CSV/JSON datasets with local SQL, extract or create ZIP archives, and generate permanent static SVG/PNG QR codes in your browser. Zero uploads.',
    category: 'data',
    toolIds: TOOL_REGISTRY.filter((t) => t.category === 'data').map((t) => t.id),
  },
  {
    id: 'video-tools',
    slug: 'video-tools',
    path: '/video-tools',
    name: 'Video Tools',
    title: 'Free Local Video Tools — Zero Uploads | allmytools.app',
    h1: 'Hardware-Accelerated Local Video Studio',
    metaDescription:
      'Compress videos for Discord/WhatsApp, convert MP4/WebM/MOV, trim clips, capture PNG frames, build GIF89a animations, and record your screen locally.',
    category: 'video',
    toolIds: TOOL_REGISTRY.filter((t) => t.category === 'video').map((t) => t.id),
  },
  {
    id: 'audio-tools',
    slug: 'audio-tools',
    path: '/audio-tools',
    name: 'Audio Tools',
    title: 'Free Local Audio Studio — Zero Uploads | allmytools.app',
    h1: 'Local Audio Mastering, Extraction & Speech Studio',
    metaDescription:
      'Extract audio from video, trim waveforms, apply cosine fades, normalize to -16/-14 LUFS, and export 16/24-bit studio WAV files locally. Zero uploads.',
    category: 'audio',
    toolIds: TOOL_REGISTRY.filter((t) => t.category === 'audio').map((t) => t.id),
  },
];

export const TRUST_PAGES = [
  {
    slug: 'privacy-architecture',
    path: '/privacy-architecture',
    name: 'Privacy Architecture',
    title: 'Zero-Upload Privacy Architecture | allmytools.app',
    h1: 'Cryptographically Verified Zero-Upload Architecture',
    metaDescription:
      'See how allmytools.app keeps 0 bytes uploaded with strict CSP headers, SHA-256 verified WASM/ONNX binaries, and zero analytics beacons.',
  },
  {
    slug: 'offline-mode',
    path: '/offline-mode',
    name: 'Offline Mode',
    title: 'Offline Mode & OPFS Cache Manager | allmytools.app',
    h1: 'Offline-Ready PWA & Local OPFS Cache Control',
    metaDescription:
      'Run AI background removal and PDF tools in Airplane Mode. Inspect Service Worker status, cached ONNX/WASM binaries, and clear local storage.',
  },
];

export interface CategoryHubMeta {
  hubId: string;
  slug: string;
  name: string;
  ogImage: string;
}

const CATEGORY_HUB_META: Record<ToolCategory, CategoryHubMeta> = {
  image: { hubId: 'image-tools', slug: 'image-tools', name: 'Image Tools', ogImage: '/og-remove-bg.jpg' },
  pdf: { hubId: 'pdf-tools', slug: 'pdf-tools', name: 'PDF Tools', ogImage: '/og-pdf-tools.jpg' },
  video: { hubId: 'video-tools', slug: 'video-tools', name: 'Video Tools', ogImage: '/og-card.jpg' },
  audio: { hubId: 'audio-tools', slug: 'audio-tools', name: 'Audio Tools', ogImage: '/og-card.jpg' },
  data: { hubId: 'data-tools', slug: 'data-tools', name: 'Data & Privacy Tools', ogImage: '/og-card.jpg' },
  dev: { hubId: 'dev-tools', slug: 'dev-tools', name: 'Developer Tools', ogImage: '/og-card.jpg' },
  workflow: { hubId: 'workflows', slug: 'workflows', name: 'Workflows', ogImage: '/og-card.jpg' },
};

export function getHubForCategory(category: ToolCategory): CategoryHubMeta {
  if (category === 'workflow') {
    return { hubId: 'home', slug: '', name: 'Home', ogImage: '/og-card.jpg' };
  }
  const meta = CATEGORY_HUB_META[category] || CATEGORY_HUB_META.pdf;
  const active = HUB_DEFINITIONS.find((h) => h.id === meta.hubId);
  return active ? meta : CATEGORY_HUB_META.pdf;
}

export function getActiveCategoryHubs(): HubDefinition[] {
  return HUB_DEFINITIONS.filter((h) => Boolean(h.category) && h.toolIds.length > 0);
}

export function getToolById(id: string): ToolManifest | undefined {
  return TOOL_REGISTRY.find((t) => t.id === id);
}

export function getToolBySlug(slug: string): ToolManifest | undefined {
  return TOOL_REGISTRY.find((t) => t.slug === slug);
}

export function getPresetBySlug(slug: string): ToolPreset | undefined {
  return PRESET_DEFINITIONS.find((p) => p.slug === slug);
}

export function getPresetsForTool(toolId: string): ToolPreset[] {
  return PRESET_DEFINITIONS.filter((p) => p.parentToolId === toolId);
}

export function getLocalizedSlug(enSlug: string, locale: LocaleCode): string {
  if (locale === 'en') return enSlug;
  return LOCALIZED_SLUGS[locale]?.[enSlug] || enSlug;
}

export function getLocalizedToolPath(enSlug: string, locale: LocaleCode): string {
  if (locale === 'en') return `/${enSlug}`;
  return `/${locale}/${getLocalizedSlug(enSlug, locale)}`;
}

export function getLocalizedHubPath(hubSlug: string, locale: LocaleCode): string {
  if (!hubSlug) return locale === 'en' ? '/' : `/${locale}`;
  return getLocalizedToolPath(hubSlug, locale);
}

export function resolveEnglishSlug(locale: LocaleCode, localizedSlug: string): string | undefined {
  if (locale === 'en') return localizedSlug;
  const map = LOCALIZED_SLUGS[locale];
  if (!map) return undefined;
  if (map[localizedSlug]) return localizedSlug;
  return Object.keys(map).find((enSlug) => map[enSlug] === localizedSlug);
}

export function getLocaleHomePath(locale: LocaleCode): string {
  return locale === 'en' ? '/' : `/${locale}`;
}

export function getLocaleSwitchPath(pathname: string, target: LocaleCode): string {
  const parts = pathname.split('/').filter(Boolean);
  const current: LocaleCode = parts[0] && isLocaleCode(parts[0]) && parts[0] !== 'en' ? parts[0] : 'en';
  const rest = current === 'en' ? parts : parts.slice(1);
  if (rest.length === 0) return getLocaleHomePath(target);
  const slug = rest[0];
  const enSlug = resolveEnglishSlug(current, slug) || slug;
  if (HUB_DEFINITIONS.some((h) => h.slug === enSlug) || TOOL_REGISTRY.some((t) => t.slug === enSlug)) {
    return getLocalizedToolPath(enSlug, target);
  }
  const preset = getPresetBySlug(enSlug);
  if (preset) {
    if (target === 'en') return `/${preset.slug}`;
    const parent = getToolById(preset.parentToolId);
    if (parent) return getLocalizedToolPath(parent.slug, target);
  }
  return getLocaleHomePath(target);
}

function hreflangFor(locale: LocaleCode): string {
  return LOCALE_META[locale].hreflang;
}

export function getToolHreflangAlternates(enSlug: string): Array<{ hreflang: string; href: string }> {
  const alts: Array<{ hreflang: string; href: string }> = [
    { hreflang: 'x-default', href: buildCanonicalUrl(`/${enSlug}`) },
  ];
  for (const lang of SUPPORTED_LOCALES) {
    alts.push({
      hreflang: hreflangFor(lang),
      href: buildCanonicalUrl(getLocalizedToolPath(enSlug, lang)),
    });
  }
  return alts;
}

export function getHomeHreflangAlternates(): Array<{ hreflang: string; href: string }> {
  const alts: Array<{ hreflang: string; href: string }> = [
    { hreflang: 'x-default', href: buildCanonicalUrl('/') },
  ];
  for (const lang of SUPPORTED_LOCALES) {
    alts.push({ hreflang: hreflangFor(lang), href: buildCanonicalUrl(getLocaleHomePath(lang)) });
  }
  return alts;
}

export function getHubHreflangAlternates(hubSlug: string): Array<{ hreflang: string; href: string }> {
  const alts: Array<{ hreflang: string; href: string }> = [
    { hreflang: 'x-default', href: buildCanonicalUrl(`/${hubSlug}`) },
  ];
  for (const lang of SUPPORTED_LOCALES) {
    alts.push({
      hreflang: hreflangFor(lang),
      href: buildCanonicalUrl(getLocalizedHubPath(hubSlug, lang)),
    });
  }
  return alts;
}

export function getLocaleSwitchMap(pathname: string): Record<LocaleCode, string> {
  return Object.fromEntries(SUPPORTED_LOCALES.map((locale) => [locale, getLocaleSwitchPath(pathname, locale)])) as Record<
    LocaleCode,
    string
  >;
}

export function getAllCanonicalEnglishRoutes(): RouteDescriptor[] {
  const routes: RouteDescriptor[] = [];
  for (const h of HUB_DEFINITIONS) {
    routes.push({ path: h.path, tier: 'hub', locale: 'en' });
  }
  for (const t of TOOL_REGISTRY) {
    routes.push({ path: `/${t.slug}`, tier: 'tool', locale: 'en', toolId: t.id });
  }
  for (const p of PRESET_DEFINITIONS) {
    routes.push({ path: `/${p.slug}`, tier: 'preset', locale: 'en', toolId: p.parentToolId, presetSlug: p.slug });
  }
  for (const tr of TRUST_PAGES) {
    routes.push({ path: tr.path, tier: 'trust', locale: 'en' });
  }
  return routes;
}

export function buildCommandPaletteIndex(
  localePrefix = '',
  labels?: {
    names?: Record<string, string>;
    taglines?: Record<string, string>;
    hubs?: { home?: string; pdf?: string; image?: string };
    trust?: { privacy?: string; offline?: string };
  }
): CommandPaletteItem[] {
  const prefix = localePrefix ? `/${localePrefix}` : '';
  const items: CommandPaletteItem[] = [];

  for (const t of TOOL_REGISTRY) {
    items.push({
      id: `tool:${t.id}`,
      title: labels?.names?.[t.slug] || t.name,
      subtitle: labels?.taglines?.[t.slug] || t.tagline,
      href: localePrefix ? getLocalizedToolPath(t.slug, localePrefix as LocaleCode) : `/${t.slug}`,
      group: 'Tools',
      keywords: [t.id, t.slug, t.shortName, t.category, t.name, ...t.acceptsExt],
      icon: t.icon,
    });
  }

  for (const p of localePrefix ? [] : PRESET_DEFINITIONS) {
    const parent = getToolById(p.parentToolId);
    items.push({
      id: `preset:${p.slug}`,
      title: p.label,
      subtitle: p.seo.badge,
      href: `/${p.slug}`,
      group: 'Presets',
      keywords: [p.slug, p.shortLabel, parent?.name || '', p.seo.badge],
      icon: parent?.icon || 'sparkles',
    });
  }

  for (const h of HUB_DEFINITIONS) {
    items.push({
      id: `hub:${h.id}`,
      title: h.id === 'home' ? (labels?.hubs?.home || h.name) : h.id === 'pdf-tools' ? (labels?.hubs?.pdf || h.name) : h.id === 'image-tools' ? (labels?.hubs?.image || h.name) : h.name,
      subtitle: h.id === 'home' ? (prefix || '/') : localePrefix ? getLocalizedHubPath(h.path.slice(1) as 'pdf-tools' | 'image-tools', localePrefix as LocaleCode) : h.path,
      href: h.id === 'home' ? prefix || '/' : localePrefix ? getLocalizedHubPath(h.path.slice(1) as 'pdf-tools' | 'image-tools', localePrefix as LocaleCode) : h.path,
      group: 'Hubs',
      keywords: [h.id, h.name, h.category || 'all'],
      icon: h.category === 'image' ? 'cutout' : h.category === 'dev' ? 'code' : h.category === 'data' ? 'sql' : h.category === 'video' ? 'video' : h.category === 'audio' ? 'audio' : h.category === 'workflow' ? 'workflow' : 'merge',
    });
  }

  for (const tr of TRUST_PAGES) {
    items.push({
      id: `trust:${tr.slug}`,
      title: tr.slug === 'privacy-architecture' ? (labels?.trust?.privacy || tr.name) : tr.slug === 'offline-mode' ? (labels?.trust?.offline || tr.name) : tr.name,
      subtitle: tr.path,
      href: tr.path,
      group: 'Trust',
      keywords: [tr.slug, 'privacy', 'security', 'offline', 'csp', 'opfs', 'sha256'],
      icon: 'lock',
    });
  }

  items.push(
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
