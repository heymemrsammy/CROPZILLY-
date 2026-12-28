import React from 'react';
import {
  Camera,
  Crop,
  Download,
  GraduationCap,
  Home,
  Moon,
  Palette,
  Printer,
  SlidersHorizontal,
  Sun,
  Upload
} from 'lucide-react';
import type { StudioStepId } from '../types';

export const STUDIO_STEPS: { id: StudioStepId; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'upload', label: 'Upload', shortLabel: 'Upload', icon: Upload },
  { id: 'background', label: 'Background', shortLabel: 'BG', icon: Palette },
  { id: 'crop', label: 'Crop', shortLabel: 'Crop', icon: Crop },
  { id: 'refine', label: 'Refine', shortLabel: 'Refine', icon: SlidersHorizontal },
  { id: 'download', label: 'Download', shortLabel: 'Save', icon: Download }
];

interface NavbarProps {
  hasPhoto: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onUploadClick: () => void;
  onOpenPrintStudio: () => void;
  onGoHome: () => void;
  isHomeActive?: boolean;
  onOpenStudentHub: () => void;
  isStudentHubActive?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  hasPhoto,
  theme,
  onToggleTheme,
  onUploadClick,
  onOpenPrintStudio,
  onGoHome,
  isHomeActive = false,
  onOpenStudentHub,
  isStudentHubActive = false
}) => {
  return (
    <header className="sticky top-0 z-40 h-12 sm:h-14 shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors duration-200">
      <div className="h-full px-2 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-3 max-w-[1920px] mx-auto">
        <div className="flex items-center gap-1 sm:gap-2 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2 shrink-0 text-left group transition-transform duration-200 active:scale-95"
            aria-label="StampSizePhoto"
            title="StampSizePhoto"
          >
            <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs group-hover:bg-blue-700 transition-colors duration-200">
              <Camera className="w-4 h-4" />
            </span>
            <span className="hidden sm:inline text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              StampSizePhoto
            </span>
          </button>

          <button
            type="button"
            onClick={onGoHome}
            aria-label="Home"
            title="Home"
            className={`h-8 w-8 sm:w-auto sm:px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-200 ease-out active:scale-95 ${
              isHomeActive
                ? 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Home</span>
          </button>

          <button
            type="button"
            onClick={onOpenStudentHub}
            aria-label="Student Hub"
            title="Student Hub"
            className={`student-hub-nav-btn ${
              isStudentHubActive ? 'student-hub-nav-btn-active' : ''
            } h-8 px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 text-slate-900 dark:text-white`}
          >
            <GraduationCap className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-300 shrink-0" />
            <span className="hidden sm:inline">Student Hub</span>
            <span className="inline sm:hidden">Hub</span>
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPrintStudio}
            aria-label="Print"
            title="Print"
            className="h-8 w-8 sm:w-auto sm:px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all duration-200 ease-out active:scale-95 whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Print</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 flex items-center justify-center transition-all duration-200 ease-out active:scale-95 shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onUploadClick}
            aria-label={hasPhoto ? 'Upload new photo' : 'Upload'}
            title={hasPhoto ? 'Upload a new photo' : 'Upload a photo'}
            className="h-8 px-2 sm:px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] sm:text-xs font-semibold transition-all duration-200 ease-out active:scale-95 inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>{hasPhoto ? 'New' : 'Upload'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
