import type { BgColorType, DownloadPreset, PresetSizeId } from '../types';
import type { ExportFormatType, UsPhotoPresetConfig } from './usPhotoPresets';
import { UK_REJECTION_WARNING, type UkPhotoPresetConfig } from './ukPhotoPresets';
import {
  SAUDI_REJECTION_WARNING,
  type NusukVariant,
  type SaudiPhotoPresetConfig
} from './saudiPhotoPresets';
import { PAKISTAN_REJECTION_WARNING, type PakistanPhotoPresetConfig } from './pakistanPhotoPresets';
import { INDIA_REJECTION_WARNING, type IndiaPhotoPresetConfig } from './indiaPhotoPresets';

export interface CountryGuideLines {
  headTopPct: number;
  eyeLinePct: number;
  chinPct: number;
  ovalWidthPct: number;
  ovalHeightPct: number;
  ovalTopOffsetPct: number;
  note: string;
}

export interface CountryRequirementCheck {
  id: 'size' | 'kb' | 'format' | 'head' | 'dpi';
  label: string;
  detail: string;
  pass: boolean;
}

export interface CountrySizeGuideRow {
  item: string;
  value: string;
  note: string;
}

export interface CountryFaqItem {
  q: string;
  a: string;
}

export interface CountryHelpArticle {
  id: string;
  title: string;
  readTime: string;
  summary: string;
  bullets: string[];
}

export interface CountryMistakeItem {
  title: string;
  detail: string;
}

export interface CountryReferenceLink {
  label: string;
  url: string;
}

export interface CountryPageConfig {
  id: 'us-visa' | 'uk-visa' | 'saudi-photo' | 'saudi-evisa' | 'saudi-iqama' | 'pakistan-photo' | 'india-photo';
  path: string;
  navLabel: string;
  pageTitle: string;
  metaDescription: string;
  h1: string;
  subtitle: string;
  defaultPreset: PresetSizeId;
  defaultCustomWidth?: number;
  defaultCustomHeight?: number;
  defaultCustomUnit?: 'mm' | 'cm' | 'inch' | 'px';
  defaultBgColor: BgColorType;
  defaultDownloadPreset: DownloadPreset;
  defaultTargetKb: number;
  dimensionsLabel: string;
  physicalSizeLabel: string;
  expectedWidthPx: number;
  expectedHeightPx: number;
  expectedDpi: number;
  minKb?: number;
  maxKb?: number;
  bgRecommendation: string;
  editingOffByDefault: boolean;
  rejectionWarning?: string;
  guide: CountryGuideLines;
  sizeGuideRows: CountrySizeGuideRow[];
  photoTips: string[];
  commonMistakes?: CountryMistakeItem[];
  helpArticles?: CountryHelpArticle[];
  faqs: CountryFaqItem[];
  sourceLabel: string;
  sourceUrl: string;
  referenceLinks?: CountryReferenceLink[];
  lastChecked: string;
}

export const US_UK_REJECTION_WARNING =
  'Edited photos, including changed backgrounds, may be rejected for US and UK applications.';

export const US_VISA_PAGE_CONFIG: CountryPageConfig = {
  id: 'us-visa',
  path: '/us-photo',
  navLabel: 'US Photo',
  pageTitle: 'US Visa, DV Lottery & Passport Photo Tool (2×2 in) — StampSizePhoto',
  metaDescription:
    'Crop, frame with 50–69% head guides, check JPG pixels and KB limits, and print 2×2 inch US visa, DS-160, DV lottery, passport, and ID photos.',
  h1: 'US Visa, Passport & ID Photo Maker',
  subtitle:
    'Pick a US preset below—DS-160, DV Lottery, US Passport Online, 2×2 Print, or Student ID & LinkedIn. Visa, DV, and passport presets keep editing off by default so you can crop, check KB, and print your original portrait first.',
  defaultPreset: 'custom',
  defaultCustomWidth: 600,
  defaultCustomHeight: 600,
  defaultCustomUnit: 'px',
  defaultBgColor: 'white',
  defaultDownloadPreset: 'custom_kb',
  defaultTargetKb: 240,
  dimensionsLabel: '600 × 600 px (up to 1200 × 1200 px)',
  physicalSizeLabel: '2 × 2 inch (51 × 51 mm)',
  expectedWidthPx: 600,
  expectedHeightPx: 600,
  expectedDpi: 300,
  maxKb: 240,
  bgRecommendation: 'Plain white or off-white wall behind you',
  editingOffByDefault: true,
  rejectionWarning: US_UK_REJECTION_WARNING,
  guide: {
    headTopPct: 10,
    eyeLinePct: 40,
    chinPct: 68,
    ovalWidthPct: 48,
    ovalHeightPct: 58,
    ovalTopOffsetPct: -8,
    note: 'Head height spans 50% to 69% of the square frame (1 to 1-3/8 in on 2×2 print).'
  },
  sizeGuideRows: [
    { item: 'US Visa / DS-160', value: '600–1200 px square JPG', note: 'Maximum 240 KB; square 1:1 ratio' },
    { item: 'DV Lottery', value: '600 × 600 px JPG', note: 'Maximum 240 KB; exact 600×600 JPEG' },
    { item: 'US Passport Online', value: '600–1200 px square JPG', note: 'File size between 54 KB and 10 MB' },
    { item: 'US Print (2×2 in)', value: '2 × 2 inch @ 300 DPI', note: '600 × 600 px per copy in Print Studio (JPG or PDF)' },
    { item: 'Head height', value: '50% – 69% of height', note: 'Measured from bottom of chin to top of hair' },
    { item: 'Eye height', value: '56% – 69% from bottom', note: '1-1/8 to 1-3/8 inch from the bottom edge' },
    { item: 'Student ID & LinkedIn', value: 'Square & custom sizes', note: 'Full background & hair editor on by default; JPG, PNG, WebP, PDF' }
  ],
  photoTips: [
    'Stand 1 to 2 meters in front of a plain white or off-white wall facing a bright window so light falls evenly on both sides of your face.',
    'Rest your phone or camera at eye level about 1.2 meters (4 feet) away to avoid wide-angle nose distortion.',
    'Keep a neutral expression with both eyes wide open, shoulders relaxed, and head centered without tilting.',
    'Remove eyeglasses, hats, headphones, and heavy hair clips before taking the shot.',
    'Leave visa, DV lottery, and passport portraits unedited, and turn on editing only for Student ID, LinkedIn, or personal cards.'
  ],
  commonMistakes: [
    {
      title: 'Wearing Eyeglasses or Tinted Lenses',
      detail: 'Eyeglasses have been disallowed on US visa and passport photos since 2016, even without glare.'
    },
    {
      title: 'Shadows on the Face or Wall',
      detail: 'Overhead room bulbs cast dark shadows under your eyes or behind your ears. Face soft window light instead.'
    },
    {
      title: 'Head Too Big or Too Small',
      detail: 'Close-up selfies often push your head above 69%, while distant shots drop below 50%. Use the 50–69% canvas guide.'
    },
    {
      title: 'Wrong Format or File Over 240 KB',
      detail: 'DS-160 and DV forms reject PNG files or JPEGs over 240 KB. Check Pixels, KB, and Format before downloading.'
    },
    {
      title: 'Digital Filters or Replaced Backgrounds',
      detail: 'Beauty smoothing, harsh HDR filters, or painted backdrops can trigger rejection on visa and passport portals.'
    }
  ],
  helpArticles: [
    {
      id: 'home-photo',
      title: 'How to Take a Clean US Photo at Home',
      readTime: '2 min read',
      summary: 'A few simple household adjustments give you clear, even lighting without visiting a photo booth.',
      bullets: [
        'Pick daytime window light and stand facing the light so both cheeks are illuminated evenly.',
        'Stand at least half a step in front of a plain matte white wall so your silhouette does not cast a shadow behind your ears.',
        'Ask someone else to shoot from eye level about 4 feet away using the main rear camera rather than a close-up selfie lens.'
      ]
    },
    {
      id: 'ds160-resize',
      title: 'Resizing & Compressing for DS-160 and DV Lottery',
      readTime: '2 min read',
      summary: 'Web forms validate square dimensions and strict JPEG KB limits before they let you proceed.',
      bullets: [
        'Choose US Visa / DS-160 (600–1200 px square JPG, max 240 KB) or DV Lottery (exact 600×600 JPG, max 240 KB).',
        'Align the crown of your head and chin inside the 50%–69% guide lines and leave space above hair and around shoulders.',
        'Use the KB slider or click "Compress under 50 KB" if an upload form asks for a smaller JPEG, then check the live Pass/Fail card.'
      ]
    },
    {
      id: 'print-2x2',
      title: 'Printing 2×2 Inch Photos on a 4×6 Sheet',
      readTime: '2 min read',
      summary: 'Arrange multiple exact 2×2 inch copies onto inexpensive 4×6 inch photo paper in seconds.',
      bullets: [
        'Select US Print (2×2 in) and verify your crop at 300 DPI (600 × 600 px per portrait).',
        'Click Open Print Studio, pick a 4×6 inch sheet at 300 DPI, and enable light cut lines or crop marks.',
        'Export the sheet as PDF or JPG and always print at 100% ("Actual Size"), then measure the 50 mm square before cutting.'
      ]
    }
  ],
  faqs: [
    {
      q: 'What pixel size and file size do DS-160 and DV Lottery use?',
      a: 'DS-160 accepts square JPEGs between 600×600 px and 1200×1200 px at 240 KB or smaller. DV Lottery specifically uses 600×600 px in JPEG format at 240 KB or smaller.'
    },
    {
      q: 'Why is background editing turned off by default on Visa, DV, and Passport presets?',
      a: 'US visa and passport rules advise against digitally altering faces or swapping backgrounds. Keeping editing off lets you crop, check the 50–69% head guide, compress KB, and print your original portrait first.'
    },
    {
      q: 'What are the requirements for US Passport Online renewal photos?',
      a: 'Digital passport uploads use a square JPEG between 600×600 px and 1200×1200 px with a file size between 54 KB and 10 MB. The checker on the US Passport Online preset validates this range live.'
    },
    {
      q: 'When should I pick Student ID & LinkedIn instead?',
      a: 'Choose Student ID & LinkedIn when you are creating a campus card, resume headshot, or social profile. It turns the full background remover, hair controls, custom aspect ratios, and JPG, PNG, WebP, and PDF exports on by default.'
    },
    {
      q: 'Can I compress my JPEG under 50 KB or another custom KB limit?',
      a: 'Yes. In the Download step, click "Compress under 50 KB" or drag the custom KB slider to your target. The studio shows the live final KB estimate before you click Download.'
    },
    {
      q: 'How do I print exact 2×2 inch copies without my printer shrinking them?',
      a: 'Open Print Studio from the Download step or US Print preset, export a 4×6, 5×7, A4, or US Letter sheet as PDF or JPG, set your printer driver to 100% / Actual Size, and check the printed 50 mm calibration square with a ruler.'
    }
  ],
  sourceLabel: 'US Department of State — Photo Requirements',
  sourceUrl: 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos.html',
  referenceLinks: [
    {
      label: 'US Department of State — Photo Requirements',
      url: 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos.html'
    },
    {
      label: 'US Passports — Passport Photo Guidance',
      url: 'https://travel.state.gov/content/travel/en/passports/how-apply/photos.html'
    },
    {
      label: 'Diversity Visa Program — Entry Instructions',
      url: 'https://travel.state.gov/content/travel/en/us-visas/immigrate/diversity-visa-program-entry/diversity-visa-instructions.html'
    }
  ],
  lastChecked: '2026-12-26'
};

export const US_PHOTO_PAGE_CONFIG = US_VISA_PAGE_CONFIG;

export const UK_VISA_PAGE_CONFIG: CountryPageConfig = {
  id: 'uk-visa',
  path: '/uk-photo',
  navLabel: 'UK Photo',
  pageTitle: 'UK Passport, Visa, Railcard & ID Photo Tool — StampSizePhoto',
  metaDescription:
    'Check UK passport, visa, Railcard, provisional licence, and university ID sizes, 50 KB–10 MB rules, 35×45 mm prints, and head framing in British English.',
  h1: 'UK Passport, Visa, Railcard & ID Photo Studio',
  subtitle:
    'Select a UK preset below — UK Passport Online, 35×45 mm Passport Print, UK Visa, Railcard, Provisional Licence Print, University ID, or CV / LinkedIn. Passport, visa, licence, Railcard, and University ID presets keep editing off by default.',
  defaultPreset: 'original',
  defaultBgColor: 'custom',
  defaultDownloadPreset: 'std_jpg',
  defaultTargetKb: 500,
  dimensionsLabel: 'Min 600 × 750 px (digital) • 35 × 45 mm (print)',
  physicalSizeLabel: '35 × 45 mm (print) • Min 600×750 px (digital)',
  expectedWidthPx: 600,
  expectedHeightPx: 750,
  expectedDpi: 300,
  minKb: 50,
  maxKb: 10240,
  bgRecommendation: 'Plain cream or light grey wall behind you',
  editingOffByDefault: true,
  rejectionWarning: UK_REJECTION_WARNING,
  guide: {
    headTopPct: 10,
    eyeLinePct: 43,
    chinPct: 77,
    ovalWidthPct: 50,
    ovalHeightPct: 65,
    ovalTopOffsetPct: -7,
    note: 'Printed 35×45 mm photos require 29–34 mm crown-to-chin; online passport uploads keep head, shoulders and upper body uncropped.'
  },
  sizeGuideRows: [
    { item: 'UK Passport Online', value: 'Min 600 × 750 px JPG', note: '50 KB – 10 MB; no manual crop — keep head, shoulders and upper body in frame' },
    { item: 'UK Passport Print', value: '35 × 45 mm (413 × 531 px)', note: 'Crown to chin 29–34 mm; plain cream or light grey background; JPG or PDF' },
    { item: 'UK Visa', value: 'Min 600 × 750 px JPG', note: 'File size between 50 KB and 6 MB; plain light grey or cream backdrop' },
    { item: 'Railcard', value: 'JPG or PNG, max 5 MB', note: 'Clear front-facing head and shoulders with even indoor lighting' },
    { item: 'Provisional Licence Print', value: '35 × 45 mm @ 300 DPI', note: 'Standard UK photocard paper size (413 × 531 px per copy in Print Studio)' },
    { item: 'University ID', value: 'Custom px & KB', note: 'Editable pixels and separate Custom KB compressor — check your university rules' },
    { item: 'CV / LinkedIn', value: 'Square & custom sizes', note: 'Full background editor ON by default; JPG, PNG, WebP, or PDF' }
  ],
  photoTips: [
    'Stand in front of a plain cream or light grey wall facing bright, even daylight so no shadows fall across your face or behind your ears.',
    'For digital UK passport uploads, stand further back so the camera captures your head, shoulders, and upper body without manual cropping.',
    'Keep a neutral expression with your mouth closed, both eyes open, and hair tucked behind your ears or away from your eyebrows.',
    'Take off sunglasses, hats, and spectacles unless required for medical reasons with zero reflections on the lenses.',
    'Keep editing turned off for UK passports, visas, licences, Railcards, and University IDs; enable the full editor on CV / LinkedIn portraits.'
  ],
  commonMistakes: [
    {
      title: 'Tightly Cropping Digital Passport Shots',
      detail: 'GOV.UK digital checks expect head, shoulders, and upper body in the original frame rather than a zoomed-in face crop.'
    },
    {
      title: 'Using Bright Pure-Blue or Patterned Walls',
      detail: 'UK passport and visa rules specify a plain cream or light grey background rather than dark walls, curtains, or textured doors.'
    },
    {
      title: 'Uploading Below 50 KB or Below 600 × 750 px',
      detail: 'Heavy phone messaging compression shrinks photos under 50 KB or 600 × 750 px. Export at full quality for online applications.'
    },
    {
      title: 'Beauty Filters or Background Replacement',
      detail: 'Software-altered photos may be rejected on UK government and travel portals.'
    }
  ],
  helpArticles: [
    {
      id: 'home-uk-passport',
      title: 'Taking a UK Passport Photo at Home',
      readTime: '2 min read',
      summary: 'Simple positioning and daylight tips for clean UK passport and visa portraits without leaving home.',
      bullets: [
        'Ask a friend to stand about 1.5 metres away and shoot with the rear camera against a plain cream or light grey wall.',
        'Include your head, shoulders, and upper torso in the shot for UK Passport Online so nothing is clipped around your arms.',
        'Face a window in indirect daylight rather than standing directly under ceiling spotlights.'
      ]
    },
    {
      id: 'common-rejections',
      title: 'Common Rejections and How to Avoid Them',
      readTime: '2 min read',
      summary: 'Understand why automated UK checks flag otherwise sharp portraits.',
      bullets: [
        'Shadow behind the head: step half a metre forward from the wall so your silhouette does not cast a halo.',
        'Spectacle glare or tilted chin: remove glasses and keep your head level with ears evenly visible.',
        'Over-edited files: leave skin smoothing, colour filters, and digital backdrop swaps off for formal applications.'
      ]
    },
    {
      id: 'student-railcard',
      title: 'Student ID and Railcard Photo Guidance',
      readTime: '2 min read',
      summary: 'Prepare clean digital uploads for National Railcards and university campus cards.',
      bullets: [
        'Railcard uploads accept JPG or PNG up to 5 MB with a clear head-and-shoulders view and plain background.',
        'For University ID, choose the University ID preset, check your university portal dimensions and KB limit, and use the separate Custom KB compressor.',
        'Switch to CV / LinkedIn when you want full background removal and custom studio backdrop colours.'
      ]
    },
    {
      id: 'printing-right-size',
      title: 'Printing UK 35×45 mm Photos at the Right Size',
      readTime: '2 min read',
      summary: 'Export multi-copy 4×6 or A4 sheets at exact 300 DPI dimensions without printer scaling.',
      bullets: [
        'Select UK Passport Print or Provisional Licence Print (35 × 45 mm / 413 × 531 px) and check the 29–34 mm head guide.',
        'Open Print Studio, pick 4×6 inch or A4 paper at 300 DPI, and enable cut lines or crop marks.',
        'Print at 100% ("Actual Size") on matte or glossy paper and verify the 50 mm calibration square with a ruler before cutting.'
      ]
    }
  ],
  faqs: [
    {
      q: 'Why does UK Passport Online lock manual cropping?',
      a: 'UK digital passport uploads assess your uncropped original frame, including your head, shoulders, and upper body. Keeping manual crop locked ensures you do not trim out your upper torso.'
    },
    {
      q: 'What pixels and KB sizes do UK Passport Online and UK Visa require?',
      a: 'Both specify JPG format and at least 600 × 750 px. UK Passport Online allows 50 KB to 10 MB, whereas UK Visa limits digital uploads to 50 KB to 6 MB.'
    },
    {
      q: 'What background colour should I use for printed UK passport photos?',
      a: 'Use a plain cream or light grey background with no patterns, shadows, or objects behind you. Printed UK passport and provisional licence photos measure 35 × 45 mm with a 29–34 mm head height.'
    },
    {
      q: 'What formats and file sizes work for Railcard and University ID?',
      a: 'Railcards accept JPG or PNG up to 5 MB. University ID rules vary by institution, so check your university first and adjust custom pixels and the separate Custom KB compressor to match.'
    },
    {
      q: 'Why is editing turned off by default on passport, visa, licence, Railcard, and University ID?',
      a: 'Software-altered photos may be rejected on UK identity applications. Editing stays off by default so you can check framing, pixels, and file size on your original photo first, while CV / LinkedIn unlocks the full editor.'
    },
    {
      q: 'How do I print exact 35 × 45 mm UK photos at home or at a shop?',
      a: 'Pick UK Passport Print or Provisional Licence Print, open Print Studio, arrange multiple copies on a 4×6 or A4 sheet as PDF or JPG, and print at 100% scale ("Actual Size") using the 50 mm calibration square to confirm accuracy.'
    }
  ],
  sourceLabel: 'GOV.UK — Rules for Passport Photos',
  sourceUrl: 'https://www.gov.uk/photos-for-passports',
  referenceLinks: [
    {
      label: 'GOV.UK — Digital & Printed Passport Photo Rules',
      url: 'https://www.gov.uk/photos-for-passports'
    },
    {
      label: 'National Rail — Railcard Photo Requirements',
      url: 'https://www.railcard.co.uk/help/faqs/what-are-the-photo-requirements/'
    },
    {
      label: 'GOV.UK — Driving Licence Photo Guidance',
      url: 'https://www.gov.uk/id-for-driving-licence'
    },
    {
      label: 'LinkedIn — Profile Photo Guidance',
      url: 'https://www.linkedin.com/help/linkedin/answer/a552002'
    }
  ],
  lastChecked: '2026-12-26'
};

export const UK_PHOTO_PAGE_CONFIG = UK_VISA_PAGE_CONFIG;

export const SAUDI_EVISA_PAGE_CONFIG: CountryPageConfig = {
  id: 'saudi-evisa',
  path: '/saudi-evisa-photo',
  navLabel: 'Saudi eVisa Photo',
  pageTitle: 'Saudi eVisa Photo Tool (200×200 px, 5–100 KB) — Resize, White Background & Print',
  metaDescription:
    'Resize and crop to 200×200 px with a pure white background, keep file size between 5 and 100 KB, align with head and eye guides, and check pass/fail rules.',
  h1: 'Saudi eVisa Photo Maker (200×200 px, 5–100 KB, White Background)',
  subtitle:
    'Create a 200×200 px square portrait with a pure white background, keep JPEG file size between 5 and 100 KB, verify head alignment with studio guides, and arrange sheets in Print Studio.',
  defaultPreset: 'custom',
  defaultCustomWidth: 200,
  defaultCustomHeight: 200,
  defaultCustomUnit: 'px',
  defaultBgColor: 'white',
  defaultDownloadPreset: 'custom_kb',
  defaultTargetKb: 100,
  dimensionsLabel: '200 × 200 px (Square 1:1)',
  physicalSizeLabel: '200 × 200 px (digital)',
  expectedWidthPx: 200,
  expectedHeightPx: 200,
  expectedDpi: 300,
  minKb: 5,
  maxKb: 100,
  bgRecommendation: 'Pure White (#FFFFFF)',
  editingOffByDefault: false,
  guide: {
    headTopPct: 12,
    eyeLinePct: 42,
    chinPct: 72,
    ovalWidthPct: 50,
    ovalHeightPct: 60,
    ovalTopOffsetPct: -8,
    note: 'Center your head and top of your shoulders inside the 200×200 px frame against a clean white background.'
  },
  sizeGuideRows: [
    { item: 'Digital pixel size', value: '200 × 200 px', note: 'Exact square pixel size used by the Saudi eVisa form' },
    { item: 'File size range', value: '5 – 100 KB', note: 'Must be at least 5 KB and no larger than 100 KB' },
    { item: 'Background', value: 'Pure white (#FFFFFF)', note: 'Plain white background with no patterns, shadows, or objects' },
    { item: 'Format', value: 'JPG / JPEG', note: 'Recommended to meet the 5–100 KB file size range cleanly' },
    { item: 'Face & pose', value: 'Front-facing, centered', note: 'Neutral expression, both eyes open, full face clearly visible' },
    { item: 'Recency', value: 'Recent (within 6 months)', note: 'Clear color portrait matching your current appearance' }
  ],
  photoTips: [
    'Select Pure White (#FFFFFF) in Background and refine hair wisps around curls or flyaways before downloading.',
    'Keep your face centered, both eyes open, and even lighting across both cheeks so shadows stay out of the white backdrop.',
    'Remove eyeglasses, sunglasses, and hats (religious headscarves may be worn provided your full face from chin to forehead is visible).',
    'Download as JPG (< 100 KB) and confirm the Saudi eVisa Photo Check displays 200 × 200 px and 5–100 KB.'
  ],
  faqs: [
    {
      q: 'What exact size and KB limit does Saudi eVisa use?',
      a: 'Saudi eVisa photo guidance specifies 200 × 200 pixels in a square 1:1 ratio, between 5 KB and 100 KB, on a plain white background.'
    },
    {
      q: 'Are background removal and hair tools turned on here?',
      a: 'Yes. On the Saudi eVisa page, full background removal to Pure White (#FFFFFF), hair controls, manual brushes, adjustments, HD converter, and Print Studio are enabled immediately upon upload.'
    },
    {
      q: 'What should I do if a portrait compresses under 5 KB?',
      a: 'Choose Standard JPG or add gentle sharpness in Photo Adjust so detail stays above 5 KB while remaining safely under 100 KB.'
    },
    {
      q: 'Where can I review the latest Saudi eVisa guidance?',
      a: 'Check the Visit Saudi eVisa link below right before submitting in case portal specifications change.'
    }
  ],
  sourceLabel: 'Visit Saudi — eVisa Portal Guidance',
  sourceUrl: 'https://visa.visitsaudi.com/',
  lastChecked: '2026-12-26'
};

export const SAUDI_IQAMA_PAGE_CONFIG: CountryPageConfig = {
  id: 'saudi-iqama',
  path: '/saudi-iqama-photo',
  navLabel: 'Saudi Iqama Photo',
  pageTitle: 'Saudi Iqama & Resident ID Photo Tool (40×60 mm, White Backdrop) — StampSizePhoto',
  metaDescription:
    'Crop and size photos to 40×60 mm (472×709 px @ 300 DPI) on a white background for Saudi Iqama and ID cards, check JPG/PDF print sheets, and keep hijab borders intact.',
  h1: 'Saudi Iqama / ID Photo Tool (40×60 mm, White Background)',
  subtitle:
    'Size portraits to exact 40×60 mm (472×709 px at 300 DPI) with a plain white backdrop, open Print Studio for 4×6 or A4 sheets, and preserve head coverings without edge trimming.',
  defaultPreset: 'custom',
  defaultCustomWidth: 40,
  defaultCustomHeight: 60,
  defaultCustomUnit: 'mm',
  defaultBgColor: 'white',
  defaultDownloadPreset: 'std_jpg',
  defaultTargetKb: 500,
  dimensionsLabel: '472 × 709 px @ 300 DPI',
  physicalSizeLabel: '40 × 60 mm (Iqama / ID)',
  expectedWidthPx: 472,
  expectedHeightPx: 709,
  expectedDpi: 300,
  bgRecommendation: 'Pure White (#FFFFFF)',
  editingOffByDefault: true,
  rejectionWarning: SAUDI_REJECTION_WARNING,
  guide: {
    headTopPct: 11,
    eyeLinePct: 42,
    chinPct: 74,
    ovalWidthPct: 48,
    ovalHeightPct: 62,
    ovalTopOffsetPct: -8,
    note: 'Keep extra headroom so hair or hijab/ghutra is never clipped against the 40×60 mm white backdrop.'
  },
  sizeGuideRows: [
    { item: 'Print Dimensions', value: '40 × 60 mm', note: 'Standard Saudi Iqama / Resident ID print size' },
    { item: '300 DPI Digital Size', value: '472 × 709 px', note: 'Exact 2:3 print aspect ratio at 300 DPI' },
    { item: 'Background', value: 'Pure white (#FFFFFF)', note: 'Plain white background free of shadows' },
    { item: 'Editing Default', value: 'Off by default', note: 'Crop and print your original portrait first' }
  ],
  photoTips: [
    'Stand in front of a plain white wall with even indoor daylight on both cheeks.',
    'Keep a neutral expression with your head straight and your entire hijab or headwear undisturbed.',
    'Print at 100% scale ("Actual Size") via Print Studio on a 4×6 or A4 sheet and verify with the 50 mm square.'
  ],
  faqs: [
    {
      q: 'What size are printed Saudi Iqama photos?',
      a: 'Iqama and Saudi ID prints are sized at 40 × 60 mm (472 × 709 pixels at 300 DPI) on a plain white background.'
    },
    {
      q: 'Does the tool cut or alter hijab edges?',
      a: 'No. Edge cleanup stays at 0 px by default and head coverings are never trimmed or reshaped automatically.'
    }
  ],
  sourceLabel: 'Ministry of Interior — Resident ID Guidance',
  sourceUrl: 'https://www.moi.gov.sa/',
  lastChecked: '2026-12-26'
};

export const SAUDI_PHOTO_PAGE_CONFIG: CountryPageConfig = {
  id: 'saudi-photo',
  path: '/saudi-photo',
  navLabel: 'Saudi Photo',
  pageTitle: 'Saudi Visa, Nusuk Hajj/Umrah, Iqama & Study Photo Hub — StampSizePhoto',
  metaDescription:
    'Prepare Saudi eVisa (200×200 px), Nusuk Hajj/Umrah (480×640 px), Iqama (40×60 mm), Embassy (2×2 in or 4×6 cm), Study in Saudi, and CV photos with on-device pilgrim tools.',
  h1: 'Saudi Photo Studio & Document Hub',
  subtitle:
    'Prepare eVisa (200×200), Nusuk Hajj/Umrah (480×640), Iqama print (40×60 mm), Embassy visa prints, Study in Saudi (4×6 cm), or CV photos — with on-device passport resizer, PDF combiner, family ZIP builder, and Arabic (RTL) support.',
  defaultPreset: 'custom',
  defaultCustomWidth: 200,
  defaultCustomHeight: 200,
  defaultCustomUnit: 'px',
  defaultBgColor: 'white',
  defaultDownloadPreset: 'custom_kb',
  defaultTargetKb: 90,
  dimensionsLabel: '200×200 px (eVisa) • 480×640 px (Nusuk) • 40×60 mm (Iqama)',
  physicalSizeLabel: '40 × 60 mm • 2 × 2 in • 4 × 6 cm',
  expectedWidthPx: 200,
  expectedHeightPx: 200,
  expectedDpi: 300,
  minKb: 5,
  maxKb: 100,
  bgRecommendation: 'Pure White (#FFFFFF)',
  editingOffByDefault: true,
  rejectionWarning: SAUDI_REJECTION_WARNING,
  guide: {
    headTopPct: 12,
    eyeLinePct: 43,
    chinPct: 73,
    ovalWidthPct: 48,
    ovalHeightPct: 60,
    ovalTopOffsetPct: -8,
    note: 'Generous top margin preserves hijab and head coverings cleanly with zero automatic edge clipping.'
  },
  sizeGuideRows: [
    { item: 'Saudi eVisa', value: '200 × 200 px JPG', note: '5–100 KB, pure white backdrop, editing off by default' },
    { item: 'Nusuk Hajj / Umrah', value: '480 × 640 px JPG', note: 'Max 1 MB (aim 200–300 KB; optional old 200×200 px max 18 KB)' },
    { item: 'Iqama / ID Print', value: '40 × 60 mm (472 × 709 px)', note: 'White background at 300 DPI for Print Studio (JPG or PDF)' },
    { item: 'Embassy Visa Print', value: '2×2 in or 4×6 cm', note: 'Choose 2×2 in (600×600 px) or 4×6 cm (472×709 px) on white' },
    { item: 'Study in Saudi', value: '4 × 6 cm JPG (< 100 KB)', note: 'Plain white background, 472 × 709 px under 100 KB JPG' },
    { item: 'CV for Jobs', value: 'Custom sizes', note: 'Full background & hair editor on by default (JPG, PNG, WebP, PDF)' }
  ],
  photoTips: [
    'Use bright, even front daylight in front of a plain white wall so shadows do not appear behind your shoulders.',
    'Keep editing turned off by default on eVisa, Nusuk Hajj/Umrah, Iqama, and Embassy print presets.',
    'When wearing a hijab, scarf, or shemagh, ensure your face from forehead to chin is unobstructed; this studio never trims head coverings automatically.',
    'For Nusuk uploads, aim for 200–300 KB at 480×640 px (or switch to the optional old 200×200 px mode under 18 KB if an older form requests it).',
    'Prepare passport scans, multi-page A4 bundles, and family pilgrim ZIP archives safely on your own device without cloud uploads.'
  ],
  commonMistakes: [
    {
      title: 'Exceeding KB Caps on eVisa or Study Portals',
      detail: 'Saudi eVisa and Study in Saudi forms reject JPEGs larger than 100 KB. Always verify the live Pass/Fail card before uploading.'
    },
    {
      title: 'Mixing Up Nusuk 480×640 and Old 200×200 Modes',
      detail: 'Current Nusuk flows ask for 480×640 px (aiming around 200–300 KB, max 1 MB), whereas legacy forms used 200×200 px under 18 KB.'
    },
    {
      title: 'Applying Filters or Harsh Auto-Cutouts',
      detail: 'Beauty filters, heavy retouching, or auto-cropped head coverings can trigger rejections on Saudi government forms.'
    },
    {
      title: 'Printing Without 100% Scale Check',
      detail: 'Shrinking a 40×60 mm or 4×6 cm sheet via "Fit to page" spoils card dimensions. Measure the 50 mm square in Print Studio.'
    }
  ],
  helpArticles: [
    {
      id: 'saudi-evisa-guide',
      title: 'Preparing a Clean Saudi eVisa Photo (200×200 px, 5–100 KB)',
      readTime: '2 min read',
      summary: 'Meet exact square pixel bounds and the 5–100 KB file size range without losing facial clarity.',
      bullets: [
        'Choose the eVisa preset (200×200 px, Pure White) and centre your head inside the studio guide with editing off.',
        'Check the live KB indicator: aim around 60–90 KB so your JPEG stays cleanly above 5 KB and under 100 KB.',
        'Keep your entire face visible with neutral expression and remove glasses before shooting.'
      ]
    },
    {
      id: 'nusuk-hajj-umrah-guide',
      title: 'Nusuk Hajj & Umrah Photo Sizing and KB Target',
      readTime: '2 min read',
      summary: 'Frame 480×640 portraits cleanly, reach 200–300 KB when possible, or toggle legacy 200×200 mode.',
      bullets: [
        'Default Nusuk preset frames your photo at 480×640 px JPG under 1 MB with a 200–300 KB target guide.',
        'If your portrait compresses below 200 KB due to a flat white background, the checker alerts you so you can adjust sharpness or quality.',
        'For family travel groups, switch to Family Mode below to export named pilgrim JPEGs together in one on-device ZIP.'
      ]
    },
    {
      id: 'study-saudi-student-guide',
      title: 'Study in Saudi & Academic Document PDF Bundles',
      readTime: '2 min read',
      summary: 'Format 4×6 cm JPG portraits under 100 KB and combine transcripts and passport scans on your own device.',
      bullets: [
        'Pick Study in Saudi to crop at 4×6 cm (472×709 px @ 300 DPI) on white and export JPG under 100 KB.',
        'Use the on-device Passport Scan Resizer to match custom KB limits requested by university scholarship forms.',
        'Combine your portrait, passport scan, and certificates into one A4 PDF without sending files to any server.'
      ]
    },
    {
      id: 'saudi-home-photo-hijab',
      title: 'Taking a Saudi ID or Visa Photo at Home (Hijab-Safe)',
      readTime: '2 min read',
      summary: 'Simple home lighting tips that keep pure white backdrops bright and preserve head coverings untouched.',
      bullets: [
        'Stand 1 metre in front of a plain white wall facing diffused window light so shadows fall behind you, not across your scarf or chin.',
        'Leave automatic edge cleanup at 0 px so hijab folds, ghutra, or headwear are never clipped or reshaped.',
        'Keep at least a finger of clear white space above your head in the frame for 40×60 mm Iqama and 4×6 cm prints.'
      ]
    }
  ],
  faqs: [
    {
      q: 'What pixel size and KB range does Saudi eVisa use?',
      a: 'Saudi eVisa specifies a 200 × 200 px square JPEG between 5 KB and 100 KB on a plain white background.'
    },
    {
      q: 'Why does the Nusuk preset target 200–300 KB at 480×640 px?',
      a: 'Many Nusuk Hajj and Umrah guides recommend 480 × 640 px under 1 MB while aiming around 200–300 KB for sharp detail. You can also switch inside the Nusuk card to the optional old 200 × 200 px mode (max 18 KB).'
    },
    {
      q: 'How are Iqama (40×60 mm) and Embassy Visa (2×2 in / 4×6 cm) handled?',
      a: 'Select Iqama / ID Print for exact 40×60 mm (472×709 px) or Embassy Visa Print and pick either 2×2 inch or 4×6 cm, then open Print Studio to lay out 4×6 or A4 print sheets.'
    },
    {
      q: 'Will background removal or tools cut or reshape a hijab or headscarf?',
      a: 'No. Editing starts off by default on Visa, Hajj/Umrah, and Iqama presets, automatic edge trimming stays at 0 px, and studio guides leave top headroom so hijab and headwear borders remain untouched.'
    },
    {
      q: 'Do the Passport Resizer, PDF Combiner, and Family ZIP send files to a server?',
      a: 'Never. All five traveller and student utilities run strictly on your own browser canvas and memory using local downloads.'
    },
    {
      q: 'Can I switch the Saudi hub page to Arabic right-to-left?',
      a: 'Yes. Click the EN / العربية toggle in the Saudi hub header to switch labels, guides, traveller tools, and reading direction cleanly between English (LTR) and Arabic (RTL).'
    }
  ],
  sourceLabel: 'Visit Saudi — eVisa Portal Guidance',
  sourceUrl: 'https://visa.visitsaudi.com/',
  referenceLinks: [
    { label: 'Visit Saudi — eVisa Portal Guidance', url: 'https://visa.visitsaudi.com/' },
    { label: 'Nusuk — Hajj & Umrah Digital Portal', url: 'https://hajj.nusuk.sa/' },
    { label: 'Ministry of Interior — Resident ID Guidance', url: 'https://www.moi.gov.sa/' },
    { label: 'Saudi MOFA — Consular Visa Photo Reference', url: 'https://www.mofa.gov.sa/' },
    { label: 'Ministry of Education — Study in Saudi', url: 'https://studyinsaudi.moe.gov.sa/' }
  ],
  lastChecked: '2026-12-26'
};

export const PAKISTAN_PHOTO_PAGE_CONFIG: CountryPageConfig = {
  id: 'pakistan-photo',
  path: '/pakistan-photo',
  navLabel: 'Pakistan Photo',
  pageTitle: 'Pakistan Job, Exam, Passport & ID Photo Studio — StampSizePhoto',
  metaDescription:
    'Prepare FPSC, PPSC, NTS, HEC portal, DGIP online passport, passport print (35×45 mm), university, and CV photos with on-device KB slider and signature cleaner.',
  h1: 'Pakistan Job, Exam, Passport & ID Photo Studio',
  subtitle:
    'Prepare FPSC/CSS, PPSC, NTS, HEC portal, DGIP online passport, passport print (35×45 mm), university, and CV photos — with on-device KB slider, signature cleaner, CNIC A4 sheet, and multi-doc PDF bundle.',
  defaultPreset: 'custom',
  defaultCustomWidth: 300,
  defaultCustomHeight: 400,
  defaultCustomUnit: 'px',
  defaultBgColor: 'white',
  defaultDownloadPreset: 'custom_kb',
  defaultTargetKb: 28,
  dimensionsLabel: '300 × 400 px (FPSC/PPSC) • 35 × 45 mm (Passport Print)',
  physicalSizeLabel: '35 × 45 mm (Passport Print)',
  expectedWidthPx: 300,
  expectedHeightPx: 400,
  expectedDpi: 300,
  minKb: 5,
  maxKb: 3072,
  bgRecommendation: 'Plain white or off-white backdrop',
  editingOffByDefault: false,
  rejectionWarning: PAKISTAN_REJECTION_WARNING,
  guide: {
    headTopPct: 12,
    eyeLinePct: 42,
    chinPct: 72,
    ovalWidthPct: 50,
    ovalHeightPct: 60,
    ovalTopOffsetPct: -8,
    note: 'Center your head and shoulders inside the studio guide.'
  },
  sizeGuideRows: [
    { item: 'FPSC / CSS Exam', value: 'JPG under 30 KB', note: 'Federal Public Service Commission portrait compressed under 30 KB' },
    { item: 'PPSC Exam Portal', value: 'JPG under 25 KB, white', note: 'Punjab Public Service Commission portrait with plain white background' },
    { item: 'NTS Portal', value: 'Custom KB & pixels', note: 'Check the advertisement for specific dimensions and KB limit' },
    { item: 'HEC Portal', value: 'Custom size & KB', note: 'Check the portal for degree verification and scholarship photo limits' },
    { item: 'DGIP Online Passport', value: '350×467 px JPG, max 3 MB, white', note: 'Directorate General of Immigration & Passports online renewal photo (editing off by default)' },
    { item: 'Passport Print', value: '35 × 45 mm white', note: 'Standard physical passport and ID photo for Print Studio sheets (editing off by default)' },
    { item: 'University / Board Admission', value: 'Custom px & KB', note: 'BISE board or university admission roll number slip photo' },
    { item: 'CV / Profile', value: 'Custom size', note: 'Full background editor on; JPG, PNG, WebP, or PDF export' }
  ],
  photoTips: [
    'Stand in front of a plain white wall facing diffused window light so shadows do not fall across your face or ears.',
    'For FPSC and PPSC portals, check the live KB indicator so your JPEG stays cleanly under 30 KB or 25 KB.',
    'Keep editing turned off by default for DGIP online passport and 35×45 mm passport print presets.',
    'Use the on-device signature cleaner to whiten paper background shadows and sharpen dark pen ink before uploading.',
    'Print 35×45 mm sheets at 100% scale ("Actual Size") and measure the 50 mm square in Print Studio before cutting.'
  ],
  commonMistakes: [
    {
      title: 'Uploading Over 25 KB (PPSC) or 30 KB (FPSC)',
      detail: 'Phone photos are often 2–4 MB and fail portal upload validation immediately. Use the KB Limit slider to shrink safely under the cap.'
    },
    {
      title: 'Ignoring Specific Job Advertisement Rules',
      detail: 'NTS, HEC, and university portals vary by recruitment or session. Always check the advertisement or portal instructions for pixels and backdrop colour.'
    },
    {
      title: 'Digitally Altering Passport Photos',
      detail: 'Heavy filters, smoothed skin, or replaced backgrounds may be rejected for DGIP online passport and printed passport applications.'
    },
    {
      title: 'Dark Shadows on Signature Scans',
      detail: 'Warm indoor bulbs turn white paper grey on phone scans. Run the Signature Cleaner threshold slider to make the background clean white.'
    }
  ],
  helpArticles: [
    {
      id: 'pak-fpsc-ppsc-under-30kb',
      title: 'Resizing Photos Under 25 KB and 30 KB for PPSC & FPSC/CSS',
      readTime: '2 min read',
      summary: 'Meet strict exam portal JPEG file limits while keeping your face sharp and clear for roll number slips.',
      bullets: [
        'Choose FPSC / CSS (max 30 KB) or PPSC (max 25 KB, plain white backdrop) from the preset cards above.',
        'Crop cleanly around head and shoulders (default 300×400 px or edit to match the notice) so faces stay legible at low KB.',
        'Use the KB slider in the Download step and check the live Pass/Fail card before saving your JPG.'
      ]
    },
    {
      id: 'pak-dgip-passport-guide',
      title: 'Preparing DGIP Online Passport (350×467 px) & 35×45 mm Prints',
      readTime: '2 min read',
      summary: 'Frame passport portraits accurately while keeping your original lighting unedited.',
      bullets: [
        'For online renewal select DGIP Online Passport (350×467 px JPG, max 3 MB, white backdrop) with editing off by default.',
        'For physical booklets or ID submissions pick Passport Print (35×45 mm) and open Print Studio for 4×6 or A4 layouts.',
        'Stand straight facing a bright window against a plain white wall and avoid glasses, hats, or digital filters.'
      ]
    },
    {
      id: 'pak-signature-cnic-tools',
      title: 'Cleaning Signatures and Printing CNIC Front & Back on One A4',
      readTime: '2 min read',
      summary: 'Handle supporting exam and job application scans privately inside your own browser.',
      bullets: [
        'Photograph your signature on plain white paper near a window, then raise the Signature Cleaner threshold until grey paper turns pure white.',
        'Upload both sides of your CNIC card into the CNIC Front & Back on A4 tool to generate a crisp 300 DPI single-page copy.',
        'Combine your CNIC sheet, portrait, passport scan, and certificates into one A4 PDF bundle with zero server uploads.'
      ]
    },
    {
      id: 'pak-name-date-strip-guide',
      title: 'Adding a Name & Date Strip for Board, University & Job Forms',
      readTime: '2 min read',
      summary: 'Some admissions and testing forms ask for candidate name and photo date printed cleanly along the bottom border.',
      bullets: [
        'Check the advertisement or portal notice first to confirm whether a name and date strip is requested.',
        'Enter your full name and the date the photo was taken inside the Name & Date Strip tab (or right in the Studio editor).',
        'Download the finished JPG and verify pixels and file size on the Pass/Fail checklist before uploading.'
      ]
    }
  ],
  faqs: [
    {
      q: 'What are the KB limits for FPSC / CSS and PPSC exam photo uploads?',
      a: 'FPSC / CSS exam uploads typically ask for JPG under 30 KB, and PPSC asks for JPG under 25 KB on a plain white background. Use the KB Limit slider to compress locally on your device.'
    },
    {
      q: 'What dimensions do NTS, HEC, and university/board portals require?',
      a: 'These portals vary by recruitment notice or academic session. Always check the advertisement or check the portal directly, then adjust the custom pixel and KB fields on the editable preset card.'
    },
    {
      q: 'Why is editing turned off by default on DGIP Passport and Passport Print?',
      a: 'Passport guidance advises against digital alterations or replaced backgrounds. Keeping editing off by default lets you frame, check pixels, and print your unedited portrait first.'
    },
    {
      q: 'How do I clean a phone photo of my signature for online portals?',
      a: 'Open the Signature Cleaner tab below the studio, upload your signature photo, and adjust the threshold slider until shadows disappear and pen strokes stay sharp and dark.'
    },
    {
      q: 'Do the CNIC A4 tool, PDF combiner, and KB compressor send files to a server?',
      a: 'Never. All five Pakistan extra utilities run strictly inside your browser using local canvas processing and direct downloads.'
    },
    {
      q: 'How do I print exact 35×45 mm passport photos at home or at a shop?',
      a: 'Pick Passport Print (35×45 mm), open Print Studio, arrange multiple copies onto a 4×6 or A4 sheet as PDF or JPG, print at 100% scale ("Actual Size"), and check the 50 mm square with a ruler.'
    }
  ],
  sourceLabel: 'FPSC — Exam Portal Guidance',
  sourceUrl: 'https://www.fpsc.gov.pk/',
  referenceLinks: [
    { label: 'FPSC — Exam Portal Guidance', url: 'https://www.fpsc.gov.pk/' },
    { label: 'PPSC — Candidate Photo Instructions', url: 'https://ppsc.gop.pk/' },
    { label: 'NTS Pakistan — Test Portal Guidance', url: 'https://www.nts.org.pk/' },
    { label: 'HEC Pakistan — e-Services Portal', url: 'https://hec.gov.pk/' },
    { label: 'DGIP — Immigration & Passports', url: 'https://www.dgip.gov.pk/' },
    { label: 'NADRA — ID Photo Print Guidelines', url: 'https://www.nadra.gov.pk/' }
  ],
  lastChecked: '2026-12-26'
};

export const INDIA_PHOTO_PAGE_CONFIG: CountryPageConfig = {
  id: 'india-photo',
  path: '/india-photo',
  navLabel: 'India Photo',
  pageTitle: 'India Exam & Passport Seva Photo Maker — StampSizePhoto',
  metaDescription:
    'Prepare IBPS (200×230 px, 20–50 KB & 140×60 signature), SSC signature (10–20 KB), UPSC (20–200 KB & 20–100 KB signature), NEET/JEE (10–200 KB), and Passport Seva (630×810 px, 10–250 KB) photos locally.',
  h1: 'India Exam & Passport Seva Photo Studio',
  subtitle:
    'Editable presets for IBPS, SSC (signature only — live photo capture), UPSC, NEET / JEE, and Passport Seva (630×810 px, white background). Includes an on-device Signature Resizer & Cleaner, KB limiter, pass/fail check, and Print Studio.',
  defaultPreset: 'custom',
  defaultCustomWidth: 200,
  defaultCustomHeight: 230,
  defaultCustomUnit: 'px',
  defaultBgColor: 'white',
  defaultDownloadPreset: 'custom_kb',
  defaultTargetKb: 40,
  dimensionsLabel: '200×230 px • 630×810 px • Custom',
  physicalSizeLabel: 'Passport & Exam Formats',
  expectedWidthPx: 200,
  expectedHeightPx: 230,
  expectedDpi: 300,
  minKb: 20,
  maxKb: 50,
  bgRecommendation: 'Plain white background',
  editingOffByDefault: false,
  rejectionWarning: INDIA_REJECTION_WARNING,
  guide: {
    headTopPct: 10,
    eyeLinePct: 40,
    chinPct: 68,
    ovalWidthPct: 50,
    ovalHeightPct: 56,
    ovalTopOffsetPct: -8,
    note: 'Face forward, shoulders level, plain white backdrop, even lighting without shadows.'
  },
  sizeGuideRows: [
    { item: 'IBPS Photo', value: '200×230 px, 20–50 KB', note: 'JPG portrait with plain white background' },
    { item: 'IBPS Signature', value: '140×60 px, 10–20 KB', note: 'Black ink on white paper via Signature Tool below' },
    { item: 'SSC Signature', value: '10–20 KB JPG only', note: 'Photo is captured live inside the SSC application portal' },
    { item: 'UPSC Photo & Sig', value: '20–200 KB / Sig 20–100 KB', note: 'Check your exam notice for specific pixel dimensions' },
    { item: 'NEET / JEE Photo', value: '10–200 KB JPG', note: 'NTA passport-style portrait on a plain white wall' },
    { item: 'Passport Seva', value: '630×810 px, 10–250 KB, white', note: 'Editing stays off by default; check source link before upload' }
  ],
  photoTips: [
    'Stand in front of a plain white or light wall facing soft daylight so shadows do not fall behind your ears.',
    'Keep both shoulders square, eyes open, and camera level at eye height about an arm and a half away.',
    'Remove tinted glasses, caps, and avoid glare on regular spectacles if worn.',
    'Sign on unruled white paper with a dark black or blue ball pen for crisp 10–20 KB or 20–100 KB signature scans.',
    'Leave Passport Seva portraits unedited and check your current exam notification before uploading.'
  ],
  commonMistakes: [
    {
      title: 'Uploading a Saved Photo on SSC Forms',
      detail: 'SSC portals now ask for a live-captured photo during application. Prepare only your 10–20 KB signature file here.'
    },
    {
      title: 'Signature Too Dim or Over-Compressed',
      detail: 'Shadowed phone photos turn muddy when compressed under 20 KB. Raise the Paper Whiten Threshold to keep paper pure white.'
    },
    {
      title: 'Wrong KB Window (Too Small or Too Large)',
      detail: 'IBPS rejects portraits under 20 KB or over 50 KB. Watch the live KB Pass/Fail check before downloading.'
    },
    {
      title: 'Heavy Edits on Passport Seva Uploads',
      detail: 'Replacing backgrounds or retouching facial features can trigger rejection. Keep editing off for Passport Seva unless you understand the risk.'
    }
  ],
  helpArticles: [
    {
      id: 'india-ibps-photo-signature-guide',
      title: 'Preparing IBPS Photo (200×230) & Signature (140×60) Files',
      readTime: '3 min read',
      summary: 'A quick workflow to hit both the exact pixel dimensions and strict KB ranges for IBPS PO, Clerk, RRB, and SO applications.',
      bullets: [
        'Choose the IBPS preset card at the top to lock dimensions to 200×230 px and set the live KB checker to 20–50 KB.',
        'Frame head and shoulders clearly on a plain white background, then export JPG using the KB slider near 35–42 KB.',
        'Scroll to the Signature Resizer below, keep IBPS selected (140×60 px, 10–20 KB), whiten shadows, and download JPG.'
      ]
    },
    {
      id: 'india-ssc-live-capture-signature',
      title: 'SSC Applications: Live Photo Capture & 10–20 KB Signature',
      readTime: '2 min read',
      summary: 'Understand why the SSC preset focuses on your signature file and how to get a crisp live webcam portrait on exam day.',
      bullets: [
        'On SSC forms, your photograph is captured live directly through the portal camera — do not expect to upload a pre-saved selfie.',
        'Sit facing a window or even room light with a plain white wall behind you when capturing the live photo.',
        'Use the SSC tab in the Signature Resizer to clean white paper and export a legible 10–20 KB JPG signature.'
      ]
    },
    {
      id: 'india-upsc-neet-jee-sizes',
      title: 'Sizing UPSC (20–200 KB) & NEET / JEE (10–200 KB) Uploads',
      readTime: '3 min read',
      summary: 'How to prepare high-clarity portraits and signatures inside wider KB windows without losing facial or ink detail.',
      bullets: [
        'Pick UPSC to target 20–200 KB for your photo and switch the Signature Tool to UPSC (20–100 KB) for your signature.',
        'Pick NEET / JEE for NTA passport-style portraits inside 10–200 KB with plain white backdrop framing.',
        'Always verify your current exam brochure in case a notification sets narrower pixel dimensions.'
      ]
    },
    {
      id: 'india-passport-seva-home-photo',
      title: 'Passport Seva (630×810 px, 10–250 KB) Photo & Print Tips',
      readTime: '3 min read',
      summary: 'Capture a natural, unedited white-background portrait for Passport Seva online uploads and matching physical prints.',
      bullets: [
        'Selecting Passport Seva keeps editing off by default and shows a rejection warning if editing is enabled.',
        'Use natural window lighting and plain matte white wall behind you so background removal is unnecessary.',
        'Verify 630×810 px and 10–250 KB JPG on the Pass/Fail check, or open Print Studio to lay out printed copies on 4×6 or A4.'
      ]
    }
  ],
  faqs: [
    {
      q: 'What are the photo and signature dimensions for IBPS exams?',
      a: 'IBPS uses 200×230 px (20–50 KB JPG) for the photograph and 140×60 px (10–20 KB JPG) for the signature. Both presets are ready on this page.'
    },
    {
      q: 'Why is SSC marked as signature only (10–20 KB)?',
      a: 'SSC application portals capture the candidate photograph live using your webcam or mobile camera. Only your signature JPG (10–20 KB) needs to be prepared in advance.'
    },
    {
      q: 'What KB ranges apply to UPSC photo and signature uploads?',
      a: 'UPSC guides generally specify 20–200 KB for the photograph and 20–100 KB for the signature. Always check your current exam notice for any extra pixel rules.'
    },
    {
      q: 'Can I resize my photo to 10–200 KB for NEET or JEE Main?',
      a: 'Yes. Select the NEET / JEE preset, upload your portrait, set your preferred custom pixels if needed, and use the live KB slider and Pass/Fail check to stay inside 10–200 KB.'
    },
    {
      q: 'Why is editing turned off by default on Passport Seva?',
      a: 'Passport Seva guidance warns against altered or digitally replaced backgrounds. Keeping editing off by default helps you crop to 630×810 px (10–250 KB) using your original portrait.'
    },
    {
      q: 'Does the Signature Resizer send my signature image to a server?',
      a: 'No. Cleaning, whitening, resizing, and KB targeting for IBPS, SSC, and UPSC signatures run entirely on your device inside your browser.'
    }
  ],
  sourceLabel: 'Passport Seva — Photo Specifications',
  sourceUrl: 'https://www.passportindia.gov.in/',
  referenceLinks: [
    { label: 'IBPS — Candidate Upload Guidelines', url: 'https://www.ibps.in/' },
    { label: 'SSC — Staff Selection Commission Portal', url: 'https://ssc.gov.in/' },
    { label: 'UPSC — Online Application Portal', url: 'https://upsconline.nic.in/' },
    { label: 'NTA — NEET / JEE Exam Portal', url: 'https://exams.nta.ac.in/' },
    { label: 'Passport Seva — Photo Specifications', url: 'https://www.passportindia.gov.in/' }
  ],
  lastChecked: '2026-12-26'
};

export const COUNTRY_PAGES: CountryPageConfig[] = [
  US_VISA_PAGE_CONFIG,
  UK_VISA_PAGE_CONFIG,
  SAUDI_PHOTO_PAGE_CONFIG,
  SAUDI_EVISA_PAGE_CONFIG,
  SAUDI_IQAMA_PAGE_CONFIG,
  PAKISTAN_PHOTO_PAGE_CONFIG,
  INDIA_PHOTO_PAGE_CONFIG
];

export function normalizeRoutePath(pathname: string): string {
  if (!pathname) return '/';
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned.toLowerCase();
}

export function getRedirectPath(pathname: string): string | null {
  const norm = normalizeRoutePath(pathname);
  if (norm === '/us-visa-photo') return '/us-photo';
  if (norm === '/uk-visa-photo') return '/uk-photo';
  if (norm === '/pakistan-job-photo') return '/pakistan-photo';
  return null;
}

export function getCountryPageByPath(pathname: string): CountryPageConfig | null {
  const norm = normalizeRoutePath(pathname);
  const redirected = getRedirectPath(norm) ?? norm;
  return COUNTRY_PAGES.find((p) => p.path === redirected) ?? null;
}

function formatKbLimitLabel(kb: number): string {
  return kb >= 1024 ? `${(kb / 1024).toFixed(0)} MB` : `${kb} KB`;
}

export function evaluateCountryRequirements(
  config: CountryPageConfig,
  widthPx: number,
  heightPx: number,
  fileSizeBytes: number | null,
  dpi: number = 300,
  hasPhoto: boolean = false,
  usPreset?: UsPhotoPresetConfig | null,
  exportFormat: ExportFormatType = 'jpg',
  ukPreset?: UkPhotoPresetConfig | null,
  framingState?: { cropZoom?: number; selectedPresetId?: PresetSizeId },
  saudiPreset?: SaudiPhotoPresetConfig | null,
  pakistanPreset?: PakistanPhotoPresetConfig | null,
  indiaPreset?: IndiaPhotoPresetConfig | null
): { checks: CountryRequirementCheck[]; allPass: boolean } {
  const activePreset = usPreset ?? ukPreset ?? saudiPreset ?? pakistanPreset ?? indiaPreset ?? null;
  let sizePass = false;
  let sizeDetail = '';

  if (activePreset) {
    const isSquareOk = !activePreset.requireSquare || widthPx === heightPx;
    const widthOk = widthPx >= activePreset.minWidthPx && widthPx <= activePreset.maxWidthPx;
    const heightOk = heightPx >= activePreset.minHeightPx && heightPx <= activePreset.maxHeightPx;
    sizePass = isSquareOk && widthOk && heightOk;

    if (sizePass) {
      sizeDetail = `${widthPx} × ${heightPx} px`;
    } else if (activePreset.minWidthPx === activePreset.maxWidthPx) {
      sizeDetail = `${widthPx} × ${heightPx} px (expected ${activePreset.minWidthPx} × ${activePreset.minHeightPx} px)`;
    } else if (activePreset.requireSquare) {
      sizeDetail = `${widthPx} × ${heightPx} px (need square ${activePreset.minWidthPx}–${activePreset.maxWidthPx} px)`;
    } else if (activePreset.maxWidthPx >= 5000) {
      sizeDetail = `${widthPx} × ${heightPx} px (min ${activePreset.minWidthPx} × ${activePreset.minHeightPx} px)`;
    } else {
      sizeDetail = `${widthPx} × ${heightPx} px (outside ${activePreset.minWidthPx}–${activePreset.maxWidthPx} px)`;
    }
  } else {
    sizePass = widthPx === config.expectedWidthPx && heightPx === config.expectedHeightPx;
    sizeDetail = sizePass
      ? `${widthPx} × ${heightPx} px`
      : `${widthPx} × ${heightPx} px (expected ${config.expectedWidthPx} × ${config.expectedHeightPx} px)`;
  }

  const effectiveMinKb = activePreset ? activePreset.minKb : config.minKb;
  const effectiveMaxKb = activePreset ? activePreset.maxKb : config.maxKb;

  let kbPass = true;
  let kbDetail = hasPhoto ? 'Ready' : 'Upload a photo to check';
  if (fileSizeBytes !== null && Number.isFinite(fileSizeBytes)) {
    const kb = fileSizeBytes / 1024;
    if (effectiveMinKb !== undefined && kb < effectiveMinKb) {
      kbPass = false;
      kbDetail = `${kb.toFixed(1)} KB (minimum ${effectiveMinKb} KB)`;
    } else if (effectiveMaxKb !== undefined && kb > effectiveMaxKb) {
      kbPass = false;
      kbDetail = `${kb.toFixed(1)} KB (max ${formatKbLimitLabel(effectiveMaxKb)})`;
    } else if (effectiveMaxKb !== undefined && effectiveMinKb !== undefined) {
      kbDetail = `${kb.toFixed(1)} KB (${effectiveMinKb} KB–${formatKbLimitLabel(effectiveMaxKb)})`;
    } else if (effectiveMaxKb !== undefined) {
      kbDetail = `${kb.toFixed(1)} KB (max ${formatKbLimitLabel(effectiveMaxKb)})`;
    } else {
      kbDetail = `${kb.toFixed(1)} KB`;
    }
  } else if (effectiveMaxKb !== undefined || effectiveMinKb !== undefined) {
    kbPass = false;
    kbDetail = hasPhoto ? 'Calculating file size…' : 'Upload a photo to check KB';
  }

  const checks: CountryRequirementCheck[] = [
    { id: 'size', label: 'Pixels', detail: sizeDetail, pass: sizePass },
    { id: 'kb', label: 'File Size', detail: kbDetail, pass: kbPass }
  ];

  if (activePreset) {
    const formatPass = activePreset.allowedFormats.includes(exportFormat);
    const allowedText = activePreset.allowedFormats.map((f) => f.toUpperCase()).join(', ');
    checks.push({
      id: 'format',
      label: 'Format',
      detail: formatPass
        ? `${exportFormat.toUpperCase()} (allowed: ${allowedText})`
        : `${exportFormat.toUpperCase()} not allowed (${allowedText})`,
      pass: formatPass
    });
  }

  if (ukPreset) {
    const zoom = framingState?.cropZoom ?? 1;
    const presetMode = framingState?.selectedPresetId ?? ukPreset.presetSizeId;
    let headPass = false;
    let headDetail = 'Upload a photo to check';

    if (hasPhoto) {
      if (ukPreset.noManualCrop) {
        headPass = presetMode === 'original' && zoom <= 1.05;
        headDetail = headPass
          ? 'Head, shoulders & upper body'
          : 'Reset to uncropped full frame';
      } else {
        headPass = zoom >= 0.8 && zoom <= 2.2;
        headDetail = headPass
          ? ukPreset.id === 'uk_passport_print' || ukPreset.id === 'provisional_licence'
            ? '29–34 mm guide (64%–75%)'
            : ukPreset.id === 'uk_visa'
            ? '29–34 mm proportion aligned'
            : 'Head & shoulders centred'
          : 'Zoom too tight — align head guide';
      }
    }

    checks.push({
      id: 'head',
      label: 'Head Size',
      detail: headDetail,
      pass: headPass
    });
  }

  if (saudiPreset) {
    const zoom = framingState?.cropZoom ?? 1;
    const headPass = hasPhoto ? zoom <= 2.1 : false;
    checks.push({
      id: 'head',
      label: 'Head & Hijab',
      detail: hasPhoto
        ? headPass
          ? 'Headroom & coverings intact'
          : 'Zoom too tight — leave headroom'
        : 'Upload a photo to check',
      pass: headPass
    });
  }

  if ((!ukPreset && !saudiPreset) || ukPreset?.highlightPrintStudio || saudiPreset?.highlightPrintStudio) {
    const dpiPass = dpi >= config.expectedDpi;
    const dpiDetail = `${dpi} DPI (target ${config.expectedDpi} DPI)`;
    checks.push({ id: 'dpi', label: 'Print DPI', detail: dpiDetail, pass: dpiPass });
  }

  return { checks, allPass: checks.every((c) => c.pass) };
}

export const FORBIDDEN_COUNTRY_WORDS = [
  'official',
  'accepted',
  'guaranteed',
  'compliant',
  'approved'
] as const;

export function findForbiddenWords(text: string): string[] {
  const lower = text.toLowerCase();
  return FORBIDDEN_COUNTRY_WORDS.filter((word) => new RegExp(`\\b${word}\\b`, 'i').test(lower));
}
