import React from 'react';
import usFlag from 'flag-icons/flags/4x3/us.svg';
import gbFlag from 'flag-icons/flags/4x3/gb.svg';
import saFlag from 'flag-icons/flags/4x3/sa.svg';
import inFlag from 'flag-icons/flags/4x3/in.svg';
import pkFlag from 'flag-icons/flags/4x3/pk.svg';
import aeFlag from 'flag-icons/flags/4x3/ae.svg';
import type { StudentHubFlagCode } from '../utils/studentHubData';

const FLAG_ASSETS: Record<StudentHubFlagCode, string> = {
  us: usFlag,
  gb: gbFlag,
  sa: saFlag,
  in: inFlag,
  pk: pkFlag,
  ae: aeFlag
};

interface StudentHubFlagProps {
  isoCode: StudentHubFlagCode;
  countryName: string;
  /** Keep text strictly undistorted (used for Saudi Arabia flag lettering). */
  preserveTextRatio?: boolean;
  className?: string;
}

export const StudentHubFlag: React.FC<StudentHubFlagProps> = ({
  isoCode,
  countryName,
  preserveTextRatio = false,
  className = ''
}) => {
  const src = FLAG_ASSETS[isoCode];

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-slate-200/80 dark:border-white/15 shadow-sm bg-slate-100 dark:bg-slate-800 ${className}`}
      data-flag-code={isoCode}
      data-flag-safe={preserveTextRatio ? 'true' : 'false'}
    >
      <img
        src={src}
        alt={`${countryName} flag`}
        width={64}
        height={48}
        loading="lazy"
        decoding="async"
        className={`w-full h-full object-cover select-none pointer-events-none ${
          preserveTextRatio ? 'hub-flag-wave-safe' : 'hub-flag-wave'
        }`}
      />
      <span
        aria-hidden="true"
        className="hub-flag-sheen absolute inset-0 pointer-events-none"
      />
    </div>
  );
};
