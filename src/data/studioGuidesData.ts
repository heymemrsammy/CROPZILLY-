export type StudioGuideId =
  | 'backgrounds-hex-strip'
  | 'dpi-sizing-autocenter'
  | 'hair-edge-cleanup'
  | 'kb-compressor-report'
  | 'print-sheet-generator'
  | 'upscaler-2k-4k';

export interface StudioGuideArticle {
  id: StudioGuideId;
  number: string;
  category: string;
  title: string;
  paragraphs: string[];
  highlights: string[];
  accentFrom: string;
  accentTo: string;
  borderGlowClass: string;
  badgeClass: string;
}

export interface GuideBgSwatch {
  id: 'white' | 'light-blue' | 'dark-blue';
  label: string;
  hex: string;
  isDark: boolean;
}

export interface GuideSizePreset {
  id: 'stamp' | 'passport' | 'us-visa';
  label: string;
  pxLabel: string;
  useLabel: string;
  frameW: number;
  frameH: number;
}

export interface GuideUpscaleTier {
  id: 'standard' | '2k' | '4k';
  label: string;
  dimension: string;
  modeNote: string;
  blurPx: number;
  contrast: number;
}

export const GUIDE_BG_SWATCHES: GuideBgSwatch[] = [
  { id: 'white', label: 'White', hex: '#FFFFFF', isDark: false },
  { id: 'light-blue', label: 'Light Blue', hex: '#E0F2FE', isDark: false },
  { id: 'dark-blue', label: 'Dark Blue', hex: '#1E3A8A', isDark: true }
];

export const GUIDE_SIZE_PRESETS: GuideSizePreset[] = [
  {
    id: 'stamp',
    label: '20×25 mm',
    pxLabel: '236 × 295 px · 300 DPI',
    useLabel: 'Stamp size & admission registers',
    frameW: 62,
    frameH: 78
  },
  {
    id: 'passport',
    label: '35×45 mm',
    pxLabel: '413 × 531 px · 300 DPI',
    useLabel: 'Passport, CNIC, UK & exam portals',
    frameW: 78,
    frameH: 100
  },
  {
    id: 'us-visa',
    label: '2×2 in',
    pxLabel: '600 × 600 px · 300 DPI',
    useLabel: 'US passport, DS-160 & OCI portals',
    frameW: 96,
    frameH: 96
  }
];

export const GUIDE_UPSCALE_TIERS: GuideUpscaleTier[] = [
  {
    id: 'standard',
    label: 'Standard',
    dimension: 'Base crop size',
    modeNote: 'Quick web preview',
    blurPx: 1.4,
    contrast: 0.94
  },
  {
    id: '2k',
    label: '2K',
    dimension: '2048 px max edge',
    modeNote: 'Fast & High modes',
    blurPx: 0.45,
    contrast: 1.03
  },
  {
    id: '4k',
    label: '4K',
    dimension: '4096 px max edge',
    modeNote: 'Ultra print clarity',
    blurPx: 0,
    contrast: 1.09
  }
];

export const STUDIO_GUIDE_ARTICLES: StudioGuideArticle[] = [
  {
    id: 'backgrounds-hex-strip',
    number: '01',
    category: 'Background Studio',
    title: 'Instant Studio Backgrounds, Custom Hex Colours & Name/Date Strips',
    paragraphs: [
      'Official forms rarely agree on one backdrop colour. Some passport offices require flat pure white, while regional ID cards, university portals, and job forms ask for light blue, dark blue, or neutral grey. Inside Cropzilly, switching backdrops happens live in your browser so you can compare flat solids, subtle studio gradients, or type an exact custom hex code when an application specifies a shade.',
      'For competitive exams and recruitment portals that demand printed details under your portrait, toggle on the Name & Date strip directly below the image. You get crisp, evenly padded typography integrated into the final export frame—no second photo editor or crooked text boxes needed.'
    ],
    highlights: [
      'One-tap White, Light Blue, Dark Blue & Grey solids',
      'Studio gradients and exact custom hex colour codes',
      'Official Name & Date strip tailored for exam forms'
    ],
    accentFrom: '#4f46e5',
    accentTo: '#0ea5e9',
    borderGlowClass: 'hover:shadow-[0_18px_40px_-18px_rgba(79,70,229,0.45),0_0_24px_-8px_rgba(14,165,233,0.4)]',
    badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-sky-300 border-indigo-400/30'
  },
  {
    id: 'dpi-sizing-autocenter',
    number: '02',
    category: 'Exact Framing',
    title: 'Exact 300 DPI Passport, Stamp & Visa Sizing with Auto-Center',
    paragraphs: [
      'Online portals validate pixel ratios while print shops measure physical millimetres. Cropzilly locks every export preset to true 300 DPI math: Stamp Size (20×25 mm at 236×295 px), Passport and CNIC (35×45 mm at 413×531 px), and US Passport/Visa (2×2 inch at 600×600 px). You can also enter custom dimensions in mm, cm, inches, or pixels for unusual school or corporate badge portals.',
      'Auto-Center aligns your head and shoulders inside the crop window so you start close to typical official framing guidelines. From there, fine-tune with Frame Zoom, rotate 90° for sideways phone captures, or dial in the Straighten slider to level tilted horizons without cutting off hair or chin.'
    ],
    highlights: [
      'Verified 300 DPI presets plus custom mm/cm/inch/px',
      'Auto-Center head framing with live proportion guide',
      'Frame Zoom, 90° rotate & precision Straighten slider'
    ],
    accentFrom: '#2563eb',
    accentTo: '#22d3ee',
    borderGlowClass: 'hover:shadow-[0_18px_40px_-18px_rgba(37,99,235,0.45),0_0_24px_-8px_rgba(34,211,238,0.4)]',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-cyan-300 border-sky-400/30'
  },
  {
    id: 'hair-edge-cleanup',
    number: '03',
    category: 'Edge Precision',
    title: 'Precision Hair Edge Cleanup, Color Spill Removal & Refine Brush',
    paragraphs: [
      'Automatic background removal works well on clean shoulders, yet curly hair, backlit flyaway strands, and coloured bedroom walls can leave faint colour halos behind. Cropzilly exposes dedicated controls—Hair Edge Cleanup, Softness, Hair Gap Cleaner, Fine Strands, and Color Spill Removal—so you can neutralize leftover wall tint around hair without eating into your hairline.',
      'When a tiny gap between strands or a stubborn shadow corner needs hands-on attention, switch to the Refine Brush. Erase Gap removes trapped background pockets while Restore Strand paints hair detail straight back onto the mask, all verifiable in real time with a crisp Before/After split comparison.'
    ],
    highlights: [
      'Hair Edge Cleanup, Softness, Gap Cleaner & Fine Strands',
      'Color Spill Removal reduces wall tint on hair only',
      'Manual Erase Gap & Restore Strand brushes with split compare'
    ],
    accentFrom: '#0ea5e9',
    accentTo: '#8b5cf6',
    borderGlowClass: 'hover:shadow-[0_18px_40px_-18px_rgba(14,165,233,0.42),0_0_24px_-8px_rgba(139,92,246,0.4)]',
    badgeClass: 'bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border-cyan-400/30'
  },
  {
    id: 'kb-compressor-report',
    number: '04',
    category: 'Portal Export',
    title: 'Portal KB Compressor (Under 50 KB) & Smart Photo Quality Report',
    paragraphs: [
      'Government, exam, and scholarship portals—including HEC, PPSC, FPSC, NUST, and regional job boards—often reject sharp phone photos simply because the file exceeds 50 KB or a custom KB ceiling. Cropzilly tunes JPEG compression quality progressively first, only adjusting scale as a last resort so faces and eyes stay crisp right below your exact target limit.',
      'Before downloading, review the built-in Photo Quality Report directly inside the workspace. It flags brightness balance, blur or low resolution, background evenness, and common passport compliance reminders so you can spot easy fixes before submitting your form.'
    ],
    highlights: [
      'Hit < 50 KB or custom KB caps without blurry faces',
      'Built for HEC, PPSC, FPSC, NUST & strict job portals',
      'Live Photo Report checks brightness, sharpness & framing'
    ],
    accentFrom: '#10b981',
    accentTo: '#0ea5e9',
    borderGlowClass: 'hover:shadow-[0_18px_40px_-18px_rgba(16,185,129,0.4),0_0_24px_-8px_rgba(14,165,233,0.35)]',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-400/30'
  },
  {
    id: 'print-sheet-generator',
    number: '05',
    category: 'Print Studio',
    title: 'Multi-Copy 4×6 & A4 Print Sheet Generator with Cut Guides',
    paragraphs: [
      'Paying studio rates for a single set of passport prints adds up quickly during admission or visa season. Cropzilly packs your finished 300 DPI portrait neatly onto standard 4×6 inch photo paper or full A4 sheets—arranging 8, 12, or 24 identical copies with balanced margins ready for a home printer or local print kiosk.',
      'Every tile carries subtle light-grey cutting guides so you can trim straight, uniform edges with scissors or a paper cutter in seconds. Export your sheet as a high-resolution JPG or print-ready PDF while keeping physical dimensions accurate down to the millimetre.'
    ],
    highlights: [
      'Auto-tiles 8, 12, or 24 copies onto 4×6 inch or A4 sheets',
      'Crisp 300 DPI spacing with thin light-grey cut guides',
      'Ready-to-print JPG or PDF output for home or shop printing'
    ],
    accentFrom: '#6366f1',
    accentTo: '#ec4899',
    borderGlowClass: 'hover:shadow-[0_18px_40px_-18px_rgba(99,102,241,0.42),0_0_24px_-8px_rgba(236,72,153,0.35)]',
    badgeClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-400/30'
  },
  {
    id: 'upscaler-2k-4k',
    number: '06',
    category: 'High-Res Output',
    title: 'On-Device 2K & 4K High-Resolution Upscaler (Fast, High & Ultra)',
    paragraphs: [
      'Older webcam snapshots, WhatsApp-forwarded portraits, and heavily cropped group photos often lose crispness when scaled up for large prints or sharp profile avatars. Cropzilly includes a tile-based on-device upscaler that lifts your portrait to 2K (2048 px) or 4K (4096 px) directly inside your browser—with no re-upload and no need to re-run background removal.',
      'Pick Fast mode for a quick clarity bump on mobile devices, High mode for balanced everyday detail, or Ultra mode when preparing maximum sharpness for studio-sized prints. Because processing happens tile by tile, even longer exports stay responsive and private right on your device.'
    ],
    highlights: [
      'Tile-based local upscaling to 2K (2048 px) & 4K (4096 px)',
      'Choose Fast, High, or Ultra clarity modes per photo',
      'Enhances sharpness without re-running background removal'
    ],
    accentFrom: '#3b82f6',
    accentTo: '#8b5cf6',
    borderGlowClass: 'hover:shadow-[0_18px_40px_-18px_rgba(59,130,246,0.42),0_0_24px_-8px_rgba(139,92,246,0.4)]',
    badgeClass: 'bg-blue-500/12 text-blue-700 dark:text-sky-300 border-blue-400/30'
  }
];

/** Pure helper: smoothly compute displayed KB value from 1188 down to 46 for compression progress [0..1]. */
export function interpolateCompressionKb(progress: number): number {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const eased = 1 - Math.pow(1 - clamped, 2.2);
  return Math.round(1188 - (1188 - 46) * eased);
}
