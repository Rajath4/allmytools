export interface ComparisonRow {
  criterion: string;
  allmytools: string;
  incumbent: string;
  whyItMatters: string;
}

export interface AlternativePageDef {
  slug: string;
  incumbentName: string;
  category: 'image' | 'pdf';
  ogImage: string;
  title: string;
  h1: string;
  metaDescription: string;
  summary: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  rows: ComparisonRow[];
  whenToSwitch: Array<{ title: string; body: string }>;
  whenIncumbentFits: string;
  recommendedTools: Array<{ label: string; href: string; note: string }>;
  qa: Array<{ q: string; a: string }>;
}

export interface TechnicalGuideDef {
  slug: string;
  category: 'pdf' | 'image' | 'security';
  ogImage: string;
  datePublished: string;
  dateModified: string;
  readTime: string;
  title: string;
  h1: string;
  metaDescription: string;
  summary: string;
  about: string[];
  primaryCta: { label: string; href: string };
  specTable: {
    title: string;
    subtitle: string;
    headers: [string, string, string];
    rows: Array<[string, string, string]>;
  };
  sections: Array<{
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }>;
  relatedTools: Array<{ label: string; href: string; note: string }>;
  qa: Array<{ q: string; a: string }>;
}

export const ALTERNATIVE_PAGES: AlternativePageDef[] = [
  {
    slug: 'remove-bg-alternative',
    incumbentName: 'remove.bg',
    category: 'image',
    ogImage: '/og-remove-bg.jpg',
    title: 'Free remove.bg Alternative — Full HD | allmytools.app',
    h1: 'Free remove.bg Alternative — Native 4K HD, Zero Uploads',
    metaDescription:
      'Compare allmytools.app vs remove.bg: full native 4K+ resolution cutouts, 50-image batch ZIP, zero credits, zero watermarks, and 0 bytes uploaded.',
    summary:
      'remove.bg requires paid credits for full-resolution downloads (capping free exports at 500px preview dimensions) and uploads every image to remote servers. allmytools.app runs WebGPU BiRefNet HD and ORMBG WASM locally in your browser with full native 4K+ output, 50-image batch ZIP, and 0 bytes uploaded.',
    primaryCta: { label: 'Open AI Background Remover', href: '/remove-background' },
    secondaryCta: { label: 'Verify Zero-Upload Architecture', href: '/privacy-architecture' },
    rows: [
      { criterion: 'Free Output Resolution', allmytools: 'Full Native (4K+)', incumbent: 'Preview (~0.25 MP)', whyItMatters: 'Avoid blurry upscaling on Amazon, Shopify, print, and LinkedIn photos.' },
      { criterion: 'File Upload & Privacy', allmytools: '0 Bytes Uploaded (Local RAM)', incumbent: 'Uploaded to cloud servers', whyItMatters: 'Safe for unreleased product catalogs, client portraits, and passport IDs.' },
      { criterion: 'Credit / Subscription Cost', allmytools: '$0 Forever (No Login)', incumbent: 'Credit packs / monthly plan', whyItMatters: 'Process unlimited cutouts without per-image billing or account walls.' },
      { criterion: 'Bulk Batch Processing', allmytools: 'Up to 50 images / .ZIP', incumbent: 'Paid desktop app / API credits', whyItMatters: 'Apply consistent #FFFFFF, 2000×2000px framing, and shadows across an entire catalog.' },
      { criterion: 'Edge & Hair Refinement', allmytools: 'Multi-level decontamination + Brush', incumbent: 'Basic web erase/restore', whyItMatters: 'Eliminates colored edge halos around curly hair, fur, and bicycle spokes.' },
      { criterion: 'Offline PWA Execution', allmytools: 'Works in Airplane Mode', incumbent: 'Requires internet connection', whyItMatters: 'Models verify via SHA-256 and cache in OPFS for instant offline reuse.' },
    ],
    whenToSwitch: [
      { title: 'E-commerce catalogs & studio portraits', body: 'Export 2000×2000px Amazon, Shopify, and eBay main images at full sharpness without burning paid credits on every SKU.' },
      { title: 'Sensitive IDs & unreleased prototypes', body: 'Passport photos, NDA hardware prototypes, and client headshots never touch an external server or third-party bucket.' },
      { title: 'Fine hair, glass & sticker graphics', body: 'Use local Erase, Restore, and Edge-Aware Magic brushes plus optical bokeh blur, contact shadows, and die-cut white outlines in one workspace.' },
    ],
    whenIncumbentFits:
      'If your workflow requires a server-side REST API integrated into automated headless backend pipelines (where no browser GPU/CPU is present), a hosted cloud API like remove.bg can fit automated server jobs.',
    recommendedTools: [
      { label: 'AI Background Remover', href: '/remove-background', note: 'Full native resolution + hair matting' },
      { label: 'Amazon 2000px Studio', href: '/remove-background-amazon', note: 'Pure #FFFFFF · 85% fill framing' },
      { label: 'Passport Photo Maker', href: '/remove-background-passport', note: 'US 2×2" & Schengen 35×45mm' },
      { label: 'Shopify WebP Studio', href: '/remove-background-shopify', note: '2000px WebP + contact shadow' },
    ],
    qa: [
      { q: 'How can allmytools.app offer full 4K cutouts for free when remove.bg charges credits?', a: 'Cloud cutout sites pay per-second GPU server bills for every upload. allmytools.app executes MIT BiRefNet Lite and Apache-2.0 ORMBG directly on your own WebGPU or WASM CPU, making compute cost zero.' },
      { q: 'Does allmytools.app add watermarks or C2PA AI tags to exported images?', a: 'Never. Every PNG, WebP, and JPG exports cleanly from browser Canvas buffers with zero watermarks and zero vendor metadata.' },
    ],
  },
  {
    slug: 'ilovepdf-alternative',
    incumbentName: 'iLovePDF',
    category: 'pdf',
    ogImage: '/og-pdf-tools.jpg',
    title: 'Free iLovePDF Alternative — Zero Upload | allmytools.app',
    h1: 'Free iLovePDF Alternative — 19 Local PDF Tools, Zero Uploads',
    metaDescription:
      'Compare allmytools.app vs iLovePDF: 19 local PDF studios with Target-KB compression, permanent redaction, offline OCR, and 0 bytes uploaded.',
    summary:
      'iLovePDF uploads every PDF to cloud processing servers and gates features like PDF/A, OCR, redaction, batch sizes, and desktop offline execution behind paid tiers. allmytools.app runs 19 full PDF studios—including QPDF AES-256, exact Target-KB compression, permanent redaction, OCR, and forms—100% inside your browser with 0 bytes uploaded.',
    primaryCta: { label: 'Open Complete PDF Suite', href: '/pdf-tools' },
    secondaryCta: { label: 'Inspect Live Privacy Audit', href: '/privacy-architecture' },
    rows: [
      { criterion: 'Document Upload & Privacy', allmytools: '0 Bytes Uploaded (Local RAM)', incumbent: 'Uploaded to cloud servers', whyItMatters: 'Keep legal contracts, tax filings, bank statements, and medical PDFs off third-party servers.' },
      { criterion: 'Exact Target-KB Compression', allmytools: '50KB, 100KB, 200KB, 300KB, 500KB, 1MB, 2MB', incumbent: '3 coarse presets (Extreme / Rec / Less)', whyItMatters: 'Binary-search optimization hits strict visa, UPSC, and ATS byte caps cleanly without guessing.' },
      { criterion: 'OCR, Redact, Compare & Sign', allmytools: '100% Free & Unlocked', incumbent: 'Gated / limited on free tier', whyItMatters: 'No upgrade modals blocking redaction, bilingual OCR, or visual diff inspection.' },
      { criterion: 'Batch & File Size Limits', allmytools: 'Up to 250 MB / 50 files local', incumbent: 'Free file count & size caps', whyItMatters: 'Zero upload wait—100 MB binders open in milliseconds locally.' },
      { criterion: 'Ads, Pop-ups & Account Walls', allmytools: 'Zero Ads · Zero Login', incumbent: 'Login prompts & upgrade banners', whyItMatters: 'Focus strictly on getting files processed quickly and safely.' },
      { criterion: 'Offline PWA Mode', allmytools: '100% Offline After First Visit', incumbent: 'Web version requires internet', whyItMatters: 'Process sensitive files on flights or air-gapped networks without installing desktop software.' },
    ],
    whenToSwitch: [
      { title: 'Confidential legal, HR, medical & financial PDFs', body: 'Compliance teams and individuals avoid cloud upload policies completely—verify 0 bytes transmitted in browser DevTools.' },
      { title: 'Strict portal byte caps (100KB / 200KB / 300KB)', body: 'Use exact Target-KB compression with live before/after Split Slider visual QA instead of trial-and-error cloud presets.' },
      { title: 'Multi-step PDF workflows without re-uploading', body: 'Chain Scan → OCR → Redact → Compress → AES-256 Protect instantaneously via zero-copy OPFS handoffs.' },
    ],
    whenIncumbentFits:
      'If you specifically require server-side Microsoft Office (.docx/.xlsx/.pptx) macro rendering or multi-party cloud e-signature audit trails with email invitations, a cloud SaaS workflow may be needed for those steps.',
    recommendedTools: [
      { label: 'Compress PDF (Target-KB)', href: '/compress-pdf', note: 'Hit exact 50KB–2MB portal limits' },
      { label: 'Merge PDF', href: '/merge-pdf', note: 'Visual page grid + bookmark remap' },
      { label: 'Redact PDF (Permanent)', href: '/redact-pdf', note: 'Local PII detection + pixel burn' },
      { label: 'OCR PDF (Offline)', href: '/ocr-pdf', note: 'Word-aligned searchable text layer' },
    ],
    qa: [
      { q: 'Are all 19 PDF tools really unlocked without creating an account?', a: 'Yes. Every studio—including Compress Target-KB, OCR, Redact, Compare, Forms, Sign, Edit, and AES-256 Protect—runs free with no sign-up and no daily quota.' },
      { q: 'Is QPDF AES-256 encryption truly spec-compliant?', a: 'Yes. We run self-hosted QPDF 12.4.4 WebAssembly (SHA-256 verified) producing standard PDF 2.0 AES-256 R=6 encrypted documents.' },
    ],
  },
  {
    slug: 'smallpdf-alternative',
    incumbentName: 'Smallpdf',
    category: 'pdf',
    ogImage: '/og-pdf-tools.jpg',
    title: 'Free Smallpdf Alternative — No Limits | allmytools.app',
    h1: 'Free Smallpdf Alternative — Zero Daily Caps, Zero Uploads',
    metaDescription:
      'Compare allmytools.app vs Smallpdf: no 2-tasks-per-day paywall, no forced trial sign-up, full offline PWA mode, and 0 bytes uploaded across 19 PDF tools.',
    summary:
      'Smallpdf caps free web users at 2 tasks per day, gates strong compression and OCR behind a Pro subscription, and uploads files to remote servers. allmytools.app removes every daily cap, cooldown timer, and cloud upload by running all 19 PDF engines directly in your browser.',
    primaryCta: { label: 'Open Complete PDF Suite', href: '/pdf-tools' },
    secondaryCta: { label: 'Try Target-200KB Compress', href: '/compress-pdf-to-200kb' },
    rows: [
      { criterion: 'Daily Task Quota', allmytools: 'Unlimited (No Cooldowns)', incumbent: '2 free tasks / day', whyItMatters: 'Finish multi-document workflows without hitting mid-task paywall lockouts.' },
      { criterion: 'Strong / Target-KB Compress', allmytools: 'Free & Exact KB Binary Search', incumbent: 'Pro-only Strong Compression', whyItMatters: 'Shrink large scans under 200KB or 300KB without paying for a subscription.' },
      { criterion: 'OCR & Scanned PDF Search', allmytools: 'Free 7-Language Local OCR', incumbent: 'Pro-only OCR', whyItMatters: 'Make scanned receipts, contracts, and books searchable offline at zero cost.' },
      { criterion: 'Upload & Server Retention', allmytools: '0 Bytes Uploaded', incumbent: 'Uploaded to cloud (temp retention)', whyItMatters: 'Eliminate third-party data exposure completely rather than relying on deletion policies.' },
      { criterion: 'Watermarks & Forced Login', allmytools: 'None', incumbent: 'Trial / login prompts after limit', whyItMatters: 'Instant 1-click dropzone on first load with zero modal friction.' },
      { criterion: 'Cryptographic Transparency', allmytools: 'Live Privacy Audit + SHA-256 CSP', incumbent: 'Closed server processing', whyItMatters: 'Verify every single network packet and binary digest directly inside the app.' },
    ],
    whenToSwitch: [
      { title: 'Hit the "2 free tasks per day" wall', body: 'Merge, split, rotate, compress, sign, and protect as many PDFs back-to-back as you need with zero cooldowns.' },
      { title: 'Need strong compression or OCR without a Pro trial', body: 'Both Target-KB binary-search compression and word-aligned Tesseract WASM OCR are 100% unlocked.' },
      { title: 'Working on confidential enterprise or personal records', body: 'Zero bytes leave browser RAM—ideal for HR, finance, tax prep, and student visa applications.' },
    ],
    whenIncumbentFits:
      'If your team needs centralized cloud document storage with multi-user workspace billing and email-routed e-signature tracking, a cloud SaaS workspace like Smallpdf Teams may suit shared storage workflows.',
    recommendedTools: [
      { label: 'Compress PDF to 200KB', href: '/compress-pdf-to-200kb', note: 'ATS & visa portal exact cap' },
      { label: 'Sign PDF (e-Sign)', href: '/sign-pdf', note: 'Draw, type, or scan signatures' },
      { label: 'Edit & Annotate PDF', href: '/edit-pdf', note: 'Text, whiteout, shapes & forms' },
      { label: 'Protect PDF (AES-256)', href: '/protect-pdf', note: 'PDF 2.0 encryption + XMP scrub' },
    ],
    qa: [
      { q: 'Will I ever hit a daily limit or cooldown timer on allmytools.app?', a: 'Never. Because computation runs on your device rather than metered cloud servers, there are zero daily caps or artificial delays.' },
      { q: 'Can I install allmytools.app as an offline desktop or mobile app?', a: 'Yes—install it straight from Chrome, Edge, or Safari as a lightweight Progressive Web App (PWA) with quick-launch shortcuts.' },
    ],
  },
  {
    slug: 'adobe-acrobat-alternative',
    incumbentName: 'Adobe Acrobat Online',
    category: 'pdf',
    ogImage: '/og-pdf-tools.jpg',
    title: 'Free Adobe Acrobat Alternative — Local | allmytools.app',
    h1: 'Free Adobe Acrobat Alternative — Zero Login, Zero Bloat',
    metaDescription:
      'Compare allmytools.app vs Adobe Acrobat Online: edit, sign, redact, fill forms, OCR, compare, compress, and AES-256 encrypt PDFs locally free.',
    summary:
      'Adobe Acrobat requires a paid Creative Cloud subscription or mandatory Adobe ID sign-in to save edited, redacted, OCR-processed, or form-authored PDFs—and uploads files to Adobe Document Cloud. allmytools.app delivers 19 fast, zero-install browser studios with no login, no subscription, and 0 bytes uploaded.',
    primaryCta: { label: 'Explore 19 Local PDF Studios', href: '/pdf-tools' },
    secondaryCta: { label: 'Open Edit & Forms Studio', href: '/edit-pdf' },
    rows: [
      { criterion: 'Account / Adobe ID Requirement', allmytools: 'Zero Sign-In Required', incumbent: 'Mandatory Adobe ID for saves', whyItMatters: 'Open a URL, finish your PDF task in seconds, and leave—no account tracking.' },
      { criterion: 'Pricing & Subscription', allmytools: '$0 Forever (MIT / Apache-2.0)', incumbent: 'Monthly Acrobat Pro subscription', whyItMatters: 'Save $240+/year on everyday editing, signing, redacting, OCR, and form creation.' },
      { criterion: 'True Irreversible Redaction', allmytools: 'Free Local PII + Pixel Burn', incumbent: 'Acrobat Pro paid tier only', whyItMatters: 'Verifies 0 extractable text bytes remain beneath redacted regions.' },
      { criterion: 'Interactive Form Authoring', allmytools: 'Free On-Page Fill & Field Builder', incumbent: 'Acrobat Pro paid tier only', whyItMatters: 'Fill AcroForms, create 7 field types, export/import JSON, and flatten in one click.' },
      { criterion: 'Visual & Text PDF Diff', allmytools: 'Free Pixel Overlay + LCS Diff', incumbent: 'Acrobat Pro Compare Files', whyItMatters: 'Catch contract revisions instantly without uploading confidential agreements.' },
      { criterion: 'Startup Speed & Footprint', allmytools: '<15 KB HTML · Sub-second Load', incumbent: 'Heavy desktop install / cloud login', whyItMatters: 'Runs cleanly on macOS, Windows, Linux, Chromebooks, iOS, and Android.' },
    ],
    whenToSwitch: [
      { title: 'Occasional or daily PDF editing without $20+/mo bloat', body: 'Sign, edit text, fill/create forms, crop margins, redact PII, compare revisions, and repair broken PDFs directly in any modern browser.' },
      { title: 'Linux, Chromebook & locked-down corporate laptops', body: 'Zero binary installer or admin rights needed—works inside standard Chrome, Firefox, Edge, and Safari sandboxes.' },
      { title: 'Zero-trust document handling', body: 'No cloud syncing to Document Cloud; every byte stays inside local browser memory.' },
    ],
    whenIncumbentFits:
      'If you require specialized commercial print prepress (CMYK Pantone spot-color plate separations, PDF/X-4 preflight) or hardware smart-card/PKI AATL cryptographic timestamp certificates, desktop Adobe Acrobat Pro remains specialized for those enterprise niches.',
    recommendedTools: [
      { label: 'Edit & Annotate PDF', href: '/edit-pdf', note: 'Text, whiteout, highlights & forms' },
      { label: 'PDF Forms (Fill & Create)', href: '/pdf-forms', note: 'WYSIWYG AcroForm editor + JSON' },
      { label: 'Compare PDF (Diff)', href: '/compare-pdf', note: 'Pixel overlay + side-by-side text diff' },
      { label: 'Repair, Flatten & Metadata', href: '/repair-pdf', note: 'QPDF XRef repair + XMP scrub' },
    ],
    qa: [
      { q: 'Will PDFs edited or filled in allmytools.app open properly in Adobe Acrobat Reader?', a: 'Yes. We generate standards-compliant PDF structures, AcroForm appearance streams, and QPDF-linearized outputs compatible with Adobe Reader, Apple Preview, Chrome, and Edge.' },
      { q: 'Do I need to install any browser extension or desktop binary?', a: 'No. Everything executes natively inside standard WebAssembly and Canvas APIs with zero plugins.' },
    ],
  },
];

export const TECHNICAL_GUIDES: TechnicalGuideDef[] = [
  {
    slug: 'compress-pdf-for-visa-and-job-portals',
    category: 'pdf',
    ogImage: '/og-pdf-tools.jpg',
    datePublished: '2026-12-01',
    dateModified: '2026-12-30',
    readTime: '4 min read',
    title: 'Compress PDF for Visa & Job Portals | allmytools.app',
    h1: 'How to Compress PDFs to 100KB–2MB Without Blurring Text',
    metaDescription:
      'Exact PDF size limits for USCIS, UK Visa, IRCC, UPSC, SSC, and ATS job portals—plus how local binary-search compression keeps vector text sharp.',
    summary:
      'Most government visa, exam, and recruiting portals enforce strict 100KB to 2MB PDF limits. Instead of rasterizing whole pages into blurry bitmaps, local binary-search compression re-encodes only embedded raster images while keeping vector fonts 100% sharp—with zero file uploads.',
    about: ['PDF Compression', 'Visa Portal Document Requirements', 'ATS Resume File Size Limits', 'QPDF Linearization'],
    primaryCta: { label: 'Open Target-200KB Compressor', href: '/compress-pdf-to-200kb' },
    specTable: {
      title: '2026 Global Portal PDF File Size Reference',
      subtitle: 'Strict byte ceilings enforced by common government, academic, and ATS portals',
      headers: ['Portal / Use Case', 'Typical PDF Cap', 'Recommended Preset'],
      rows: [
        ['Government Forms, Signatures & IDs', '<= 50 KB – 100 KB', '/compress-pdf-to-100kb'],
        ['ATS Resumes (Workday, Greenhouse, Lever) & Schengen Docs', '<= 200 KB', '/compress-pdf-to-200kb'],
        ['UPSC, SSC, PAN, KYC Banking & University Admissions', '<= 300 KB', '/compress-pdf-to-300kb'],
        ['Multi-Page Transcripts, Tax Returns & Academic Papers', '<= 500 KB – 1 MB', '/compress-pdf-to-500kb'],
        ['UK Visa, IRCC Canada, USCIS & Portfolio Submissions', '<= 2 MB', '/compress-pdf-to-2mb'],
      ],
    },
    sections: [
      {
        heading: 'Why naive PDF compressors ruin text legibility',
        paragraphs: [
          'A typical resume, bank statement, or government PDF contains two completely different layers: lightweight vector text (often just 15–40 KB across an entire document) and heavy embedded raster images (logos, camera scans, or high-DPI screenshots that weigh 2–15 MB).',
          'Basic online tools flatten the entire page into a single low-resolution JPEG, turning razor-sharp typography into fuzzy artifacts that ATS parsers cannot read. Selective XObject compression inspects each embedded raster stream individually and leaves vector text untouched.',
        ],
      },
      {
        heading: 'How binary-search Target-KB optimization works locally',
        paragraphs: [
          'Rather than forcing you to guess between "Low / Medium / High" quality presets, binary search evaluates exact byte weight across progressive DPI and JPEG quality steps inside browser memory:',
        ],
        bullets: [
          'Step 1 — Lossless QPDF structural cleanup strips duplicate objects, dead cross-references, Info dictionaries, and bloated Adobe/Word XMP editing histories.',
          'Step 2 — Embedded raster images are decoded cleanly (preserving CMYK color profiles and /SMask alpha channels) and binary-searched to the highest visual quality that fits beneath your exact KB cap.',
          'Step 3 — QPDF --linearize writes a Fast Web View PDF so portal reviewers see page 1 instantaneously.',
        ],
      },
      {
        heading: 'Watch out for decimal KB vs binary KiB upload rejections',
        paragraphs: [
          'Many upload forms validate file.size <= 200000 (decimal 200 KB) rather than 204800 bytes (200 KiB). Aiming with a 3–5% safety margin and stripping hidden thumbnail streams prevents frustrating last-second portal rejections.',
        ],
      },
    ],
    relatedTools: [
      { label: 'Compress PDF to 100KB', href: '/compress-pdf-to-100kb', note: 'Strict government & ID forms' },
      { label: 'Compress PDF to 200KB', href: '/compress-pdf-to-200kb', note: 'ATS resumes & visa uploads' },
      { label: 'Compress PDF to 300KB', href: '/compress-pdf-to-300kb', note: 'UPSC, SSC & university portals' },
      { label: 'Compress PDF to 2MB', href: '/compress-pdf-to-2mb', note: 'IRCC, UK Visa & large portfolios' },
    ],
    qa: [
      { q: 'Will ATS resume scanners still read my compressed PDF?', a: 'Yes. Because vector text streams stay untouched in Lossless, Balanced, and default Target-KB modes, Workday, Greenhouse, and Lever parse every word identically.' },
      { q: 'What if a 50-page scan cannot fit under 200KB cleanly?', a: 'The studio reports the exact lossless floor honestly and lets you split the bundle into portal-safe volumes via Split PDF by Size.' },
    ],
  },
  {
    slug: 'permanent-pdf-redaction-security',
    category: 'security',
    ogImage: '/og-pdf-tools.jpg',
    datePublished: '2026-12-01',
    dateModified: '2026-12-30',
    readTime: '4 min read',
    title: 'Permanent PDF Redaction Guide | allmytools.app',
    h1: 'Why Black Boxes Leak: How True Permanent PDF Redaction Works',
    metaDescription:
      'Drawing black rectangles over a PDF leaves hidden text copyable underneath. Learn how local pixel-burn redaction and XMP scrubbing eliminate data leaks.',
    summary:
      'Countless legal and corporate data leaks happen when people draw black shapes over sensitive text in a PDF editor—leaving the underlying characters selectable via Ctrl+A and readable in raw PDF streams. True permanent redaction destroys the underlying text glyphs and scrubs hidden XMP metadata locally.',
    about: ['PDF Redaction Security', 'PII Protection', 'XMP Metadata Scrubbing', 'Zero-Upload Document Compliance'],
    primaryCta: { label: 'Open Permanent Redact PDF', href: '/redact-pdf' },
    specTable: {
      title: 'Visual Overlay vs. True Irreversible Redaction',
      subtitle: 'What remains inside the PDF file after saving each method',
      headers: ['Attack / Audit Vector', 'Black Rectangle Overlay', 'allmytools.app Pixel-Burn Redaction'],
      rows: [
        ['Copy / Paste (Ctrl+A, Ctrl+C)', 'Leaks 100% of hidden text', '0 extractable bytes remain'],
        ['PDF Text Stream Extraction (pdftotext)', 'Plaintext SSN / email intact', 'Text layer destroyed on redacted pages'],
        ['Info & Catalog /Metadata XMP Stream', 'Author & edit history preserved', 'Auto-scrubbed Info + XMP + /Thumb'],
        ['Cloud Exposure Risk', 'Uploaded to third-party servers', '0 bytes uploaded (browser RAM only)'],
      ],
    },
    sections: [
      {
        heading: 'How PDF black-box leaks actually happen',
        paragraphs: [
          'PDF files render content as sequential drawing instructions inside a page content stream. Placing an opaque black rectangle on top of an SSN, salary figure, or client name simply appends a filled path instruction after the text instruction—the original text glyphs remain completely intact underneath.',
          'Anyone opening the file can highlight across the black bar, copy-paste into Notepad, or run a 3-line script to recover every supposedly hidden word.',
        ],
      },
      {
        heading: 'The 3-step checklist for bulletproof local redaction',
        paragraphs: [
          'For legal discovery, HR records, FOIA filings, and medical charts, follow three non-negotiable rules:',
        ],
        bullets: [
          '1. Auto-detect recurring PII (SSNs, emails, phone numbers, credit cards, custom keywords) so stray mentions in headers or footnotes are never missed.',
          '2. Burn redacted pages irreversibly into opaque raster pixels—destroying the underlying PDF text objects permanently and verifying 0 leaked characters post-export.',
          '3. Scrub both the Info dictionary (Author, Creator, Producer) and the hidden Catalog /Metadata XMP XML stream plus legacy /Thumb page thumbnails.',
        ],
      },
    ],
    relatedTools: [
      { label: 'Redact PDF (Permanent)', href: '/redact-pdf', note: 'PII search + verified 0-byte burn' },
      { label: 'Edit & Scrub PDF Metadata', href: '/edit-pdf-metadata', note: 'Wipe Info & hidden XMP streams' },
      { label: 'Protect PDF (AES-256)', href: '/protect-pdf', note: 'Lock final document with PDF 2.0 AES-256' },
      { label: 'Flatten PDF Forms', href: '/flatten-pdf', note: 'Lock form fields & annotations permanently' },
    ],
    qa: [
      { q: 'Does Redact PDF verify that redacted words are truly gone?', a: 'Yes. Immediately after burning, our local verifier re-parses the exported PDF via pdfjs-dist and confirms 0 extractable text bytes remain on redacted pages.' },
      { q: 'Should I upload NDA contracts to an online redaction website?', a: 'No. Uploading unredacted PII to a remote server defeats the purpose of redacting it—always redact locally in browser memory.' },
    ],
  },
  {
    slug: 'passport-photo-requirements-by-country',
    category: 'image',
    ogImage: '/og-remove-bg.jpg',
    datePublished: '2026-12-01',
    dateModified: '2026-12-30',
    readTime: '4 min read',
    title: 'Passport Photo Size & BG Specs | allmytools.app',
    h1: 'Passport & Visa Photo Requirements by Country (2026 Specs)',
    metaDescription:
      'Exact passport & visa photo dimensions, 300 DPI pixel sizes, background colors, and head ratios for US, UK, Schengen, Canada, and India—free locally.',
    summary:
      'Passport and visa applications fail most often because of off-white shadow backgrounds, incorrect aspect ratios, or low-resolution exports. Use this 2026 country specification table and remove cluttered home backgrounds locally in seconds with 0 bytes uploaded.',
    about: ['Passport Photo Specifications', 'US 2x2 Passport Photo', 'Schengen 35x45mm Photo', 'AI Background Removal'],
    primaryCta: { label: 'Open Passport Photo Studio', href: '/remove-background-passport' },
    specTable: {
      title: 'Official 2026 Passport & Visa Photo Specifications',
      subtitle: 'Exact physical dimensions, 300 DPI pixel equivalents, and approved backdrop colors',
      headers: ['Country / Region', 'Physical Size (300 DPI px)', 'Backdrop & Head Ratio'],
      rows: [
        ['United States (Passport / DS-160)', '2 × 2 in (600 × 600 px)', 'Plain White (#FFFFFF) · 50–69% head height'],
        ['Schengen EU / UK / Australia', '35 × 45 mm (413 × 531 px)', 'Plain White / Light Gray · 70–80% head height'],
        ['India (Passport / OCI / e-Visa)', '2 × 2 in or 35 × 45 mm', 'Plain White (#FFFFFF) · centered full face'],
        ['Canada (Passport / PR / Visa)', '50 × 70 mm (591 × 827 px)', 'Plain White / Light · 31–36 mm chin-to-crown'],
        ['China (Passport / Visa)', '33 × 48 mm (390 × 567 px)', 'Pure White (#FFFFFF) · ears visible, no glasses'],
      ],
    },
    sections: [
      {
        heading: 'How to shoot a compliant passport photo at home',
        paragraphs: [
          'Face a bright window evenly so no harsh side shadows fall across your nose or cheeks. Stand 1.5 meters from the wall, keep a neutral expression with both eyes open, remove glasses, and shoot at eye level using your rear phone camera.',
          'Once captured, drop the photo into our local Passport Photo preset to replace the wall cleanly with pure #FFFFFF while keeping hair strands natural and free of artificial edge halos.',
        ],
      },
      {
        heading: 'Why local processing matters for government ID photos',
        paragraphs: [
          'Biometric portraits used for passports and visas are high-value identity assets. Running background removal locally in your browser guarantees your high-resolution face photo never enters an external cloud training dataset or remote storage bucket.',
        ],
      },
    ],
    relatedTools: [
      { label: 'Passport Photo Background', href: '/remove-background-passport', note: 'US 2×2" & 35×45mm white backdrop' },
      { label: 'White Background Maker', href: '/remove-background-white', note: 'Pure #FFFFFF full-resolution JPG' },
      { label: 'LinkedIn Headshot Studio', href: '/remove-background-linkedin', note: '800×800 crisp studio headshot' },
      { label: 'JPG to PDF (A4 / Letter)', href: '/jpg-to-pdf-a4', note: 'Print-ready sheet assembly' },
    ],
    qa: [
      { q: 'Does background removal alter my face or fail biometric checks?', a: 'No. Only the background behind your head and shoulders is replaced; your facial features, proportions, and skin tones stay 100% untouched.' },
      { q: 'What resolution should I export for online visa portals?', a: 'Export at full native resolution (minimum 600×600 px for US DS-160) in clean JPEG format with no watermarks.' },
    ],
  },
  {
    slug: 'ecommerce-product-photo-specifications',
    category: 'image',
    ogImage: '/og-remove-bg.jpg',
    datePublished: '2026-12-01',
    dateModified: '2026-12-30',
    readTime: '4 min read',
    title: 'Amazon, Shopify & eBay Photo Specs | allmytools.app',
    h1: 'Amazon, Shopify & eBay Product Image Specifications (2026)',
    metaDescription:
      '2026 Amazon, Shopify & eBay image specs: pure #FFFFFF RGB(255,255,255), 2000×2000px hover-zoom, 85% fill, WebP speed, and 50-item free local batch.',
    summary:
      'Marketplace search suppression frequently stems from off-white gray backdrops, undersized images that disable hover-zoom, or inconsistent padding across catalog thumbnails. Prepare up to 50 compliant 2000×2000px product photos locally in one batch ZIP with zero credit fees.',
    about: ['Amazon Seller Central Image Requirements', 'Shopify Product Photography', 'eBay Image Guidelines', 'Batch Background Removal'],
    primaryCta: { label: 'Open Amazon 2000px Studio', href: '/remove-background-amazon' },
    specTable: {
      title: '2026 Marketplace Main Image Specification Matrix',
      subtitle: 'Exact resolution, backdrop, and framing targets to maximize conversion & zoom',
      headers: ['Marketplace', 'Recommended Resolution & Format', 'Backdrop & Subject Fill'],
      rows: [
        ['Amazon Seller Central (MAIN)', '2000 × 2000 px JPG / PNG (>=1600px zoom)', 'Strict #FFFFFF · >= 85% frame fill'],
        ['Shopify Storefront Catalog', '2048 × 2048 px WebP / JPG', '#FFFFFF or consistent brand studio + contact shadow'],
        ['eBay Product Listings', '2000 × 2000 px JPG (>=1600px zoom)', 'Clean #FFFFFF · ~84% centered fill'],
        ['Instagram Shop / Feed', '1080 × 1080 px PNG / JPG', 'Branded solid, studio gradient, or soft drop shadow'],
      ],
    },
    sections: [
      {
        heading: 'Why pure #FFFFFF RGB(255,255,255) matters for Amazon MAIN images',
        paragraphs: [
          'Even studio lightboxes photograph slightly off-white (around #F2F2F0). Amazon’s automated listing checks flag gray backgrounds and suppress search impressions. Automated cutout + pure #FFFFFF canvas replacement guarantees exact RGB(255,255,255) pixels to every edge.',
        ],
      },
      {
        heading: 'Consistency across 50-SKU batches without per-photo credit bills',
        paragraphs: [
          'Uniform margin padding (8–12%) and grounded contact shadows make collection grids look like an agency photoshoot. Drop up to 50 product photos at once on desktop, lock your framing and shadow preset across the batch, and download a single clean .ZIP with zero watermarks or C2PA AI labels.',
        ],
      },
    ],
    relatedTools: [
      { label: 'Amazon 2000px Product Studio', href: '/remove-background-amazon', note: 'Pure #FFFFFF · 85% fill' },
      { label: 'Shopify WebP Studio', href: '/remove-background-shopify', note: '2000px WebP + contact shadow' },
      { label: 'eBay Product Photo Studio', href: '/remove-background-ebay', note: '2000px zoom-ready white JPG' },
      { label: 'Transparent Background Maker', href: '/transparent-background-maker', note: 'Auto-trimmed lossless RGBA PNG' },
    ],
    qa: [
      { q: 'Why does WebP matter for Shopify store speed?', a: 'Shopify serves 2000×2000px WebP images ~30–40% smaller than equivalent JPEGs, directly improving mobile LCP and conversion rates.' },
      { q: 'Can I batch-process 50 SKUs offline without paying per image?', a: 'Yes—allmytools.app processes up to 50 photos locally in a single batch ZIP for $0 with zero uploads.' },
    ],
  },
  {
    slug: 'offline-pdf-ocr-searchable-documents',
    category: 'pdf',
    ogImage: '/og-pdf-tools.jpg',
    datePublished: '2026-12-01',
    dateModified: '2026-12-30',
    readTime: '4 min read',
    title: 'Offline Browser PDF OCR Guide | allmytools.app',
    h1: 'How Offline Browser OCR Makes Scanned PDFs Searchable',
    metaDescription:
      'Learn how local Tesseract WASM OCR adds an invisible, word-positioned Ctrl+F text layer beneath scanned PDFs in 7 languages without cloud uploads.',
    summary:
      'Paper scans and camera PDFs are just flattened images—meaning Ctrl+F search, text selection, and LLM/RAG indexing return zero results. Local Tesseract WASM OCR embeds an invisible, horizontally scaled word layer directly beneath the original scan inside browser memory with zero uploads.',
    about: ['Optical Character Recognition', 'Searchable PDF Architecture', 'Tesseract WebAssembly', 'Offline Document Archiving'],
    primaryCta: { label: 'Open Make PDF Searchable (OCR)', href: '/make-pdf-searchable' },
    specTable: {
      title: 'Local PDF OCR Configuration Reference',
      subtitle: 'Recommended DPI and language settings for crisp text recognition',
      headers: ['Document Type', 'Recommended DPI', 'Best Options'],
      rows: [
        ['Clean Office Laser Prints & Contracts', '220 DPI', 'Auto-skip native text pages'],
        ['Small-Print Invoices & Thermal Receipts', '300 DPI', 'Scan Enhancement ON + Crisp B&W'],
        ['Bilingual Agreements (e.g., EN + ES / JA)', '220–300 DPI', 'Primary + Secondary language pack'],
        ['Mixed Digital + Scanned Binders', '220 DPI', 'Preserve native pages (Force OCR OFF)'],
      ],
    },
    sections: [
      {
        heading: 'How invisible PDF TextRenderingMode 3 layers work',
        paragraphs: [
          'Instead of replacing your scanned page graphics (which would destroy signatures, letterheads, and stamps), searchable PDFs draw each recognized word using PDF TextRenderingMode 3 (invisible) with horizontal scaling calibrated to the exact pixel width of the scanned word.',
          'The result looks 100% identical to the original scan while allowing pinpoint Ctrl+F highlighting, copy-paste, accessibility screen reading, and downstream Markdown/JSON extraction.',
        ],
      },
      {
        heading: 'Zero third-party CDN leaks with self-hosted traineddata',
        paragraphs: [
          'Many web OCR demos silently pull language models from third-party CDNs on every page. allmytools.app self-hosts all 7 language packs (English, Spanish, German, French, Portuguese, Hindi, Japanese) and SHA-256 verifies the Tesseract SIMD WASM engine before caching locally for Airplane Mode reuse.',
        ],
      },
    ],
    relatedTools: [
      { label: 'Make PDF Searchable (OCR)', href: '/make-pdf-searchable', note: '220 DPI word-aligned OCR layer' },
      { label: 'Scan Receipts to PDF', href: '/scan-receipts-to-pdf', note: 'Auto-crop + Crisp B&W cleanup' },
      { label: 'PDF to Markdown & Text', href: '/pdf-to-markdown', note: 'Extract Markdown, HTML, JSON & CSV' },
      { label: 'PDF to Structured JSON', href: '/pdf-to-json', note: 'Prepare RAG datasets locally' },
    ],
    qa: [
      { q: 'Will OCR overwrite text on pages that are already selectable?', a: 'No. By default, native digital text pages are detected and left completely untouched unless you explicitly enable Force OCR.' },
      { q: 'Can I verify OCR bounding boxes before downloading?', a: 'Yes—toggle the visual Word Boxes overlay to inspect word alignment and confidence right on the page canvas.' },
    ],
  },
  {
    slug: 'pdf-aes-256-encryption-guide',
    category: 'security',
    ogImage: '/og-pdf-tools.jpg',
    datePublished: '2026-12-01',
    dateModified: '2026-12-30',
    readTime: '4 min read',
    title: 'PDF 2.0 AES-256 Encryption Guide | allmytools.app',
    h1: 'PDF 2.0 AES-256 (R=6) Encryption & Metadata Scrubbing Guide',
    metaDescription:
      'Understand PDF 2.0 AES-256 (R=6) vs weak RC4/AES-128, User vs Owner passwords, print/copy flags, and how to encrypt PDFs locally via QPDF WASM.',
    summary:
      'Encrypting a sensitive PDF by uploading it to a random website exposes both the plaintext file and your chosen password in transit and on remote servers. Modern QPDF WebAssembly encrypts documents with spec-compliant PDF 2.0 AES-256 (R=6) and scrubs XMP metadata strictly inside local browser RAM.',
    about: ['PDF 2.0 AES-256 Encryption', 'QPDF WebAssembly', 'Document Security Best Practices', 'XMP Metadata Privacy'],
    primaryCta: { label: 'Open Protect PDF (AES-256)', href: '/protect-pdf' },
    specTable: {
      title: 'PDF Encryption Standard Comparison',
      subtitle: 'Why PDF 2.0 AES-256 (R=6) is the enterprise security baseline',
      headers: ['Algorithm / Revision', 'Cryptographic Strength', 'Enterprise Recommendation'],
      rows: [
        ['RC4-40 / RC4-128 (Legacy PDF 1.4)', 'Broken — brute-forced in seconds', 'Avoid completely'],
        ['AES-128 (PDF 1.6 / R=4)', 'Legacy symmetric, weaker KDF', 'Replace with AES-256'],
        ['AES-256 R=5 (Early Acrobat 9)', 'Deprecated key-derivation flaw', 'Superseded by R=6'],
        ['AES-256 R=6 (ISO 32000-2 / PDF 2.0)', 'Hardened iterative SHA-256/384/512 KDF', 'Gold standard (used by allmytools.app)'],
      ],
    },
    sections: [
      {
        heading: 'User Password vs. Owner Password explained clearly',
        paragraphs: [
          'A User Password (open password) cryptographically encrypts the entire document payload—without it, nobody can read the PDF contents. An Owner Password controls permission flags (disabling printing, text copying, or editing) while optionally allowing viewing without a prompt.',
          'For true confidentiality when emailing tax returns, payroll spreadsheets, or investor decks, always set a strong User Password (12+ characters) and transmit the passphrase via a separate channel (such as Signal or SMS).',
        ],
      },
      {
        heading: 'Why encrypting locally beats cloud PDF lockers',
        paragraphs: [
          'Every time you type a password into a server-based PDF protector, that server receives BOTH your unencrypted document AND your secret key. Running QPDF 12.4.4 WebAssembly inside your browser guarantees neither the plaintext nor the password ever leaves your device.',
        ],
      },
    ],
    relatedTools: [
      { label: 'Protect PDF (AES-256)', href: '/protect-pdf', note: 'PDF 2.0 R=6 encryption + XMP scrub' },
      { label: 'Unlock PDF', href: '/unlock-pdf', note: 'Decrypt authorized PDFs locally in RAM' },
      { label: 'Redact PDF (Permanent)', href: '/redact-pdf', note: 'Burn PII before sharing externally' },
      { label: 'Edit & Scrub PDF Metadata', href: '/edit-pdf-metadata', note: 'Strip Author, Creator & XMP streams' },
    ],
    qa: [
      { q: 'Can allmytools.app recover my password if I forget it?', a: 'No. Because encryption executes 100% locally with zero server logging, only someone holding your exact password can decrypt the file.' },
      { q: 'Do Apple Preview, Adobe Acrobat, and Chrome open PDF 2.0 AES-256 files?', a: 'Yes—ISO 32000-2 AES-256 R=6 is natively supported across all modern macOS, iOS, Windows, Android, and desktop PDF viewers.' },
    ],
  },
];

export function getAlternativeBySlug(slug: string): AlternativePageDef | undefined {
  return ALTERNATIVE_PAGES.find((a) => a.slug === slug);
}

export function getGuideBySlug(slug: string): TechnicalGuideDef | undefined {
  return TECHNICAL_GUIDES.find((g) => g.slug === slug);
}
