import React, { useId } from 'react';

interface CropzillyLogoProps {
  size?: number;
  className?: string;
}

export const CropzillyLogo: React.FC<CropzillyLogoProps> = ({ size = 36, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `czbg-${uid}`;
  const glowId = `czglow-${uid}`;
  const ringId = `czring-${uid}`;
  const ckId = `czck-${uid}`;
  const leftClipId = `czl-${uid}`;
  const rightClipId = `czr-${uid}`;
  const personId = `czp-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#00c6ff" />
          <stop offset=".45" stopColor="#3b3bff" />
          <stop offset=".75" stopColor="#8b2cf5" />
          <stop offset="1" stopColor="#ff3d9a" />
        </linearGradient>
        <radialGradient id={glowId}>
          <stop offset="0" stopColor="#fff" stopOpacity=".45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ringId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#d9e4ff" />
        </linearGradient>
        <pattern id={ckId} width="30" height="30" patternUnits="userSpaceOnUse" x="256" y="168">
          <rect width="30" height="30" fill="#fff" fillOpacity=".2" />
          <path d="M0 0H15V15H0zM15 15H30V30H15z" fill="#fff" fillOpacity=".9" />
        </pattern>
        <clipPath id={leftClipId}>
          <rect width="256" height="512" />
        </clipPath>
        <clipPath id={rightClipId}>
          <rect x="256" width="256" height="512" />
        </clipPath>
        <path
          id={personId}
          d="M256 164a52 52 0 1 1 0 104 52 52 0 1 1 0-104zM178 346C184 303 216 280 256 280S328 303 334 346Q302 373 256 373T178 346z"
        />
      </defs>
      <rect width="512" height="512" rx="116" fill={`url(#${bgId})`} />
      <circle cx="256" cy="256" r="230" fill={`url(#${glowId})`} />
      <path d="M34 190Q60 34 256 28Q420 28 478 130Q360 82 240 100Q100 122 34 190Z" fill="#fff" opacity=".16" />
      <path
        d="M373 158A152 152 0 1 0 373 354"
        fill="none"
        stroke="#5ffbe8"
        strokeWidth="84"
        strokeOpacity="0.08"
        strokeLinecap="round"
      />
      <path
        d="M373 158A152 152 0 1 0 373 354"
        fill="none"
        stroke="#5ffbe8"
        strokeWidth="74"
        strokeOpacity="0.13"
        strokeLinecap="round"
      />
      <path
        d="M373 158A152 152 0 1 0 373 354"
        fill="none"
        stroke="#5ffbe8"
        strokeWidth="64"
        strokeOpacity="0.25"
        strokeLinecap="round"
      />
      <path
        d="M50 116V66Q50 50 66 50H116M462 396V446Q462 462 446 462H396"
        fill="none"
        stroke="#5ffbe8"
        strokeWidth="48"
        strokeOpacity="0.08"
        strokeLinecap="round"
      />
      <path
        d="M50 116V66Q50 50 66 50H116M462 396V446Q462 462 446 462H396"
        fill="none"
        stroke="#5ffbe8"
        strokeWidth="38"
        strokeOpacity="0.13"
        strokeLinecap="round"
      />
      <path
        d="M50 116V66Q50 50 66 50H116M462 396V446Q462 462 446 462H396"
        fill="none"
        stroke="#5ffbe8"
        strokeWidth="28"
        strokeOpacity="0.25"
        strokeLinecap="round"
      />
      <path
        d="M373 158A152 152 0 1 0 373 354"
        fill="none"
        stroke="#14084a"
        strokeOpacity=".28"
        strokeWidth="54"
        strokeLinecap="round"
        transform="translate(0 12)"
      />
      <path
        d="M373 158A152 152 0 1 0 373 354"
        fill="none"
        stroke={`url(#${ringId})`}
        strokeWidth="54"
        strokeLinecap="round"
      />
      <use href={`#${personId}`} fill={`url(#${ringId})`} clipPath={`url(#${leftClipId})`} />
      <use href={`#${personId}`} fill={`url(#${ckId})`} clipPath={`url(#${rightClipId})`} />
      <path d="M256 148V390" stroke="#5ffbe8" strokeWidth="9" strokeLinecap="round" />
      <path
        d="M50 116V66Q50 50 66 50H116M462 396V446Q462 462 446 462H396"
        fill="none"
        stroke="#fff"
        strokeWidth="18"
        strokeLinecap="round"
      />
    </svg>
  );
};
