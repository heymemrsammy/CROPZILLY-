import React from 'react';
import { Camera } from 'lucide-react';
import { COUNTRY_PAGES } from '../utils/countryPages';
import type { InfoPageType } from './Modals';

interface FooterProps {
  onOpenModal: (type: InfoPageType) => void;
  onNavigatePath?: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenModal, onNavigatePath }) => {
  return (
    <footer className="bg-slate-900 text-slate-400 py-10 border-t border-slate-800 mt-8">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
            <Camera className="w-4 h-4" />
          </span>
          <div>
            <p className="text-white font-bold text-sm">StampSizePhoto</p>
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
          <p>© {new Date().getFullYear()} StampSizePhoto. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
