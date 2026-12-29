import type {
  CommandPaletteItem,
  HubDefinition,
  LocaleCode,
  RouteDescriptor,
  ToolManifest,
  ToolPreset,
} from './manifest';
import { MODEL_MANIFEST } from './model-manifest';
import { RUNTIME_CHECKSUMS } from './runtime-checksums';
import { PRESET_DEFINITIONS } from './presets';
import { buildCanonicalUrl } from './seo';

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
    chainTargets: ['jpg-to-pdf'],
    defaultConfig: { model: 'auto', background: 'transparent', decontamination: true, format: 'png', cropPreset: 'original' },
    seo: {
      title: 'Remove Background Free HD — No Upload | allmytools.app',
      h1: 'AI Background Remover — Free Full-Res HD, Zero Uploads',
      metaDescription:
        'Remove image backgrounds in full native HD directly inside your browser via WebGPU BiRefNet AI. Multi-level hair decontamination, Magic Edge Brush, shadows, outlines & batch ZIP.',
      highlights: ['BiRefNet WebGPU Hair & Fur Matting', 'Multi-Level Color Decontamination', 'Edge-Aware Brush, Shadows & Outlines', 'Full Native Resolution · 50-Image Batch'],
      howToSteps: [
        { title: 'Drop, paste, or try a real photo', body: 'Accepts JPG, PNG, WebP, AVIF, and BMP up to 50 MB desktop (25 MB mobile) with automatic EXIF upright handling.' },
        { title: 'BiRefNet WebGPU AI + Matting Engine', body: 'Runs MIT BiRefNet Lite HD on hardware WebGPU (~2s) or Apache-2.0 ORMBG q8 on WASM SIMD, followed by native-resolution guided edge snap and multi-level color decontamination.' },
        { title: 'Style, refine & export full HD', body: 'Inspect edges on dark/light/green QA backdrops, refine with Erase/Restore/Magic Edge brushes, add gradients, bokeh blur, shadows or sticker outlines, and export or copy PNG.' },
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
      h1: 'Merge PDF Files Visually — Zero Uploads, Bookmark Safe',
      metaDescription:
        'Combine multiple PDFs and images directly in your browser with page-level drag-and-drop reorder, blank page insertion, /Outlines bookmark remapping, and optional compression.',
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
      h1: 'Split PDF Visually — Ranges, Chunks & Max Size, Zero Uploads',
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
      h1: 'Compress PDF to Exact KB — Vector Safe, Zero Uploads',
      metaDescription:
        'Hit exact 50KB, 100KB, 200KB, 500KB, or 1MB PDF limits locally using QPDF 12.4.4 WASM and 5-iteration binary search while preserving vector text and /SMask alpha.',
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
      { slug: 'compress-pdf-to-500kb', defaultConfig: { mode: 'target-kb', targetKB: 500 }, seoKey: 'preset.compress_500kb' },
      { slug: 'compress-pdf-to-1mb', defaultConfig: { mode: 'target-kb', targetKB: 1024 }, seoKey: 'preset.compress_1mb' },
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
      h1: 'Organize PDF Pages — Reorder, Rotate & Delete Locally',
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
      h1: 'Convert PDF to JPG, PNG & WebP (Up to 300 DPI) — Local',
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
      h1: 'Convert Images (JPG, PNG, WebP, AVIF) to PDF — Zero Uploads',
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
      h1: 'Password-Protect PDF with AES-256 (R=6) — Zero Uploads',
      metaDescription:
        'Encrypt PDFs with true PDF 2.0 AES-256 (R=6) using QPDF 12.4.4 WASM inside your browser. Passwords never leave RAM. Includes print/copy flags & XMP scrubbing.',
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
      h1: 'Unlock Password-Protected PDF Locally — Zero Uploads',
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
      h1: 'Watermark PDF & Add Page Numbers — Unicode, Zero Uploads',
      metaDescription:
        'Add tiled or centered Unicode text/logo watermarks and "Page X of Y" numbering with live preview, skip-cover toggle, and custom opacity. 100% browser-based.',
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
];

export const HUB_DEFINITIONS: HubDefinition[] = [
  {
    id: 'home',
    slug: '',
    path: '/',
    name: 'Home',
    title: 'allmytools.app — Free Local-First AI & PDF Tools',
    h1: 'Every file tool you need. Runs 100% on your device.',
    metaDescription:
      'Enterprise-grade local-first browser utilities. Remove image backgrounds with WebGPU AI and merge, split, compress, encrypt & watermark PDFs with zero uploads.',
    toolIds: TOOL_REGISTRY.map((t) => t.id),
  },
  {
    id: 'pdf-tools',
    slug: 'pdf-tools',
    path: '/pdf-tools',
    name: 'PDF Tools',
    title: 'Free Offline PDF Tools — No Upload | allmytools.app',
    h1: 'Core PDF Suite — 100% Local, Zero Uploads',
    metaDescription:
      'Merge, split, compress to exact KB, organize, rotate, delete, convert, encrypt AES-256, unlock, and watermark PDFs inside your browser with zero uploads.',
    category: 'pdf',
    toolIds: TOOL_REGISTRY.filter((t) => t.category === 'pdf').map((t) => t.id),
  },
  {
    id: 'image-tools',
    slug: 'image-tools',
    path: '/image-tools',
    name: 'Image Tools',
    title: 'Free Local AI Image Tools — No Upload | allmytools.app',
    h1: 'AI Image Studio — Full Native HD, Zero Uploads',
    metaDescription:
      'Remove backgrounds in full HD with WebGPU BiRefNet AI, multi-level hair decontamination, bokeh blur, sticker outlines, e-commerce/passport presets, and Image-to-PDF conversion.',
    category: 'image',
    toolIds: ['bg-remover', 'jpg-to-pdf', 'pdf-to-jpg'],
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
      'Inspect how allmytools.app guarantees 0 bytes uploaded using strict CSP headers, SHA-256 verified WASM/ONNX binaries, zero analytics beacons, and Playwright CI gates.',
  },
  {
    slug: 'offline-mode',
    path: '/offline-mode',
    name: 'Offline Mode',
    title: 'Offline Mode & OPFS Cache Manager | allmytools.app',
    h1: 'Offline-Ready PWA & Local OPFS Cache Control',
    metaDescription:
      'Run AI background removal and PDF tools in Airplane Mode. Inspect Service Worker status, cached ONNX/WASM binaries, Safari 7-day eviction health, and clear storage.',
  },
];

/** Localized Tier-1 core tool slugs across 6 global languages. */
export const LOCALIZED_SLUGS: Record<Exclude<LocaleCode, 'en'>, Record<string, string>> = {
  es: {
    'remove-background': 'quitar-fondo',
    'merge-pdf': 'unir-pdf',
    'split-pdf': 'dividir-pdf',
    'compress-pdf': 'comprimir-pdf',
    'organize-pdf': 'organizar-pdf',
    'pdf-to-jpg': 'pdf-a-jpg',
    'jpg-to-pdf': 'jpg-a-pdf',
    'protect-pdf': 'proteger-pdf',
    'unlock-pdf': 'desbloquear-pdf',
    'watermark-pdf': 'marca-de-agua-pdf',
  },
  de: {
    'remove-background': 'hintergrund-entfernen',
    'merge-pdf': 'pdf-zusammenfuegen',
    'split-pdf': 'pdf-teilen',
    'compress-pdf': 'pdf-komprimieren',
    'organize-pdf': 'pdf-organisieren',
    'pdf-to-jpg': 'pdf-in-jpg',
    'jpg-to-pdf': 'jpg-in-pdf',
    'protect-pdf': 'pdf-schuetzen',
    'unlock-pdf': 'pdf-entsperren',
    'watermark-pdf': 'pdf-wasserzeichen',
  },
  fr: {
    'remove-background': 'supprimer-fond',
    'merge-pdf': 'fusionner-pdf',
    'split-pdf': 'diviser-pdf',
    'compress-pdf': 'compresser-pdf',
    'organize-pdf': 'organiser-pdf',
    'pdf-to-jpg': 'pdf-en-jpg',
    'jpg-to-pdf': 'jpg-en-pdf',
    'protect-pdf': 'proteger-pdf',
    'unlock-pdf': 'deverrouiller-pdf',
    'watermark-pdf': 'filigrane-pdf',
  },
  pt: {
    'remove-background': 'remover-fundo',
    'merge-pdf': 'juntar-pdf',
    'split-pdf': 'dividir-pdf',
    'compress-pdf': 'comprimir-pdf',
    'organize-pdf': 'organizar-pdf',
    'pdf-to-jpg': 'pdf-para-jpg',
    'jpg-to-pdf': 'jpg-para-pdf',
    'protect-pdf': 'proteger-pdf',
    'unlock-pdf': 'desbloquear-pdf',
    'watermark-pdf': 'marca-dagua-pdf',
  },
  hi: {
    'remove-background': 'background-remove',
    'merge-pdf': 'merge-pdf',
    'split-pdf': 'split-pdf',
    'compress-pdf': 'compress-pdf',
    'organize-pdf': 'organize-pdf',
    'pdf-to-jpg': 'pdf-to-jpg',
    'jpg-to-pdf': 'jpg-to-pdf',
    'protect-pdf': 'protect-pdf',
    'unlock-pdf': 'unlock-pdf',
    'watermark-pdf': 'watermark-pdf',
  },
  ja: {
    'remove-background': 'background-remove',
    'merge-pdf': 'merge-pdf',
    'split-pdf': 'split-pdf',
    'compress-pdf': 'compress-pdf',
    'organize-pdf': 'organize-pdf',
    'pdf-to-jpg': 'pdf-to-jpg',
    'jpg-to-pdf': 'jpg-to-pdf',
    'protect-pdf': 'protect-pdf',
    'unlock-pdf': 'unlock-pdf',
    'watermark-pdf': 'watermark-pdf',
  },
};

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

export function getLocalizedToolPath(enSlug: string, locale: LocaleCode): string {
  if (locale === 'en') return `/${enSlug}`;
  const localized = LOCALIZED_SLUGS[locale]?.[enSlug] || enSlug;
  return `/${locale}/${localized}`;
}

export function getToolHreflangAlternates(enSlug: string): Array<{ hreflang: string; href: string }> {
  const alts: Array<{ hreflang: string; href: string }> = [
    { hreflang: 'x-default', href: buildCanonicalUrl(`/${enSlug}`) },
    { hreflang: 'en', href: buildCanonicalUrl(`/${enSlug}`) },
  ];
  for (const lang of Object.keys(LOCALIZED_SLUGS) as Array<Exclude<LocaleCode, 'en'>>) {
    alts.push({
      hreflang: lang,
      href: buildCanonicalUrl(getLocalizedToolPath(enSlug, lang)),
    });
  }
  return alts;
}

export function getHomeHreflangAlternates(): Array<{ hreflang: string; href: string }> {
  const alts: Array<{ hreflang: string; href: string }> = [
    { hreflang: 'x-default', href: buildCanonicalUrl('/') },
    { hreflang: 'en', href: buildCanonicalUrl('/') },
  ];
  for (const lang of Object.keys(LOCALIZED_SLUGS) as Array<Exclude<LocaleCode, 'en'>>) {
    alts.push({ hreflang: lang, href: buildCanonicalUrl(`/${lang}`) });
  }
  return alts;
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

export function buildCommandPaletteIndex(localePrefix = ''): CommandPaletteItem[] {
  const prefix = localePrefix ? `/${localePrefix}` : '';
  const items: CommandPaletteItem[] = [];

  for (const t of TOOL_REGISTRY) {
    items.push({
      id: `tool:${t.id}`,
      title: t.name,
      subtitle: t.tagline,
      href: localePrefix ? getLocalizedToolPath(t.slug, localePrefix as LocaleCode) : `/${t.slug}`,
      group: 'Tools',
      keywords: [t.id, t.slug, t.shortName, t.category, ...t.acceptsExt],
      icon: t.icon,
    });
  }

  for (const p of PRESET_DEFINITIONS) {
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
      title: h.name,
      subtitle: h.path,
      href: h.id === 'home' ? prefix || '/' : h.path,
      group: 'Hubs',
      keywords: [h.id, h.name, h.category || 'all'],
      icon: h.category === 'image' ? 'cutout' : 'merge',
    });
  }

  for (const tr of TRUST_PAGES) {
    items.push({
      id: `trust:${tr.slug}`,
      title: tr.name,
      subtitle: tr.path,
      href: tr.path,
      group: 'Trust',
      keywords: [tr.slug, 'privacy', 'security', 'offline', 'csp', 'opfs', 'sha256'],
      icon: 'lock',
    });
  }

  return items;
}
