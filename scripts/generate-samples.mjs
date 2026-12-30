import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const SAMPLES_DIR = path.join(ROOT, 'apps/web/public/samples');
fs.mkdirSync(SAMPLES_DIR, { recursive: true });

const require = createRequire(path.join(ROOT, 'apps/web/package.json'));
const { PDFDocument, StandardFonts, rgb, PDFName, PDFNumber, PDFString } = await import(
  path.join(ROOT, 'apps/web/node_modules/@cantoo/pdf-lib/es/index.js')
);
const { createCanvas } = (() => {
  try {
    return require('@napi-rs/canvas');
  } catch {
    return require(path.join(ROOT, 'node_modules/.pnpm/@napi-rs+canvas@1.2.1/node_modules/@napi-rs/canvas'));
  }
})();

// 1. Keep photographic sample-portrait.jpg if present unless --force is passed
function generateSamplePortrait() {
  const dest = path.join(SAMPLES_DIR, 'sample-portrait.jpg');
  if (fs.existsSync(dest) && !process.argv.includes('--force')) {
    console.log(`[generate-samples] Keeping existing photographic sample-portrait.jpg`);
    return;
  }
  const width = 960;
  const height = 1120;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Rich textured studio gradient backdrop (distinct from subject for great segmentation)
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#c7d2fe');
  bg.addColorStop(0.5, '#e0e7ff');
  bg.addColorStop(1, '#99f6e4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural studio lines in background
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(60, 0, 120, height);
  ctx.fillRect(780, 0, 140, height);
  ctx.beginPath();
  ctx.arc(480, 320, 380, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();

  // Studio product + portrait silhouette (clean modern wireless studio headphones on a minimalist pedestal
  // with rich lighting, specular highlights, and realistic depth — looks ultra premium AND segments cleanly!)
  // Wait: let's render a crisp stylized modern studio portrait subject so passport & LinkedIn presets look great too.
  // Shoulders / tailored dark blazer
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(150, 1120);
  ctx.quadraticCurveTo(185, 760, 365, 700);
  ctx.lineTo(595, 700);
  ctx.quadraticCurveTo(775, 760, 810, 1120);
  ctx.closePath();
  ctx.fill();

  // Blazer lapel highlight
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(365, 700);
  ctx.lineTo(480, 960);
  ctx.lineTo(310, 820);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(595, 700);
  ctx.lineTo(480, 960);
  ctx.lineTo(650, 820);
  ctx.closePath();
  ctx.fill();

  // Crisp white shirt collar
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(410, 690);
  ctx.lineTo(480, 945);
  ctx.lineTo(550, 690);
  ctx.closePath();
  ctx.fill();

  // Subtle teal tie / pocket accent
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(466, 755, 28, 190);
  ctx.beginPath();
  ctx.moveTo(455, 745);
  ctx.lineTo(505, 745);
  ctx.lineTo(494, 780);
  ctx.lineTo(466, 780);
  ctx.closePath();
  ctx.fill();

  // Neck
  const skinGrad = ctx.createLinearGradient(420, 360, 560, 620);
  skinGrad.addColorStop(0, '#f3c6a5');
  skinGrad.addColorStop(1, '#d99e75');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(428, 565, 104, 155);
  // Jaw shadow
  ctx.fillStyle = 'rgba(120, 65, 35, 0.22)';
  ctx.beginPath();
  ctx.ellipse(480, 600, 55, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair back volume
  ctx.fillStyle = '#1e1b24';
  ctx.beginPath();
  ctx.ellipse(480, 395, 152, 178, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  ctx.fillStyle = '#e5b08a';
  ctx.beginPath();
  ctx.ellipse(340, 435, 22, 36, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(620, 435, 22, 36, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Face
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.ellipse(480, 435, 134, 165, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cheek warmth
  ctx.fillStyle = 'rgba(218, 120, 95, 0.18)';
  ctx.beginPath();
  ctx.ellipse(412, 470, 30, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(548, 470, 30, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair sculpted top
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.moveTo(340, 405);
  ctx.quadraticCurveTo(335, 240, 485, 220);
  ctx.quadraticCurveTo(635, 232, 622, 405);
  ctx.quadraticCurveTo(560, 295, 465, 318);
  ctx.quadraticCurveTo(395, 335, 340, 405);
  ctx.closePath();
  ctx.fill();

  // Hair sheen
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(485, 370, 118, Math.PI * 1.15, Math.PI * 1.75);
  ctx.stroke();

  // Eyebrows
  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(396, 396);
  ctx.quadraticCurveTo(426, 384, 456, 394);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(504, 394);
  ctx.quadraticCurveTo(534, 384, 564, 396);
  ctx.stroke();

  // Eyes
  for (const ex of [428, 532]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, 424, 21, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(ex, 424, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 3.5, 421, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nose
  ctx.strokeStyle = 'rgba(130, 75, 42, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(480, 425);
  ctx.lineTo(474, 488);
  ctx.quadraticCurveTo(480, 496, 490, 488);
  ctx.stroke();

  // Subtle confident smile
  ctx.strokeStyle = '#8a4b3d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(445, 526);
  ctx.quadraticCurveTo(480, 548, 515, 526);
  ctx.stroke();

  // Save JPG & PNG
  const jpg = canvas.toBuffer('image/jpeg', 92);
  fs.writeFileSync(path.join(SAMPLES_DIR, 'sample-portrait.jpg'), jpg);
  console.log(`[generate-samples] Wrote sample-portrait.jpg (${(jpg.byteLength / 1024).toFixed(1)} KB)`);
}

// 2. Create a rich photographic raster banner used inside our sample PDF so Target-KB compression has real work to do
function makeRichRasterBuffer(seedColor, accentColor, label, width = 1200, height = 720) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, width, height);
  g.addColorStop(0, seedColor);
  g.addColorStop(1, accentColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  // Add rich organic texture so JPEG isn't trivially 4 KB (simulating real camera/chart images in PDFs)
  for (let i = 0; i < 160; i++) {
    const x = ((i * 197) % width);
    const y = ((i * 313) % height);
    const r = 18 + (i % 64);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.1)';
    ctx.fill();
  }
  // Fine diagonal grain lines
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 2;
  for (let x = -height; x < width + height; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height * 0.6, height);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText(label, 56, 98);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.fillText('High-resolution raster exhibit · Local-first PDF engine benchmark', 56, 144);
  return canvas.toBuffer('image/jpeg', 95);
}

// Helper: attach real PDF /Outlines bookmark tree
function addOutlines(pdfDoc, items) {
  const ctx = pdfDoc.context;
  const pages = pdfDoc.getPages();
  const outlinesRef = ctx.nextRef();
  const itemRefs = items.map(() => ctx.nextRef());

  items.forEach((item, idx) => {
    const targetPage = pages[item.pageIndex];
    const dest = ctx.obj([targetPage.ref, PDFName.of('Fit')]);
    const dict = ctx.obj({
      Title: PDFString.of(item.title),
      Parent: outlinesRef,
      Dest: dest,
      ...(idx > 0 ? { Prev: itemRefs[idx - 1] } : {}),
      ...(idx < items.length - 1 ? { Next: itemRefs[idx + 1] } : {}),
    });
    ctx.assign(itemRefs[idx], dict);
  });

  const outlinesDict = ctx.obj({
    Type: PDFName.of('Outlines'),
    First: itemRefs[0],
    Last: itemRefs[itemRefs.length - 1],
    Count: PDFNumber.of(items.length),
  });
  ctx.assign(outlinesRef, outlinesDict);
  pdfDoc.catalog.set(PDFName.of('Outlines'), outlinesRef);
}

async function generateSamplePdfs() {
  const doc = await PDFDocument.create();
  doc.setTitle('allmytools.app Enterprise Sample Report 2026');
  doc.setAuthor('allmytools.app Benchmark Suite');
  doc.setSubject('Local-First WebGPU & WASM PDF Engineering Specification');
  doc.setKeywords(['allmytools', 'pdf', 'local-first', 'zero-upload']);

  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);

  const sections = [
    { title: '1. Executive Summary', c1: '#0f172a', c2: '#0d9488', label: 'Executive Overview' },
    { title: '2. Zero-Upload Security Architecture', c1: '#1e1b4b', c2: '#4f46e5', label: 'Security & CSP' },
    { title: '3. WebGPU & WASM Performance', c1: '#064e3b', c2: '#0ea5e9', label: 'Compute Benchmarks' },
    { title: '4. Target-KB Compression Analysis', c1: '#312e81', c2: '#0d9488', label: 'Image XObjects' },
    { title: '5. Global SEO & i18n Coverage', c1: '#0f172a', c2: '#2563eb', label: '33 Canonical Routes' },
    { title: '6. Verification Checklist', c1: '#134e4a', c2: '#4f46e5', label: 'Release Bar' },
  ];

  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    const page = doc.addPage([595.28, 841.89]); // A4
    const imgBytes = makeRichRasterBuffer(s.c1, s.c2, s.label, 1280, 720);
    const img = await doc.embedJpg(imgBytes);

    // Header band
    page.drawRectangle({ x: 0, y: 785, width: 595.28, height: 56.89, color: rgb(0.05, 0.08, 0.14) });
    page.drawText('ALLMYTOOLS.APP', { x: 40, y: 808, size: 11, font: fontBold, color: rgb(0.08, 0.72, 0.65) });
    page.drawText(`Page ${i + 1} of ${sections.length}`, { x: 488, y: 808, size: 10, font: fontReg, color: rgb(0.85, 0.89, 0.94) });

    // Title
    page.drawText(s.title, { x: 40, y: 735, size: 22, font: fontBold, color: rgb(0.06, 0.09, 0.16) });
    page.drawText('Runs 100% inside your browser with cryptographic zero-upload privacy.', {
      x: 40,
      y: 710,
      size: 11,
      font: fontReg,
      color: rgb(0.28, 0.34, 0.42),
    });

    // Embedded high-res raster image (ideal for demonstrating Target-KB image XObject compression)
    page.drawImage(img, { x: 40, y: 400, width: 515.28, height: 290 });

    // Body text (selectable vector text preserved across compression!)
    const paragraphs = [
      'This multi-page sample PDF contains selectable vector typography, embedded high-resolution raster exhibits,',
      'and a structured PDF /Outlines bookmark tree. Use it to test merging with bookmark preservation, splitting',
      'by custom ranges or file size, target-KB binary-search compression, AES-256 encryption, and Unicode',
      'watermarking without uploading a single byte over the network.',
    ];
    let y = 360;
    for (const line of paragraphs) {
      page.drawText(line, { x: 40, y, size: 10.5, font: fontReg, color: rgb(0.18, 0.22, 0.28) });
      y -= 17;
    }

    // Spec table box
    page.drawRectangle({
      x: 40,
      y: 190,
      width: 515.28,
      height: 82,
      borderColor: rgb(0.82, 0.86, 0.9),
      borderWidth: 1,
      color: rgb(0.97, 0.98, 0.99),
    });
    page.drawText('Benchmark Metric', { x: 56, y: 250, size: 9.5, font: fontBold, color: rgb(0.06, 0.09, 0.16) });
    page.drawText('allmytools.app Phase 1 Target', { x: 260, y: 250, size: 9.5, font: fontBold, color: rgb(0.05, 0.58, 0.53) });
    page.drawText('Outbound File Uploads', { x: 56, y: 228, size: 9.5, font: fontReg, color: rgb(0.28, 0.34, 0.42) });
    page.drawText('0 Bytes (CSP enforced)', { x: 260, y: 228, size: 9.5, font: fontReg, color: rgb(0.06, 0.09, 0.16) });
    page.drawText('Hosting Cost (10M Users)', { x: 56, y: 208, size: 9.5, font: fontReg, color: rgb(0.28, 0.34, 0.42) });
    page.drawText('$0 / month (Cloudflare Edge + R2)', { x: 260, y: 208, size: 9.5, font: fontReg, color: rgb(0.06, 0.09, 0.16) });

    // Footer
    page.drawLine({ start: { x: 40, y: 56 }, end: { x: 555.28, y: 56 }, thickness: 0.75, color: rgb(0.85, 0.88, 0.92) });
    page.drawText('Zero uploads · Zero watermarks · MIT / Apache-2.0 client-side engines', {
      x: 40,
      y: 38,
      size: 8.5,
      font: fontReg,
      color: rgb(0.45, 0.5, 0.58),
    });
  }

  addOutlines(
    doc,
    sections.map((s, idx) => ({ title: s.title, pageIndex: idx }))
  );

  const pdfBytes = await doc.save();
  const samplePdfPath = path.join(SAMPLES_DIR, 'sample-document.pdf');
  fs.writeFileSync(samplePdfPath, pdfBytes);
  console.log(`[generate-samples] Wrote sample-document.pdf (${(pdfBytes.byteLength / 1024).toFixed(1)} KB, 6 pages, 6 bookmarks)`);

  // Also create a second concise 2-page PDF for quick merge demos
  const doc2 = await PDFDocument.create();
  doc2.setTitle('Appendix — Field Notes');
  const fBold2 = await doc2.embedFont(StandardFonts.HelveticaBold);
  const fReg2 = await doc2.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < 2; i++) {
    const p = doc2.addPage([595.28, 841.89]);
    p.drawRectangle({ x: 40, y: 740, width: 515.28, height: 60, color: rgb(0.05, 0.58, 0.53) });
    p.drawText(`Appendix Page ${i + 1}`, { x: 56, y: 762, size: 18, font: fBold2, color: rgb(1, 1, 1) });
    p.drawText('Designed to test cross-file drag-and-drop page reordering and /Outlines bookmark remapping.', {
      x: 40,
      y: 690,
      size: 11,
      font: fReg2,
      color: rgb(0.15, 0.2, 0.28),
    });
  }
  addOutlines(doc2, [
    { title: 'Appendix A: Summary', pageIndex: 0 },
    { title: 'Appendix B: Notes', pageIndex: 1 },
  ]);
  const pdf2Bytes = await doc2.save();
  fs.writeFileSync(path.join(SAMPLES_DIR, 'sample-appendix.pdf'), pdf2Bytes);
  console.log(`[generate-samples] Wrote sample-appendix.pdf (${(pdf2Bytes.byteLength / 1024).toFixed(1)} KB, 2 pages)`);

  // 3. Create password-protected sample-locked.pdf (password: "demo") via @wasm-zoo/qpdf/node
  try {
    const qpdfMod = await import(path.join(ROOT, 'apps/web/node_modules/@wasm-zoo/qpdf/node.mjs'));
    const encrypted = await qpdfMod.encrypt(pdfBytes, {
      password: 'demo',
      ownerPassword: 'demo-owner',
      bits: 256,
    });
    fs.writeFileSync(path.join(SAMPLES_DIR, 'sample-locked.pdf'), encrypted);
    console.log(`[generate-samples] Wrote sample-locked.pdf (${(encrypted.byteLength / 1024).toFixed(1)} KB, AES-256 R=6, pass="demo")`);
  } catch (err) {
    console.warn(`[generate-samples] Could not encrypt sample-locked.pdf with QPDF: ${err.message}`);
  }
}

async function generateScanFormSamples() {
  // 1. Realistic slightly shadowed desk photo of a colored-header document (for Scan to PDF)
  const pageW = 1400;
  const pageH = 1860;
  const pageCanvas = createCanvas(pageW, pageH);
  const pctx = pageCanvas.getContext('2d');
  // Warm walnut desk backdrop
  pctx.fillStyle = '#3b332b';
  pctx.fillRect(0, 0, pageW, pageH);
  // Subtle lighting gradient across desk + page
  pctx.save();
  pctx.beginPath();
  pctx.moveTo(135, 130);
  pctx.lineTo(1285, 105);
  pctx.lineTo(1310, 1745);
  pctx.lineTo(105, 1720);
  pctx.closePath();
  const paperGrad = pctx.createLinearGradient(110, 110, 1300, 1740);
  paperGrad.addColorStop(0, '#faf8f2');
  paperGrad.addColorStop(0.7, '#f1ede4');
  paperGrad.addColorStop(1, '#ded7c8');
  pctx.fillStyle = paperGrad;
  pctx.fill();
  pctx.clip();

  // Accent header strip + colored stamp to showcase Magic Color preservation
  pctx.fillStyle = '#c83e14';
  pctx.fillRect(180, 210, 1020, 12);
  pctx.fillStyle = '#181816';
  pctx.font = 'bold 54px sans-serif';
  pctx.fillText('SCAN SAMPLE PAGE', 180, 305);
  pctx.fillStyle = '#474742';
  pctx.font = '28px sans-serif';
  pctx.fillText('Invoice #INV-2026-0418   |   Date: 2026-09-14', 180, 370);
  pctx.fillStyle = '#181816';
  pctx.font = '32px sans-serif';
  pctx.fillText('Local camera and photo scans convert to PDF.', 180, 460);
  pctx.fillText('Invoice total 128.40 USD', 180, 525);
  pctx.fillText('No cloud relay. Zero uploads.', 180, 590);
  pctx.fillText('Contact: billing@example.com', 180, 655);
  // Blue signature accent
  pctx.strokeStyle = '#1d4ed8';
  pctx.lineWidth = 5;
  pctx.beginPath();
  pctx.moveTo(190, 820);
  pctx.bezierCurveTo(260, 745, 340, 870, 430, 795);
  pctx.bezierCurveTo(490, 755, 540, 835, 620, 790);
  pctx.stroke();
  pctx.restore();
  const scanPhotoJpeg = pageCanvas.toBuffer('image/jpeg', { quality: 0.9 });
  fs.writeFileSync(path.join(SAMPLES_DIR, 'sample-document-page.jpg'), scanPhotoJpeg);

  // 2. Clean 2-page scanned PDF for OCR PDF testing (high-DPI crisp scanned text)
  const makeOcrPage = (title, lines) => {
    const c = createCanvas(1240, 1754);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f8f7f3';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#141413';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(title, 96, 170);
    ctx.fillStyle = '#c83e14';
    ctx.fillRect(96, 200, 1048, 5);
    ctx.fillStyle = '#1a1a18';
    ctx.font = '32px sans-serif';
    lines.forEach((line, idx) => {
      ctx.fillText(line, 96, 290 + idx * 64);
    });
    return c.toBuffer('image/jpeg', { quality: 0.9 });
  };
  const ocrPage1 = makeOcrPage('SCAN SAMPLE PAGE', [
    'Invoice Reference: INV-2026-0418',
    'Local camera and photo scans convert to searchable PDF.',
    'Invoice total 128.40 USD',
    'Payment terms: Net 30 days via wire transfer.',
    'No cloud relay. Zero uploads.',
  ]);
  const ocrPage2 = makeOcrPage('APPENDIX SUMMARY', [
    'Page two demonstrates multi-page browser OCR.',
    'Each word receives an invisible aligned text layer.',
    'Search and copy text directly in any PDF viewer.',
  ]);
  const scanDoc = await PDFDocument.create();
  for (const jpg of [ocrPage1, ocrPage2]) {
    const img = await scanDoc.embedJpg(jpg);
    const p = scanDoc.addPage([595.28, 841.89]);
    p.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
  }
  fs.writeFileSync(path.join(SAMPLES_DIR, 'sample-scanned.pdf'), await scanDoc.save());

  // 3. Rich interactive AcroForm sample showcasing text, dropdown, radio, checkbox & multiline
  const formDoc = await PDFDocument.create();
  const formPage = formDoc.addPage([595.28, 841.89]);
  const formFont = await formDoc.embedFont(StandardFonts.Helvetica);
  const formBold = await formDoc.embedFont(StandardFonts.HelveticaBold);
  formPage.drawText('Vendor Onboarding & Intake Form', { x: 56, y: 775, size: 20, font: formBold, color: rgb(0.08, 0.08, 0.07) });
  formPage.drawText('Complete all fields below and return a signed or flattened PDF copy.', { x: 56, y: 752, size: 10, font: formFont, color: rgb(0.35, 0.35, 0.32) });

  formPage.drawText('Full Name *', { x: 56, y: 706, size: 11, font: formBold });
  formPage.drawText('Work Email *', { x: 56, y: 660, size: 11, font: formBold });
  formPage.drawText('Department', { x: 56, y: 614, size: 11, font: formBold });
  formPage.drawText('Service Tier', { x: 56, y: 564, size: 11, font: formBold });
  formPage.drawText('Standard', { x: 186, y: 564, size: 10.5, font: formFont });
  formPage.drawText('Enterprise', { x: 294, y: 564, size: 10.5, font: formFont });
  formPage.drawText('Notes / Special Instructions', { x: 56, y: 516, size: 11, font: formBold });
  formPage.drawText('I confirm the details above are accurate', { x: 84, y: 398, size: 11, font: formFont });

  const form = formDoc.getForm();
  const nameField = form.createTextField('full_name');
  nameField.enableRequired();
  nameField.addToPage(formPage, { x: 162, y: 698, width: 340, height: 24, font: formFont, borderColor: rgb(0.6, 0.6, 0.58), backgroundColor: rgb(0.98, 0.98, 0.97) });

  const emailField = form.createTextField('email');
  emailField.enableRequired();
  emailField.addToPage(formPage, { x: 162, y: 652, width: 340, height: 24, font: formFont, borderColor: rgb(0.6, 0.6, 0.58), backgroundColor: rgb(0.98, 0.98, 0.97) });

  const deptField = form.createDropdown('department');
  deptField.addOptions(['Engineering', 'Design', 'Operations', 'Legal', 'Finance']);
  deptField.select('Engineering');
  deptField.addToPage(formPage, { x: 162, y: 606, width: 220, height: 24, font: formFont, borderColor: rgb(0.6, 0.6, 0.58), backgroundColor: rgb(0.98, 0.98, 0.97) });

  const tierField = form.createRadioGroup('service_tier');
  tierField.addOptionToPage('Standard', formPage, { x: 162, y: 560, width: 16, height: 16, borderColor: rgb(0.4, 0.4, 0.38) });
  tierField.addOptionToPage('Enterprise', formPage, { x: 270, y: 560, width: 16, height: 16, borderColor: rgb(0.4, 0.4, 0.38) });
  tierField.select('Enterprise');

  const notesField = form.createTextField('notes');
  notesField.enableMultiline();
  notesField.addToPage(formPage, { x: 56, y: 432, width: 446, height: 74, font: formFont, borderColor: rgb(0.6, 0.6, 0.58), backgroundColor: rgb(0.98, 0.98, 0.97) });

  const subscribe = form.createCheckBox('subscribe');
  subscribe.addToPage(formPage, { x: 56, y: 394, width: 18, height: 18, borderColor: rgb(0.4, 0.4, 0.38), backgroundColor: rgb(0.98, 0.98, 0.97) });
  fs.writeFileSync(path.join(SAMPLES_DIR, 'sample-form.pdf'), await formDoc.save());

  console.log('[generate-samples] Wrote sample-document-page.jpg, sample-scanned.pdf, sample-form.pdf');
}

generateSamplePortrait();
await generateSamplePdfs();
await generateScanFormSamples();
