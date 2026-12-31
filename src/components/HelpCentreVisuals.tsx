import React from 'react';
import type { BestResultPairDef, SampleCaseDef, TimelineStepDef } from '../data/helpCentreData';

/** Original mini animated SVG demos for the 5-step How to Use timeline */
export const TimelineStepDemo: React.FC<{ stepId: TimelineStepDef['id'] }> = ({ stepId }) => {
  if (stepId === 'upload') {
    return (
      <svg viewBox="0 0 120 76" aria-hidden="true" className="w-full h-full">
        <rect x="10" y="10" width="100" height="56" rx="12" fill="none" stroke="#3b3bff" strokeWidth="1.75" strokeDasharray="5 4" opacity="0.55" />
        <rect x="34" y="19" width="52" height="38" rx="8" fill="#00c6ff" opacity="0.14" />
        <g className="cz-hc-step-pulse">
          <path d="M60 47V28M60 28L51 37M60 28L69 37" stroke="#3b3bff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <circle cx="88" cy="24" r="4.5" fill="#ff3d9a" opacity="0.85" />
      </svg>
    );
  }
  if (stepId === 'background') {
    return (
      <svg viewBox="0 0 120 76" aria-hidden="true" className="w-full h-full">
        <rect x="14" y="10" width="54" height="56" rx="10" className="cz-hc-swatch-cycle" stroke="#cbd5e1" strokeWidth="1.2" />
        <circle cx="41" cy="30" r="10" fill="#e8be9e" />
        <path d="M25 60 C27 46, 55 46, 57 60 Z" fill="#1e293b" />
        <circle cx="86" cy="24" r="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        <circle cx="104" cy="24" r="8" fill="#bfdbfe" stroke="#60a5fa" strokeWidth="1.5" />
        <circle cx="86" cy="46" r="8" fill="#1d4ed8" />
        <circle cx="104" cy="46" r="8" fill="#8b2cf5" />
      </svg>
    );
  }
  if (stepId === 'crop') {
    return (
      <svg viewBox="0 0 120 76" aria-hidden="true" className="w-full h-full">
        <rect x="28" y="8" width="64" height="60" rx="8" fill="#0f172a" opacity="0.06" />
        <ellipse cx="60" cy="32" rx="13" ry="16" fill="none" stroke="#00c6ff" strokeWidth="1.75" strokeDasharray="4 3" />
        <g className="cz-hc-crop-snap">
          <path d="M32 22V12H42M88 22V12H78M32 54V64H42M88 54V64H78" stroke="#3b3bff" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
        <line x1="22" y1="30" x2="98" y2="30" stroke="#ff3d9a" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.7" />
      </svg>
    );
  }
  if (stepId === 'refine') {
    return (
      <svg viewBox="0 0 120 76" aria-hidden="true" className="w-full h-full">
        <circle cx="60" cy="39" r="24" fill="#dbeafe" opacity="0.6" stroke="#3b3bff" strokeWidth="1.5" />
        <path d="M40 58 C42 29, 78 29, 80 58" fill="#1e293b" opacity="0.88" />
        <circle cx="60" cy="44" r="11" fill="#e8be9e" />
        <g className="cz-hc-brush-sweep">
          <circle cx="52" cy="24" r="6" fill="rgba(255,61,154,0.22)" stroke="#ff3d9a" strokeWidth="1.8" />
          <line x1="56" y1="20" x2="68" y2="8" stroke="#8b2cf5" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 76" aria-hidden="true" className="w-full h-full">
      <rect x="20" y="14" width="32" height="44" rx="5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <rect x="26" y="21" width="9" height="11" rx="2" fill="#dbeafe" stroke="#3b3bff" strokeWidth="1" />
      <rect x="38" y="21" width="9" height="11" rx="2" fill="#dbeafe" stroke="#3b3bff" strokeWidth="1" />
      <rect x="26" y="36" width="9" height="11" rx="2" fill="#dbeafe" stroke="#3b3bff" strokeWidth="1" />
      <rect x="38" y="36" width="9" height="11" rx="2" fill="#dbeafe" stroke="#3b3bff" strokeWidth="1" />
      <g className="cz-hc-download-bob">
        <rect x="64" y="22" width="42" height="28" rx="8" fill="#3b3bff" />
        <text x="85" y="40" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700" fontFamily="system-ui, sans-serif">
          &lt;50 KB
        </text>
      </g>
    </svg>
  );
};

/** Original drawn portrait illustration used whenever /public/samples images are not present */
export const SampleIllustrationSvg: React.FC<{
  sample: SampleCaseDef;
  isBefore: boolean;
}> = ({ sample, isBefore }) => (
  <svg
    viewBox="0 0 280 220"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    className="w-full h-full block"
  >
    {/* Background */}
    <rect x="0" y="0" width="280" height="220" fill={isBefore ? sample.beforeBg : sample.afterBg} />

    {isBefore && (
      <g opacity="0.55">
        {/* Subtle room clutter lines to illustrate pre-cutout wall */}
        <rect x="18" y="22" width="62" height="84" rx="4" fill="#94a3b8" />
        <rect x="25" y="29" width="48" height="46" rx="2" fill="#e2e8f0" />
        <rect x="206" y="16" width="58" height="132" rx="3" fill="#94a3b8" opacity="0.65" />
        <line x1="215" y1="30" x2="215" y2="142" stroke="#64748b" strokeWidth="2" />
        <line x1="234" y1="30" x2="234" y2="142" stroke="#64748b" strokeWidth="2" />
        <line x1="252" y1="30" x2="252" y2="142" stroke="#64748b" strokeWidth="2" />
        <circle cx="140" cy="108" r="78" fill="#64748b" opacity="0.16" />
      </g>
    )}

    {!isBefore && (
      <g opacity="0.18">
        <circle cx="220" cy="48" r="56" fill={sample.accentColor} />
      </g>
    )}

    {/* Shoulders & Shirt */}
    <path
      d="M66 220 C72 162, 104 148, 140 148 C176 148, 208 162, 214 220 Z"
      fill={sample.shirtColor}
    />
    <path d="M122 149 L140 176 L158 149 Z" fill="#f8fafc" />

    {/* Neck */}
    <rect x="128" y="122" width="24" height="32" rx="10" fill="#e3b695" />

    {/* Head / Hair / Hijab */}
    {sample.hairStyle === 'hijab' && (
      <path
        d="M93 162 C88 100, 102 44, 140 44 C178 44, 192 100, 187 162 C174 182, 106 182, 93 162 Z"
        fill={sample.accentColor}
      />
    )}
    {sample.hairStyle === 'wavy' && (
      <path
        d="M95 130 C86 84, 100 44, 140 44 C180 44, 194 84, 185 130 C178 144, 102 144, 95 130 Z"
        fill="#271f1b"
      />
    )}
    {sample.hairStyle === 'short' && (
      <path
        d="M106 84 C104 54, 118 42, 140 42 C162 42, 176 54, 174 84 Z"
        fill="#271f1b"
      />
    )}

    {/* Ears */}
    {sample.hairStyle !== 'hijab' && (
      <>
        <ellipse cx="106" cy="96" rx="6" ry="10" fill="#dfa986" />
        <ellipse cx="174" cy="96" rx="6" ry="10" fill="#dfa986" />
      </>
    )}

    {/* Face */}
    <ellipse cx="140" cy="94" rx="33" ry="41" fill="#f1cfb3" />

    {/* Hair fringe */}
    {sample.hairStyle !== 'hijab' && (
      <path
        d="M106 85 C106 58, 120 50, 140 50 C160 50, 174 58, 174 85 C166 68, 152 62, 140 62 C128 62, 114 68, 106 85 Z"
        fill="#271f1b"
      />
    )}

    {/* Features */}
    <path d="M122 86 Q128 83 134 86" stroke="#3b2e28" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <path d="M146 86 Q152 83 158 86" stroke="#3b2e28" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <circle cx="128" cy="95" r="2.8" fill="#1f1815" />
    <circle cx="152" cy="95" r="2.8" fill="#1f1815" />
    <path d="M140 97 L138 109 Q140 111 143 109" stroke="#c89673" strokeWidth="2" strokeLinecap="round" fill="none" />
    <path d="M131 118 Q140 122 149 118" stroke="#a66d5b" strokeWidth="2.2" strokeLinecap="round" fill="none" />
  </svg>
);

/** Animated Do vs Don't comparison illustration for Best Results tab */
export const BestResultMiniSvg: React.FC<{
  id: BestResultPairDef['id'];
  isDo: boolean;
}> = ({ id, isDo }) => {
  const strokeAccent = isDo ? '#10b981' : '#ef4444';
  return (
    <svg viewBox="0 0 140 96" aria-hidden="true" className="w-full h-full block rounded-lg">
      {/* Backdrop */}
      <rect x="0" y="0" width="140" height="96" rx="8" fill={isDo ? '#f8fafc' : '#f1f5f9'} />

      {id === 'wall' && !isDo && (
        <g opacity="0.7">
          <rect x="12" y="10" width="32" height="44" rx="2" fill="#94a3b8" />
          <line x1="94" y1="12" x2="128" y2="12" stroke="#64748b" strokeWidth="4" />
          <rect x="96" y="14" width="28" height="40" fill="#cbd5e1" />
          <line x1="108" y1="14" x2="108" y2="54" stroke="#64748b" strokeWidth="2" />
        </g>
      )}

      {id === 'light' && (
        <g className="cz-hc-light-pulse">
          {isDo ? (
            <>
              <circle cx="24" cy="24" r="10" fill="#fbbf24" opacity="0.85" />
              <circle cx="116" cy="24" r="10" fill="#fbbf24" opacity="0.65" />
            </>
          ) : (
            <circle cx="70" cy="22" r="22" fill="#fde68a" opacity="0.9" />
          )}
        </g>
      )}

      {id === 'camera-height' && (
        <line
          x1="14"
          y1="38"
          x2="126"
          y2={isDo ? '38' : '22'}
          stroke={strokeAccent}
          strokeWidth="1.5"
          strokeDasharray="4 3"
          opacity="0.75"
        />
      )}

      {/* Subject */}
      <g
        className={id === 'camera-height' && !isDo ? 'cz-hc-tilt-bob' : undefined}
        style={{ transformOrigin: '70px 68px' }}
      >
        <path
          d="M36 96 C38 69, 54 62, 70 62 C86 62, 102 69, 104 96 Z"
          fill={id === 'shirt-colour' && !isDo ? '#f1f5f9' : '#1e293b'}
          stroke={id === 'shirt-colour' && !isDo ? '#cbd5e1' : 'none'}
          strokeWidth="1.2"
        />
        <rect x="64" y="51" width="12" height="14" rx="5" fill="#e5b898" />
        <ellipse
          cx="70"
          cy="38"
          rx="15"
          ry="18"
          fill={id === 'light' && !isDo ? '#94a3b8' : '#f1cfb3'}
        />
        <path d="M55 36 C54 20, 62 16, 70 16 C78 16, 86 20, 85 36 C81 26, 59 26, 55 36 Z" fill="#271f1b" />
        <circle cx="64" cy="39" r="1.6" fill="#1f1815" />
        <circle cx="76" cy="39" r="1.6" fill="#1f1815" />
      </g>

      {/* Subtle corner badge */}
      <circle cx="122" cy="18" r="9" fill={strokeAccent} />
      {isDo ? (
        <path d="M117.8 18.2L120.8 21.2L126.4 15.2" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ) : (
        <path d="M118.5 14.5L125.5 21.5M125.5 14.5L118.5 21.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
      )}
    </svg>
  );
};
