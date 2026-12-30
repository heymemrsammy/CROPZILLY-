import React from 'react';
import { COUNTRY_PAGES } from '../utils/countryPages';
import { CropzillyLogo } from './CropzillyLogo';
import type { InfoPageType } from './Modals';

interface FooterProps {
  onOpenModal: (type: InfoPageType) => void;
  onNavigatePath?: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenModal, onNavigatePath }) => {
  return (
    <footer className="bg-slate-950 text-slate-400 py-10 border-t border-slate-800/90 mt-6">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <CropzillyLogo size={36} className="w-9 h-9 drop-shadow-xs" />
            <div>
              <p className="text-white font-extrabold text-base tracking-tight leading-tight">Cropzilly</p>
              <p className="text-xs text-slate-400">Stamp &amp; Passport Photo Studio</p>
            </div>
          </div>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
          <a
            href="/student-hub"
            onClick={(e) => {
              if (onNavigatePath) {
                e.preventDefault();
                onNavigatePath('/student-hub');
              }
            }}
            className="text-cyan-300 hover:text-white transition-colors font-semibold"
          >
            Student Hub
          </a>
          {COUNTRY_PAGES.filter((page) => page.id !== 'saudi-evisa' && page.id !== 'saudi-iqama').map((page) => (
            <a
              key={page.id}
              href={page.path}
              onClick={(e) => {
                if (onNavigatePath) {
                  e.preventDefault();
                  onNavigatePath(page.path);
                }
              }}
              className="text-blue-300 hover:text-white transition-colors font-medium"
            >
              {page.navLabel}
            </a>
          ))}
          <button type="button" onClick={() => onOpenModal('about')} className="hover:text-white transition-colors">
            About
          </button>
          <button type="button" onClick={() => onOpenModal('privacy')} className="hover:text-white transition-colors">
            Privacy
          </button>
          <button type="button" onClick={() => onOpenModal('terms')} className="hover:text-white transition-colors">
            Terms
          </button>
          <button type="button" onClick={() => onOpenModal('contact')} className="hover:text-white transition-colors">
            Contact
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('licences')}
            className="hover:text-white transition-colors text-slate-400 underline-offset-4 hover:underline"
          >
            Open-source licences
          </button>
        </div>

          <div className="text-xs text-slate-500 text-center md:text-right">
            <p>© {new Date().getFullYear()} Cropzilly. All rights reserved.</p>
          </div>
        </div>

        <div className="flex items-center justify-center pt-4 border-t border-slate-800/80">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full text-[11px] font-semibold text-slate-300 bg-slate-900/90 border border-slate-700/80 tracking-tight">
            Private On-Device Processing &bull; 300 DPI Print Standard
          </span>
        </div>
      </div>
    </footer>
  );
};
