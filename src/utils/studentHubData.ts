export type StudentHubCategory = 'Jobs' | 'Admissions' | 'Visa' | 'Passport' | 'ID Card';

export type StudentHubCountrySlug =
  | 'usa'
  | 'uk'
  | 'saudi-arabia'
  | 'india'
  | 'pakistan'
  | 'uae';

export type StudentHubFlagCode = 'us' | 'gb' | 'sa' | 'in' | 'pk' | 'ae';

export interface StudentHubCountryCard {
  slug: StudentHubCountrySlug;
  name: string;
  shortName: string;
  isoCode: StudentHubFlagCode;
  toolCount: number;
  categories: StudentHubCategory[];
  summary: string;
  existingPath: string | null;
  phaseNumber: number;
  phaseLabel: string;
  preserveTextRatio: boolean;
  accentGradient: string;
  borderHover: string;
  badgeClasses: string;
}

export interface StudentHubSearchEntry {
  id: string;
  title: string;
  subtitle: string;
  kind: 'country' | 'exam' | 'portal' | 'visa' | 'passport' | 'tool';
  countrySlug: StudentHubCountrySlug | 'all';
  countryLabel: string;
  categories: StudentHubCategory[];
  keywords: string[];
  targetPath: string | null;
  isLive: boolean;
  phaseNumber?: number;
}

export interface StudentHubFaq {
  question: string;
  answer: string;
}

export interface StudentHubSearchResult {
  entry: StudentHubSearchEntry;
  score: number;
  matchedFuzzy: boolean;
}

export const STUDENT_HUB_CATEGORIES: StudentHubCategory[] = [
  'Jobs',
  'Admissions',
  'Visa',
  'Passport',
  'ID Card'
];

export const STUDENT_HUB_RECENT_KEY = 'ssp_student_hub_recent_searches';
export const STUDENT_HUB_MAX_RECENT = 6;

export const STUDENT_HUB_SEO = {
  path: '/student-hub',
  title: 'Student Hub: Photo and Document Tools for Students Worldwide',
  description:
    'Find exam, job portal, visa, passport, and student ID photo tools for USA, UK, Saudi Arabia, India, Pakistan, and UAE. Check specs and resize on your device.',
  h1: 'Photo and document tools for students worldwide'
};

export const STUDENT_HUB_COUNTRIES: StudentHubCountryCard[] = [
  {
    slug: 'usa',
    name: 'USA',
    shortName: 'United States',
    isoCode: 'us',
    toolCount: 7,
    categories: ['Admissions', 'Visa', 'ID Card', 'Jobs'],
    summary: 'SAT, ACT (min 640×480, max 5 MB), DS-160 (600–1200 px, max 240 KB) plus all 7 shared tools.',
    existingPath: '/student-hub/usa',
    phaseNumber: 1,
    phaseLabel: 'Live',
    preserveTextRatio: false,
    accentGradient: 'from-blue-600/15 via-cyan-500/10 to-transparent',
    borderHover: 'hover:border-blue-400/70 dark:hover:border-blue-500/70',
    badgeClasses: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70'
  },
  {
    slug: 'uk',
    name: 'UK',
    shortName: 'United Kingdom',
    isoCode: 'gb',
    toolCount: 7,
    categories: ['Visa', 'ID Card', 'Admissions'],
    summary: 'Student visa (600×750 min, 50 KB–6 MB), university ID, and Railcard on the shared dashboard.',
    existingPath: '/student-hub/uk',
    phaseNumber: 2,
    phaseLabel: 'Live',
    preserveTextRatio: false,
    accentGradient: 'from-indigo-600/15 via-sky-500/10 to-transparent',
    borderHover: 'hover:border-indigo-400/70 dark:hover:border-indigo-500/70',
    badgeClasses: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70'
  },
  {
    slug: 'saudi-arabia',
    name: 'Saudi Arabia',
    shortName: 'KSA',
    isoCode: 'sa',
    toolCount: 7,
    categories: ['Admissions', 'Visa', 'ID Card'],
    summary: 'Study in Saudi (4×6 cm, under 100 KB) plus all 7 shared tools on one layout.',
    existingPath: '/student-hub/saudi-arabia',
    phaseNumber: 3,
    phaseLabel: 'Live',
    preserveTextRatio: true,
    accentGradient: 'from-emerald-600/15 via-amber-500/10 to-transparent',
    borderHover: 'hover:border-emerald-400/70 dark:hover:border-emerald-500/70',
    badgeClasses: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70'
  },
  {
    slug: 'india',
    name: 'India',
    shortName: 'India',
    isoCode: 'in',
    toolCount: 7,
    categories: ['Jobs', 'Admissions', 'ID Card'],
    summary: 'IBPS (200×230, 20–50 KB), SSC signature (10–20 KB), UPSC, and NEET/JEE presets.',
    existingPath: '/student-hub/india',
    phaseNumber: 4,
    phaseLabel: 'Live',
    preserveTextRatio: false,
    accentGradient: 'from-amber-500/15 via-teal-500/10 to-transparent',
    borderHover: 'hover:border-amber-400/70 dark:hover:border-amber-500/70',
    badgeClasses: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70'
  },
  {
    slug: 'pakistan',
    name: 'Pakistan',
    shortName: 'Pakistan',
    isoCode: 'pk',
    toolCount: 7,
    categories: ['Jobs', 'Admissions', 'ID Card'],
    summary: 'FPSC/CSS (under 30 KB), PPSC (under 25 KB), NTS, and university custom presets.',
    existingPath: '/student-hub/pakistan',
    phaseNumber: 5,
    phaseLabel: 'Live',
    preserveTextRatio: false,
    accentGradient: 'from-sky-600/15 via-emerald-500/10 to-transparent',
    borderHover: 'hover:border-sky-400/70 dark:hover:border-sky-500/70',
    badgeClasses: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70'
  },
  {
    slug: 'uae',
    name: 'UAE',
    shortName: 'United Arab Emirates',
    isoCode: 'ae',
    toolCount: 7,
    categories: ['Visa', 'Passport', 'ID Card', 'Admissions'],
    summary: 'Student residence visa (43×55 mm, white) and university ID on the shared dashboard.',
    existingPath: '/student-hub/uae',
    phaseNumber: 6,
    phaseLabel: 'Live',
    preserveTextRatio: false,
    accentGradient: 'from-teal-600/15 via-rose-500/10 to-transparent',
    borderHover: 'hover:border-teal-400/70 dark:hover:border-teal-500/70',
    badgeClasses: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70'
  }
];

export const STUDENT_HUB_SEARCH_INDEX: StudentHubSearchEntry[] = [
  // Countries
  {
    id: 'country-usa',
    title: 'USA Student Dashboard',
    subtitle: 'SAT, ACT, DS-160 photo checker + 6 shared student tools',
    kind: 'country',
    countrySlug: 'usa',
    countryLabel: 'USA',
    categories: ['Admissions', 'Visa', 'ID Card', 'Jobs'],
    keywords: ['usa', 'us', 'united states', 'america', 'american', 'sat', 'act', 'ds-160', 'student dashboard'],
    targetPath: '/student-hub/usa',
    isLive: true,
    phaseNumber: 1
  },
  {
    id: 'country-uk',
    title: 'UK Student Dashboard',
    subtitle: 'Student visa (600×750 min, 50 KB–6 MB), university ID & Railcard + 6 shared tools',
    kind: 'country',
    countrySlug: 'uk',
    countryLabel: 'UK',
    categories: ['Visa', 'ID Card', 'Admissions'],
    keywords: ['uk', 'united kingdom', 'britain', 'british', 'england', 'railcard', 'student visa'],
    targetPath: '/student-hub/uk',
    isLive: true,
    phaseNumber: 2
  },
  {
    id: 'country-saudi',
    title: 'Saudi Arabia Student Dashboard',
    subtitle: 'Study in Saudi (4×6 cm, under 100 KB) + 6 shared tools',
    kind: 'country',
    countrySlug: 'saudi-arabia',
    countryLabel: 'Saudi Arabia',
    categories: ['Admissions', 'Visa', 'ID Card'],
    keywords: ['saudi', 'saudi arabia', 'ksa', 'study in saudi', 'scholarship'],
    targetPath: '/student-hub/saudi-arabia',
    isLive: true,
    phaseNumber: 3
  },
  {
    id: 'country-india',
    title: 'India Student Dashboard',
    subtitle: 'IBPS, SSC signature, UPSC & NEET/JEE presets + 6 shared tools',
    kind: 'country',
    countrySlug: 'india',
    countryLabel: 'India',
    categories: ['Jobs', 'Admissions', 'ID Card'],
    keywords: ['india', 'indian', 'ibps', 'ssc', 'upsc', 'neet', 'jee'],
    targetPath: '/student-hub/india',
    isLive: true,
    phaseNumber: 4
  },
  {
    id: 'country-pakistan',
    title: 'Pakistan Student Dashboard',
    subtitle: 'FPSC/CSS, PPSC, NTS & university custom presets + 6 shared tools',
    kind: 'country',
    countrySlug: 'pakistan',
    countryLabel: 'Pakistan',
    categories: ['Jobs', 'Admissions', 'ID Card'],
    keywords: ['pakistan', 'pak', 'fpsc', 'css', 'ppsc', 'nts', 'university'],
    targetPath: '/student-hub/pakistan',
    isLive: true,
    phaseNumber: 5
  },
  {
    id: 'country-uae',
    title: 'UAE Student Dashboard',
    subtitle: 'Student residence visa (43×55 mm, white) & university ID + 6 shared tools',
    kind: 'country',
    countrySlug: 'uae',
    countryLabel: 'UAE',
    categories: ['Visa', 'Passport', 'ID Card', 'Admissions'],
    keywords: ['uae', 'emirates', 'dubai', 'abu dhabi', 'emirates id', 'residence visa', 'gcc'],
    targetPath: '/student-hub/uae',
    isLive: true,
    phaseNumber: 6
  },

  // USA Live Presets
  {
    id: 'usa-sat',
    title: 'SAT Photo Checker',
    subtitle: 'Custom dimensions & KB — editing off by default with rejection warning',
    kind: 'exam',
    countrySlug: 'usa',
    countryLabel: 'USA',
    categories: ['Admissions'],
    keywords: ['sat', 'college board', 'test photo', 'admission'],
    targetPath: '/student-hub/usa',
    isLive: true
  },
  {
    id: 'usa-act',
    title: 'ACT Photo Checker',
    subtitle: 'JPG/PNG/BMP, portrait, min 640×480 px, max 5 MB',
    kind: 'exam',
    countrySlug: 'usa',
    countryLabel: 'USA',
    categories: ['Admissions'],
    keywords: ['act', '640x480', 'bmp', '5mb', 'test photo'],
    targetPath: '/student-hub/usa',
    isLive: true
  },
  {
    id: 'us-ds160',
    title: 'DS-160 Visa Photo',
    subtitle: 'Square JPG, 600–1200 px, max 240 KB',
    kind: 'visa',
    countrySlug: 'usa',
    countryLabel: 'USA',
    categories: ['Visa'],
    keywords: ['ds-160', 'ds160', 'us visa', 'f1', 'student visa', '240kb', '600x600'],
    targetPath: '/student-hub/usa',
    isLive: true
  },

  // Upcoming Country Presets (inside shared Student Hub)
  {
    id: 'uk-visa',
    title: 'UK Student Visa',
    subtitle: 'JPG min 600×750 px, 50 KB–6 MB',
    kind: 'visa',
    countrySlug: 'uk',
    countryLabel: 'UK',
    categories: ['Visa'],
    keywords: ['uk visa', 'student route', '600x750', '6mb'],
    targetPath: '/student-hub/uk',
    isLive: true,
    phaseNumber: 2
  },
  {
    id: 'uk-railcard',
    title: 'UK Railcard Photo',
    subtitle: 'JPG or PNG, max 5 MB on the shared dashboard',
    kind: 'portal',
    countrySlug: 'uk',
    countryLabel: 'UK',
    categories: ['ID Card'],
    keywords: ['railcard', '16-25 railcard', 'student card'],
    targetPath: '/student-hub/uk',
    isLive: true,
    phaseNumber: 2
  },
  {
    id: 'sa-study',
    title: 'Study in Saudi Photo',
    subtitle: '4×6 cm, white background, JPG under 100 KB',
    kind: 'portal',
    countrySlug: 'saudi-arabia',
    countryLabel: 'Saudi Arabia',
    categories: ['Admissions'],
    keywords: ['study in saudi', 'scholarship', '4x6 cm', '100kb'],
    targetPath: '/student-hub/saudi-arabia',
    isLive: true,
    phaseNumber: 3
  },
  {
    id: 'in-ibps',
    title: 'IBPS Photo & Signature',
    subtitle: '200×230 px, 20–50 KB JPG; signature 140×60 px, 10–20 KB',
    kind: 'exam',
    countrySlug: 'india',
    countryLabel: 'India',
    categories: ['Jobs'],
    keywords: ['ibps', 'bank exam', '200x230', 'signature'],
    targetPath: '/student-hub/india',
    isLive: true,
    phaseNumber: 4
  },
  {
    id: 'in-ssc',
    title: 'SSC Signature (10–20 KB)',
    subtitle: 'Signature resize preset on the shared dashboard (photo is live)',
    kind: 'exam',
    countrySlug: 'india',
    countryLabel: 'India',
    categories: ['Jobs'],
    keywords: ['ssc', 'signature', '10kb', '20kb'],
    targetPath: '/student-hub/india',
    isLive: true,
    phaseNumber: 4
  },
  {
    id: 'in-upsc',
    title: 'UPSC Photo (20–200 KB)',
    subtitle: '20–200 KB JPG on the shared dashboard (pixel bounds custom)',
    kind: 'exam',
    countrySlug: 'india',
    countryLabel: 'India',
    categories: ['Jobs'],
    keywords: ['upsc', 'ias', 'civil services', '200kb'],
    targetPath: '/student-hub/india',
    isLive: true,
    phaseNumber: 4
  },
  {
    id: 'in-neet-jee',
    title: 'NEET / JEE Photo (10–200 KB)',
    subtitle: '10–200 KB JPG on the shared dashboard (pixel bounds custom)',
    kind: 'exam',
    countrySlug: 'india',
    countryLabel: 'India',
    categories: ['Admissions'],
    keywords: ['neet', 'jee', 'entrance', '10-200 kb'],
    targetPath: '/student-hub/india',
    isLive: true,
    phaseNumber: 4
  },
  {
    id: 'pk-fpsc',
    title: 'FPSC / CSS Photo',
    subtitle: 'JPG under 30 KB on the shared dashboard (pixel bounds custom)',
    kind: 'exam',
    countrySlug: 'pakistan',
    countryLabel: 'Pakistan',
    categories: ['Jobs'],
    keywords: ['fpsc', 'css', '30kb', 'pakistan job'],
    targetPath: '/student-hub/pakistan',
    isLive: true,
    phaseNumber: 5
  },
  {
    id: 'pk-ppsc',
    title: 'PPSC Photo',
    subtitle: 'JPG under 25 KB on the shared dashboard (pixel bounds custom)',
    kind: 'exam',
    countrySlug: 'pakistan',
    countryLabel: 'Pakistan',
    categories: ['Jobs'],
    keywords: ['ppsc', '25kb', 'pakistan'],
    targetPath: '/student-hub/pakistan',
    isLive: true,
    phaseNumber: 5
  },
  {
    id: 'pk-nts',
    title: 'NTS & University Custom',
    subtitle: 'Custom dimensions and KB on the shared dashboard',
    kind: 'exam',
    countrySlug: 'pakistan',
    countryLabel: 'Pakistan',
    categories: ['Jobs', 'Admissions'],
    keywords: ['nts', 'university', 'admission', 'custom kb'],
    targetPath: '/student-hub/pakistan',
    isLive: true,
    phaseNumber: 5
  },
  {
    id: 'ae-visa',
    title: 'UAE Student Residence Visa',
    subtitle: '43×55 mm, white background on the shared dashboard',
    kind: 'visa',
    countrySlug: 'uae',
    countryLabel: 'UAE',
    categories: ['Visa', 'Passport'],
    keywords: ['uae visa', 'dubai visa', 'student visa uae', 'residence visa', '43x55', 'passport'],
    targetPath: '/student-hub/uae',
    isLive: true,
    phaseNumber: 6
  },

  // 7 Shared Tools (live via /student-hub/usa)
  {
    id: 'tool-bg-changer',
    title: 'Background Changer',
    subtitle: 'Opens the existing editor with a non-test/visa confirmation guard',
    kind: 'tool',
    countrySlug: 'usa',
    countryLabel: 'Shared Tool',
    categories: ['ID Card', 'Jobs'],
    keywords: ['background changer', 'background remover', 'bg remove', 'white background'],
    targetPath: '/student-hub/usa',
    isLive: true
  },
  {
    id: 'tool-signature',
    title: 'Signature Resize',
    subtitle: 'On-device paper cleaner and custom pixel/KB signature export',
    kind: 'tool',
    countrySlug: 'usa',
    countryLabel: 'Shared Tool',
    categories: ['Jobs', 'Admissions'],
    keywords: ['signature', 'sign', 'cleaner', 'resize'],
    targetPath: '/student-hub/usa',
    isLive: true
  },
  {
    id: 'tool-kb-compressor',
    title: 'Compress to KB',
    subtitle: 'Shrink JPG size locally and inspect exact final KB',
    kind: 'tool',
    countrySlug: 'usa',
    countryLabel: 'Shared Tool',
    categories: ['Jobs', 'Admissions', 'Visa'],
    keywords: ['compress', 'kb', 'size reducer', 'under 240kb', 'under 50kb', 'file size'],
    targetPath: '/student-hub/usa',
    isLive: true
  },
  {
    id: 'tool-pdf',
    title: 'PDF Tools (Image to PDF, Merge, Compress)',
    subtitle: 'Combine images, merge PDFs, and repack PDF streams on your device',
    kind: 'tool',
    countrySlug: 'usa',
    countryLabel: 'Shared Tool',
    categories: ['Admissions', 'Visa', 'Jobs'],
    keywords: ['pdf', 'image to pdf', 'merge pdf', 'compress pdf', 'combine pdf'],
    targetPath: '/student-hub/usa',
    isLive: true
  },
  {
    id: 'tool-student-id',
    title: 'Unofficial Student ID Style Card',
    subtitle: 'Create a mockup card permanently labeled UNOFFICIAL',
    kind: 'tool',
    countrySlug: 'usa',
    countryLabel: 'Shared Tool',
    categories: ['ID Card'],
    keywords: ['student id', 'id card', 'unofficial', 'campus card'],
    targetPath: '/student-hub/usa',
    isLive: true
  }
];

export const STUDENT_HUB_FAQS: StudentHubFaq[] = [
  {
    question: 'How is the Student Hub dashboard organized?',
    answer:
      'Every country shares ONE consistent 7-tool dashboard layout: Test / Admission Photo, Background Changer, Signature Resize, Compress to KB, PDF Tools, unofficial Student ID Card, and a country Guide with 5 FAQs. Switching countries changes only the flag, colours, and preset data.'
  },
  {
    question: 'Which countries are live right now?',
    answer:
      'All 6 countries are live on the shared 7-tool dashboard: USA (/student-hub/usa), UK (/student-hub/uk), Saudi Arabia (/student-hub/saudi-arabia), India (/student-hub/india), Pakistan (/student-hub/pakistan), and UAE (/student-hub/uae).'
  },
  {
    question: 'Do test, visa, and passport presets allow editing by default?',
    answer:
      'No. Editing stays off by default with a rejection warning so photos are not altered accidentally. Background Changer is strictly guarded for non-test, non-visa, and non-passport images.'
  },
  {
    question: 'Do my photos, signatures, or PDFs leave my browser?',
    answer:
      'No. The photo checker, signature cleaner/resizer, KB compressor, PDF tools (Image to PDF, merge, compress), and unofficial Student ID card generator run locally on your device.'
  },
  {
    question: 'How does the search bar handle spelling mistakes?',
    answer:
      'The search matches exact words, partial prefixes, keywords, and close spelling variations using edit-distance scoring. Searching "pakstan", "pasport", "ibsp", or "emirats" still finds the right country or tool.'
  },
  {
    question: 'Why does the Saudi Arabia flag use a different hover animation?',
    answer:
      'The Saudi Arabia flag contains script lettering. To keep that lettering sharp and undistorted, it uses a flat vertical float and gentle light sheen instead of skewing or perspective waves.'
  }
];

export function normalizeHubQuery(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

function scoreTokenAgainstWord(token: string, word: string): { score: number; fuzzy: boolean } {
  if (!token || !word) return { score: 0, fuzzy: false };
  if (word === token) return { score: 42, fuzzy: false };
  if (word.startsWith(token)) return { score: 32, fuzzy: false };
  if (word.includes(token) && token.length >= 2) return { score: 20, fuzzy: false };

  if (token.length >= 3 && Math.abs(word.length - token.length) <= 2) {
    const dist = levenshteinDistance(token, word);
    const maxDist = token.length >= 6 ? 2 : 1;
    if (dist <= maxDist) {
      return { score: Math.max(8, 24 - dist * 7), fuzzy: true };
    }
  }
  return { score: 0, fuzzy: false };
}

export function searchStudentHub(
  rawQuery: string,
  activeCategories: StudentHubCategory[] = [],
  limit = 10
): StudentHubSearchResult[] {
  const query = normalizeHubQuery(rawQuery);
  const categorySet = new Set(activeCategories);

  const filtered = STUDENT_HUB_SEARCH_INDEX.filter((entry) => {
    if (categorySet.size === 0) return true;
    return entry.categories.some((c) => categorySet.has(c));
  });

  if (!query) {
    return filtered.slice(0, limit).map((entry, idx) => ({
      entry,
      score: 100 - idx,
      matchedFuzzy: false
    }));
  }

  const tokens = query.split(' ').filter(Boolean);
  const results: StudentHubSearchResult[] = [];

  for (const entry of filtered) {
    const titleNorm = normalizeHubQuery(entry.title);
    const subtitleNorm = normalizeHubQuery(entry.subtitle);
    const countryNorm = normalizeHubQuery(entry.countryLabel);
    const keywordNorms = entry.keywords.map(normalizeHubQuery);
    const fullText = [titleNorm, countryNorm, ...keywordNorms, subtitleNorm].join(' ');
    const words = Array.from(new Set(fullText.split(' ').filter((w) => w.length >= 2)));

    let totalScore = 0;
    let allTokensMatched = true;
    let usedFuzzy = false;

    if (titleNorm.startsWith(query)) totalScore += 60;
    else if (titleNorm.includes(query)) totalScore += 40;
    else if (fullText.includes(query)) totalScore += 26;

    for (const token of tokens) {
      let best = { score: 0, fuzzy: false };
      for (const word of words) {
        const candidate = scoreTokenAgainstWord(token, word);
        if (candidate.score > best.score) best = candidate;
      }
      if (best.score === 0) {
        allTokensMatched = false;
        break;
      }
      totalScore += best.score;
      if (best.fuzzy) usedFuzzy = true;
    }

    if (allTokensMatched && totalScore > 0) {
      if (entry.kind === 'country') totalScore += 8;
      if (entry.isLive) totalScore += 4;
      results.push({ entry, score: totalScore, matchedFuzzy: usedFuzzy });
    }
  }

  results.sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title));
  return results.slice(0, limit);
}

export function filterCountriesByHubQuery(
  rawQuery: string,
  activeCategories: StudentHubCategory[] = []
): StudentHubCountryCard[] {
  const categorySet = new Set(activeCategories);
  const query = normalizeHubQuery(rawQuery);

  let pool = STUDENT_HUB_COUNTRIES.filter((c) => {
    if (categorySet.size === 0) return true;
    return c.categories.some((cat) => categorySet.has(cat));
  });

  if (!query) return pool;

  const matchedResults = searchStudentHub(rawQuery, activeCategories, 40);
  const matchedSlugs = new Set<StudentHubCountrySlug>();
  let matchesAll = false;

  for (const res of matchedResults) {
    if (res.entry.countrySlug === 'all') matchesAll = true;
    else matchedSlugs.add(res.entry.countrySlug);
  }

  if (matchesAll && matchedSlugs.size === 0) return pool;
  pool = pool.filter((c) => matchedSlugs.has(c.slug));
  return pool;
}

export function loadRecentHubSearches(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(STUDENT_HUB_RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, STUDENT_HUB_MAX_RECENT);
  } catch {
    return [];
  }
}

export function saveRecentHubSearch(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return loadRecentHubSearches();
  const existing = loadRecentHubSearches();
  const next = [
    trimmed,
    ...existing.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())
  ].slice(0, STUDENT_HUB_MAX_RECENT);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STUDENT_HUB_RECENT_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
  return next;
}

export function clearRecentHubSearches(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STUDENT_HUB_RECENT_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function buildStudentHubFaqSchemaJson(): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: STUDENT_HUB_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer
      }
    }))
  });
}
