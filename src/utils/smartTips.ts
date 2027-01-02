import type { StudioStepId } from '../types';

export type SmartTipIconId =
  | 'brush'
  | 'hair'
  | 'light'
  | 'contrast'
  | 'print'
  | 'kb'
  | 'bg'
  | 'crop';

export interface SmartTipItem {
  id: string;
  title: string;
  body: string;
  step: StudioStepId;
  steps: StudioStepId[];
  icon: SmartTipIconId;
  actionLabel: string;
  targetSelector: string;
  fallbackSelector?: string;
}

export const STEP_DISPLAY_LABELS: Record<StudioStepId, string> = {
  upload: 'Upload',
  background: 'Background',
  crop: 'Crop & Size',
  refine: 'Refine',
  download: 'Download'
};

export const SMART_TIPS: SmartTipItem[] = [
  {
    id: 'brush-tricks',
    title: 'Brush tricks for tricky spots',
    body: 'Zoom in, lower brush size to 4–8 px, and use Erase gap to clear trapped background between curls or collars. Switch to Restore strand to bring back missing edges.',
    step: 'refine',
    steps: ['refine', 'upload'],
    icon: 'brush',
    actionLabel: 'Show me',
    targetSelector: '[data-tip-target="hair-brush"]',
    fallbackSelector: '[data-tip-target="hair-controls"]'
  },
  {
    id: 'hair-edges',
    title: 'Clean, natural hair edges',
    body: 'Try small tweaks to Hair Edge Cleanup and Gap Cleaner instead of maxing sliders. Add a touch of Color Spill Removal if your old wall tinted your hair edge.',
    step: 'refine',
    steps: ['refine', 'background'],
    icon: 'hair',
    actionLabel: 'Show me',
    targetSelector: '[data-tip-target="hair-controls"]',
    fallbackSelector: '[data-testid="better-hair-1024-btn"]'
  },
  {
    id: 'lighting',
    title: 'Even out harsh lighting',
    body: 'Enable Soft Light Fix gently to lift shadows under the eyes or on one side of the face. Keep the slider modest for official passport or visa photos.',
    step: 'refine',
    steps: ['refine', 'upload'],
    icon: 'light',
    actionLabel: 'Show me',
    targetSelector: '[data-testid="soft-light-section"]',
    fallbackSelector: '[data-tip-target="photo-adjust"]'
  },
  {
    id: 'contrast',
    title: 'Balanced brightness & contrast',
    body: 'Small Brightness and Contrast adjustments can rescue dull indoor shots. Avoid heavy changes if your passport, visa, or exam portal forbids edited photos.',
    step: 'refine',
    steps: ['refine', 'crop'],
    icon: 'contrast',
    actionLabel: 'Show me',
    targetSelector: '[data-tip-target="photo-adjust"]',
    fallbackSelector: '[data-testid="soft-light-section"]'
  },
  {
    id: 'print-100',
    title: 'Print at 100% actual size',
    body: 'In Print Studio, export a 4×6 or A4 sheet and set your printer to "Actual Size" or "100% scale". Turn off "Fit to page" so millimeter dimensions stay exact.',
    step: 'download',
    steps: ['download', 'crop'],
    icon: 'print',
    actionLabel: 'Show me',
    targetSelector: '[data-tip-target="print-sheet-btn"]'
  },
  {
    id: 'kb-limit',
    title: 'Stay under a strict KB limit',
    body: 'Use JPG format and enter your portal’s max file size in the target KB box (for example 30 KB or 50 KB) before downloading so the file uploads cleanly on the first try.',
    step: 'download',
    steps: ['download', 'upload'],
    icon: 'kb',
    actionLabel: 'Show me',
    targetSelector: '#custom-kb-input',
    fallbackSelector: '[data-testid="live-final-kb"]'
  },
  {
    id: 'plain-background',
    title: 'Pick a portal-safe background',
    body: 'Most passport and exam forms expect plain White, Off White, or Light Blue. Use gradients or custom colours only for CVs, badges, or informal profiles.',
    step: 'background',
    steps: ['background'],
    icon: 'bg',
    actionLabel: 'Show me',
    targetSelector: '[data-testid="background-studio-section"]'
  },
  {
    id: 'auto-center',
    title: 'Keep head height balanced',
    body: 'Leave clear space above the top of the hair and keep both eyes level inside the crop frame. Use Auto Center to quickly align your portrait.',
    step: 'crop',
    steps: ['crop'],
    icon: 'crop',
    actionLabel: 'Show me',
    targetSelector: '[data-testid="auto-center-btn"]',
    fallbackSelector: '[data-testid="studio-preview-frame"]'
  }
];

export function getSmartTipsForStep(activeStep: StudioStepId, showAll: boolean): SmartTipItem[] {
  const primary = SMART_TIPS.filter((tip) => tip.step === activeStep);
  const secondary = SMART_TIPS.filter((tip) => tip.step !== activeStep && tip.steps.includes(activeStep));
  if (showAll) {
    const others = SMART_TIPS.filter((tip) => !tip.steps.includes(activeStep));
    return [...primary, ...secondary, ...others];
  }
  const matching = [...primary, ...secondary];
  return matching.length > 0 ? matching : SMART_TIPS.slice(0, 4);
}
