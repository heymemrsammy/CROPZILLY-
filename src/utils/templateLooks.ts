/**
 * Pure, DOM-free Photo Looks presets, 8-slider + strength math,
 * and on-device favourites persistence (IDs only, never photos).
 * Zero AI model calls, zero mask/face/clothes reshaping.
 */

export type PhotoLookId =
  | 'natural'
  | 'bright'
  | 'soft_light'
  | 'studio'
  | 'warm'
  | 'cool'
  | 'crisp'
  | 'matte'
  | 'bw'
  | 'vintage';

export interface TemplateLookSliders {
  brightness: number; // -50 .. +50
  contrast: number; // -50 .. +50
  saturation: number; // -100 .. +100
  warmth: number; // -50 .. +50
  tint: number; // -50 .. +50 (negative = green, positive = magenta)
  highlights: number; // -50 .. +50
  shadows: number; // -50 .. +50
  sharpness: number; // 0 .. 100
}

export interface TemplateLookState {
  templateId: PhotoLookId | null;
  strength: number; // 0 .. 100
  sliders: TemplateLookSliders;
}

export interface PhotoLookPreset {
  id: PhotoLookId;
  name: string;
  tagline: string;
  sliders: TemplateLookSliders;
}

export const DEFAULT_TEMPLATE_LOOK_SLIDERS: TemplateLookSliders = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  tint: 0,
  highlights: 0,
  shadows: 0,
  sharpness: 0
};

export const DEFAULT_TEMPLATE_LOOK_STATE: TemplateLookState = {
  templateId: null,
  strength: 80,
  sliders: { ...DEFAULT_TEMPLATE_LOOK_SLIDERS }
};

export const PHOTO_LOOK_PRESETS: PhotoLookPreset[] = [
  {
    id: 'natural',
    name: 'Natural',
    tagline: 'Balanced, true-to-life clarity',
    sliders: {
      brightness: 3,
      contrast: 6,
      saturation: 6,
      warmth: 2,
      tint: 0,
      highlights: 2,
      shadows: 8,
      sharpness: 12
    }
  },
  {
    id: 'bright',
    name: 'Bright',
    tagline: 'Lifted exposure with clean whites',
    sliders: {
      brightness: 16,
      contrast: 4,
      saturation: 5,
      warmth: 2,
      tint: 0,
      highlights: 6,
      shadows: 14,
      sharpness: 8
    }
  },
  {
    id: 'soft_light',
    name: 'Soft Light',
    tagline: 'Gentle shadow lift, low harshness',
    sliders: {
      brightness: 6,
      contrast: -6,
      saturation: 2,
      warmth: 5,
      tint: 1,
      highlights: -8,
      shadows: 20,
      sharpness: 0
    }
  },
  {
    id: 'studio',
    name: 'Studio',
    tagline: 'Clean key-light pop & crisp detail',
    sliders: {
      brightness: 6,
      contrast: 12,
      saturation: 7,
      warmth: 0,
      tint: 0,
      highlights: 6,
      shadows: 10,
      sharpness: 22
    }
  },
  {
    id: 'warm',
    name: 'Warm',
    tagline: 'Golden portrait tone',
    sliders: {
      brightness: 4,
      contrast: 4,
      saturation: 8,
      warmth: 22,
      tint: 4,
      highlights: 2,
      shadows: 6,
      sharpness: 6
    }
  },
  {
    id: 'cool',
    name: 'Cool',
    tagline: 'Crisp neutral-cool tone',
    sliders: {
      brightness: 2,
      contrast: 6,
      saturation: -6,
      warmth: -20,
      tint: -4,
      highlights: 4,
      shadows: 4,
      sharpness: 10
    }
  },
  {
    id: 'crisp',
    name: 'Crisp',
    tagline: 'Snappy contrast & fine edge punch',
    sliders: {
      brightness: 2,
      contrast: 16,
      saturation: 10,
      warmth: 0,
      tint: 0,
      highlights: 6,
      shadows: 4,
      sharpness: 44
    }
  },
  {
    id: 'matte',
    name: 'Matte',
    tagline: 'Lifted shadows & muted highlights',
    sliders: {
      brightness: 4,
      contrast: -14,
      saturation: -14,
      warmth: 4,
      tint: 2,
      highlights: -12,
      shadows: 18,
      sharpness: 0
    }
  },
  {
    id: 'bw',
    name: 'Black and White',
    tagline: 'Classic monochrome portrait',
    sliders: {
      brightness: 2,
      contrast: 14,
      saturation: -100,
      warmth: 0,
      tint: 0,
      highlights: 4,
      shadows: 6,
      sharpness: 18
    }
  },
  {
    id: 'vintage',
    name: 'Vintage',
    tagline: 'Warm nostalgic film fade',
    sliders: {
      brightness: 3,
      contrast: -8,
      saturation: -22,
      warmth: 22,
      tint: 6,
      highlights: -14,
      shadows: 12,
      sharpness: 0
    }
  }
];

export function getPhotoLookPresetById(id: PhotoLookId): PhotoLookPreset {
  return PHOTO_LOOK_PRESETS.find((p) => p.id === id) ?? PHOTO_LOOK_PRESETS[0];
}

export function createTemplateLookStateFromPreset(
  id: PhotoLookId,
  strength: number = 80
): TemplateLookState {
  const preset = getPhotoLookPresetById(id);
  return {
    templateId: preset.id,
    strength: clamp(Math.round(strength), 0, 100),
    sliders: { ...preset.sliders }
  };
}

export function hasActiveTemplateLook(state: TemplateLookState | null | undefined): boolean {
  if (!state || state.strength <= 0) return false;
  const s = state.sliders;
  return (
    s.brightness !== 0 ||
    s.contrast !== 0 ||
    s.saturation !== 0 ||
    s.warmth !== 0 ||
    s.tint !== 0 ||
    s.highlights !== 0 ||
    s.shadows !== 0 ||
    s.sharpness > 0
  );
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Apply all 8 template look sliders scaled by `strength` (0..100) to RGBA pixels.
 * Preserves alpha channel strictly untouched and never alters spatial geometry.
 */
export function applyTemplateLookToRgba(
  srcRgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  state: TemplateLookState
): Uint8ClampedArray {
  const n = width * height;
  if (n === 0 || !hasActiveTemplateLook(state)) {
    return srcRgba instanceof Uint8ClampedArray ? srcRgba : new Uint8ClampedArray(srcRgba);
  }

  const scale = clamp(state.strength, 0, 100) / 100;
  const sl = state.sliders;

  const brightnessOffset = sl.brightness * 1.45 * scale;
  const contrastNorm = (sl.contrast * scale) / 50; // -1 .. +1
  const contrastFactor = 1 + contrastNorm * 0.52;
  const satNorm = (sl.saturation * scale) / 100; // -1 .. +1
  const satFactor = satNorm >= 0 ? 1 + satNorm * 0.65 : Math.max(0, 1 + satNorm);
  const warmthShift = sl.warmth * 0.72 * scale;
  const tintShift = sl.tint * 0.55 * scale; // + = magenta
  const highlightsAdj = sl.highlights * 1.15 * scale;
  const shadowsAdj = sl.shadows * 1.15 * scale;
  const sharpAmount = (clamp(sl.sharpness, 0, 100) * scale) / 100;

  const out = new Uint8ClampedArray(srcRgba.length);

  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const a = srcRgba[p + 3];
    if (a === 0) {
      out[p] = srcRgba[p];
      out[p + 1] = srcRgba[p + 1];
      out[p + 2] = srcRgba[p + 2];
      out[p + 3] = 0;
      continue;
    }

    let r = srcRgba[p];
    let g = srcRgba[p + 1];
    let b = srcRgba[p + 2];

    // 1. Brightness
    r += brightnessOffset;
    g += brightnessOffset;
    b += brightnessOffset;

    // 2. Shadows / Highlights tonal curve weighted by pixel luminance
    if (shadowsAdj !== 0 || highlightsAdj !== 0) {
      const lum = clamp((0.299 * r + 0.587 * g + 0.114 * b) / 255, 0, 1);
      const shadowW = Math.pow(1 - lum, 1.65);
      const highlightW = Math.pow(lum, 1.65);
      const delta = shadowsAdj * shadowW + highlightsAdj * highlightW;
      r += delta;
      g += delta;
      b += delta;
    }

    // 3. Contrast around midpoint 128
    if (contrastFactor !== 1) {
      r = (r - 128) * contrastFactor + 128;
      g = (g - 128) * contrastFactor + 128;
      b = (b - 128) * contrastFactor + 128;
    }

    // 4. Warmth (amber <-> blue) and Tint (green <-> magenta)
    r += warmthShift + tintShift * 0.45;
    g -= tintShift * 0.75;
    b -= warmthShift - tintShift * 0.45;

    // 5. Saturation toward Rec.709 luminance
    if (satFactor !== 1) {
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      r = luma + (r - luma) * satFactor;
      g = luma + (g - luma) * satFactor;
      b = luma + (b - luma) * satFactor;
    }

    out[p] = clampByte(r);
    out[p + 1] = clampByte(g);
    out[p + 2] = clampByte(b);
    out[p + 3] = a;
  }

  // 6. Optional subtle unsharp mask sharpness
  if (sharpAmount > 0.01 && width >= 3 && height >= 3) {
    const amount = sharpAmount * 0.75;
    const baseCopy = new Uint8ClampedArray(out);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        if (baseCopy[idx + 3] === 0) continue;
        for (let c = 0; c < 3; c++) {
          const center = baseCopy[idx + c];
          const avgNeighbors =
            (baseCopy[idx - 4 + c] +
              baseCopy[idx + 4 + c] +
              baseCopy[idx - width * 4 + c] +
              baseCopy[idx + width * 4 + c]) *
            0.25;
          out[idx + c] = clampByte(center + (center - avgNeighbors) * amount);
        }
      }
    }
  }

  return out;
}

const FAVOURITES_STORAGE_KEY = 'stamp_studio_template_favourites_v1';

export function loadTemplateFavourites(): PhotoLookId[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(FAVOURITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validIds = new Set<string>(PHOTO_LOOK_PRESETS.map((p) => p.id));
    return parsed.filter((id): id is PhotoLookId => typeof id === 'string' && validIds.has(id));
  } catch {
    return [];
  }
}

export function saveTemplateFavourites(ids: PhotoLookId[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(FAVOURITES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    /* ignore storage errors */
  }
}

export function toggleTemplateFavouriteList(
  current: PhotoLookId[],
  id: PhotoLookId
): PhotoLookId[] {
  return current.includes(id)
    ? current.filter((x) => x !== id)
    : [...current, id];
}
