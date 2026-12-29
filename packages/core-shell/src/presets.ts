import type { ToolPreset } from './manifest';

export const PRESET_DEFINITIONS: ToolPreset[] = [
  // --- Compress PDF (5) ---
  {
    slug: 'compress-pdf-to-50kb',
    parentToolId: 'pdf-compress',
    label: 'Compress PDF to 50KB',
    shortLabel: 'To 50KB',
    defaultConfig: { mode: 'target-kb', targetKB: 50, stripMetadata: true, linearize: true },
    seoKey: 'preset.compress_50kb',
    relatedPresets: ['compress-pdf-to-100kb', 'compress-pdf-to-200kb', 'compress-pdf-to-500kb', 'merge-pdf-offline'],
    seo: {
      title: 'Compress PDF to 50KB Free — Local | allmytools.app',
      h1: 'Compress PDF to 50KB Online — Zero Uploads',
      metaDescription:
        'Shrink PDF resumes, signatures, and ID scans to under 50KB directly in your browser using QPDF WASM and binary-search image optimization. Zero uploads, zero watermarks.',
      badge: 'TARGET: <= 50 KB',
      lead: 'Engineered for strict government recruitment, scholarship, and exam upload portals that reject files over 50KB.',
      howToTitle: 'How to shrink a PDF under 50KB locally',
      howToSteps: [
        { title: 'Drop your document privately', body: 'Select or paste your PDF. It stays in local RAM and never leaves your browser.' },
        { title: 'Auto-tuned 50KB binary search', body: 'The studio starts pre-locked to 50KB, strips Info/XMP metadata, linearizes streams via QPDF, and optimizes embedded image XObjects while keeping vector text sharp.' },
        { title: 'Respects vector floors honestly', body: 'If pure text and fonts already exceed 50KB, you get an instant lossless floor report with an optional Flatten to Raster Pages toggle to force under 50KB.' },
      ],
      edgeCasesTitle: '50KB compression tips & edge cases',
      edgeCases: [
        { title: 'Scanned multi-page forms', body: 'Color scans over 3 pages rarely fit cleanly in 50KB at high DPI. Enable raster fallback or split unnecessary pages first using Split PDF.' },
        { title: 'Embedded custom fonts', body: 'Heavy subsetted fonts in Canva or Word exports can occupy 35–80KB alone. Stripping XMP metadata helps immediately; raster flattening guarantees hitting 50KB when needed.' },
      ],
      qa: [
        { q: 'Will text stay readable at 50KB?', a: 'For single-page resumes and certificates with native text, yes—our engine optimizes embedded photos first while preserving crisp vector text.' },
        { q: 'Is my ID or exam document uploaded?', a: 'Never. Compression runs inside a local Web Worker via QPDF WASM and OffscreenCanvas. A strict CSP blocks third-party uploads.' },
      ],
      referenceCard: {
        title: 'Strict 50KB Portal Limits',
        subtitle: 'Common forms requiring <= 50KB PDF uploads',
        rows: [
          { label: 'Exam & Recruitment Portals', value: '20 KB – 50 KB', note: 'Single-page signature or declaration scans' },
          { label: 'Recommended Input', value: '1–2 pages', note: 'Grayscale or cropped scans hit target cleanly' },
          { label: 'Metadata & XMP', value: 'Auto-stripped', note: 'Saves 8–24 KB on average immediately' },
          { label: 'Fast Web View', value: '--linearize ON', note: 'QPDF 12.4.4 object-stream compression' },
        ],
      },
    },
  },
  {
    slug: 'compress-pdf-to-100kb',
    parentToolId: 'pdf-compress',
    label: 'Compress PDF to 100KB',
    shortLabel: 'To 100KB',
    defaultConfig: { mode: 'target-kb', targetKB: 100, stripMetadata: true, linearize: true },
    seoKey: 'preset.compress_100kb',
    relatedPresets: ['compress-pdf-to-50kb', 'compress-pdf-to-200kb', 'compress-pdf-to-500kb', 'compress-pdf-to-1mb'],
    seo: {
      title: 'Compress PDF to 100KB Free — Local | allmytools.app',
      h1: 'Compress PDF to 100KB Online — Zero Uploads',
      metaDescription:
        'Reduce PDFs to 100KB locally for job applications, KYC verification, and university forms. Preserves selectable vector text with QPDF WASM and zero cloud uploads.',
      badge: 'TARGET: <= 100 KB',
      lead: 'Pre-configured for KYC, banking, and university admission portals enforcing a strict 100KB ceiling.',
      howToTitle: 'How to compress a PDF to 100KB',
      howToSteps: [
        { title: 'Add your PDF locally', body: 'Drop a statement, certificate, or transcript directly into the workspace. Nothing is uploaded.' },
        { title: '5-iteration binary search', body: 'The worker strips bloat, compresses PDF streams with QPDF, and binary-searches image quality to land between 92% and 100% of 100KB.' },
        { title: 'Verify & download instantly', body: 'Inspect exact before/after KB savings and export cleanly—no watermarks, no daily limits.' },
      ],
      edgeCasesTitle: '100KB optimization edge cases',
      edgeCases: [
        { title: 'Sensitive bank & KYC PDFs', body: 'Uploading identity documents to cloud compressors exposes personal data. Local processing keeps every pixel inside your device RAM.' },
        { title: 'Transparency & /SMask preservation', body: 'Logos and stamps with soft-mask transparency stay intact during in-place image re-encoding.' },
      ],
      qa: [
        { q: 'What if my PDF has a password?', a: 'An inline unlock prompt appears automatically so you can decrypt locally in RAM and compress in one step.' },
        { q: 'How close to 100KB does it get?', a: 'The binary search targets 92–100 KB so you retain maximum visual quality while staying strictly below the 100 KB cap.' },
      ],
      referenceCard: {
        title: '100KB Upload Spec Guide',
        subtitle: 'Typical portal requirements for 100KB PDFs',
        rows: [
          { label: 'University & Visa Forms', value: '50 KB – 100 KB', note: 'Mark sheets, transcripts, fee receipts' },
          { label: 'KYC & Bank Statements', value: '<= 100 KB', note: 'Ideal for mobile-captured ID documents' },
          { label: 'Vector Text Preservation', value: 'Enabled', note: 'Text remains selectable & searchable' },
          { label: 'Target Accuracy Window', value: '92 – 100 KB', note: 'Maximizes clarity under the limit' },
        ],
      },
    },
  },
  {
    slug: 'compress-pdf-to-200kb',
    parentToolId: 'pdf-compress',
    label: 'Compress PDF to 200KB',
    shortLabel: 'To 200KB',
    defaultConfig: { mode: 'target-kb', targetKB: 200, stripMetadata: true, linearize: true },
    seoKey: 'preset.compress_200kb',
    relatedPresets: ['compress-pdf-to-100kb', 'compress-pdf-to-500kb', 'compress-pdf-to-1mb', 'merge-pdf-offline'],
    seo: {
      title: 'Compress PDF to 200KB Free — No Upload | allmytools.app',
      h1: 'Compress PDF to 200KB Online — Zero Uploads',
      metaDescription:
        'Hit the exact 200KB upload limit for visa portals, resumes, and government filings 100% locally. QPDF WASM + OffscreenCanvas binary search with zero watermarks.',
      badge: 'TARGET: <= 200 KB',
      lead: 'The sweet spot for visa portals, corporate ATS resume uploads, and multi-page certificates without blurry text.',
      howToTitle: 'How to hit <= 200KB without sacrificing readability',
      howToSteps: [
        { title: 'Drop your PDF or test the sample', body: 'Use our built-in 6-page sample report (1.08 MB) to watch binary-search compression drop it cleanly below 200KB in under a second.' },
        { title: 'In-place image XObject tuning', body: 'Only oversized embedded images are re-encoded on OffscreenCanvas. Fonts, lines, tables, and vector text remain razor-sharp.' },
        { title: 'Linearize & export', body: 'Output is linearized with QPDF 12.4.4 for instant Fast Web View rendering in any browser or portal validator.' },
      ],
      edgeCasesTitle: 'Why our 200KB compressor beats cloud tools',
      edgeCases: [
        { title: 'Visa & immigration privacy', body: 'Passports, tax returns, and employment letters never touch third-party servers or retention buckets.' },
        { title: 'Honest vector-floor alerts', body: 'If a 40-page text PDF cannot drop below 200KB losslessly, we report the exact floor and let you choose lossless vs raster flattening.' },
      ],
      qa: [
        { q: 'Does it work on Safari and mobile?', a: 'Yes. Adaptive RAM guardrails protect mobile browsers and require zero SharedArrayBuffer or cross-origin isolation.' },
        { q: 'Are bookmarks preserved?', a: 'Yes—internal structure and outlines are preserved during QPDF stream optimization.' },
      ],
      referenceCard: {
        title: '200KB Visa & ATS Portal Standards',
        subtitle: 'Why 200KB is the most common document limit worldwide',
        rows: [
          { label: 'Job / ATS Resume Upload', value: '<= 200 KB', note: 'Crisp vector typography + headshot photo' },
          { label: 'Passport & Visa Portals', value: '150 KB – 200 KB', note: 'Multi-page itineraries & supporting docs' },
          { label: 'Engine Pipeline', value: 'QPDF + Binary Search', note: '5 iterations targeting 184–200 KB' },
          { label: 'Network Upload', value: '0 Bytes', note: 'Verified by strict CSP & Playwright CI' },
        ],
      },
    },
  },
  {
    slug: 'compress-pdf-to-500kb',
    parentToolId: 'pdf-compress',
    label: 'Compress PDF to 500KB',
    shortLabel: 'To 500KB',
    defaultConfig: { mode: 'target-kb', targetKB: 500, stripMetadata: true, linearize: true },
    seoKey: 'preset.compress_500kb',
    relatedPresets: ['compress-pdf-to-200kb', 'compress-pdf-to-1mb', 'compress-pdf-to-100kb', 'pdf-to-webp'],
    seo: {
      title: 'Compress PDF to 500KB Free — Local | allmytools.app',
      h1: 'Compress PDF to 500KB Online — Zero Uploads',
      metaDescription:
        'Compress decks, signed contracts, and scanned packets to under 500KB directly inside your browser. Zero uploads, high readability, QPDF Fast Web View.',
      badge: 'TARGET: <= 500 KB',
      lead: 'Ideal for signed legal packets, slide decks, and scholarship portfolios that need clean imagery under half a megabyte.',
      howToTitle: 'Compress PDFs to 500KB in 3 local steps',
      howToSteps: [
        { title: 'Open your PDF privately', body: 'Drag, click, or paste your PDF file up to 250 MB desktop (80 MB mobile).' },
        { title: 'Automatic balanced downscaling', body: 'Strips redundant metadata and thumbnails, then tunes embedded photos just enough to sit cleanly under 500KB.' },
        { title: 'Chain or download', body: 'Download directly or zero-copy chain straight to Protect PDF (AES-256) or Watermark PDF via local OPFS handoff.' },
      ],
      edgeCasesTitle: '500KB compression notes',
      edgeCases: [
        { title: 'Image-heavy slide exports', body: 'Exports from Figma, Keynote, and PowerPoint often embed uncompressed PNG backdrops. Re-encoding them to balanced JPEG cuts 70–90% instantly.' },
        { title: 'Digital signatures warning', body: 'Rewriting streams invalidates cryptographic PDF signatures; use lossless checks when signing matters.' },
      ],
      qa: [
        { q: 'Does 500KB preserve charts and diagrams?', a: 'Yes. Vector charts and SVGs embedded in PDFs remain mathematically sharp at any zoom level.' },
        { q: 'Can I compress offline?', a: 'Yes! Once loaded, the QPDF WASM engine caches in OPFS and works in Airplane Mode.' },
      ],
      referenceCard: {
        title: '500KB Document Benchmark',
        subtitle: 'Best fit for rich multi-page PDFs',
        rows: [
          { label: 'Signed Contracts', value: '5–15 pages', note: 'Clean scans + crisp text' },
          { label: 'Pitch & Deck Attachments', value: '<= 500 KB', note: 'Retains high visual contrast' },
          { label: 'Compression Target', value: '460 – 500 KB', note: 'Prevents over-compression artifacts' },
          { label: 'Privacy Scrubbing', value: 'Info + XMP XML', note: 'Removes author & software traces' },
        ],
      },
    },
  },
  {
    slug: 'compress-pdf-to-1mb',
    parentToolId: 'pdf-compress',
    label: 'Compress PDF to 1MB',
    shortLabel: 'To 1MB',
    defaultConfig: { mode: 'target-kb', targetKB: 1024, stripMetadata: true, linearize: true },
    seoKey: 'preset.compress_1mb',
    relatedPresets: ['compress-pdf-to-500kb', 'compress-pdf-to-200kb', 'merge-pdf-offline', 'jpg-to-pdf-a4'],
    seo: {
      title: 'Compress PDF to 1MB Free — Local | allmytools.app',
      h1: 'Compress PDF to 1MB Online — Zero Uploads',
      metaDescription:
        'Shrink large PDF reports, portfolios, and tax packages to under 1MB in your browser with zero uploads. Preserves crisp graphics and searchable text.',
      badge: 'TARGET: <= 1 MB',
      lead: 'Built for email gateways, insurance portals, and investor data rooms enforcing a 1MB PDF attachment cap.',
      howToTitle: 'Shrink reports and portfolios to under 1MB',
      howToSteps: [
        { title: 'Select your large PDF', body: 'Supports files up to 250 MB directly in local worker memory.' },
        { title: 'Smart XObject + QPDF optimization', body: 'Re-encodes only high-weight raster objects while preserving layout, hyperlinks, and crisp vector text.' },
        { title: 'Inspect exact savings', body: 'Download a linearized PDF ready for instant browser viewing and email delivery.' },
      ],
      edgeCasesTitle: 'High-fidelity 1MB optimization tips',
      edgeCases: [
        { title: 'Print-ready CMYK PDFs', body: 'CMYK and ICCBased images are safely decoded through pdfjs-dist so colors stay true instead of inverting.' },
        { title: 'Already under 1MB?', body: 'We still run lossless QPDF object-stream optimization and metadata scrubbing without needlessly degrading image quality.' },
      ],
      qa: [
        { q: 'Is there a file size limit?', a: 'Up to 250 MB on desktop and 80 MB on mobile with zero server upload timeouts.' },
        { q: 'Does this add a watermark?', a: 'Never. No watermarks, no accounts, and no throttling.' },
      ],
      referenceCard: {
        title: '1MB Email & Portal Guide',
        subtitle: 'Optimal target for print-grade digital packets',
        rows: [
          { label: 'Target Ceiling', value: '1,024 KB (1 MB)', note: 'Binary search lands at 942–1,024 KB' },
          { label: 'Ideal Use Case', value: 'Reports & Portfolios', note: '10–30 pages with photography' },
          { label: 'Color Fidelity', value: 'RGB / Gray / CMYK', note: 'Safe ICC & SMask handling' },
          { label: 'Linearization', value: 'Enabled', note: 'Streams page 1 immediately' },
        ],
      },
    },
  },

  // --- Background Remover (5) ---
  {
    slug: 'remove-background-hd-free',
    parentToolId: 'bg-remover',
    label: 'Remove Background HD Free',
    shortLabel: 'HD Free',
    defaultConfig: { model: 'auto', decontamination: true, format: 'png', cropPreset: 'original' },
    seoKey: 'preset.bg_hd',
    relatedPresets: ['remove-background-white', 'remove-background-amazon', 'remove-background-passport', 'remove-background-linkedin'],
    seo: {
      title: 'Remove Background HD Free — No Cap | allmytools.app',
      h1: 'Free Full-Resolution HD Background Remover — Zero Uploads',
      metaDescription:
        'Remove image backgrounds at full native HD resolution with no 500px paywall, no credits, and zero uploads. WebGPU BiRefNet Lite HD + ORMBG q8 + multi-level hair decontamination.',
      badge: 'FULL NATIVE HD · NO PAYWALL',
      lead: 'Zero 500px preview caps. Export crisp full-resolution transparent PNGs with multi-level hair decontamination powered by local BiRefNet WebGPU AI.',
      howToTitle: 'Remove backgrounds in full HD locally',
      howToSteps: [
        { title: 'Drop up to 20 images', body: 'Supports JPG, PNG, WebP, AVIF, and BMP. Images stay 100% on your device.' },
        { title: 'BiRefNet WebGPU AI + Hair Matting', body: 'Runs MIT BiRefNet Lite HD on hardware WebGPU (or Apache-2.0 ORMBG q8 on WASM SIMD), upsampling to native resolution with guided edge snap and multi-level color decontamination.' },
        { title: 'Brush refine & export HD', body: 'Touch up strands with non-destructive Erase/Restore/Magic Edge brushes and export full-resolution PNG, WebP, clipboard copy, or a batch ZIP.' },
      ],
      edgeCasesTitle: 'Outperforming credit-based HD tools',
      edgeCases: [
        { title: 'No resolution downscaling', body: 'Unlike remove.bg free previews capped at ~0.25 MP, allmytools.app preserves your full camera resolution (up to Safari 16 MP safe mode on iOS).' },
        { title: 'Automatic WebGPU -> WASM fallback', body: 'If a GPU driver resets or hardware WebGPU is unavailable, inference routes seamlessly to ORMBG WASM SIMD q8.' },
      ],
      qa: [
        { q: 'Are there credits or watermarks?', a: 'Zero credits, zero sign-ups, zero watermarks—process unlimited images directly on your own GPU.' },
        { q: 'Can I choose between BiRefNet HD and ORMBG Fast?', a: 'Yes, switch models anytime inside the collapsible AI Engine accordion and re-segment in one click.' },
      ],
      referenceCard: {
        title: 'HD Export Comparison',
        subtitle: 'Why local-first beats credit-gated cloud removers',
        rows: [
          { label: 'Free Output Resolution', value: 'Full Native HD', note: 'No 500px preview paywall' },
          { label: 'AI Model Engine', value: 'BiRefNet HD + ORMBG', note: 'WebGPU (~2s) + WASM fallback' },
          { label: 'Hair Halo Cleanup', value: 'Multi-Level Unmixing', note: 'Removes local background color spill' },
          { label: 'Model Cache', value: 'OPFS + SHA-256', note: 'Downloads once, runs offline' },
        ],
      },
    },
  },
  {
    slug: 'remove-background-white',
    parentToolId: 'bg-remover',
    label: 'White Background Maker',
    shortLabel: 'White BG',
    defaultConfig: { background: '#ffffff', decontamination: true, format: 'jpg', cropPreset: 'original' },
    seoKey: 'preset.bg_white',
    relatedPresets: ['remove-background-amazon', 'remove-background-hd-free', 'remove-background-passport', 'remove-background-linkedin'],
    seo: {
      title: 'Change Background to White Free | allmytools.app',
      h1: 'Make Image Background Pure White (#FFFFFF) — Zero Uploads',
      metaDescription:
        'Turn any photo background into pure #FFFFFF white instantly in your browser. Edge-decontaminated hair and product contours with zero watermarks or uploads.',
      badge: 'BG: PURE #FFFFFF',
      lead: 'Pre-locked to pure #FFFFFF studio white for marketplace listings, catalogs, ID photos, and corporate websites.',
      howToTitle: 'Create pure white backgrounds in one click',
      howToSteps: [
        { title: 'Drop your photo', body: 'Works with phone photos, DSLR shots, WebP, PNG, and AVIF.' },
        { title: 'Auto-cutout onto #FFFFFF', body: 'The studio automatically applies pure #FFFFFF fill behind the foreground cutout with color decontamination to prevent dark fringes.' },
        { title: 'Fine-tune & export', body: 'Adjust padding or switch format between crisp JPG, lossless PNG, or compact WebP.' },
      ],
      edgeCasesTitle: 'Studio white edge cases',
      edgeCases: [
        { title: 'White subjects on white backdrops', body: 'Use the non-destructive Restore brush [R] with Mask Overlay [M] to lock back any faint edge detail.' },
        { title: 'EXIF rotation safety', body: 'Smartphone portrait shots stay upright automatically via createImageBitmap from-image orientation.' },
      ],
      qa: [
        { q: 'Is the background truly pure RGB(255,255,255)?', a: 'Yes, #FFFFFF (255, 255, 255) is mathematically guaranteed for strict e-commerce scanners.' },
        { q: 'Can I batch convert product photos?', a: 'Yes—drop up to 20 images at once and export them all as a single ZIP.' },
      ],
      referenceCard: {
        title: 'Pure White Studio Standards',
        subtitle: 'Recommended specs for clean catalog imagery',
        rows: [
          { label: 'Hex / RGB Color', value: '#FFFFFF (255,255,255)', note: '100% pure marketplace white' },
          { label: 'Default Format', value: 'JPG / PNG / WebP', note: 'Full native resolution' },
          { label: 'Edge Cleanup', value: 'ON (Recommended)', note: 'Prevents gray/tinted fringes' },
          { label: 'Privacy', value: '0 Bytes Uploaded', note: 'Local WebGPU / WASM inference' },
        ],
      },
    },
  },
  {
    slug: 'remove-background-passport',
    parentToolId: 'bg-remover',
    label: 'Passport Photo Background',
    shortLabel: 'Passport',
    defaultConfig: { background: '#ffffff', cropPreset: 'passport-us', decontamination: true, format: 'jpg' },
    seoKey: 'preset.bg_passport',
    relatedPresets: ['remove-background-white', 'remove-background-linkedin', 'remove-background-hd-free', 'jpg-to-pdf-a4'],
    seo: {
      title: 'Passport Photo White Background | allmytools.app',
      h1: 'Passport Photo Background Remover (2x2 & 35x45mm) — Local',
      metaDescription:
        'Remove passport and visa photo backgrounds privately in your browser. Pre-framed for US 2x2 inch (600x600px) and EU/India/UK 35x45mm specs on pure white.',
      badge: 'PRESET: PASSPORT 2x2 / 35x45mm',
      lead: 'Keep biometric ID photos strictly off cloud servers. Auto-framed to official passport dimensions with pure #FFFFFF background.',
      howToTitle: 'Prepare a compliant passport photo locally',
      howToSteps: [
        { title: 'Add your headshot privately', body: 'Face straight toward the camera with even lighting. Your photo never leaves your device.' },
        { title: 'Choose US 2x2" or 35x45mm', body: 'Auto-crop frames your head and shoulders with adjustable headroom slider inside the inspector.' },
        { title: 'Download or print to A4 PDF', body: 'Save high-res JPG/PNG or chain directly into Image to PDF (A4) to print.' },
      ],
      edgeCasesTitle: 'Official passport photo rules',
      edgeCases: [
        { title: 'Shadows and hair wisps', body: 'Foreground decontamination eliminates colored wall spill along hair edges cleanly.' },
        { title: 'Biometric framing', body: 'Use the Headroom / Padding slider to fine-tune eye level and crown clearance before export.' },
      ],
      qa: [
        { q: 'Are passport photos stored anywhere?', a: 'Never. Biometric images are processed purely in RAM and discarded the moment you close the tab.' },
        { q: 'Can I switch between US 2x2" and EU 35x45mm?', a: 'Yes—both presets are available inside Smart Preset & Auto-Crop.' },
      ],
      referenceCard: {
        title: 'Official Passport Dimensions',
        subtitle: 'Built-in auto-crop specs at 300 DPI print equivalent',
        rows: [
          { label: 'US Passport / Visa', value: '2 × 2 in (600×600 px)', note: 'Pure white #FFFFFF, head 50–69%' },
          { label: 'EU / UK / India / Schengen', value: '35 × 45 mm (413×531 px)', note: 'Light neutral / white backdrop' },
          { label: 'Headroom Adjustment', value: 'Live Padding Slider', note: 'Non-destructive framing' },
          { label: 'Privacy Guarantee', value: 'Local Only', note: 'Zero biometric server storage' },
        ],
      },
    },
  },
  {
    slug: 'remove-background-amazon',
    parentToolId: 'bg-remover',
    label: 'Amazon Product Photo',
    shortLabel: 'Amazon 2000px',
    defaultConfig: { background: '#ffffff', cropPreset: 'amazon', decontamination: true, format: 'jpg' },
    seoKey: 'preset.bg_amazon',
    relatedPresets: ['remove-background-white', 'remove-background-hd-free', 'remove-background-linkedin', 'jpg-to-pdf'],
    seo: {
      title: 'Amazon Product Background Remover | allmytools.app',
      h1: 'Amazon Product Photo Background Remover (2000×2000 · 85% Fill)',
      metaDescription:
        'Create Amazon-compliant main product images automatically: pure #FFFFFF white background, 2000×2000px square canvas, and 85% subject fill. Zero uploads.',
      badge: 'AMAZON 2000×2000 · 85% FILL',
      lead: 'Pre-configured for Amazon Seller Central main image compliance: pure #FFFFFF, zoom-ready 2000×2000px, and 85% automatic subject framing.',
      howToTitle: 'Generate Amazon-compliant listings in seconds',
      howToSteps: [
        { title: 'Drop up to 20 product shots', body: 'Batch process an entire SKU shoot locally with zero per-image credit costs.' },
        { title: 'Auto 85% fill framing', body: 'Detects your product bounding box, centers it mathematically, and scales it to fill 85% of a 2000×2000px pure #FFFFFF square.' },
        { title: 'Download batch ZIP', body: 'Export Seller Central–ready JPGs or PNGs directly from your browser.' },
      ],
      edgeCasesTitle: 'Seller Central image guidelines',
      edgeCases: [
        { title: 'Zoom enablement', body: 'Amazon enables hover zoom at 1000px+; our 2000×2000px output exceeds the recommendation cleanly.' },
        { title: 'Transparent PNG vs JPG', body: 'JPG on #FFFFFF guarantees smallest file size and strict RGB(255,255,255) acceptance across all marketplaces.' },
      ],
      qa: [
        { q: 'Does it work for Shopify and Etsy too?', a: 'Yes—2000×2000 square on #FFFFFF is the gold standard for Shopify, Etsy, eBay, and Walmart listings.' },
        { q: 'Can I tweak the margin around my product?', a: 'Yes, use the Subject Padding slider in Smart Preset & Auto-Crop.' },
      ],
      referenceCard: {
        title: 'Amazon Main Image Specs',
        subtitle: 'Auto-applied on every export from this preset',
        rows: [
          { label: 'Canvas Resolution', value: '2000 × 2000 px', note: 'Exceeds 1000px zoom threshold' },
          { label: 'Background Color', value: 'Pure #FFFFFF', note: 'RGB (255, 255, 255)' },
          { label: 'Product Fill Ratio', value: '~85% of frame', note: 'Auto bounding-box centering' },
          { label: 'Batch Capacity', value: '20 SKUs / batch', note: 'Free unlimited ZIP exports' },
        ],
      },
    },
  },
  {
    slug: 'remove-background-linkedin',
    parentToolId: 'bg-remover',
    label: 'LinkedIn Headshot Studio',
    shortLabel: 'LinkedIn',
    defaultConfig: { background: '#e2e8f0', cropPreset: 'linkedin', decontamination: true, format: 'png' },
    seoKey: 'preset.bg_linkedin',
    relatedPresets: ['remove-background-passport', 'remove-background-white', 'remove-background-hd-free', 'remove-background-amazon'],
    seo: {
      title: 'LinkedIn Profile Background Remover | allmytools.app',
      h1: 'LinkedIn Headshot Background Remover (800×800 Studio Crop)',
      metaDescription:
        'Clean up your LinkedIn headshot locally with studio blur, neutral gray, or custom backgrounds. Framed to 800×800px square with halo-free hair edges.',
      badge: 'LINKEDIN 800×800 STUDIO',
      lead: 'Replace cluttered rooms with refined studio backdrops or tasteful portrait blur—framed cleanly to 800×800px for crisp circular avatars.',
      howToTitle: 'Upgrade your LinkedIn profile photo',
      howToSteps: [
        { title: 'Drop your portrait', body: 'Select any candid or webcam shot. Nothing leaves your computer.' },
        { title: 'Pick backdrop & blur', body: 'Swap between studio slate, pure white, Gaussian background blur, or upload a custom office backdrop.' },
        { title: 'Export 800×800 HD PNG', body: 'Auto-framed to center cleanly inside LinkedIn’s circular profile crop.' },
      ],
      edgeCasesTitle: 'Headshot polish tips',
      edgeCases: [
        { title: 'Glasses & fine hair', body: 'Enable Foreground Color Decontamination and use the zoomable Mask brush for crisp eyewear contours.' },
        { title: 'Gaussian blur option', body: 'Keep your real environment with natural optical bokeh blur for a subtle editorial look.' },
      ],
      qa: [
        { q: 'Why 800×800 px?', a: 'LinkedIn recommends at least 400×400 px; exporting 800×800 keeps Retina displays sharp while loading instantaneously.' },
        { q: 'Can I use a custom office image?', a: 'Yes—click the + Custom Image swatch in the Background Fill panel.' },
      ],
      referenceCard: {
        title: 'LinkedIn Headshot Specs',
        subtitle: 'Optimized for desktop & mobile Retina avatars',
        rows: [
          { label: 'Export Dimensions', value: '800 × 800 px', note: '2× sharp for circular crop' },
          { label: 'Recommended Fill', value: 'Studio Gray / Blur', note: 'Or pure #FFFFFF / custom photo' },
          { label: 'Edge Decontamination', value: 'Enabled', note: 'Natural hair & shoulder blending' },
          { label: 'Uploads Required', value: 'Zero', note: 'Private on-device WebGPU AI' },
        ],
      },
    },
  },

  // --- PDF Conversion (4) ---
  {
    slug: 'pdf-to-png',
    parentToolId: 'pdf-to-jpg',
    label: 'PDF to PNG',
    shortLabel: 'PDF to PNG',
    defaultConfig: { format: 'png', dpi: 300, quality: 0.95 },
    seoKey: 'preset.pdf_to_png',
    relatedPresets: ['pdf-to-webp', 'png-to-pdf', 'jpg-to-pdf-a4', 'compress-pdf-to-200kb'],
    seo: {
      title: 'PDF to PNG Converter Free 300 DPI | allmytools.app',
      h1: 'Convert PDF to Lossless PNG (300 DPI) — Zero Uploads',
      metaDescription:
        'Render PDF pages to lossless, crisp 300 DPI PNG images directly in your browser using pdfjs-dist Web Worker. Single page or full ZIP download, zero uploads.',
      badge: 'FORMAT: PNG · 300 DPI',
      lead: 'Lossless PNG rendering preserves razor-sharp vector text, diagrams, UI mocks, and transparent assets at exact print DPI.',
      howToTitle: 'Convert PDF pages to lossless PNG',
      howToSteps: [
        { title: 'Drop your PDF', body: 'Pages render locally inside a dedicated pdfjs-dist worker thread.' },
        { title: '300 DPI lossless preset', body: 'Pre-configured for print-sharp PNG output—toggle 72 or 150 DPI anytime for lighter web assets.' },
        { title: 'Export single or ZIP', body: 'Download individual PNG pages or bundle all pages into one ZIP locally via fflate.' },
      ],
      edgeCasesTitle: 'PNG vs JPG for PDF exports',
      edgeCases: [
        { title: 'Text & technical drawings', body: 'Lossless PNG eliminates JPEG mosquito noise around fine fonts, CAD lines, and charts.' },
        { title: 'Memory guardrails', body: 'Very large 300 DPI pages render sequentially to keep browser RAM flat and responsive.' },
      ],
      qa: [
        { q: 'Can I send exported PNGs to BG Remover?', a: 'Yes! Use the zero-copy "Continue with Remove Background" button after conversion.' },
        { q: 'Are all pages exported at 300 DPI?', a: 'Yes, scale factor is calculated accurately against standard 72 pt PDF user units (300 / 72 = 4.167x).' },
      ],
      referenceCard: {
        title: 'PDF-to-PNG DPI Guide',
        subtitle: 'Pixel output for standard A4 / US Letter pages',
        rows: [
          { label: '72 DPI (Screen Draft)', value: '595 × 842 px', note: 'Smallest file, instant previews' },
          { label: '150 DPI (Web / Deck)', value: '1240 × 1754 px', note: 'Crisp on HD monitors & slides' },
          { label: '300 DPI (Print / Default)', value: '2480 × 3508 px', note: 'Sharp lossless typography' },
          { label: 'Color Fidelity', value: 'Lossless RGBA PNG', note: 'Zero compression artifacts' },
        ],
      },
    },
  },
  {
    slug: 'pdf-to-webp',
    parentToolId: 'pdf-to-jpg',
    label: 'PDF to WebP',
    shortLabel: 'PDF to WebP',
    defaultConfig: { format: 'webp', dpi: 150, quality: 0.88 },
    seoKey: 'preset.pdf_to_webp',
    relatedPresets: ['pdf-to-png', 'compress-pdf-to-500kb', 'png-to-pdf', 'jpg-to-pdf-a4'],
    seo: {
      title: 'PDF to WebP Converter Free Local | allmytools.app',
      h1: 'Convert PDF to Modern WebP Images — Zero Uploads',
      metaDescription:
        'Convert PDF brochures, decks, and docs into compact WebP images for fast web publishing. Local pdfjs-dist worker + ZIP export, zero server uploads.',
      badge: 'FORMAT: WEBP · 150 DPI',
      lead: 'Publish PDF pages directly to your website or CMS as modern WebP assets—typically 35–60% smaller than JPG/PNG at matching clarity.',
      howToTitle: 'Convert PDF to web-ready WebP',
      howToSteps: [
        { title: 'Select your PDF', body: 'All vector rasterization runs locally inside your browser.' },
        { title: '150 DPI · 88% WebP', body: 'Balances razor-sharp screen legibility with tiny Core Web Vitals–friendly payloads.' },
        { title: 'Download ZIP or chain', body: 'Save individual images or download the complete gallery ZIP via fflate.' },
      ],
      edgeCasesTitle: 'WebP publishing benefits',
      edgeCases: [
        { title: 'Core Web Vitals ready', body: 'Embedding WebP page previews slashes LCP payload versus heavy PNG embeds.' },
        { title: 'Selective extraction', body: 'Pick only the pages you need instead of converting an entire 80-page report.' },
      ],
      qa: [
        { q: 'Does Safari support WebP?', a: 'Yes, all modern versions of Safari, Chrome, Edge, and Firefox natively render WebP.' },
        { q: 'Is quality adjustable?', a: 'Yes—drag the quality slider inside the inspector from 50% to 100%.' },
      ],
      referenceCard: {
        title: 'WebP vs PNG / JPG',
        subtitle: 'Average payload for a 150 DPI illustrated PDF page',
        rows: [
          { label: 'WebP (Quality 88%)', value: '~140 KB / page', note: 'Smallest web-native delivery' },
          { label: 'JPG (Quality 88%)', value: '~225 KB / page', note: 'Universal legacy compatibility' },
          { label: 'PNG (Lossless)', value: '~680 KB / page', note: 'Best for archival diagrams' },
          { label: 'Browser Support', value: '97%+ Global', note: 'Zero server conversion needed' },
        ],
      },
    },
  },
  {
    slug: 'png-to-pdf',
    parentToolId: 'jpg-to-pdf',
    label: 'PNG to PDF',
    shortLabel: 'PNG to PDF',
    defaultConfig: { pageSize: 'fit', orientation: 'auto', marginPt: 0 },
    seoKey: 'preset.png_to_pdf',
    relatedPresets: ['jpg-to-pdf-a4', 'pdf-to-png', 'merge-pdf-offline', 'compress-pdf-to-500kb'],
    seo: {
      title: 'PNG to PDF Converter Free Local | allmytools.app',
      h1: 'Convert PNG Screenshots & Graphics to PDF — Zero Uploads',
      metaDescription:
        'Combine up to 50 PNG images into one crisp, margin-free PDF directly inside your browser. Lossless embedding, drag-and-drop reorder, zero uploads.',
      badge: 'PNG -> LOSSLESS PDF',
      lead: 'Combine UI screenshots, receipts, transparent diagrams, and design proofs into one clean PDF with zero re-compression loss.',
      howToTitle: 'Combine PNG images into a PDF',
      howToSteps: [
        { title: 'Drop up to 50 PNGs', body: 'Drag, click, or paste clipboard screenshots directly into the grid.' },
        { title: 'Fit-to-image default', body: 'Matches each PDF page exactly to the PNG dimensions with 0pt margin—switch to A4 or US Letter anytime.' },
        { title: 'Reorder & download', body: 'Drag cards to rearrange, rotate 90°, and export a clean single PDF locally.' },
      ],
      edgeCasesTitle: 'PNG transparency handling',
      edgeCases: [
        { title: 'Transparent cutouts', body: 'PNG alpha channels embed cleanly via @cantoo/pdf-lib without black background artifacts.' },
        { title: 'Mixed formats allowed', body: 'Drop WebP, AVIF, and JPG alongside PNGs—the worker transcodes unsupported formats automatically.' },
      ],
      qa: [
        { q: 'Does PNG to PDF lower image quality?', a: 'Never. PNGs are embedded losslessly at full pixel dimensions.' },
        { q: 'Can I compress the resulting PDF afterward?', a: 'Yes, click "Continue with Compress PDF" right after export for zero-copy OPFS chaining.' },
      ],
      referenceCard: {
        title: 'PNG-to-PDF Default Spec',
        subtitle: 'Tuned for pixel-exact screenshots and graphics',
        rows: [
          { label: 'Page Sizing', value: 'Fit to Image', note: 'Zero awkward white borders' },
          { label: 'Margins', value: '0 pt (configurable)', note: 'Toggle 24pt / 48pt margins' },
          { label: 'Max Batch Size', value: '50 images', note: 'Drag-and-drop reordering' },
          { label: 'Alpha Transparency', value: 'Preserved', note: 'No dark background box bugs' },
        ],
      },
    },
  },
  {
    slug: 'jpg-to-pdf-a4',
    parentToolId: 'jpg-to-pdf',
    label: 'JPG to PDF (A4 Print)',
    shortLabel: 'JPG to A4',
    defaultConfig: { pageSize: 'a4', orientation: 'auto', marginPt: 24 },
    seoKey: 'preset.jpg_to_pdf_a4',
    relatedPresets: ['png-to-pdf', 'compress-pdf-to-200kb', 'merge-pdf-offline', 'add-page-numbers'],
    seo: {
      title: 'JPG to PDF A4 Converter Free | allmytools.app',
      h1: 'Convert JPG Photos to Print-Ready A4 PDF — Zero Uploads',
      metaDescription:
        'Pack JPG, PNG, WebP, or AVIF photos onto clean A4 pages (210 × 297 mm) with auto-EXIF rotation and configurable margins. 100% browser-based, zero uploads.',
      badge: 'PAGE SIZE: A4 (210×297mm)',
      lead: 'Pre-configured for international ISO A4 print sheets with automatic portrait/landscape orientation detection and balanced margins.',
      howToTitle: 'Create an A4 PDF from photos',
      howToSteps: [
        { title: 'Add phone or camera photos', body: 'Supports up to 50 JPG, PNG, WebP, and AVIF images with auto-EXIF upright rotation.' },
        { title: 'A4 Auto-Orient', body: 'Portrait shots stay vertical A4; landscape shots rotate automatically to landscape A4 so nothing shrinks awkwardly.' },
        { title: 'Export & optionally compress', body: 'Download print-ready A4 PDF or chain straight into Compress PDF to 200KB for portal submissions.' },
      ],
      edgeCasesTitle: 'Print margin & EXIF notes',
      edgeCases: [
        { title: 'Sideways iPhone photos', body: 'createImageBitmap reads EXIF orientation tags automatically so scans always sit upright.' },
        { title: 'Printer-safe margins', body: 'Default 24pt (~8.5 mm) margin ensures home and office printers never clip edges.' },
      ],
      qa: [
        { q: 'What are exact A4 dimensions?', a: '210 × 297 mm (595.28 × 841.89 PDF points) per ISO 216.' },
        { q: 'Can I switch to US Letter?', a: 'Yes, select US Letter (8.5 × 11 in) inside Page Setup.' },
      ],
      referenceCard: {
        title: 'ISO A4 Print Specification',
        subtitle: 'Exact geometry used in every generated PDF',
        rows: [
          { label: 'ISO A4 Dimensions', value: '210 × 297 mm', note: '595.28 × 841.89 pt' },
          { label: 'Default Margin', value: '24 pt (~8.5 mm)', note: 'Printer-safe border' },
          { label: 'Orientation', value: 'Auto-Detect', note: 'Per-page portrait/landscape' },
          { label: 'EXIF Correction', value: 'Automatic', note: 'Fixes rotated mobile scans' },
        ],
      },
    },
  },

  // --- PDF Utility (4) ---
  {
    slug: 'rotate-pdf',
    parentToolId: 'pdf-organize',
    label: 'Rotate PDF Pages',
    shortLabel: 'Rotate PDF',
    defaultConfig: { initialMode: 'rotate' },
    seoKey: 'preset.rotate_pdf',
    relatedPresets: ['delete-pdf-pages', 'merge-pdf-offline', 'add-page-numbers', 'compress-pdf-to-200kb'],
    seo: {
      title: 'Rotate PDF Pages Permanently Free | allmytools.app',
      h1: 'Rotate PDF Pages Permanently (90° / 180° / 270°) — Local',
      metaDescription:
        'Fix upside-down or sideways scanned PDFs permanently directly in your browser. Rotate single pages, selected ranges, or the entire PDF with zero uploads.',
      badge: 'MODE: ROTATE PAGES',
      lead: 'Permanently save corrected page orientation so PDFs open upright in Adobe Acrobat, Preview, Chrome, and email viewers.',
      howToTitle: 'Fix sideways PDF pages permanently',
      howToSteps: [
        { title: 'Drop your PDF', body: 'Visual thumbnails render locally via virtualized pdfjs-dist so even 500-page PDFs stay fast.' },
        { title: 'Rotate single or all pages', body: 'Click any page’s rotate control or Shift+Click multiple pages to rotate 90°/180°/270° together.' },
        { title: 'Save clean PDF', body: 'Orientation metadata updates losslessly with zero image re-compression or quality loss.' },
      ],
      edgeCasesTitle: 'Lossless rotation details',
      edgeCases: [
        { title: 'Zero re-encoding', body: 'Updating the PDF page /Rotate dictionary takes milliseconds and preserves 100% of vector sharpness and fonts.' },
        { title: 'Undo stack included', body: 'Press Cmd/Ctrl+Z to step back through any accidental rotation.' },
      ],
      qa: [
        { q: 'Will the rotation stay saved after download?', a: 'Yes, the PDF page rotation entry is written permanently into the file.' },
        { q: 'Does it keep bookmarks?', a: 'Yes—existing /Outlines bookmark destinations remain intact.' },
      ],
      referenceCard: {
        title: 'PDF Rotation Capabilities',
        subtitle: 'Instant lossless structural updates',
        rows: [
          { label: 'Angles Supported', value: '90° · 180° · 270°', note: 'CW & CCW per page or bulk' },
          { label: 'Quality Impact', value: '0% Lossless', note: 'No raster re-encoding' },
          { label: 'Multi-Select', value: 'Shift+Click / Even / Odd', note: 'Fast duplex scan fixes' },
          { label: 'Privacy', value: '100% Local Worker', note: 'Zero uploads' },
        ],
      },
    },
  },
  {
    slug: 'delete-pdf-pages',
    parentToolId: 'pdf-organize',
    label: 'Delete PDF Pages',
    shortLabel: 'Delete Pages',
    defaultConfig: { initialMode: 'delete' },
    seoKey: 'preset.delete_pdf_pages',
    relatedPresets: ['rotate-pdf', 'merge-pdf-offline', 'compress-pdf-to-200kb', 'add-page-numbers'],
    seo: {
      title: 'Delete PDF Pages Free Online | allmytools.app',
      h1: 'Delete Unwanted PDF Pages Visually — Zero Uploads',
      metaDescription:
        'Remove blank, duplicate, or confidential pages from any PDF visually inside your browser. Shift+Click bulk selection, instant undo, zero cloud uploads.',
      badge: 'MODE: DELETE PAGES',
      lead: 'Strip blank scan backs, draft appendices, or sensitive sheets cleanly before sharing—without uploading confidential contracts.',
      howToTitle: 'Remove pages from a PDF locally',
      howToSteps: [
        { title: 'Open your PDF visually', body: 'Inspect every page thumbnail locally in a virtualized grid.' },
        { title: 'Click trash or bulk select', body: 'Select unwanted pages with Shift+Click or select Even/Odd presets and delete in one action.' },
        { title: 'Save sanitized PDF', body: 'Download a fresh PDF with deleted pages excluded and bookmarks automatically remapped.' },
      ],
      edgeCasesTitle: 'Clean deletion hygiene',
      edgeCases: [
        { title: 'True object exclusion', body: 'Deleted pages are omitted entirely from the newly constructed PDF document—never merely hidden.' },
        { title: 'Undo protection', body: 'Restore accidentally deleted pages instantly using the built-in Undo stack before exporting.' },
      ],
      qa: [
        { q: 'Can recipients recover deleted pages?', a: 'No. Exported PDFs rebuild only the kept pages so removed content is absent from the file.' },
        { q: 'Does it work on large 200-page PDFs?', a: 'Yes, IntersectionObserver virtualization keeps thumbnail RAM around ~30 MB even at 500 pages.' },
      ],
      referenceCard: {
        title: 'Visual Page Removal Spec',
        subtitle: 'Built for privacy-sensitive document redaction prep',
        rows: [
          { label: 'Selection Modes', value: 'Single · Shift+Click · Even/Odd', note: 'Fast blank-page cleanup' },
          { label: 'Bookmark Handling', value: 'Auto-Remapped', note: 'Updates /Outlines cleanly' },
          { label: 'Undo History', value: 'Multi-step Undo/Redo', note: 'Cmd/Ctrl+Z supported' },
          { label: 'Max Preview Batch', value: '500 pages', note: 'Virtualized ObjectURL pool' },
        ],
      },
    },
  },
  {
    slug: 'add-page-numbers',
    parentToolId: 'pdf-watermark',
    label: 'Add Page Numbers to PDF',
    shortLabel: 'Page Numbers',
    defaultConfig: { mode: 'numbers', pageNumbersEnabled: true, watermarkEnabled: false, skipCover: true, position: 'bottom-center', format: 'Page {n} of {total}' },
    seoKey: 'preset.add_page_numbers',
    relatedPresets: ['rotate-pdf', 'delete-pdf-pages', 'merge-pdf-offline', 'compress-pdf-to-500kb'],
    seo: {
      title: 'Add Page Numbers to PDF Free | allmytools.app',
      h1: 'Add Page Numbers ("Page X of Y") to PDF — Zero Uploads',
      metaDescription:
        'Insert customizable page numbers onto PDFs locally with live preview, skip-cover toggle, 6 position anchors, and Unicode fontkit support. Zero uploads.',
      badge: 'PRESET: PAGE X OF Y',
      lead: 'Number legal bundles, theses, and board decks with live visual placement preview, skip-cover support, and clean typography.',
      howToTitle: 'Number your PDF in 3 clicks',
      howToSteps: [
        { title: 'Drop your document', body: 'Page 1 renders instantly as a live placement preview inside the studio.' },
        { title: 'Customize format & anchor', body: 'Pick "Page X of Y", "X / Y", or bare numbers across 6 header/footer positions with optional Skip Cover Page.' },
        { title: 'Apply & download', body: 'Stamps crisp vector numerals across all pages locally with zero uploads or watermarks.' },
      ],
      edgeCasesTitle: 'Numbering polish options',
      edgeCases: [
        { title: 'Skip cover page cleanly', body: 'Keep title pages clean and start numbering on page 2 as Page 1 (or Page 2).' },
        { title: 'Unicode labels supported', body: 'Need Hindi, Japanese, or accented labels? @pdf-lib/fontkit + canvas fallback renders every script cleanly.' },
      ],
      qa: [
        { q: 'Can I combine page numbers with a watermark?', a: 'Yes—toggle Watermark ON in the same studio to stamp both in one pass.' },
        { q: 'Does it shift or break existing text?', a: 'No, numbers are stamped into the margin header or footer layer above page backgrounds.' },
      ],
      referenceCard: {
        title: 'Page Numbering Options',
        subtitle: 'Tailored for court filings, theses & executive packs',
        rows: [
          { label: 'Format Templates', value: 'Page X of Y · X/Y · X', note: 'Custom prefix/suffix text' },
          { label: 'Placement Grid', value: '6 Anchors', note: 'Top/Bottom × Left/Center/Right' },
          { label: 'Cover Page Rule', value: 'Skip Page 1 Toggle', note: 'Configurable starting number' },
          { label: 'Script Support', value: 'Full Unicode', note: 'fontkit + high-DPI fallback' },
        ],
      },
    },
  },
  {
    slug: 'merge-pdf-offline',
    parentToolId: 'pdf-merge',
    label: 'Merge PDF Offline',
    shortLabel: 'Merge Offline',
    defaultConfig: { keepBookmarks: true, stripMetadata: false, offlineModeHint: true },
    seoKey: 'preset.merge_offline',
    relatedPresets: ['compress-pdf-to-200kb', 'rotate-pdf', 'delete-pdf-pages', 'add-page-numbers'],
    seo: {
      title: 'Merge PDF Offline Free — No Upload | allmytools.app',
      h1: 'Merge PDF Files Offline in Your Browser — Zero Uploads',
      metaDescription:
        'Combine up to 50 PDFs and images offline in Airplane Mode with visual page reordering, blank page insertion, and /Outlines bookmark remapping.',
      badge: '100% OFFLINE · PWA READY',
      lead: 'Combine contracts, bank statements, and tax receipts even with Wi-Fi turned off. Full PWA caching keeps merging instant anywhere.',
      howToTitle: 'Merge PDFs offline in seconds',
      howToSteps: [
        { title: 'Load once, use offline forever', body: 'Our Service Worker caches the static shell and local PDF engine—verify anytime with the Privacy Audit Drawer offline test.' },
        { title: 'Reorder pages across files', body: 'Drag individual page thumbnails across PDFs, insert blank dividers, drop JPG/PNG images straight into the grid, and keep bookmarks intact.' },
        { title: 'Export with optional pipeline', body: 'Optionally strip XMP metadata, compress via QPDF, or apply AES-256 encryption before download.' },
      ],
      edgeCasesTitle: 'Offline enterprise resilience',
      edgeCases: [
        { title: 'Bookmark tree remapping', body: 'Unlike basic pdf-lib wrappers that drop bookmarks on copyPages(), our engine extracts and remaps /Outlines destinations accurately.' },
        { title: 'Malformed XRef repair', body: 'Corrupt or buggy bank exports are automatically normalized through QPDF WASM before parsing.' },
      ],
      qa: [
        { q: 'Does Merge PDF really work in Airplane Mode?', a: 'Yes—open the Privacy Audit Drawer to inspect live Service Worker status and run the offline verifier.' },
        { q: 'How many files can I merge?', a: 'Up to 50 files per batch (250 MB desktop / 80 MB mobile budget via OPFS scratchpad).' },
      ],
      referenceCard: {
        title: 'Offline Merge Architecture',
        subtitle: 'Engineered for legal, finance & defense privacy',
        rows: [
          { label: 'Offline Engine', value: '@cantoo/pdf-lib + QPDF', note: 'Cached by PWA Service Worker' },
          { label: 'Batch Capacity', value: '50 PDFs / Images', note: 'Page-level cross-file drag/drop' },
          { label: 'Bookmarks (/Outlines)', value: 'Auto-Remapped', note: 'Preserves chapter navigation' },
          { label: 'Network Verification', value: '0 Bytes Uploaded', note: 'Works disconnected from internet' },
        ],
      },
    },
  },
];
