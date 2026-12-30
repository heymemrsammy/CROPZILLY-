import React from 'react';
import { Award, Lock, Wand2 } from 'lucide-react';

const BENTO_FEATURES = [
  {
    title: 'Exam & Job Portals Ready',
    description:
      'Pre-calibrated dimensions and < 50 KB compression for HEC, FPSC, PPSC, NUST, NTS, and university admissions.',
    icon: Award,
    iconWrap: 'from-cyan-500 to-blue-600',
    hoverBorder: 'hover:border-cyan-300 dark:hover:border-cyan-600/70'
  },
  {
    title: 'Studio Hair & Halo Cleanup',
    description:
      'Sub-pixel hair edge refinement and color spill removal without jagged cutouts.',
    icon: Wand2,
    iconWrap: 'from-indigo-500 to-violet-600',
    hoverBorder: 'hover:border-violet-300 dark:hover:border-violet-600/70'
  },
  {
    title: 'Zero Server Upload Privacy',
    description:
      'Your personal ID and passport photos stay secure right on your device.',
    icon: Lock,
    iconWrap: 'from-emerald-500 to-teal-600',
    hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-600/70'
  }
];

export const PortalBentoStrip: React.FC = () => {
  return (
    <div id="portal-ready" className="max-w-5xl mx-auto">
      <div className="text-center mb-8">
        <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
          Built for Official Applications &amp; Exams
        </h3>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2 max-w-2xl mx-auto">
          Precision formatting designed for strict government, passport, and admission portals.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {BENTO_FEATURES.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              style={{ animationDelay: `${idx * 80}ms` }}
              className={`cz-bento-card group relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg ${item.hoverBorder}`}
            >
              <div
                aria-hidden="true"
                className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${item.iconWrap} text-white flex items-center justify-center shadow-sm mb-4 transition-transform duration-300 group-hover:scale-105`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <h4 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                {item.title}
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
