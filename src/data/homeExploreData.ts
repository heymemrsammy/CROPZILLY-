import type { BgColorType, PresetSizeId } from '../types';

export interface BentoFeatureDef {
  id: 'cutout' | 'backdrop' | 'hair' | 'sizes' | 'compress' | 'print';
  title: string;
  description: string;
  meta: string;
  spanClass: string;
}

export const BENTO_FEATURES: BentoFeatureDef[] = [
  {
    id: 'cutout',
    title: 'Background removal with honest fallback',
    description:
      'Tries Cloud HD first when quota is available, then runs on-device BiRefNet 1024 (WebGPU), BiRefNet 512, or MediaPipe right in your browser.',
    meta: 'Automatic engine fallback · Cancel anytime',
    spanClass: 'md:col-span-2 lg:col-span-2'
  },
  {
    id: 'backdrop',
    title: 'Pure White default backdrop',
    description:
      'Starts on #FFFFFF after cutout and switches cleanly to Light Blue, Dark Blue, Grey, Gradient, Custom Image, or Transparent PNG.',
    meta: 'Instant live preview',
    spanClass: 'md:col-span-1 lg:col-span-1'
  },
  {
    id: 'hair',
    title: 'Precision hair & edge brushes',
    description:
      'Zoom up to 800% to erase stray background specks or restore delicate strands. Edge cleanup defaults to 0 so hair stays natural.',
    meta: '1 px brush · Undo & redo',
    spanClass: 'md:col-span-1 lg:col-span-1'
  },
  {
    id: 'sizes',
    title: 'Exact 300 DPI crop presets',
    description:
      'Frame Stamp, Passport, US Visa, Saudi Iqama, or custom mm/cm/inch/px dimensions with head-height guides before exporting.',
    meta: 'Stamp · Passport · Custom',
    spanClass: 'md:col-span-1 lg:col-span-1'
  },
  {
    id: 'compress',
    title: 'Target KB portal compressor',
    description:
      'Dial in a maximum file size such as 50 KB. JPEG quality lowers first so your face stays as sharp as the limit allows.',
    meta: 'JPG · PNG · WebP',
    spanClass: 'md:col-span-1 lg:col-span-1'
  },
  {
    id: 'print',
    title: 'Multi-copy print sheets',
    description:
      'Arrange 8, 12, or 24 photos onto 4×6 inch or A4 paper at 300 DPI with optional light-grey cutting guides for home or shop printing.',
    meta: 'JPG & PDF export',
    spanClass: 'md:col-span-2 lg:col-span-3'
  }
];

export type FinderNeedId = 'job' | 'passport' | 'student-id' | 'cv' | 'print';

export interface FinderNeedDef {
  id: FinderNeedId;
  label: string;
  subtitle: string;
  presetLabel: string;
  presetId: PresetSizeId | null;
  bgColor: BgColorType | null;
  action: 'preset-upload' | 'print-studio' | 'student-hub';
  summary: string;
}

export const FINDER_NEEDS: FinderNeedDef[] = [
  {
    id: 'job',
    label: 'Job',
    subtitle: 'Online job & recruitment forms',
    presetLabel: 'Stamp · 20 × 25 mm',
    presetId: 'stamp',
    bgColor: 'white',
    action: 'preset-upload',
    summary: 'Sets Stamp Size (236 × 295 px at 300 DPI) on Pure White so you can upload and compress under portal KB limits.'
  },
  {
    id: 'passport',
    label: 'Passport',
    subtitle: 'UK, EU, Pakistan & general renewals',
    presetLabel: 'Passport · 35 × 45 mm',
    presetId: 'passport',
    bgColor: 'white',
    action: 'preset-upload',
    summary: 'Sets 35 × 45 mm (413 × 531 px at 300 DPI) on Pure White. Always confirm official rules before submitting.'
  },
  {
    id: 'student-id',
    label: 'Student ID',
    subtitle: 'University, admission & exam portals',
    presetLabel: 'Student Hub presets',
    presetId: null,
    bgColor: null,
    action: 'student-hub',
    summary: 'Opens Student Hub to pick exact country exams, admission forms, and visa photo guides.'
  },
  {
    id: 'cv',
    label: 'CV',
    subtitle: 'Clean headshot for resumes & profiles',
    presetLabel: 'Original ratio',
    presetId: 'original',
    bgColor: 'lightblue',
    action: 'preset-upload',
    summary: 'Keeps your full original framing with Passport Light Blue so your headshot stays sharp and balanced.'
  },
  {
    id: 'print',
    label: 'Print',
    subtitle: '8, 12, or 24 copies on photo paper',
    presetLabel: 'Print Studio · 4×6 / A4',
    presetId: 'passport',
    bgColor: 'white',
    action: 'print-studio',
    summary: 'Opens Print Studio to arrange multiple 300 DPI copies with light-grey cutting guides.'
  }
];

export interface QuizQuestionDef {
  id: string;
  question: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  explanation: string;
}

export const PHOTO_TIPS_QUIZ: QuizQuestionDef[] = [
  {
    id: 'q-wall',
    question: 'Which wall gives the cleanest cutout around your hair and ears?',
    options: [
      { id: 'a', label: 'A plain, matte wall about half a metre behind you' },
      { id: 'b', label: 'Directly in front of patterned curtains or shelves' },
      { id: 'c', label: 'Right against a sunlit glass window' }
    ],
    correctOptionId: 'a',
    explanation:
      'Standing slightly away from a plain, even wall reduces harsh shadows and helps both cloud and on-device models trace fine hair edges.'
  },
  {
    id: 'q-light',
    question: 'Where should your main light source sit when taking a portrait?',
    options: [
      { id: 'a', label: 'Behind your head for a bright outline' },
      { id: 'b', label: 'In front of you, lighting both cheeks evenly' },
      { id: 'c', label: 'Directly above your forehead in a dark room' }
    ],
    correctOptionId: 'b',
    explanation:
      'Soft front lighting from a window keeps skin tones natural and avoids side shadows or glare that confuse background removal.'
  },
  {
    id: 'q-shirt',
    question: 'What clothing colour works best if your finished photo uses a Pure White background?',
    options: [
      { id: 'a', label: 'A plain white shirt matching the wall' },
      { id: 'b', label: 'A darker or contrasting solid collar' },
      { id: 'c', label: 'A shimmering metallic jacket' }
    ],
    correctOptionId: 'b',
    explanation:
      'A darker, solid top creates clear contrast against Pure White so shoulders do not blend into the backdrop.'
  },
  {
    id: 'q-height',
    question: 'At what height should you hold the camera?',
    options: [
      { id: 'a', label: 'Below your chin looking upward' },
      { id: 'b', label: 'High above your head tilted down' },
      { id: 'c', label: 'Level with your eyes, straight on' }
    ],
    correctOptionId: 'c',
    explanation:
      'An eye-level lens keeps your face proportions natural and helps you align your head comfortably between passport guide lines.'
  }
];

export interface SizeExplorerPresetDef {
  id: 'stamp' | 'id_card' | 'passport' | 'saudi_iqama' | 'us_visa';
  label: string;
  mmLabel: string;
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
  typicalKbRange: string;
  typicalUse: string;
  presetToOpen: PresetSizeId;
}

export const SIZE_EXPLORER_PRESETS: SizeExplorerPresetDef[] = [
  {
    id: 'stamp',
    label: 'Stamp',
    mmLabel: '20 × 25 mm',
    widthMm: 20,
    heightMm: 25,
    widthPx: Math.round((20 / 25.4) * 300), // 236
    heightPx: Math.round((25 / 25.4) * 300), // 295
    typicalKbRange: 'Under 50 KB',
    typicalUse: 'Admission registers, job & stamp-size forms',
    presetToOpen: 'stamp'
  },
  {
    id: 'id_card',
    label: 'Student ID',
    mmLabel: '25 × 35 mm',
    widthMm: 25,
    heightMm: 35,
    widthPx: Math.round((25 / 25.4) * 300), // 295
    heightPx: Math.round((35 / 25.4) * 300), // 413
    typicalKbRange: 'Under 50–100 KB',
    typicalUse: 'Student cards, office badges & transit passes',
    presetToOpen: 'custom'
  },
  {
    id: 'passport',
    label: 'Passport',
    mmLabel: '35 × 45 mm',
    widthMm: 35,
    heightMm: 45,
    widthPx: Math.round((35 / 25.4) * 300), // 413
    heightPx: Math.round((45 / 25.4) * 300), // 531
    typicalKbRange: '50–200 KB',
    typicalUse: 'UK, EU, Pakistan & general passport portals',
    presetToOpen: 'passport'
  },
  {
    id: 'saudi_iqama',
    label: 'Saudi Iqama',
    mmLabel: '40 × 60 mm',
    widthMm: 40,
    heightMm: 60,
    widthPx: Math.round((40 / 25.4) * 300), // 472
    heightPx: Math.round((60 / 25.4) * 300), // 709
    typicalKbRange: '50–150 KB',
    typicalUse: 'Saudi & Gulf tall portrait documents',
    presetToOpen: 'custom'
  },
  {
    id: 'us_visa',
    label: 'US / Visa',
    mmLabel: '50.8 × 50.8 mm (2 × 2 in)',
    widthMm: 50.8,
    heightMm: 50.8,
    widthPx: 600,
    heightPx: 600,
    typicalKbRange: 'Under 240 KB',
    typicalUse: 'US Visa, OCI & square portrait portals',
    presetToOpen: 'us_visa'
  }
];

/** Scale physical mm cleanly into preview pixels relative to the largest preset so sizes compare accurately. */
export function computeScaleBoxPx(
  widthMm: number,
  heightMm: number,
  maxPreviewPx: number = 176
): { w: number; h: number } {
  const MAX_REF_MM = 60; // tallest preset (Saudi Iqama 60 mm) defines the shared scale
  const scale = maxPreviewPx / MAX_REF_MM;
  return {
    w: Math.max(40, Math.round(widthMm * scale)),
    h: Math.max(40, Math.round(heightMm * scale))
  };
}

/** Compute quiz score and honest feedback string. */
export function scorePhotoQuiz(answers: Record<string, string>): {
  correct: number;
  total: number;
  summary: string;
} {
  const total = PHOTO_TIPS_QUIZ.length;
  let correct = 0;
  for (const q of PHOTO_TIPS_QUIZ) {
    if (answers[q.id] === q.correctOptionId) correct += 1;
  }
  if (correct === total) {
    return { correct, total, summary: 'All four right. Your setup will give clean hair and shoulder edges.' };
  }
  if (correct >= 2) {
    return { correct, total, summary: 'Solid start. Check the explanations above before taking your next photo.' };
  }
  return { correct, total, summary: 'Review the four lighting and wall tips above for a sharper cutout.' };
}
