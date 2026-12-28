import { PhotoSize, PresetSizeId } from '../types';

export const STANDARD_SIZES: PhotoSize[] = [
  {
    id: 'original',
    name: 'Original Ratio',
    shortLabel: 'Original Ratio',
    dimensionsLabel: 'Full photo',
    widthMm: 0,
    heightMm: 0,
    widthPx: 0,
    heightPx: 0,
    description: 'Full-resolution cutout keeping your photo’s original aspect ratio'
  },
  {
    id: 'stamp',
    name: 'Stamp Size (20 × 25 mm)',
    shortLabel: 'Stamp Size',
    dimensionsLabel: '20 × 25 mm',
    widthMm: 20,
    heightMm: 25,
    widthPx: Math.round((20 / 25.4) * 300), // 236 px
    heightPx: Math.round((25 / 25.4) * 300), // 295 px
    description: 'Pakistan & India forms — 236 × 295 px at 300 DPI'
  },
  {
    id: 'passport',
    name: 'Pakistani / UK Passport (35 × 45 mm)',
    shortLabel: 'Passport',
    dimensionsLabel: '35 × 45 mm',
    widthMm: 35,
    heightMm: 45,
    widthPx: Math.round((35 / 25.4) * 300), // 413 px
    heightPx: Math.round((45 / 25.4) * 300), // 531 px
    description: 'CNIC, Pakistani, UK & EU passport — 413 × 531 px at 300 DPI'
  },
  {
    id: 'us_visa',
    name: 'US / Visa Photo (2 × 2 inch)',
    shortLabel: 'US / Visa',
    dimensionsLabel: '2 × 2 inch',
    widthMm: 50.8,
    heightMm: 50.8,
    widthPx: 600,
    heightPx: 600,
    description: 'US Visa, OCI & square portals — 600 × 600 px at 300 DPI'
  }
];

export const PRINTABLE_STANDARD_SIZES = STANDARD_SIZES.filter((s) => s.id !== 'original');

export function convertToPixels(
  width: number,
  height: number,
  unit: 'mm' | 'cm' | 'inch' | 'px'
): { widthPx: number; heightPx: number } {
  const safeW = Number.isFinite(width) && width > 0 ? width : 35;
  const safeH = Number.isFinite(height) && height > 0 ? height : 45;

  switch (unit) {
    case 'mm':
      return {
        widthPx: Math.max(50, Math.min(4000, Math.round((safeW / 25.4) * 300))),
        heightPx: Math.max(50, Math.min(4000, Math.round((safeH / 25.4) * 300)))
      };
    case 'cm':
      return {
        widthPx: Math.max(50, Math.min(4000, Math.round((safeW / 2.54) * 300))),
        heightPx: Math.max(50, Math.min(4000, Math.round((safeH / 2.54) * 300)))
      };
    case 'inch':
      return {
        widthPx: Math.max(50, Math.min(4000, Math.round(safeW * 300))),
        heightPx: Math.max(50, Math.min(4000, Math.round(safeH * 300)))
      };
    case 'px':
    default:
      return {
        widthPx: Math.max(50, Math.min(4000, Math.round(safeW))),
        heightPx: Math.max(50, Math.min(4000, Math.round(safeH)))
      };
  }
}

export function resolveOutputDimensions(
  presetId: PresetSizeId,
  sourceWidth: number,
  sourceHeight: number,
  customWidth: number,
  customHeight: number,
  customUnit: 'mm' | 'cm' | 'inch' | 'px'
): { widthPx: number; heightPx: number; label: string } {
  if (presetId === 'original') {
    return {
      widthPx: Math.max(1, sourceWidth),
      heightPx: Math.max(1, sourceHeight),
      label: `Original (${sourceWidth} × ${sourceHeight} px)`
    };
  }

  if (presetId === 'custom') {
    const px = convertToPixels(customWidth, customHeight, customUnit);
    return {
      widthPx: px.widthPx,
      heightPx: px.heightPx,
      label: `Custom (${customWidth} × ${customHeight} ${customUnit})`
    };
  }

  const found = STANDARD_SIZES.find((s) => s.id === presetId) ?? STANDARD_SIZES[1];
  return {
    widthPx: found.widthPx,
    heightPx: found.heightPx,
    label: found.name
  };
}
