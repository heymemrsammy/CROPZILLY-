export type ShowcaseCategoryId =
  | 'passport-cnic'
  | 'stamp-size'
  | 'student-exam'
  | 'cv-profile';

export type ShowcaseCardRole = 'original' | 'cutout' | 'backdrop' | 'studio';

export interface ShowcaseCategoryDef {
  id: ShowcaseCategoryId;
  label: string;
  specText: string;
  rawWallBg: string;
  rawWallAccent: string;
  solidBg: string;
  solidBgLabel: string;
  solidBgIsDark: boolean;
  studioAccent: string;
  studioCopiesLabel: string;
  hairStyle: 'short' | 'wavy' | 'hijab' | 'fade';
  skinTone: string;
  skinShade: string;
  shirtColor: string;
  shirtAccent: string;
  collarStyle: 'suit' | 'polo' | 'blazer' | 'shirt';
  hairColor: string;
  glasses?: boolean;
  beard?: boolean;
  samplePaths: Record<ShowcaseCardRole, string>;
  captions: Record<ShowcaseCardRole, string>;
}

export const SHOWCASE_CATEGORIES: ShowcaseCategoryDef[] = [
  {
    id: 'passport-cnic',
    label: 'Passport & CNIC',
    specText: '35 × 45 mm · 413 × 531 px · 300 DPI',
    rawWallBg: '#cbd5e1',
    rawWallAccent: '#94a3b8',
    solidBg: '#1d4ed8',
    solidBgLabel: 'Royal Blue · #1D4ED8',
    solidBgIsDark: true,
    studioAccent: '#0ea5e9',
    studioCopiesLabel: '8-copy 4×6 print sheet',
    hairStyle: 'short',
    skinTone: '#ecc29f',
    skinShade: '#d9a67f',
    shirtColor: '#0f172a',
    shirtAccent: '#e2e8f0',
    collarStyle: 'suit',
    hairColor: '#1f1814',
    beard: true,
    samplePaths: {
      original: '/samples/passport-cnic-original.jpg',
      cutout: '/samples/passport-cnic-cutout.png',
      backdrop: '/samples/passport-cnic-backdrop.jpg',
      studio: '/samples/passport-cnic-studio.jpg'
    },
    captions: {
      original: 'Home wall with frame shadows',
      cutout: 'Hair & shoulder edges isolated',
      backdrop: 'Flat Royal Blue studio finish',
      studio: '8-copy sheet with cut guides'
    }
  },
  {
    id: 'stamp-size',
    label: 'Stamp Size',
    specText: '20 × 25 mm · 236 × 295 px · Under 50 KB',
    rawWallBg: '#d6d3d1',
    rawWallAccent: '#a8a29e',
    solidBg: '#ffffff',
    solidBgLabel: 'Pure White · #FFFFFF',
    solidBgIsDark: false,
    studioAccent: '#6366f1',
    studioCopiesLabel: '24-copy A4 stamp sheet',
    hairStyle: 'wavy',
    skinTone: '#f1cfb3',
    skinShade: '#dca985',
    shirtColor: '#1e3a8a',
    shirtAccent: '#dbeafe',
    collarStyle: 'shirt',
    hairColor: '#2c1e18',
    samplePaths: {
      original: '/samples/stamp-size-original.jpg',
      cutout: '/samples/stamp-size-cutout.png',
      backdrop: '/samples/stamp-size-backdrop.jpg',
      studio: '/samples/stamp-size-studio.jpg'
    },
    captions: {
      original: 'Cluttered room & window glare',
      cutout: 'Clean transparent portrait mask',
      backdrop: 'Crisp Pure White official finish',
      studio: '24-copy grid ready to print'
    }
  },
  {
    id: 'student-exam',
    label: 'Student & Exam',
    specText: '35 × 45 mm · 413 × 531 px · Exam portals',
    rawWallBg: '#dbeafe',
    rawWallAccent: '#93c5fd',
    solidBg: '#ffffff',
    solidBgLabel: 'Pure White · #FFFFFF',
    solidBgIsDark: false,
    studioAccent: '#38bdf8',
    studioCopiesLabel: '12-copy admission sheet',
    hairStyle: 'hijab',
    skinTone: '#edd0b6',
    skinShade: '#d5a882',
    shirtColor: '#1e293b',
    shirtAccent: '#4f46e5',
    collarStyle: 'blazer',
    hairColor: '#4f46e5',
    samplePaths: {
      original: '/samples/student-exam-original.jpg',
      cutout: '/samples/student-exam-cutout.png',
      backdrop: '/samples/student-exam-backdrop.jpg',
      studio: '/samples/student-exam-studio.jpg'
    },
    captions: {
      original: 'Study room wall behind subject',
      cutout: 'Smooth drape & shoulder contour',
      backdrop: 'Bright Pure White portal backdrop',
      studio: '12-copy admission print layout'
    }
  },
  {
    id: 'cv-profile',
    label: 'CV & Profile',
    specText: 'Original ratio · High-res PNG / JPG export',
    rawWallBg: '#e2e8f0',
    rawWallAccent: '#94a3b8',
    solidBg: '#1d4ed8',
    solidBgLabel: 'Royal Blue · #1D4ED8',
    solidBgIsDark: true,
    studioAccent: '#818cf8',
    studioCopiesLabel: 'Balanced portrait finish',
    hairStyle: 'fade',
    skinTone: '#e5b892',
    skinShade: '#cc986e',
    shirtColor: '#334155',
    shirtAccent: '#f8fafc',
    collarStyle: 'polo',
    hairColor: '#18181b',
    glasses: true,
    samplePaths: {
      original: '/samples/cv-profile-original.jpg',
      cutout: '/samples/cv-profile-cutout.png',
      backdrop: '/samples/cv-profile-backdrop.jpg',
      studio: '/samples/cv-profile-studio.jpg'
    },
    captions: {
      original: 'Indoor office wall & lighting',
      cutout: 'Clean glasses & collar edges',
      backdrop: 'Confident Royal Blue tone',
      studio: 'Soft gradient executive framing'
    }
  }
];

export const SHOWCASE_CARD_META: {
  role: ShowcaseCardRole;
  title: string;
  badge: string;
}[] = [
  { role: 'original', title: 'Original', badge: 'Original' },
  { role: 'cutout', title: 'Transparent Cutout', badge: 'AI Cutout' },
  { role: 'backdrop', title: 'Official Solid Backdrop', badge: '300 DPI Ready' },
  { role: 'studio', title: 'Studio / Print Output', badge: 'Print & Export' }
];
