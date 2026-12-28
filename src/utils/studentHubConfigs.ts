import type { StudentHubFlagCode } from './studentHubData';

export type HubCountrySlug = 'usa' | 'uk' | 'saudi-arabia' | 'india' | 'pakistan' | 'uae';

export type HubToolId =
  | 'photo'
  | 'background'
  | 'signature'
  | 'compress'
  | 'pdf'
  | 'student-id'
  | 'guide';

export type HubPresetCategory = 'test' | 'visa' | 'passport' | 'admission' | 'id';

export interface StudentHubPresetConfig {
  id: string;
  label: string;
  shortSpec: string;
  category: HubPresetCategory;
  editingOffByDefault: boolean;
  rejectionWarning: string;
  sourceUrl: string;
  sourceLabel: string;
  lastChecked: string;
  allowedFormats: string[]; // empty => custom/any standard image
  requirePortrait: boolean;
  requireSquare: boolean;
  minLongSidePx: number | null;
  minShortSidePx: number | null;
  maxSidePx: number | null;
  minKb: number | null;
  maxKb: number | null;
  physicalSizeNote?: string;
  notes: string[];
}

export interface StudentCountryTheme {
  heroBgClass: string;
  accentBadgeClass: string;
  accentTextClass: string;
  activeNavClass: string;
  primaryBtnClass: string;
  ringColorClass: string;
}

export interface StudentCountryFaq {
  question: string;
  answer: string;
}

export interface StudentCountryConfig {
  slug: HubCountrySlug;
  name: string;
  shortName: string;
  isoCode: StudentHubFlagCode;
  preserveTextRatio: boolean;
  seo: {
    path: string;
    title: string;
    description: string;
    h1: string;
  };
  theme: StudentCountryTheme;
  presets: StudentHubPresetConfig[];
  signatureDefaults: {
    widthPx: number | null;
    heightPx: number | null;
    minKb: number | null;
    maxKb: number | null;
    note: string;
  };
  defaultCompressKb: number;
  guideTitle: string;
  guideIntro: string;
  guideSteps: string[];
  faqs: StudentCountryFaq[];
}

export interface HubPhotoCheckInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
}

export interface HubPhotoCheckRow {
  id: 'format' | 'orientation' | 'dimensions' | 'filesize';
  label: string;
  expected: string;
  actual: string;
  status: 'pass' | 'fail' | 'custom';
  hint?: string;
}

export interface HubPhotoCheckResult {
  overallPass: boolean;
  rows: HubPhotoCheckRow[];
}

export const HUB_LAST_CHECKED = 'Dec 2026';

export const HUB_TOOL_NAV: { id: HubToolId; label: string; shortLabel: string }[] = [
  { id: 'photo', label: 'Test / Admission Photo', shortLabel: 'Photo' },
  { id: 'background', label: 'Background Changer', shortLabel: 'BG' },
  { id: 'signature', label: 'Signature Resize', shortLabel: 'Sign' },
  { id: 'compress', label: 'Compress to KB', shortLabel: 'KB' },
  { id: 'pdf', label: 'PDF Tools', shortLabel: 'PDF' },
  { id: 'student-id', label: 'Student ID Card', shortLabel: 'ID' },
  { id: 'guide', label: 'Guide & 5 FAQs', shortLabel: 'Guide' }
];

export const STUDENT_COUNTRY_ROLLOUT: { slug: HubCountrySlug; name: string; order: number }[] = [
  { slug: 'usa', name: 'USA', order: 1 },
  { slug: 'uk', name: 'UK', order: 2 },
  { slug: 'saudi-arabia', name: 'Saudi Arabia', order: 3 },
  { slug: 'india', name: 'India', order: 4 },
  { slug: 'pakistan', name: 'Pakistan', order: 5 },
  { slug: 'uae', name: 'UAE', order: 6 }
];

const USA_CONFIG: StudentCountryConfig = {
  slug: 'usa',
  name: 'USA',
  shortName: 'United States',
  isoCode: 'us',
  preserveTextRatio: false,
  seo: {
    path: '/student-hub/usa',
    title: 'USA Student Hub: SAT, ACT, DS-160 Photo & Document Tools',
    description:
      'Shared student dashboard for USA: SAT, ACT (min 640×480, max 5 MB), and DS-160 (600–1200 px square, max 240 KB) photo checker, signature resize, KB compressor, PDF tools, unofficial student ID card, and FAQs.',
    h1: 'USA Student Dashboard'
  },
  theme: {
    heroBgClass: 'hub-theme-usa',
    accentBadgeClass:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-cyan-300 dark:border-blue-800',
    accentTextClass: 'text-blue-600 dark:text-cyan-400',
    activeNavClass: 'bg-blue-600 text-white shadow-sm',
    primaryBtnClass: 'bg-blue-600 hover:bg-blue-700 text-white',
    ringColorClass: 'text-blue-600 dark:text-cyan-400'
  },
  presets: [
    {
      id: 'usa-sat',
      label: 'SAT Photo',
      shortSpec: 'Custom dimensions & KB (check College Board)',
      category: 'test',
      editingOffByDefault: true,
      rejectionWarning:
        'Test photos should stay unedited. Filters, background swaps, or AI changes may cause rejection at check-in.',
      sourceUrl: 'https://satsuite.collegeboard.org/sat/what-to-bring-do/photo-requirements',
      sourceLabel: 'College Board SAT photo requirements',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: [], // kept custom — check portal notice
      requirePortrait: false,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: null,
      maxKb: null,
      notes: [
        'Use a clear, recent head-and-shoulders portrait showing your full face.',
        'Pixel and KB limits are left custom here so you can match the current College Board upload screen.'
      ]
    },
    {
      id: 'usa-act',
      label: 'ACT Photo',
      shortSpec: 'Min 640×480 px · Max 5 MB · Portrait',
      category: 'test',
      editingOffByDefault: true,
      rejectionWarning:
        'Do not edit, filter, or change the background of your ACT test photo. Altered photos may be rejected.',
      sourceUrl:
        'https://www.act.org/content/act/en/products-and-services/the-act/registration/photo-upload-requirements.html',
      sourceLabel: 'ACT photo upload requirements',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: ['jpg', 'jpeg', 'png', 'bmp'],
      requirePortrait: true,
      requireSquare: false,
      minLongSidePx: 640,
      minShortSidePx: 480,
      maxSidePx: null,
      minKb: null,
      maxKb: 5120,
      notes: [
        'JPG, PNG, or BMP format only, held in portrait orientation.',
        'Minimum 640×480 px (480 px wide × 640 px tall in portrait) and maximum 5 MB.'
      ]
    },
    {
      id: 'usa-ds160',
      label: 'DS-160 Visa Photo',
      shortSpec: '600–1200 px square · Max 240 KB · JPG',
      category: 'visa',
      editingOffByDefault: true,
      rejectionWarning:
        'Visa photos should not be digitally altered or background-swapped. Software-edited photos may be rejected.',
      sourceUrl: 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos.html',
      sourceLabel: 'US State Dept photo guidance',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: ['jpg', 'jpeg'],
      requirePortrait: false,
      requireSquare: true,
      minLongSidePx: 600,
      minShortSidePx: 600,
      maxSidePx: 1200,
      minKb: null,
      maxKb: 240,
      notes: [
        'Must be a square JPEG between 600×600 px and 1200×1200 px.',
        'File size must be 240 KB or smaller. Remove eyeglasses before taking the photo.'
      ]
    }
  ],
  signatureDefaults: {
    widthPx: null,
    heightPx: null,
    minKb: null,
    maxKb: null,
    note: 'Enter the exact pixel width, height, and KB range requested by your US school or form.'
  },
  defaultCompressKb: 240,
  guideTitle: 'Quick Guide for USA Student Photos & Files',
  guideIntro:
    'Check every requirement against the linked source page before uploading. Unknown values remain custom so you never rely on guessed numbers.',
  guideSteps: [
    'Take your test or visa photo in even daylight in front of a plain wall and leave editing off.',
    'Run the Test / Admission Photo checker locally to verify format, portrait/square ratio, pixel bounds, and KB.',
    'Use Background Changer and Student ID Card only for campus profiles or unofficial sample cards — never for test, visa, or passport forms.',
    'Use Signature Resize, Compress to KB, and PDF Tools directly on your device so personal files never leave your browser.'
  ],
  faqs: [
    {
      question: 'Should I use Background Changer on my SAT, ACT, or DS-160 photo?',
      answer:
        'No. Test and visa presets keep editing off by default because filters, background swaps, and AI edits may cause your photo to be rejected. Use Background Changer only for personal profiles or campus cards when allowed.'
    },
    {
      question: 'Why are SAT pixel and KB limits left as custom values?',
      answer:
        'We do not invent missing numbers. Check the linked College Board upload screen for any current pixel or size limits and type them into the editable checker fields if needed.'
    },
    {
      question: 'What are the key ACT photo checks built into this dashboard?',
      answer:
        'The ACT preset checks for JPG, PNG, or BMP format, portrait orientation (height greater than width), minimum 640×480 px (480×640+ in portrait), and a 5 MB maximum file size.'
    },
    {
      question: 'Are my PDFs, signatures, and compressed photos uploaded to a server?',
      answer:
        'No. The photo checker, signature cleaner/resizer, KB compressor, PDF image/merge/compress tools, and unofficial Student ID card generator all run locally inside your browser.'
    },
    {
      question: 'Can I submit the Student ID style card for exams or government use?',
      answer:
        'No. Every Student ID style card created here is clearly marked "UNOFFICIAL" and is only for personal mockups, study groups, or reference layouts.'
    }
  ]
};

const UK_CONFIG: StudentCountryConfig = {
  slug: 'uk',
  name: 'UK',
  shortName: 'United Kingdom',
  isoCode: 'gb',
  preserveTextRatio: false,
  seo: {
    path: '/student-hub/uk',
    title: 'UK Student Hub: Student Visa, University ID & Railcard Tools',
    description:
      'Shared student dashboard for UK: Student Visa (min 600×750 px, 50 KB–6 MB), University ID (custom), and Railcard (JPG/PNG, max 5 MB) photo checker, signature resize, KB compressor, PDF tools, unofficial student ID card, and 5 FAQs.',
    h1: 'UK Student Dashboard'
  },
  theme: {
    heroBgClass: 'hub-theme-uk',
    accentBadgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-sky-300 dark:border-indigo-800',
    accentTextClass: 'text-indigo-600 dark:text-sky-400',
    activeNavClass: 'bg-indigo-600 text-white shadow-sm',
    primaryBtnClass: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    ringColorClass: 'text-indigo-600 dark:text-sky-400'
  },
  presets: [
    {
      id: 'uk-student-visa',
      label: 'UK Student Visa',
      shortSpec: 'JPG · Min 600×750 px · 50 KB–6 MB · Portrait',
      category: 'visa',
      editingOffByDefault: true,
      rejectionWarning:
        'Software-altered photos may be rejected. Keep your head, shoulders, and upper body natural and unedited.',
      sourceUrl: 'https://www.gov.uk/photos-for-passports',
      sourceLabel: 'GOV.UK photo requirements',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: ['jpg', 'jpeg'],
      requirePortrait: true,
      requireSquare: false,
      minLongSidePx: 750,
      minShortSidePx: 600,
      maxSidePx: null,
      minKb: 50,
      maxKb: 6144,
      notes: [
        'JPG format, portrait orientation, minimum 600×750 px, and file size between 50 KB and 6 MB.',
        'Use a plain cream or light grey background with even lighting and no shadows behind your head.'
      ]
    },
    {
      id: 'uk-university-id',
      label: 'University ID',
      shortSpec: 'Custom dimensions & KB (check your university)',
      category: 'id',
      editingOffByDefault: true,
      rejectionWarning:
        'Check your university portal rules before editing or swapping backgrounds. Altered photos may be rejected.',
      sourceUrl: 'https://www.gov.uk/photos-for-passports',
      sourceLabel: 'GOV.UK portrait reference',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: [], // kept custom — check your university
      requirePortrait: false,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: null,
      maxKb: null,
      notes: [
        'Every UK university sets its own pixel size, aspect ratio, and KB limit — check your student portal notice.',
        'Type any limits from your enrolment screen into the optional override boxes below.'
      ]
    },
    {
      id: 'uk-railcard',
      label: 'Railcard',
      shortSpec: 'JPG or PNG · Max 5 MB',
      category: 'id',
      editingOffByDefault: true,
      rejectionWarning:
        'Software-altered photos may be rejected. Use a clear, recent photo without filters or heavy edits.',
      sourceUrl: 'https://www.railcard.co.uk/help/faqs/what-are-the-photo-requirements/',
      sourceLabel: 'National Rail photo rules',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: ['jpg', 'jpeg', 'png'],
      requirePortrait: false,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: null,
      maxKb: 5120,
      notes: [
        'JPG or PNG format up to 5 MB (5,120 KB) for 16–25 and student Railcard applications.',
        'Pixel bounds are left custom here so you can check the latest Railcard upload screen.'
      ]
    }
  ],
  signatureDefaults: {
    widthPx: null,
    heightPx: null,
    minKb: null,
    maxKb: null,
    note: 'Enter the exact pixel width, height, and KB limit requested by your UK university or form.'
  },
  defaultCompressKb: 250,
  guideTitle: 'Quick Guide for UK Student Photos & Files',
  guideIntro:
    'Always verify each rule against the linked source page before uploading. Unknown limits stay custom so you never rely on guessed numbers.',
  guideSteps: [
    'Take your UK Student Visa or Railcard photo against a plain cream or light grey wall in even daylight and leave editing off.',
    'Use the Test / Admission Photo checker locally to check format, portrait framing, pixel bounds, and file size.',
    'Keep Background Changer and the unofficial Student ID Card strictly for CVs, LinkedIn, or personal layouts — never for visa or Railcard submissions.',
    'Use Signature Resize, Compress to KB, and PDF Tools directly on your device so personal files stay private in your browser.'
  ],
  faqs: [
    {
      question: 'Should I use Background Changer on my UK Student Visa or Railcard photo?',
      answer:
        'No. Software-altered photos may be rejected. Editing stays off by default for visa, university ID, and Railcard presets. Use Background Changer only for personal profiles, CVs, or LinkedIn headshots.'
    },
    {
      question: 'What does the UK Student Visa preset check?',
      answer:
        'It checks for JPG format, portrait orientation (height greater than width), minimum 600×750 px, and a file size between 50 KB and 6 MB (6,144 KB) on your device.'
    },
    {
      question: 'Why are University ID pixel and KB limits left as custom values?',
      answer:
        'Universities in the UK use different portal sizes. We never invent missing numbers, so check your enrolment notice and type those values into the override boxes.'
    },
    {
      question: 'Do my photos, signatures, or PDFs leave my browser?',
      answer:
        'No. The photo checker, signature cleaner/resizer, KB compressor, PDF image/merge/compress tools, and unofficial Student ID card generator all run locally on your device.'
    },
    {
      question: 'Can I submit the Student ID style card to a university or train station?',
      answer:
        'No. Every card generated here carries a permanent "UNOFFICIAL" badge and watermark and is only for personal mockups or layout previews.'
    }
  ]
};

const SAUDI_CONFIG: StudentCountryConfig = {
  slug: 'saudi-arabia',
  name: 'Saudi Arabia',
  shortName: 'KSA',
  isoCode: 'sa',
  preserveTextRatio: true,
  seo: {
    path: '/student-hub/saudi-arabia',
    title: 'Saudi Arabia Student Hub: Study in Saudi Photo & Document Tools',
    description:
      'Shared student dashboard for Saudi Arabia: Study in Saudi (4×6 cm, JPG under 100 KB, white background) photo checker, signature resize, KB compressor, PDF tools, unofficial student ID card, and 5 FAQs.',
    h1: 'Saudi Arabia Student Dashboard'
  },
  theme: {
    heroBgClass: 'hub-theme-saudi',
    accentBadgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-amber-300 dark:border-emerald-800',
    accentTextClass: 'text-emerald-700 dark:text-amber-300',
    activeNavClass: 'bg-emerald-700 text-white shadow-sm',
    primaryBtnClass: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    ringColorClass: 'text-emerald-700 dark:text-amber-300'
  },
  presets: [
    {
      id: 'sa-study-in-saudi',
      label: 'Study in Saudi',
      shortSpec: '4×6 cm · Portrait JPG · Under 100 KB · White background',
      category: 'admission',
      editingOffByDefault: true,
      rejectionWarning:
        'Edited or filtered photos may be rejected for Study in Saudi and student visa applications. Keep hijab and head coverings fully intact with no automatic trimming.',
      sourceUrl: 'https://studyinsaudi.moe.gov.sa/',
      sourceLabel: 'Study in Saudi portal',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: ['jpg', 'jpeg'],
      requirePortrait: true,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: null,
      maxKb: 100,
      physicalSizeNote: '4×6 cm (approx. 472×709 px at 300 DPI)',
      notes: [
        '4×6 cm portrait proportion (about 472×709 px at 300 DPI), plain white background, JPG under 100 KB.',
        'Exact pixel bounds are left custom so valid 4×6 cm scans at any print DPI can be checked — confirm any extra limits on the Study in Saudi upload screen.',
        'Keep hijab, scarf, or head coverings intact and uncropped.'
      ]
    }
  ],
  signatureDefaults: {
    widthPx: null,
    heightPx: null,
    minKb: null,
    maxKb: null,
    note: 'Enter the exact pixel width, height, and KB range shown on your Saudi university or scholarship portal.'
  },
  defaultCompressKb: 95,
  guideTitle: 'Quick Guide for Saudi Arabia Student Photos & Files',
  guideIntro:
    'Always verify your upload requirements on the linked Study in Saudi portal. Unknown pixel bounds stay custom so you never rely on guessed numbers.',
  guideSteps: [
    'Take a clear 4×6 cm portrait photo in even daylight against a plain white wall and leave editing off.',
    'Keep hijab and head coverings natural and uncut — never use automatic reshaping or filters.',
    'Run the Test / Admission Photo checker locally to verify JPG format, portrait orientation, and the 100 KB limit.',
    'Use Background Changer and the unofficial Student ID Card only for personal layouts, never for university admission or visa submissions.'
  ],
  faqs: [
    {
      question: 'Should I edit or swap the background on my Study in Saudi photo?',
      answer:
        'No. Editing stays off by default with a rejection warning. Filters, retouching, or background swaps may cause rejection on university or visa portals. Use Background Changer only for personal profiles when allowed.'
    },
    {
      question: 'What does the Study in Saudi preset check?',
      answer:
        'It checks for JPG format, portrait orientation (4×6 cm ratio), and file size under 100 KB on your device. Pixel bounds remain custom because portals may accept different DPI resolutions.'
    },
    {
      question: 'How are hijab and head coverings handled?',
      answer:
        'The photo checker is read-only and never trims, crops, or reshapes your image. Keep full headroom and clear borders around hijab or head coverings.'
    },
    {
      question: 'Do my photos, signatures, or PDFs leave my browser?',
      answer:
        'No. The photo checker, signature resize tool, KB compressor, PDF image/merge/compress tools, and unofficial Student ID card generator all run locally on your device.'
    },
    {
      question: 'Can I submit the Student ID style card for university entry or visas?',
      answer:
        'No. Every Student ID style card created here carries a permanent "UNOFFICIAL" badge and watermark and is strictly for personal mockups or layout previews.'
    }
  ]
};

const INDIA_CONFIG: StudentCountryConfig = {
  slug: 'india',
  name: 'India',
  shortName: 'India',
  isoCode: 'in',
  preserveTextRatio: false,
  seo: {
    path: '/student-hub/india',
    title: 'India Student Hub: IBPS, SSC, UPSC & NEET/JEE Photo Tools',
    description:
      'Shared student dashboard for India: IBPS (200×230 px, 20–50 KB), SSC signature (10–20 KB), UPSC (20–200 KB), and NEET/JEE (10–200 KB) photo checker, signature resize, KB compressor, PDF tools, unofficial student ID card, and 5 FAQs.',
    h1: 'India Student Dashboard'
  },
  theme: {
    heroBgClass: 'hub-theme-india',
    accentBadgeClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    accentTextClass: 'text-amber-700 dark:text-amber-300',
    activeNavClass: 'bg-amber-600 text-white shadow-sm',
    primaryBtnClass: 'bg-amber-600 hover:bg-amber-700 text-white',
    ringColorClass: 'text-amber-600 dark:text-amber-400'
  },
  presets: [
    {
      id: 'in-ibps',
      label: 'IBPS Photo',
      shortSpec: '200×230 px · 20–50 KB · JPG · Sig 140×60 (10–20 KB)',
      category: 'test',
      editingOffByDefault: true,
      rejectionWarning:
        'Exam photos should stay unedited. Filters, retouching, or background swaps may cause rejection at upload or verification.',
      sourceUrl: 'https://www.ibps.in/',
      sourceLabel: 'IBPS candidate upload guidelines',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: ['jpg', 'jpeg'],
      requirePortrait: true,
      requireSquare: false,
      minLongSidePx: 230,
      minShortSidePx: 200,
      maxSidePx: 230,
      minKb: 20,
      maxKb: 50,
      notes: [
        'IBPS photo target: 200×230 px portrait JPG between 20 KB and 50 KB.',
        'Use the Signature Resize tool on this dashboard for the IBPS signature (140×60 px, 10–20 KB JPG).'
      ]
    },
    {
      id: 'in-ssc',
      label: 'SSC Signature',
      shortSpec: 'Signature 10–20 KB · JPG · Live photo on portal',
      category: 'test',
      editingOffByDefault: true,
      rejectionWarning:
        'SSC captures portraits live in the application form. Do not upload edited or altered signatures — they may be rejected.',
      sourceUrl: 'https://ssc.gov.in/',
      sourceLabel: 'SSC candidate portal',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: ['jpg', 'jpeg'],
      requirePortrait: false,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: 10,
      maxKb: 20,
      notes: [
        'SSC captures your portrait live inside the portal. Use this preset or Signature Resize to check your signature JPG (10–20 KB).',
        'Signature pixel bounds are left custom here so you can match the current SSC exam notice.'
      ]
    },
    {
      id: 'in-upsc',
      label: 'UPSC',
      shortSpec: '20–200 KB · JPG · Pixel bounds custom',
      category: 'test',
      editingOffByDefault: true,
      rejectionWarning:
        'UPSC exam photos should remain natural and unedited. Filters or heavy background edits may cause rejection.',
      sourceUrl: 'https://upsconline.nic.in/',
      sourceLabel: 'UPSC application portal',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: ['jpg', 'jpeg'],
      requirePortrait: false,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: 20,
      maxKb: 200,
      notes: [
        'Photo upload size target is 20–200 KB JPG. Exact pixel bounds stay custom — verify the latest UPSC notice before uploading.',
        'If your form asks for a separate signature, prepare it locally with the Signature Resize tool.'
      ]
    },
    {
      id: 'in-neet-jee',
      label: 'NEET / JEE',
      shortSpec: '10–200 KB · JPG · Pixel bounds custom',
      category: 'admission',
      editingOffByDefault: true,
      rejectionWarning:
        'Entrance exam photos should stay unedited. Filters, retouching, or background swaps may cause rejection.',
      sourceUrl: 'https://exams.nta.ac.in/',
      sourceLabel: 'NTA exam upload instructions',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: ['jpg', 'jpeg'],
      requirePortrait: false,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: 10,
      maxKb: 200,
      notes: [
        'NTA NEET / JEE Main photo upload size target is 10–200 KB JPG.',
        'Exact pixel bounds remain custom here so you never rely on guessed numbers — check your current NTA information bulletin.'
      ]
    }
  ],
  signatureDefaults: {
    widthPx: 140,
    heightPx: 60,
    minKb: 10,
    maxKb: 20,
    note: 'Pre-filled with IBPS signature size (140×60 px, 10–20 KB). For SSC signature (10–20 KB), adjust pixel width and height to match your current SSC notice.'
  },
  defaultCompressKb: 45,
  guideTitle: 'Quick Guide for India Student Exam Photos & Files',
  guideIntro:
    'Always verify your exam notice on the linked source page before uploading. Unknown pixel bounds remain custom so you never rely on guessed numbers.',
  guideSteps: [
    'Take your exam photo in even daylight against a plain light wall and leave editing off.',
    'Check IBPS (200×230 px, 20–50 KB), SSC signature (10–20 KB), UPSC (20–200 KB), or NEET/JEE (10–200 KB) locally on your device.',
    'Use Background Changer and the unofficial Student ID Card only for personal profiles or mockups — never for exam or portal uploads.',
    'Clean and resize signatures, compress JPGs, and combine PDFs directly in your browser so personal files never leave your device.'
  ],
  faqs: [
    {
      question: 'Should I use Background Changer on IBPS, UPSC, or NEET/JEE photos?',
      answer:
        'No. Editing stays off by default for all exam presets with a rejection warning. Filters, retouching, or background swaps may cause rejection during upload or verification.'
    },
    {
      question: 'Why does the SSC preset only check a 10–20 KB signature?',
      answer:
        'SSC captures your portrait live inside the application form. Use the SSC preset or Signature Resize tool to prepare a clear signature JPG between 10 KB and 20 KB on your device.'
    },
    {
      question: 'Why are UPSC and NEET/JEE pixel bounds left as custom values?',
      answer:
        'We do not invent missing numbers. Both presets enforce their known KB ranges (UPSC 20–200 KB, NEET/JEE 10–200 KB) while letting you enter exact pixel bounds from your current exam notice.'
    },
    {
      question: 'Do my exam photos, signatures, or PDFs leave my browser?',
      answer:
        'No. The photo checker, signature cleaner/resizer, KB compressor, PDF image/merge/compress tools, and unofficial Student ID card generator all run locally on your device.'
    },
    {
      question: 'Can I submit the Student ID style card for exams or portals?',
      answer:
        'No. Every Student ID style card created here carries a permanent "UNOFFICIAL" badge and watermark and is strictly for personal mockups or layout previews.'
    }
  ]
};

const PAKISTAN_CONFIG: StudentCountryConfig = {
  slug: 'pakistan',
  name: 'Pakistan',
  shortName: 'Pakistan',
  isoCode: 'pk',
  preserveTextRatio: false,
  seo: {
    path: '/student-hub/pakistan',
    title: 'Pakistan Student Hub: FPSC/CSS, PPSC, NTS & University Tools',
    description:
      'Shared student dashboard for Pakistan: FPSC/CSS (under 30 KB), PPSC (under 25 KB), NTS (custom), and University Admission (custom) photo checker, signature resize, KB compressor, PDF tools, unofficial student ID card, and 5 FAQs.',
    h1: 'Pakistan Student Dashboard'
  },
  theme: {
    heroBgClass: 'hub-theme-pakistan',
    accentBadgeClass:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
    accentTextClass: 'text-sky-700 dark:text-sky-300',
    activeNavClass: 'bg-sky-700 text-white shadow-sm',
    primaryBtnClass: 'bg-sky-700 hover:bg-sky-800 text-white',
    ringColorClass: 'text-sky-700 dark:text-sky-400'
  },
  presets: [
    {
      id: 'pk-fpsc-css',
      label: 'FPSC / CSS',
      shortSpec: 'JPG · Under 30 KB · Pixel bounds custom',
      category: 'test',
      editingOffByDefault: true,
      rejectionWarning:
        'Exam photos should stay unedited. Filters, retouching, or background swaps may cause rejection at upload or verification.',
      sourceUrl: 'https://www.fpsc.gov.pk/',
      sourceLabel: 'FPSC exam portal guidance',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: ['jpg', 'jpeg'],
      requirePortrait: false,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: null,
      maxKb: 30,
      notes: [
        'JPG photo under 30 KB for FPSC and CSS online applications.',
        'Exact pixel bounds stay custom so you can match the current FPSC advertisement — use Compress to KB if your file exceeds 30 KB.'
      ]
    },
    {
      id: 'pk-ppsc',
      label: 'PPSC',
      shortSpec: 'JPG · Under 25 KB · Pixel bounds custom',
      category: 'test',
      editingOffByDefault: true,
      rejectionWarning:
        'Portal photos should remain natural and unedited. Altered or heavily filtered photos may be rejected.',
      sourceUrl: 'https://ppsc.gop.pk/',
      sourceLabel: 'PPSC candidate photo instructions',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: ['jpg', 'jpeg'],
      requirePortrait: false,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: null,
      maxKb: 25,
      notes: [
        'JPG photo under 25 KB against a plain light or white wall.',
        'Exact pixel bounds stay custom here — verify any extra rules on your PPSC job advertisement.'
      ]
    },
    {
      id: 'pk-nts',
      label: 'NTS',
      shortSpec: 'Custom dimensions & KB (check the advertisement)',
      category: 'test',
      editingOffByDefault: true,
      rejectionWarning:
        'Test photos should stay unedited. Filters or background swaps may cause rejection during test-day verification.',
      sourceUrl: 'https://www.nts.org.pk/',
      sourceLabel: 'NTS test portal guidance',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: [],
      requirePortrait: false,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: null,
      maxKb: null,
      notes: [
        'NTS requirements vary by project — check the advertisement for exact pixel size, format, and KB limits.',
        'Type any published values into the optional override boxes below to check your photo locally.'
      ]
    },
    {
      id: 'pk-university',
      label: 'University Admission',
      shortSpec: 'Custom dimensions & KB (check your portal)',
      category: 'admission',
      editingOffByDefault: true,
      rejectionWarning:
        'Check your university or board rules before editing photos. Altered images may be rejected at admission review.',
      sourceUrl: 'https://ibcc.edu.pk/',
      sourceLabel: 'IBCC reference portal',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: [],
      requirePortrait: false,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: null,
      maxKb: null,
      notes: [
        'Universities and boards set different upload limits — check your admission portal notice and enter them below.',
        'Keep hijab, scarf, or head coverings intact and uncropped.'
      ]
    }
  ],
  signatureDefaults: {
    widthPx: null,
    heightPx: null,
    minKb: null,
    maxKb: null,
    note: 'Enter the exact pixel width, height, and KB range requested by your Pakistan job portal or university form.'
  },
  defaultCompressKb: 25,
  guideTitle: 'Quick Guide for Pakistan Student & Exam Photos',
  guideIntro:
    'Always verify each rule against the linked source page or job advertisement before uploading. Unknown numbers stay custom so you never rely on guessed limits.',
  guideSteps: [
    'Take your portrait in even daylight against a plain white or light wall and leave editing off.',
    'Check FPSC/CSS (under 30 KB), PPSC (under 25 KB), NTS (custom), or University Admission (custom) locally on your device.',
    'Use Compress to KB if your JPG exceeds 25 KB or 30 KB — keep Background Changer strictly for personal profiles or CVs.',
    'Clean and resize signatures, combine PDFs, and preview unofficial Student ID cards inside your browser so files never leave your device.'
  ],
  faqs: [
    {
      question: 'Should I use Background Changer on FPSC/CSS, PPSC, or NTS photos?',
      answer:
        'No. Editing stays off by default on every exam and admission preset with a rejection warning. Filters, retouching, or background swaps may cause rejection during upload or verification.'
    },
    {
      question: 'What do the FPSC/CSS and PPSC presets check?',
      answer:
        'FPSC/CSS checks for JPG format under 30 KB, and PPSC checks for JPG format under 25 KB. Pixel bounds stay custom because advertisements can list different dimensions.'
    },
    {
      question: 'Why are NTS and University Admission left completely custom?',
      answer:
        'We do not invent missing numbers. NTS projects and universities set their own rules, so check the advertisement or portal notice and enter any published limits into the override boxes.'
    },
    {
      question: 'Do my exam photos, signatures, or PDFs leave my browser?',
      answer:
        'No. The photo checker, signature cleaner/resizer, KB compressor, PDF image/merge/compress tools, and unofficial Student ID card generator all run locally on your device.'
    },
    {
      question: 'Can I submit the Student ID style card for exams or portals?',
      answer:
        'No. Every Student ID style card created here carries a permanent "UNOFFICIAL" badge and watermark and is strictly for personal mockups or layout previews.'
    }
  ]
};

const UAE_CONFIG: StudentCountryConfig = {
  slug: 'uae',
  name: 'UAE',
  shortName: 'United Arab Emirates',
  isoCode: 'ae',
  preserveTextRatio: false,
  seo: {
    path: '/student-hub/uae',
    title: 'UAE Student Hub: Residence Visa & University ID Photo Tools',
    description:
      'Shared student dashboard for UAE: Student Residence Visa (43×55 mm, white background, custom px/KB) and University ID (custom) photo checker, signature resize, KB compressor, PDF tools, unofficial student ID card, and 5 FAQs.',
    h1: 'UAE Student Dashboard'
  },
  theme: {
    heroBgClass: 'hub-theme-uae',
    accentBadgeClass:
      'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    accentTextClass: 'text-teal-700 dark:text-teal-300',
    activeNavClass: 'bg-teal-700 text-white shadow-sm',
    primaryBtnClass: 'bg-teal-700 hover:bg-teal-800 text-white',
    ringColorClass: 'text-teal-700 dark:text-teal-400'
  },
  presets: [
    {
      id: 'ae-student-visa',
      label: 'Student Residence Visa',
      shortSpec: '43×55 mm · White background · Portrait · Custom px/KB',
      category: 'visa',
      editingOffByDefault: true,
      rejectionWarning:
        'Visa and residence photos should remain unedited. Filters, retouching, or background swaps may cause rejection. Keep head coverings intact.',
      sourceUrl: 'https://icp.gov.ae/en/',
      sourceLabel: 'ICP Smart Services portal',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: [],
      requirePortrait: true,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: null,
      maxKb: null,
      physicalSizeNote: '43×55 mm (approx. 508×650 px at 300 DPI)',
      notes: [
        '43×55 mm portrait proportion on a plain white background (approx. 508×650 px at 300 DPI).',
        'Exact pixel and KB limits stay custom here so you can match your live ICP or typing-center upload screen (some digital forms prompt for 35×45 mm — verify before uploading).',
        'Keep hijab or head coverings natural with your full face clearly visible.'
      ]
    },
    {
      id: 'ae-university-id',
      label: 'University ID',
      shortSpec: 'Custom dimensions & KB (check your university)',
      category: 'id',
      editingOffByDefault: true,
      rejectionWarning:
        'Check your university portal notice before editing or swapping backgrounds. Altered photos may be rejected.',
      sourceUrl: 'https://u.ae/en/information-and-services/visa-and-emirates-id',
      sourceLabel: 'UAE visa & ID information portal',
      lastChecked: HUB_LAST_CHECKED,
      allowedFormats: [],
      requirePortrait: false,
      requireSquare: false,
      minLongSidePx: null,
      minShortSidePx: null,
      maxSidePx: null,
      minKb: null,
      maxKb: null,
      notes: [
        'UAE universities set their own upload dimensions, format, and KB limits — check your enrolment portal notice.',
        'Type any published values into the optional override boxes below to check your file locally.'
      ]
    }
  ],
  signatureDefaults: {
    widthPx: null,
    heightPx: null,
    minKb: null,
    maxKb: null,
    note: 'Enter the exact pixel width, height, and KB range requested by your UAE university or residence form.'
  },
  defaultCompressKb: 200,
  guideTitle: 'Quick Guide for UAE Student Visa & ID Photos',
  guideIntro:
    'Always verify each requirement against the linked ICP or university portal notice before uploading. Unknown pixel and KB limits stay custom so you never rely on guessed numbers.',
  guideSteps: [
    'Take your student residence visa photo in even daylight against a plain white wall with a neutral expression and leave editing off.',
    'Check portrait orientation and enter any published pixel or KB bounds from your ICP, typing-center, or university upload screen.',
    'Keep hijab and head coverings intact and uncropped — use Background Changer only for personal profiles or CVs, never for visa forms.',
    'Resize signatures, compress JPGs, build PDFs, and preview unofficial Student ID cards locally on your device so files never leave your browser.'
  ],
  faqs: [
    {
      question: 'Should I use Background Changer on my UAE student residence visa photo?',
      answer:
        'No. Editing stays off by default with a rejection warning. Filters, retouching, or background swaps may cause rejection during visa review. Use Background Changer only for personal profiles when allowed.'
    },
    {
      question: 'Why are Student Residence Visa pixel and KB limits left as custom values?',
      answer:
        'We do not invent missing numbers. The preset enforces portrait orientation for the 43×55 mm frame while letting you type any exact pixel or KB limit shown on your ICP or typing-center upload screen.'
    },
    {
      question: 'Can a 43×55 mm photo differ from digital ICP upload sizes?',
      answer:
        'Yes. Some typing centers and printed forms ask for 43×55 mm, while certain online portals prompt for 35×45 mm. Always verify the live upload screen before submitting.'
    },
    {
      question: 'Do my photos, signatures, or PDFs leave my browser?',
      answer:
        'No. The photo checker, signature cleaner/resizer, KB compressor, PDF image/merge/compress tools, and unofficial Student ID card generator all run locally on your device.'
    },
    {
      question: 'Can I submit the Student ID style card to a university or visa portal?',
      answer:
        'No. Every Student ID style card created here carries a permanent "UNOFFICIAL" badge and watermark and is strictly for personal mockups or layout previews.'
    }
  ]
};

export const LIVE_STUDENT_COUNTRY_CONFIGS: Partial<Record<HubCountrySlug, StudentCountryConfig>> = {
  usa: USA_CONFIG,
  uk: UK_CONFIG,
  'saudi-arabia': SAUDI_CONFIG,
  india: INDIA_CONFIG,
  pakistan: PAKISTAN_CONFIG,
  uae: UAE_CONFIG
};

export function getStudentCountryConfig(slug: string): StudentCountryConfig | null {
  if (slug in LIVE_STUDENT_COUNTRY_CONFIGS) {
    return LIVE_STUDENT_COUNTRY_CONFIGS[slug as HubCountrySlug] ?? null;
  }
  return null;
}

export function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  if (dot < 0 || dot === fileName.length - 1) return '';
  return fileName.slice(dot + 1).toLowerCase();
}

export function formatKbOrMb(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function evaluateHubPresetPhoto(
  preset: Pick<
    StudentHubPresetConfig,
    | 'allowedFormats'
    | 'requirePortrait'
    | 'requireSquare'
    | 'minLongSidePx'
    | 'minShortSidePx'
    | 'maxSidePx'
    | 'minKb'
    | 'maxKb'
  >,
  input: HubPhotoCheckInput
): HubPhotoCheckResult {
  const ext = getFileExtension(input.fileName);
  const mime = input.mimeType.toLowerCase();
  const actualKb = input.sizeBytes / 1024;
  const rows: HubPhotoCheckRow[] = [];

  // Format check
  if (preset.allowedFormats.length === 0) {
    rows.push({
      id: 'format',
      label: 'File format',
      expected: 'Custom (check portal)',
      actual: ext ? ext.toUpperCase() : mime || 'Unknown',
      status: 'custom'
    });
  } else {
    const allowedMimes = new Set<string>();
    for (const f of preset.allowedFormats) {
      if (f === 'jpg' || f === 'jpeg') {
        allowedMimes.add('image/jpeg');
        allowedMimes.add('image/jpg');
      } else if (f === 'png') allowedMimes.add('image/png');
      else if (f === 'bmp') {
        allowedMimes.add('image/bmp');
        allowedMimes.add('image/x-ms-bmp');
      } else if (f === 'webp') allowedMimes.add('image/webp');
      else if (f === 'gif') allowedMimes.add('image/gif');
    }
    const formatOk =
      (mime && allowedMimes.has(mime)) || (ext && preset.allowedFormats.includes(ext));
    const expectedFmt = preset.allowedFormats
      .filter((f) => f !== 'jpeg')
      .map((f) => f.toUpperCase())
      .join(', ');
    rows.push({
      id: 'format',
      label: 'File format',
      expected: expectedFmt,
      actual: ext ? ext.toUpperCase() : mime || 'Unknown',
      status: formatOk ? 'pass' : 'fail',
      hint: formatOk ? undefined : `Save your photo as ${expectedFmt} and check again.`
    });
  }

  // Orientation / ratio check
  const orientationActual =
    input.width === input.height
      ? 'Square'
      : input.height > input.width
      ? 'Portrait'
      : 'Landscape';
  if (preset.requireSquare) {
    const ok = input.width > 0 && input.width === input.height;
    rows.push({
      id: 'orientation',
      label: 'Aspect ratio',
      expected: 'Square (1:1)',
      actual: orientationActual,
      status: ok ? 'pass' : 'fail',
      hint: ok ? undefined : 'Crop evenly to a square (width equal to height).'
    });
  } else if (preset.requirePortrait) {
    const ok = input.height > input.width;
    rows.push({
      id: 'orientation',
      label: 'Orientation',
      expected: 'Portrait (height > width)',
      actual: orientationActual,
      status: ok ? 'pass' : 'fail',
      hint: ok ? undefined : 'Hold your camera vertically so height is greater than width.'
    });
  } else {
    rows.push({
      id: 'orientation',
      label: 'Orientation',
      expected: 'Custom (check portal)',
      actual: orientationActual,
      status: 'custom'
    });
  }

  // Pixel bounds check
  const hasDimRule =
    preset.minLongSidePx !== null ||
    preset.minShortSidePx !== null ||
    preset.maxSidePx !== null;
  if (!hasDimRule) {
    rows.push({
      id: 'dimensions',
      label: 'Pixel size',
      expected: 'Custom (check portal)',
      actual: `${input.width} × ${input.height} px`,
      status: 'custom'
    });
  } else {
    const longSide = Math.max(input.width, input.height);
    const shortSide = Math.min(input.width, input.height);
    const minOk =
      (preset.minLongSidePx === null || longSide >= preset.minLongSidePx) &&
      (preset.minShortSidePx === null || shortSide >= preset.minShortSidePx);
    const maxOk =
      preset.maxSidePx === null || (input.width <= preset.maxSidePx && input.height <= preset.maxSidePx);
    const dimsOk = input.width > 0 && input.height > 0 && minOk && maxOk;

    let expectedDims = '';
    if (preset.requireSquare && preset.minLongSidePx !== null && preset.maxSidePx !== null) {
      expectedDims = `${preset.minLongSidePx}–${preset.maxSidePx} px square`;
    } else if (preset.minLongSidePx !== null && preset.minShortSidePx !== null) {
      expectedDims = `Min ${preset.minLongSidePx}×${preset.minShortSidePx} px`;
      if (preset.maxSidePx !== null) expectedDims += `, max ${preset.maxSidePx} px`;
    } else if (preset.maxSidePx !== null) {
      expectedDims = `Max ${preset.maxSidePx} px`;
    }

    rows.push({
      id: 'dimensions',
      label: 'Pixel size',
      expected: expectedDims,
      actual: `${input.width} × ${input.height} px`,
      status: dimsOk ? 'pass' : 'fail',
      hint: dimsOk ? undefined : `Resize or retake photo to fit: ${expectedDims}.`
    });
  }

  // File size check
  if (preset.minKb === null && preset.maxKb === null) {
    rows.push({
      id: 'filesize',
      label: 'File size',
      expected: 'Custom (check portal)',
      actual: formatKbOrMb(input.sizeBytes),
      status: 'custom'
    });
  } else {
    const minOk = preset.minKb === null || actualKb >= preset.minKb;
    const maxOk = preset.maxKb === null || actualKb <= preset.maxKb;
    const sizeOk = input.sizeBytes > 0 && minOk && maxOk;

    const fmtKb = (kb: number) => (kb >= 1024 ? `${(kb / 1024).toFixed(kb % 1024 === 0 ? 0 : 1)} MB` : `${kb} KB`);
    const expectedSize =
      preset.minKb !== null && preset.maxKb !== null
        ? `${fmtKb(preset.minKb)} – ${fmtKb(preset.maxKb)}`
        : preset.maxKb !== null
        ? `Max ${fmtKb(preset.maxKb)}`
        : `Min ${fmtKb(preset.minKb!)}`;

    rows.push({
      id: 'filesize',
      label: 'File size',
      expected: expectedSize,
      actual: formatKbOrMb(input.sizeBytes),
      status: sizeOk ? 'pass' : 'fail',
      hint: sizeOk ? undefined : `Adjust compression to meet ${expectedSize}.`
    });
  }

  return {
    overallPass: rows.every((r) => r.status !== 'fail'),
    rows
  };
}

export function buildHubCountryFaqSchemaJson(config: StudentCountryConfig): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: config.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer
      }
    }))
  });
}
