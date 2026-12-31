export type HelpCentreTabId = 'how-to-use' | 'how-to' | 'samples' | 'best-results' | 'faq';

export interface HelpCentreTabDef {
  id: HelpCentreTabId;
  label: string;
}

export const HELP_CENTRE_TABS: HelpCentreTabDef[] = [
  { id: 'how-to-use', label: 'How to Use' },
  { id: 'how-to', label: 'How To' },
  { id: 'samples', label: 'Samples' },
  { id: 'best-results', label: 'Best Results' },
  { id: 'faq', label: 'FAQ' }
];

export interface TimelineStepDef {
  id: 'upload' | 'background' | 'crop' | 'refine' | 'download';
  stepNumber: number;
  title: string;
  summary: string;
  detail: string;
}

export const TIMELINE_STEPS: TimelineStepDef[] = [
  {
    id: 'upload',
    stepNumber: 1,
    title: 'Upload a clear portrait',
    summary: 'Drop a JPG, PNG, or WebP photo — or paste from your clipboard.',
    detail: 'Orientation fixes automatically and your original resolution stays untouched.'
  },
  {
    id: 'background',
    stepNumber: 2,
    title: 'Clean cutout & backdrop',
    summary: 'Starts on Pure White after background removal so it works for most forms.',
    detail: 'Switch anytime to Light Blue, Dark Blue, Grey, Gradient, Custom Image, or Transparent.'
  },
  {
    id: 'crop',
    stepNumber: 3,
    title: 'Pick your exact size',
    summary: 'Stays at Original size until you choose a Stamp, Passport, Visa, or Exam preset.',
    detail: 'Drag to centre your head between the guide lines before moving on.'
  },
  {
    id: 'refine',
    stepNumber: 4,
    title: 'Fine-tune hair & edges',
    summary: 'Zoom up to 800% to erase stray specks or restore delicate strands.',
    detail: 'Edge cleanup defaults to 0 so natural hair stays soft unless you tweak it.'
  },
  {
    id: 'download',
    stepNumber: 5,
    title: 'Export or print sheets',
    summary: 'Save at full resolution, compress under a portal KB limit, or tile on 4×6 / A4.',
    detail: 'All exports use 300 DPI sizing with optional light-grey cut guides.'
  }
];

export type HowToCategory = 'All' | 'Background' | 'Sizes' | 'Edges' | 'Print' | 'Privacy';

export const HOW_TO_CATEGORIES: HowToCategory[] = [
  'All',
  'Background',
  'Sizes',
  'Edges',
  'Print',
  'Privacy'
];

export type HowToActionType = 'upload' | 'print' | 'student-hub' | 'us' | 'uk';

export interface HowToGuideDef {
  id: string;
  category: Exclude<HowToCategory, 'All'>;
  title: string;
  summary: string;
  keywords: string[];
  steps: string[];
  tryLabel: string;
  actionType: HowToActionType;
}

export const HOW_TO_GUIDES: HowToGuideDef[] = [
  {
    id: 'switch-white-blue',
    category: 'Background',
    title: 'Switch background to White or Light Blue',
    summary: 'Swap any cluttered room wall for a clean, flat studio colour in one tap.',
    keywords: ['white', 'blue', 'backdrop', 'wall', 'colour', 'color', 'transparent'],
    steps: [
      'Upload your portrait photo on the home screen.',
      'Cropzilly applies Pure White automatically right after cutout.',
      'Pick Light Blue, Dark Blue, Grey, Gradient, or Transparent inside Background Studio.'
    ],
    tryLabel: 'Try it',
    actionType: 'upload'
  },
  {
    id: 'stamp-20x25',
    category: 'Sizes',
    title: 'Make a 20×25 mm stamp photo',
    summary: 'Prepare crisp 236×295 px stamp photos for admission and job forms.',
    keywords: ['stamp', '20x25', '236', '295', 'form', 'admission', 'small'],
    steps: [
      'Upload your photo and wait for the cutout to finish.',
      'Open Crop, select the Stamp Size (20×25 mm) preset, and centre your head.',
      'Open Download to save JPG/PNG or compress under your portal KB limit.'
    ],
    tryLabel: 'Try it',
    actionType: 'upload'
  },
  {
    id: 'compress-under-50kb',
    category: 'Sizes',
    title: 'Shrink file size under 50 KB',
    summary: 'Meet strict exam and government upload limits without blurring your face.',
    keywords: ['kb', '50kb', '20kb', 'compress', 'limit', 'portal', 'hec', 'fpsc', 'ppsc', 'size'],
    steps: [
      'Finish your backdrop and crop so your photo matches the target ratio.',
      'Open the Download step and use the Portal File Size Limit control.',
      'Cropzilly lowers JPEG quality first and only shrinks dimensions if still over the limit.'
    ],
    tryLabel: 'Try it',
    actionType: 'student-hub'
  },
  {
    id: 'clean-hair-halos',
    category: 'Edges',
    title: 'Remove coloured glow around hair',
    summary: 'Polish green/blue wall bounce or tiny leftover specks between curls.',
    keywords: ['hair', 'halo', 'fringe', 'spill', 'erase', 'restore', 'brush', 'zoom'],
    steps: [
      'Open the Refine step after background removal completes.',
      'Raise Color Spill Removal gently to neutralise wall tint without thinning hair.',
      'Zoom to 200–400% and dab with Erase gap or Restore strand if a tiny bit needs help.'
    ],
    tryLabel: 'Try it',
    actionType: 'upload'
  },
  {
    id: 'print-sheet-4x6-a4',
    category: 'Print',
    title: 'Build an 8, 12, or 24 copy print sheet',
    summary: 'Tile your finished portrait neatly onto 4×6 or A4 photo paper at 300 DPI.',
    keywords: ['print', 'sheet', 'a4', '4x6', 'pdf', 'jpg', 'copies', 'cut guides'],
    steps: [
      'Click Print in the top bar (or inside the Download step after editing).',
      'Pick 4×6 inch or A4 paper and select how many copies to tile.',
      'Toggle light-grey cut guides on and export as JPG or PDF for printing.'
    ],
    tryLabel: 'Try it',
    actionType: 'print'
  },
  {
    id: 'us-passport-2x2',
    category: 'Sizes',
    title: 'Format a US 2×2 inch passport photo',
    summary: 'Use the dedicated square 600×600 px US layout with head-height guides.',
    keywords: ['us', 'ds-160', '2x2', '600', 'passport', 'visa', 'square'],
    steps: [
      'Open the US Photo page to pre-load 2×2 inch (600×600 px) guides.',
      'Upload a recent, unedited portrait taken facing straight ahead.',
      'Keep lighting, face, and edges natural — heavy edits can trigger rejection.'
    ],
    tryLabel: 'Try it',
    actionType: 'us'
  },
  {
    id: 'uk-passport-35x45',
    category: 'Sizes',
    title: 'Check UK 35×45 mm passport rules',
    summary: 'Keep framing natural and use the guide overlay for UK passport & visa uploads.',
    keywords: ['uk', '35x45', '413', '531', 'passport', 'visa', 'railcard'],
    steps: [
      'Open the UK Photo page to inspect exact 35×45 mm dimensions and guidelines.',
      'Check the Photo Report score for lighting, sharpness, and eye-line spacing.',
      'Always compare against GOV.UK guidance before submitting an official application.'
    ],
    tryLabel: 'Try it',
    actionType: 'uk'
  },
  {
    id: 'stay-on-device',
    category: 'Privacy',
    title: 'Understand on-device vs Cloud HD',
    summary: 'Know clearly when processing stays in your browser and when Cloud HD sends a photo.',
    keywords: ['privacy', 'private', 'cloud', 'hd', 'server', 'on-device', 'offline', 'upload'],
    steps: [
      'Standard (on-device) runs right inside your browser so your image stays on your device.',
      'Optional Max Quality (HD) sends your photo to a third-party cloud server for extra hair detail.',
      'Check the Details panel under the canvas anytime to see which engine actually ran.'
    ],
    tryLabel: 'Try it',
    actionType: 'upload'
  }
];

export function filterHowToGuides(
  guides: HowToGuideDef[],
  query: string,
  category: HowToCategory
): HowToGuideDef[] {
  const q = query.trim().toLowerCase();
  return guides.filter((g) => {
    if (category !== 'All' && g.category !== category) return false;
    if (!q) return true;
    const haystack = `${g.title} ${g.summary} ${g.category} ${g.keywords.join(' ')} ${g.steps.join(' ')}`.toLowerCase();
    return haystack.includes(q);
  });
}

export interface SampleCaseDef {
  id: 'white-id' | 'blue-stamp' | 'soft-edges';
  title: string;
  caption: string;
  beforePath: string;
  afterPath: string;
  beforeBg: string;
  afterBg: string;
  shirtColor: string;
  accentColor: string;
  hairStyle: 'short' | 'wavy' | 'hijab';
}

export const SAMPLE_CASES: SampleCaseDef[] = [
  {
    id: 'white-id',
    title: 'Room wall to Pure White',
    caption: 'Replaces uneven home wallpaper with a flat white backdrop.',
    beforePath: '/samples/white-id-before.jpg',
    afterPath: '/samples/white-id-after.jpg',
    beforeBg: '#cbd5e1',
    afterBg: '#ffffff',
    shirtColor: '#1e293b',
    accentColor: '#3b3bff',
    hairStyle: 'short'
  },
  {
    id: 'blue-stamp',
    title: 'Cluttered hall to Light Blue',
    caption: 'Separates dark shoulders cleanly on a classic stamp-photo blue.',
    beforePath: '/samples/blue-stamp-before.jpg',
    afterPath: '/samples/blue-stamp-after.jpg',
    beforeBg: '#d6d3d1',
    afterBg: '#dbeafe',
    shirtColor: '#0f172a',
    accentColor: '#00c6ff',
    hairStyle: 'wavy'
  },
  {
    id: 'soft-edges',
    title: 'Shadowed edge cleanup',
    caption: 'Keeps head covering and shoulder lines smooth against a neutral background.',
    beforePath: '/samples/soft-edges-before.jpg',
    afterPath: '/samples/soft-edges-after.jpg',
    beforeBg: '#e2e8f0',
    afterBg: '#f1f5f9',
    shirtColor: '#334155',
    accentColor: '#8b2cf5',
    hairStyle: 'hijab'
  }
];

export interface BestResultPairDef {
  id: 'wall' | 'light' | 'camera-height' | 'shirt-colour';
  topic: string;
  doTitle: string;
  doNote: string;
  dontTitle: string;
  dontNote: string;
}

export const BEST_RESULTS_PAIRS: BestResultPairDef[] = [
  {
    id: 'wall',
    topic: 'Wall',
    doTitle: 'Plain, even wall',
    doNote: 'Stand half a metre away from a flat wall so edges separate cleanly.',
    dontTitle: 'Busy shelves or curtains',
    dontNote: 'Objects close behind your head cause shadows and harder cutouts.'
  },
  {
    id: 'light',
    topic: 'Light',
    doTitle: 'Soft front window light',
    doNote: 'Face a window evenly so both cheeks and ears stay clearly lit.',
    dontTitle: 'Strong backlight or glare',
    dontNote: 'Bright lamps or windows behind you wash out hair outlines.'
  },
  {
    id: 'camera-height',
    topic: 'Camera height',
    doTitle: 'Eye-level straight lens',
    doNote: 'Hold the phone level with your eyes, shoulders square to the camera.',
    dontTitle: 'Tilted low or high angle',
    dontNote: 'Extreme angles warp face proportions and fail guide overlays.'
  },
  {
    id: 'shirt-colour',
    topic: 'Shirt colour',
    doTitle: 'Contrasting darker collar',
    doNote: 'Navy, charcoal, or dark tops stand out clearly on white or light blue.',
    dontTitle: 'White shirt on white wall',
    dontNote: 'Matching shoulder and wall colours make edges blend together.'
  }
];

export interface HelpFaqItemDef {
  id: string;
  question: string;
  answer: string;
}

export const HELP_FAQ_ITEMS: HelpFaqItemDef[] = [
  {
    id: 'cloud-hd-limits',
    question: 'Why does Cloud HD sometimes hit a limit or switch to on-device mode?',
    answer: 'Cloud HD uses a free public GPU demo hosted outside Cropzilly, which enforces shared daily run limits. When that quota is reached or the server is slow, Cropzilly automatically switches to an on-device engine so you can keep editing without waiting.'
  },
  {
    id: 'privacy-cloud-vs-device',
    question: 'Is my photo uploaded to a server?',
    answer: 'Standard on-device engines run inside your browser and keep your photo on your device. If Cloud HD runs (either automatically when available or when you click Max Quality), your photo is sent to a third-party cloud server for processing. Open Details under the preview anytime to check which engine ran.'
  },
  {
    id: 'on-device-hair',
    question: 'Does on-device mode handle hair as sharply as Cloud HD?',
    answer: 'Usually Cloud HD captures slightly finer flyaway strands, while on-device BiRefNet 512 gives clean everyday edges and BiRefNet 1024 (when WebGPU is available) improves detail further. On mobile with WebGPU, you can choose the larger download only when you want it.'
  },
  {
    id: 'official-rejection-risk',
    question: 'Could an edited passport or visa photo be rejected?',
    answer: 'Yes. Many government passport and visa portals prohibit heavy retouching, replaced backgrounds, beauty filters, or altered lighting. Use Cropzilly mostly for framing, size, and KB limits on strict official documents, and always compare your photo against the official agency rules before submitting.'
  },
  {
    id: 'exact-sizes-dpi',
    question: 'What sizes and DPI do exports use?',
    answer: 'Presets use exact 300 DPI pixel math — for example Stamp Size 20×25 mm is 236×295 px, Passport 35×45 mm is 413×531 px, and US 2×2 inch is 600×600 px. If you stay on Original, your export preserves your uploaded photo resolution.'
  },
  {
    id: 'under-50kb-quality',
    question: 'How does the under-50 KB compressor avoid ruining my photo?',
    answer: 'In the Download step, Cropzilly steps down JPEG compression quality gradually first so your portrait stays sharp, and only lowers pixel dimensions if quality adjustment alone cannot fit inside your chosen KB limit.'
  },
  {
    id: 'print-sheets-work',
    question: 'How do I print multiple copies without paying for separate layouts?',
    answer: 'Open the Print sheet tool to place 8, 12, or 24 copies onto a 4×6 inch or A4 canvas at 300 DPI with optional thin cut guides. Download as JPG or PDF and print at actual size (100% scale, no "fit to page").'
  },
  {
    id: 'mobile-support',
    question: 'Does Cropzilly work on phones and older browsers?',
    answer: 'Yes, it runs in modern Chrome, Safari, Edge, and Firefox on desktop and mobile. Very large models require more memory, so phones automatically use lighter defaults to stay responsive and avoid crashes.'
  }
];
