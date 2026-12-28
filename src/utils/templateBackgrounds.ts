/**
 * 20 code-drawn Canvas backgrounds grouped into 5 categories.
 * Pure procedural geometry & gradients — zero external or copyrighted images,
 * zero AI model calls, zero mask/face/clothes modification.
 */

export type BackgroundCategoryId =
  | 'studio'
  | 'gradient'
  | 'pattern'
  | 'texture'
  | 'professional';

export type BackgroundDesignId =
  // Studio (4)
  | 'grey_backdrop'
  | 'white_spotlight'
  | 'blue_studio'
  | 'dark_vignette'
  // Gradient (5)
  | 'sunset'
  | 'ocean'
  | 'mint'
  | 'purple'
  | 'peach'
  // Pattern (5)
  | 'soft_bokeh'
  | 'geometric'
  | 'wave_lines'
  | 'dots'
  | 'diagonal_stripes'
  // Texture (3)
  | 'paper'
  | 'fabric_canvas'
  | 'soft_wall'
  // Professional (3)
  | 'blurred_office'
  | 'blurred_library'
  | 'gold_on_black';

export interface BackgroundSliders {
  color: string; // Hex override tint / base color
  blur: number; // 0 .. 24 (proportional to canvas size)
  brightness: number; // -50 .. +50
  patternSize: number; // 10 .. 100
  shadow: boolean; // Optional soft shadow behind the person
}

export interface TemplateBackgroundState {
  backgroundId: BackgroundDesignId | null;
  sliders: BackgroundSliders;
}

export interface BackgroundDesignPreset {
  id: BackgroundDesignId;
  category: BackgroundCategoryId;
  name: string;
  defaultColor: string;
  defaultBlur: number;
  defaultPatternSize: number;
  supportsPatternSize: boolean;
  darkBackdrop: boolean;
}

export const BACKGROUND_CATEGORY_META: Record<
  BackgroundCategoryId,
  { label: string; count: number }
> = {
  studio: { label: 'Studio', count: 4 },
  gradient: { label: 'Gradient', count: 5 },
  pattern: { label: 'Pattern', count: 5 },
  texture: { label: 'Texture', count: 3 },
  professional: { label: 'Professional', count: 3 }
};

export const BACKGROUND_CATEGORY_ORDER: BackgroundCategoryId[] = [
  'studio',
  'gradient',
  'pattern',
  'texture',
  'professional'
];

export const BACKGROUND_COLOR_SWATCHES: string[] = [
  '#8C939D',
  '#E5E7EB',
  '#1D4ED8',
  '#0F172A',
  '#F97316',
  '#0284C7',
  '#10B981',
  '#7C3AED',
  '#FB923C',
  '#D6CBB8',
  '#78716C',
  '#D4AF37'
];

export const DEFAULT_BACKGROUND_SLIDERS: BackgroundSliders = {
  color: '#8C939D',
  blur: 0,
  brightness: 0,
  patternSize: 50,
  shadow: true
};

export const DEFAULT_TEMPLATE_BACKGROUND_STATE: TemplateBackgroundState = {
  backgroundId: null,
  sliders: { ...DEFAULT_BACKGROUND_SLIDERS }
};

export const BACKGROUND_DESIGN_PRESETS: BackgroundDesignPreset[] = [
  // Studio (4)
  { id: 'grey_backdrop', category: 'studio', name: 'Grey Backdrop', defaultColor: '#8C939D', defaultBlur: 0, defaultPatternSize: 50, supportsPatternSize: false, darkBackdrop: false },
  { id: 'white_spotlight', category: 'studio', name: 'White Spotlight', defaultColor: '#E5E7EB', defaultBlur: 0, defaultPatternSize: 55, supportsPatternSize: false, darkBackdrop: false },
  { id: 'blue_studio', category: 'studio', name: 'Blue Studio', defaultColor: '#1E5AA8', defaultBlur: 0, defaultPatternSize: 55, supportsPatternSize: false, darkBackdrop: true },
  { id: 'dark_vignette', category: 'studio', name: 'Dark Vignette', defaultColor: '#2B3445', defaultBlur: 0, defaultPatternSize: 50, supportsPatternSize: false, darkBackdrop: true },
  // Gradient (5)
  { id: 'sunset', category: 'gradient', name: 'Sunset', defaultColor: '#F97316', defaultBlur: 0, defaultPatternSize: 50, supportsPatternSize: false, darkBackdrop: false },
  { id: 'ocean', category: 'gradient', name: 'Ocean', defaultColor: '#0284C7', defaultBlur: 0, defaultPatternSize: 50, supportsPatternSize: false, darkBackdrop: true },
  { id: 'mint', category: 'gradient', name: 'Mint', defaultColor: '#10B981', defaultBlur: 0, defaultPatternSize: 50, supportsPatternSize: false, darkBackdrop: false },
  { id: 'purple', category: 'gradient', name: 'Purple', defaultColor: '#7C3AED', defaultBlur: 0, defaultPatternSize: 50, supportsPatternSize: false, darkBackdrop: true },
  { id: 'peach', category: 'gradient', name: 'Peach', defaultColor: '#FB923C', defaultBlur: 0, defaultPatternSize: 50, supportsPatternSize: false, darkBackdrop: false },
  // Pattern (5)
  { id: 'soft_bokeh', category: 'pattern', name: 'Soft Bokeh', defaultColor: '#3B82F6', defaultBlur: 2, defaultPatternSize: 50, supportsPatternSize: true, darkBackdrop: true },
  { id: 'geometric', category: 'pattern', name: 'Geometric', defaultColor: '#334155', defaultBlur: 0, defaultPatternSize: 50, supportsPatternSize: true, darkBackdrop: false },
  { id: 'wave_lines', category: 'pattern', name: 'Wave Lines', defaultColor: '#0E7490', defaultBlur: 0, defaultPatternSize: 50, supportsPatternSize: true, darkBackdrop: false },
  { id: 'dots', category: 'pattern', name: 'Dots', defaultColor: '#6366F1', defaultBlur: 0, defaultPatternSize: 45, supportsPatternSize: true, darkBackdrop: false },
  { id: 'diagonal_stripes', category: 'pattern', name: 'Diagonal Stripes', defaultColor: '#475569', defaultBlur: 0, defaultPatternSize: 45, supportsPatternSize: true, darkBackdrop: false },
  // Texture (3)
  { id: 'paper', category: 'texture', name: 'Paper', defaultColor: '#ECE4D3', defaultBlur: 0, defaultPatternSize: 45, supportsPatternSize: true, darkBackdrop: false },
  { id: 'fabric_canvas', category: 'texture', name: 'Fabric Canvas', defaultColor: '#D6D0C4', defaultBlur: 0, defaultPatternSize: 50, supportsPatternSize: true, darkBackdrop: false },
  { id: 'soft_wall', category: 'texture', name: 'Soft Wall', defaultColor: '#D8CFC2', defaultBlur: 1, defaultPatternSize: 55, supportsPatternSize: true, darkBackdrop: false },
  // Professional (3)
  { id: 'blurred_office', category: 'professional', name: 'Blurred Office', defaultColor: '#64748B', defaultBlur: 5, defaultPatternSize: 50, supportsPatternSize: false, darkBackdrop: false },
  { id: 'blurred_library', category: 'professional', name: 'Blurred Library', defaultColor: '#7C4A2D', defaultBlur: 5, defaultPatternSize: 50, supportsPatternSize: false, darkBackdrop: true },
  { id: 'gold_on_black', category: 'professional', name: 'Gold on Black', defaultColor: '#D4AF37', defaultBlur: 0, defaultPatternSize: 50, supportsPatternSize: true, darkBackdrop: true }
];

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function isValidHexColor(value: string | null | undefined): boolean {
  if (typeof value !== 'string') return false;
  return /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(value.trim());
}

function normalizeHex(hex: string, fallback: string): string {
  const raw = isValidHexColor(hex) ? hex.trim() : fallback;
  if (raw.length === 4) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`.toUpperCase();
  }
  return raw.toUpperCase();
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex, '#808080');
  const num = parseInt(norm.slice(1), 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbaStr(r: number, g: number, b: number, a: number): string {
  return `rgba(${Math.round(clamp(r, 0, 255))}, ${Math.round(clamp(g, 0, 255))}, ${Math.round(clamp(b, 0, 255))}, ${clamp(a, 0, 1).toFixed(3)})`;
}

function mixRgb(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number },
  t: number
): { r: number; g: number; b: number } {
  const k = clamp(t, 0, 1);
  return { r: a.r + (b.r - a.r) * k, g: a.g + (b.g - a.g) * k, b: a.b + (b.b - a.b) * k };
}

function shadeRgb(rgb: { r: number; g: number; b: number }, delta: number): string {
  const target = delta >= 0 ? { r: 255, g: 255, b: 255 } : { r: 0, g: 0, b: 0 };
  const out = mixRgb(rgb, target, Math.abs(delta));
  return rgbaStr(out.r, out.g, out.b, 1);
}

function rgbToHsl(rgb: { r: number; g: number; b: number }): { h: number; s: number; l: number } {
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: h / 6, s, l };
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hue = ((h % 1) + 1) % 1;
  if (s === 0) {
    const v = l * 255;
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let u = t;
    if (u < 0) u += 1;
    if (u > 1) u -= 1;
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  return {
    r: hue2rgb(hue + 1 / 3) * 255,
    g: hue2rgb(hue) * 255,
    b: hue2rgb(hue - 1 / 3) * 255
  };
}

function shiftHue(rgb: { r: number; g: number; b: number }, degDelta: number, satMul = 1, lightDelta = 0): string {
  const hsl = rgbToHsl(rgb);
  const out = hslToRgb(hsl.h + degDelta / 360, clamp(hsl.s * satMul, 0, 1), clamp(hsl.l + lightDelta, 0, 1));
  return rgbaStr(out.r, out.g, out.b, 1);
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function getBackgroundPresetById(id: BackgroundDesignId): BackgroundDesignPreset {
  return BACKGROUND_DESIGN_PRESETS.find((p) => p.id === id) ?? BACKGROUND_DESIGN_PRESETS[0];
}

export function clampBackgroundSliders(
  sliders: Partial<BackgroundSliders>,
  fallbackColor: string = DEFAULT_BACKGROUND_SLIDERS.color
): BackgroundSliders {
  return {
    color: normalizeHex(sliders.color ?? fallbackColor, fallbackColor),
    blur: Math.round(clamp(Number.isFinite(sliders.blur) ? (sliders.blur as number) : 0, 0, 24)),
    brightness: Math.round(clamp(Number.isFinite(sliders.brightness) ? (sliders.brightness as number) : 0, -50, 50)),
    patternSize: Math.round(clamp(Number.isFinite(sliders.patternSize) ? (sliders.patternSize as number) : 50, 10, 100)),
    shadow: Boolean(sliders.shadow)
  };
}

export function createBackgroundStateFromPreset(
  id: BackgroundDesignId,
  keepShadow: boolean = true
): TemplateBackgroundState {
  const preset = getBackgroundPresetById(id);
  return {
    backgroundId: preset.id,
    sliders: {
      color: preset.defaultColor,
      blur: preset.defaultBlur,
      brightness: 0,
      patternSize: preset.defaultPatternSize,
      shadow: keepShadow
    }
  };
}

export function hasActiveTemplateBackground(state: TemplateBackgroundState | null | undefined): boolean {
  return Boolean(state && state.backgroundId);
}

export function computePersonShadowParams(
  width: number,
  height: number
): {
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
} {
  const minDim = Math.max(1, Math.min(width, height));
  return {
    shadowColor: 'rgba(15, 23, 42, 0.34)',
    shadowBlur: Math.max(1.5, minDim * 0.048),
    shadowOffsetX: minDim * 0.012,
    shadowOffsetY: minDim * 0.022
  };
}

function drawDesignScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  id: BackgroundDesignId,
  sliders: BackgroundSliders
): void {
  const minDim = Math.max(1, Math.min(w, h));
  const maxDim = Math.max(w, h);
  const baseRgb = hexToRgb(sliders.color);
  const sizeFactor = clamp(sliders.patternSize / 50, 0.25, 2.0);

  switch (id) {
    case 'grey_backdrop': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, shadeRgb(baseRgb, 0.14));
      bg.addColorStop(0.55, shadeRgb(baseRgb, -0.02));
      bg.addColorStop(1, shadeRgb(baseRgb, -0.34));
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const spot = ctx.createRadialGradient(w * 0.5, h * 0.36, 0, w * 0.5, h * 0.38, maxDim * 0.62);
      spot.addColorStop(0, 'rgba(255,255,255,0.34)');
      spot.addColorStop(0.55, 'rgba(255,255,255,0.06)');
      spot.addColorStop(1, 'rgba(15,23,42,0.22)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'white_spotlight': {
      const lightBase = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.68);
      ctx.fillStyle = rgbaStr(lightBase.r, lightBase.g, lightBase.b, 1);
      ctx.fillRect(0, 0, w, h);

      const spot = ctx.createRadialGradient(w * 0.5, h * 0.32, 0, w * 0.5, h * 0.42, maxDim * 0.72);
      spot.addColorStop(0, 'rgba(255,255,255,0.96)');
      spot.addColorStop(0.55, rgbaStr(lightBase.r, lightBase.g, lightBase.b, 0.35));
      spot.addColorStop(1, shadeRgb(baseRgb, -0.22));
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'blue_studio': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, shadeRgb(baseRgb, 0.22));
      bg.addColorStop(0.5, shadeRgb(baseRgb, -0.08));
      bg.addColorStop(1, shadeRgb(baseRgb, -0.58));
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(w * 0.5, h * 0.38, 0, w * 0.5, h * 0.4, maxDim * 0.58);
      glow.addColorStop(0, rgbaStr(baseRgb.r + 75, baseRgb.g + 95, baseRgb.b + 120, 0.55));
      glow.addColorStop(0.6, rgbaStr(baseRgb.r, baseRgb.g, baseRgb.b, 0.12));
      glow.addColorStop(1, 'rgba(2, 6, 23, 0.42)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'dark_vignette': {
      const rad = ctx.createRadialGradient(w * 0.5, h * 0.38, minDim * 0.05, w * 0.5, h * 0.44, maxDim * 0.72);
      rad.addColorStop(0, shadeRgb(baseRgb, 0.18));
      rad.addColorStop(0.55, shadeRgb(baseRgb, -0.35));
      rad.addColorStop(1, shadeRgb(baseRgb, -0.78));
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'sunset': {
      const grad = ctx.createLinearGradient(0, 0, w * 0.4, h);
      grad.addColorStop(0, shiftHue(baseRgb, 18, 1.05, 0.16));
      grad.addColorStop(0.45, shadeRgb(baseRgb, 0.05));
      grad.addColorStop(1, shiftHue(baseRgb, -38, 0.95, -0.22));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const sun = ctx.createRadialGradient(w * 0.72, h * 0.24, 0, w * 0.72, h * 0.24, minDim * 0.65);
      sun.addColorStop(0, 'rgba(255, 244, 196, 0.65)');
      sun.addColorStop(1, 'rgba(255, 244, 196, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'ocean': {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, shiftHue(baseRgb, -28, 1.05, 0.22));
      grad.addColorStop(0.5, shadeRgb(baseRgb, -0.05));
      grad.addColorStop(1, shiftHue(baseRgb, 22, 1.1, -0.36));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const mist = ctx.createRadialGradient(w * 0.25, h * 0.2, 0, w * 0.25, h * 0.2, maxDim * 0.65);
      mist.addColorStop(0, 'rgba(224, 247, 250, 0.34)');
      mist.addColorStop(1, 'rgba(224, 247, 250, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'mint': {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, shadeRgb(mixRgb(baseRgb, { r: 236, g: 253, b: 245 }, 0.62), 0.12));
      grad.addColorStop(0.55, shadeRgb(mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.28), 0));
      grad.addColorStop(1, shiftHue(baseRgb, 24, 0.88, -0.18));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'purple': {
      const grad = ctx.createLinearGradient(0, 0, w * 0.8, h);
      grad.addColorStop(0, shiftHue(baseRgb, -26, 1.05, 0.16));
      grad.addColorStop(0.5, shadeRgb(baseRgb, -0.08));
      grad.addColorStop(1, shiftHue(baseRgb, 36, 1.1, -0.32));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const aura = ctx.createRadialGradient(w * 0.5, h * 0.32, 0, w * 0.5, h * 0.32, maxDim * 0.55);
      aura.addColorStop(0, 'rgba(244, 219, 255, 0.28)');
      aura.addColorStop(1, 'rgba(244, 219, 255, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'peach': {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, shadeRgb(mixRgb(baseRgb, { r: 255, g: 245, b: 235 }, 0.68), 0.08));
      grad.addColorStop(0.55, shadeRgb(mixRgb(baseRgb, { r: 255, g: 224, b: 204 }, 0.4), 0.02));
      grad.addColorStop(1, shiftHue(baseRgb, -18, 0.85, -0.08));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'soft_bokeh': {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, shadeRgb(baseRgb, -0.52));
      bg.addColorStop(0.55, shadeRgb(baseRgb, -0.22));
      bg.addColorStop(1, shadeRgb(baseRgb, -0.68));
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const rng = mulberry32(4207);
      for (let i = 0; i < 24; i++) {
        const cx = rng() * w;
        const cy = rng() * h;
        const r = minDim * (0.045 + rng() * 0.115) * sizeFactor;
        const alpha = 0.09 + rng() * 0.22;
        const tint = mixRgb(baseRgb, { r: 255, g: 250, b: 235 }, 0.35 + rng() * 0.6);
        const orb = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        orb.addColorStop(0, rgbaStr(tint.r, tint.g, tint.b, alpha * 0.9));
        orb.addColorStop(0.75, rgbaStr(tint.r, tint.g, tint.b, alpha * 0.5));
        orb.addColorStop(1, rgbaStr(tint.r, tint.g, tint.b, 0));
        ctx.fillStyle = orb;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'geometric': {
      const light = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.86);
      ctx.fillStyle = rgbaStr(light.r, light.g, light.b, 1);
      ctx.fillRect(0, 0, w, h);

      const step = Math.max(8, minDim * 0.16 * sizeFactor);
      const cols = Math.ceil(w / step) + 1;
      const rows = Math.ceil(h / step) + 1;
      const rng = mulberry32(9913);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * step;
          const y = r * step;
          ctx.fillStyle = rgbaStr(baseRgb.r, baseRgb.g, baseRgb.b, 0.04 + rng() * 0.1);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + step, y);
          ctx.lineTo(x, y + step);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = rgbaStr(baseRgb.r, baseRgb.g, baseRgb.b, 0.02 + rng() * 0.08);
          ctx.beginPath();
          ctx.moveTo(x + step, y);
          ctx.lineTo(x + step, y + step);
          ctx.lineTo(x, y + step);
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    }

    case 'wave_lines': {
      const light = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.84);
      ctx.fillStyle = rgbaStr(light.r, light.g, light.b, 1);
      ctx.fillRect(0, 0, w, h);

      const spacing = Math.max(6, minDim * 0.075 * sizeFactor);
      const amp = spacing * 0.42;
      const freq = (Math.PI * 2) / Math.max(24, w * 0.72);
      ctx.lineWidth = Math.max(1, minDim * 0.008 * Math.sqrt(sizeFactor));

      for (let y0 = -spacing; y0 <= h + spacing; y0 += spacing) {
        const phase = y0 * 0.03;
        ctx.strokeStyle = rgbaStr(baseRgb.r, baseRgb.g, baseRgb.b, 0.28);
        ctx.beginPath();
        for (let i = 0; i <= 28; i++) {
          const x = (i / 28) * w;
          const y = y0 + Math.sin(x * freq + phase) * amp;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    }

    case 'dots': {
      const light = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.86);
      ctx.fillStyle = rgbaStr(light.r, light.g, light.b, 1);
      ctx.fillRect(0, 0, w, h);

      const spacing = Math.max(6, minDim * 0.085 * sizeFactor);
      const radius = Math.max(1.2, spacing * 0.19);
      ctx.fillStyle = rgbaStr(baseRgb.r, baseRgb.g, baseRgb.b, 0.34);

      for (let row = -1; row <= Math.ceil(h / spacing) + 1; row++) {
        const offsetX = row % 2 === 0 ? 0 : spacing / 2;
        for (let col = -1; col <= Math.ceil(w / spacing) + 1; col++) {
          ctx.beginPath();
          ctx.arc(col * spacing + offsetX, row * spacing, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'diagonal_stripes': {
      const light = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.84);
      ctx.fillStyle = rgbaStr(light.r, light.g, light.b, 1);
      ctx.fillRect(0, 0, w, h);

      const stripeW = Math.max(5, minDim * 0.065 * sizeFactor);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((-35 * Math.PI) / 180);
      const diag = Math.hypot(w, h) * 1.1;
      ctx.fillStyle = rgbaStr(baseRgb.r, baseRgb.g, baseRgb.b, 0.18);
      for (let x = -diag; x < diag; x += stripeW * 2) {
        ctx.fillRect(x, -diag, stripeW, diag * 2);
      }
      ctx.restore();
      break;
    }

    case 'paper': {
      const paperBase = mixRgb(baseRgb, { r: 248, g: 244, b: 234 }, 0.55);
      ctx.fillStyle = rgbaStr(paperBase.r, paperBase.g, paperBase.b, 1);
      ctx.fillRect(0, 0, w, h);

      const rng = mulberry32(1337);
      const speckScale = Math.max(0.8, minDim * 0.004 * sizeFactor);
      for (let i = 0; i < 420; i++) {
        const x = rng() * w;
        const y = rng() * h;
        const r = speckScale * (0.4 + rng() * 1.1);
        ctx.fillStyle = rng() > 0.45
          ? rgbaStr(paperBase.r - 45, paperBase.g - 42, paperBase.b - 38, 0.08 + rng() * 0.12)
          : rgbaStr(255, 255, 255, 0.12 + rng() * 0.18);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineWidth = Math.max(0.6, minDim * 0.002 * Math.sqrt(sizeFactor));
      for (let i = 0; i < 80; i++) {
        const x = rng() * w;
        const y = rng() * h;
        const len = minDim * (0.025 + rng() * 0.05) * sizeFactor;
        const ang = rng() * Math.PI * 2;
        ctx.strokeStyle = rgbaStr(paperBase.r - 55, paperBase.g - 50, paperBase.b - 42, 0.12);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }
      break;
    }

    case 'fabric_canvas': {
      const cloth = mixRgb(baseRgb, { r: 230, g: 224, b: 212 }, 0.35);
      ctx.fillStyle = rgbaStr(cloth.r, cloth.g, cloth.b, 1);
      ctx.fillRect(0, 0, w, h);

      const pitch = Math.max(3, minDim * 0.018 * sizeFactor);
      const threadW = Math.max(1, pitch * 0.44);
      for (let y = 0; y < h; y += pitch) {
        ctx.fillStyle = rgbaStr(cloth.r - 28, cloth.g - 26, cloth.b - 24, 0.18);
        ctx.fillRect(0, y, w, threadW);
      }
      for (let x = 0; x < w; x += pitch) {
        ctx.fillStyle = rgbaStr(255, 255, 255, 0.14);
        ctx.fillRect(x, 0, threadW, h);
      }
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, minDim * 0.2, w * 0.5, h * 0.5, maxDim * 0.72);
      vig.addColorStop(0, 'rgba(255,255,255,0.12)');
      vig.addColorStop(1, 'rgba(15,23,42,0.18)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'soft_wall': {
      const wall = mixRgb(baseRgb, { r: 228, g: 220, b: 208 }, 0.42);
      ctx.fillStyle = rgbaStr(wall.r, wall.g, wall.b, 1);
      ctx.fillRect(0, 0, w, h);

      const rng = mulberry32(7721);
      for (let i = 0; i < 18; i++) {
        const cx = rng() * w;
        const cy = rng() * h;
        const r = minDim * (0.14 + rng() * 0.26) * Math.sqrt(sizeFactor);
        const darker = rng() > 0.5;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(
          0,
          darker
            ? rgbaStr(wall.r - 36, wall.g - 34, wall.b - 30, 0.2)
            : rgbaStr(wall.r + 30, wall.g + 28, wall.b + 24, 0.2)
        );
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      const wash = ctx.createLinearGradient(0, 0, w, h);
      wash.addColorStop(0, 'rgba(255,252,244,0.22)');
      wash.addColorStop(1, 'rgba(15,23,42,0.18)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'blurred_office': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, shadeRgb(mixRgb(baseRgb, { r: 226, g: 232, b: 240 }, 0.6), 0.14));
      bg.addColorStop(1, shadeRgb(baseRgb, -0.25));
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const winGrad = ctx.createLinearGradient(0, 0, w * 0.42, h * 0.72);
      winGrad.addColorStop(0, 'rgba(248, 252, 255, 0.88)');
      winGrad.addColorStop(1, 'rgba(203, 213, 225, 0.36)');
      ctx.fillStyle = winGrad;
      ctx.fillRect(w * 0.04, h * 0.05, w * 0.38, h * 0.62);

      ctx.fillStyle = rgbaStr(baseRgb.r - 30, baseRgb.g - 25, baseRgb.b - 20, 0.38);
      ctx.fillRect(w * 0.22, h * 0.05, w * 0.025, h * 0.62);
      ctx.fillRect(w * 0.04, h * 0.34, w * 0.38, h * 0.025);

      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(w * 0.56, h * 0.08, w * 0.34, h * 0.07);
      ctx.fillStyle = rgbaStr(baseRgb.r - 20, baseRgb.g - 15, baseRgb.b - 10, 0.32);
      ctx.fillRect(w * 0.52, h * 0.26, w * 0.42, h * 0.48);

      ctx.fillStyle = shadeRgb(baseRgb, -0.35);
      ctx.fillRect(0, h * 0.74, w, h * 0.26);

      ctx.fillStyle = 'rgba(22, 101, 52, 0.42)';
      ctx.beginPath();
      ctx.ellipse(w * 0.86, h * 0.62, w * 0.12, h * 0.18, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(w * 0.78, h * 0.67, w * 0.08, h * 0.12, 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'blurred_library': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, shadeRgb(baseRgb, -0.28));
      bg.addColorStop(1, shadeRgb(baseRgb, -0.72));
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const rng = mulberry32(2025);
      const bookColors = ['#8B2635', '#2E4057', '#C59B27', '#3D5A45', '#7C4A2D', '#6D3B47', '#A67B5B', '#4A5568'];
      const shelfH = h / 5;

      for (let r = 0; r < 5; r++) {
        const yTop = r * shelfH;
        ctx.fillStyle = 'rgba(15, 10, 8, 0.35)';
        ctx.fillRect(0, yTop + shelfH * 0.08, w, shelfH * 0.82);

        let x = 0;
        while (x < w) {
          const bw = Math.max(4, w * (0.045 + rng() * 0.055));
          const bh = shelfH * (0.58 + rng() * 0.24);
          const colRgb = mixRgb(hexToRgb(bookColors[Math.floor(rng() * bookColors.length)]), baseRgb, 0.28);
          ctx.fillStyle = rgbaStr(colRgb.r, colRgb.g, colRgb.b, 0.88);
          ctx.fillRect(x, yTop + shelfH * 0.88 - bh, bw - Math.max(1, w * 0.005), bh);
          x += bw;
        }
        ctx.fillStyle = shadeRgb(baseRgb, -0.45);
        ctx.fillRect(0, yTop + shelfH * 0.88, w, shelfH * 0.12);
      }

      const lamp = ctx.createRadialGradient(w * 0.25, h * 0.22, 0, w * 0.25, h * 0.22, maxDim * 0.58);
      lamp.addColorStop(0, 'rgba(255, 214, 150, 0.36)');
      lamp.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'gold_on_black': {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.5, maxDim * 0.72);
      bg.addColorStop(0, '#1F242D');
      bg.addColorStop(0.55, '#0F1218');
      bg.addColorStop(1, '#050608');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const rng = mulberry32(8881);
      const sheen = ctx.createRadialGradient(w * 0.5, h * 0.28, 0, w * 0.5, h * 0.32, maxDim * 0.55);
      sheen.addColorStop(0, rgbaStr(baseRgb.r, baseRgb.g, baseRgb.b, 0.18));
      sheen.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);

      const inset = Math.max(4, minDim * 0.055);
      const gap = Math.max(2, minDim * 0.022);
      const lineW = Math.max(1, minDim * 0.008 * Math.sqrt(sizeFactor));

      const metal = ctx.createLinearGradient(0, 0, w, h);
      metal.addColorStop(0, shadeRgb(baseRgb, 0.35));
      metal.addColorStop(0.5, shadeRgb(baseRgb, -0.05));
      metal.addColorStop(1, shadeRgb(baseRgb, 0.28));

      ctx.strokeStyle = metal;
      ctx.lineWidth = lineW;
      ctx.strokeRect(inset, inset, Math.max(1, w - inset * 2), Math.max(1, h - inset * 2));

      ctx.lineWidth = Math.max(0.75, lineW * 0.55);
      ctx.strokeRect(inset + gap, inset + gap, Math.max(1, w - (inset + gap) * 2), Math.max(1, h - (inset + gap) * 2));

      for (let i = 0; i < 26; i++) {
        const dx = rng() * w;
        const dy = rng() * h;
        const dr = Math.max(0.8, minDim * (0.003 + rng() * 0.008) * sizeFactor);
        ctx.fillStyle = rgbaStr(baseRgb.r, baseRgb.g, baseRgb.b, 0.16 + rng() * 0.26);
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
}

function applyBrightnessOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, brightness: number): void {
  const b = clamp(brightness, -50, 50);
  if (b === 0) return;
  if (b > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${((b / 50) * 0.42).toFixed(3)})`;
  } else {
    ctx.fillStyle = `rgba(0, 0, 0, ${((Math.abs(b) / 50) * 0.48).toFixed(3)})`;
  }
  ctx.fillRect(0, 0, w, h);
}

export function drawCodeBackgroundOnContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: TemplateBackgroundState
): void {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  if (!state.backgroundId) return;

  const preset = getBackgroundPresetById(state.backgroundId);
  const sliders = clampBackgroundSliders(state.sliders, preset.defaultColor);

  ctx.save();
  try {
    if (sliders.blur > 0 && typeof document !== 'undefined') {
      const minDim = Math.max(1, Math.min(w, h));
      const scaledBlurPx = Math.max(0.5, (sliders.blur / 24) * minDim * 0.09);
      const pad = Math.ceil(scaledBlurPx * 2.2);

      const off = document.createElement('canvas');
      off.width = w + pad * 2;
      off.height = h + pad * 2;
      const oCtx = off.getContext('2d');
      if (oCtx) {
        oCtx.save();
        oCtx.translate(pad, pad);
        drawDesignScene(oCtx, w, h, preset.id, sliders);
        oCtx.restore();

        drawDesignScene(ctx, w, h, preset.id, sliders);
        if ('filter' in ctx) {
          (ctx as CanvasRenderingContext2D & { filter: string }).filter = `blur(${scaledBlurPx.toFixed(2)}px)`;
          ctx.drawImage(off, -pad, -pad);
          (ctx as CanvasRenderingContext2D & { filter: string }).filter = 'none';
        }
      } else {
        drawDesignScene(ctx, w, h, preset.id, sliders);
      }
    } else {
      drawDesignScene(ctx, w, h, preset.id, sliders);
    }

    applyBrightnessOverlay(ctx, w, h, sliders.brightness);
  } finally {
    ctx.restore();
  }
}

const BG_FAVOURITES_STORAGE_KEY = 'stamp_studio_background_favourites_v1';

export function loadBackgroundFavourites(): BackgroundDesignId[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(BG_FAVOURITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validIds = new Set<string>(BACKGROUND_DESIGN_PRESETS.map((p) => p.id));
    return parsed.filter((id): id is BackgroundDesignId => typeof id === 'string' && validIds.has(id));
  } catch {
    return [];
  }
}

export function saveBackgroundFavourites(ids: BackgroundDesignId[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(BG_FAVOURITES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    /* ignore storage errors */
  }
}

export function toggleBackgroundFavouriteList(
  current: BackgroundDesignId[],
  id: BackgroundDesignId
): BackgroundDesignId[] {
  return current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
}
