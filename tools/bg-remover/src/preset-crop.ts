export type CropPresetId =
  | 'original'
  | 'auto-trim'
  | 'amazon'
  | 'passport-us'
  | 'passport-eu'
  | 'linkedin'
  | 'instagram'
  | 'youtube';

export interface CropPresetSpec {
  id: CropPresetId;
  label: string;
  targetWidth?: number;
  targetHeight?: number;
  defaultFillRatio: number;
  defaultBg?: string;
  note: string;
}

export const CROP_PRESETS: CropPresetSpec[] = [
  { id: 'original', label: 'Original', defaultFillRatio: 1, note: 'Native resolution' },
  { id: 'auto-trim', label: 'Auto-Trim Tight', defaultFillRatio: 0.96, note: 'Crop to subject bounds' },
  { id: 'amazon', label: 'Amazon / Shopify 2000×2000', targetWidth: 2000, targetHeight: 2000, defaultFillRatio: 0.85, defaultBg: '#ffffff', note: '85% fill · #FFFFFF' },
  { id: 'passport-us', label: 'US Passport 2×2"', targetWidth: 600, targetHeight: 600, defaultFillRatio: 0.82, defaultBg: '#ffffff', note: '600×600 · #FFFFFF' },
  { id: 'passport-eu', label: 'Passport 35×45mm', targetWidth: 413, targetHeight: 531, defaultFillRatio: 0.84, defaultBg: '#ffffff', note: '413×531 · #FFFFFF' },
  { id: 'linkedin', label: 'LinkedIn 800×800', targetWidth: 800, targetHeight: 800, defaultFillRatio: 0.86, defaultBg: '#e2e8f0', note: '800×800 square' },
  { id: 'instagram', label: 'Instagram 1080×1080', targetWidth: 1080, targetHeight: 1080, defaultFillRatio: 0.86, note: '1:1 feed post' },
  { id: 'youtube', label: 'YouTube 1280×720', targetWidth: 1280, targetHeight: 720, defaultFillRatio: 0.9, note: '16:9 thumbnail' },
];

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function detectSubjectBounds(alpha: Uint8ClampedArray, width: number, height: number, threshold = 24): BoundingBox {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (alpha[row + x] >= threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { x: 0, y: 0, width, height };
  }

  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

export function computePresetPlacement(
  srcW: number,
  srcH: number,
  bounds: BoundingBox,
  preset: CropPresetSpec,
  paddingPct = 15
): { canvasW: number; canvasH: number; dx: number; dy: number; dw: number; dh: number } {
  if (preset.id === 'original') {
    return { canvasW: srcW, canvasH: srcH, dx: 0, dy: 0, dw: srcW, dh: srcH };
  }

  if (preset.id === 'auto-trim') {
    const padPx = Math.round((Math.max(bounds.width, bounds.height) * Math.max(0, Math.min(35, paddingPct))) / 100);
    const cw = Math.max(1, bounds.width + padPx * 2);
    const ch = Math.max(1, bounds.height + padPx * 2);
    return {
      canvasW: cw,
      canvasH: ch,
      dx: padPx - bounds.x,
      dy: padPx - bounds.y,
      dw: srcW,
      dh: srcH,
    };
  }

  if (!preset.targetWidth || !preset.targetHeight) {
    return { canvasW: srcW, canvasH: srcH, dx: 0, dy: 0, dw: srcW, dh: srcH };
  }

  const cw = preset.targetWidth;
  const ch = preset.targetHeight;
  const fillRatio = Math.max(0.45, Math.min(0.96, 1 - paddingPct / 100));

  const scaleX = (cw * fillRatio) / Math.max(1, bounds.width);
  const scaleY = (ch * fillRatio) / Math.max(1, bounds.height);
  const scale = Math.min(scaleX, scaleY);

  const dw = srcW * scale;
  const dh = srcH * scale;
  const centerX = bounds.x + bounds.width / 2;
  const centerY = bounds.y + bounds.height / 2;

  const dx = cw / 2 - centerX * scale;
  // Slightly lift passports/headshots for natural crown headroom
  const verticalBias = preset.id.startsWith('passport') || preset.id === 'linkedin' ? ch * 0.04 : 0;
  const dy = ch / 2 - centerY * scale + verticalBias;

  return { canvasW: cw, canvasH: ch, dx, dy, dw, dh };
}
