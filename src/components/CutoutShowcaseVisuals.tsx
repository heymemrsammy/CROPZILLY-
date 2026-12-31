import React from 'react';
import type { ShowcaseCardRole, ShowcaseCategoryDef } from '../data/cutoutShowcaseData';

const PortraitSubject: React.FC<{
  category: ShowcaseCategoryDef;
  edgeGlow?: boolean;
}> = ({ category, edgeGlow = false }) => {
  const { hairStyle, skinTone, skinShade, shirtColor, shirtAccent, collarStyle, hairColor, glasses, beard } =
    category;

  return (
    <g filter={edgeGlow ? `url(#cz-cs-glow-${category.id})` : undefined}>
      {/* Shoulders & Jacket/Shirt */}
      <path
        d="M52 248 C58 182, 92 162, 130 162 C168 162, 202 182, 208 248 Z"
        fill={shirtColor}
      />

      {/* Shoulder shading for crisp studio depth */}
      <path
        d="M64 248 C69 194, 96 172, 128 169 L128 248 Z"
        fill="#ffffff"
        opacity="0.06"
      />
      <path
        d="M196 248 C191 194, 164 172, 132 169 L132 248 Z"
        fill="#000000"
        opacity="0.14"
      />

      {/* Collar variations */}
      {collarStyle === 'suit' && (
        <>
          <path d="M108 163 L130 214 L152 163 Z" fill={shirtAccent} />
          <path d="M124 176 L130 214 L136 176 L133 166 L127 166 Z" fill="#1e40af" />
          <path d="M98 166 L123 224 L108 163 Z" fill="#1e293b" />
          <path d="M162 166 L137 224 L152 163 Z" fill="#1e293b" />
        </>
      )}
      {collarStyle === 'shirt' && (
        <>
          <path d="M109 162 L130 198 L151 162 Z" fill={shirtAccent} />
          <path d="M106 163 L122 186 L130 172 Z" fill="#ffffff" />
          <path d="M154 163 L138 186 L130 172 Z" fill="#ffffff" />
        </>
      )}
      {collarStyle === 'blazer' && (
        <>
          <path d="M102 165 L130 226 L158 165 Z" fill="#f8fafc" />
          <path d="M96 169 L122 222 L106 163 Z" fill="#334155" />
          <path d="M164 169 L138 222 L154 163 Z" fill="#334155" />
        </>
      )}
      {collarStyle === 'polo' && (
        <>
          <path d="M111 162 L130 194 L149 162 Z" fill={shirtAccent} opacity="0.92" />
          <circle cx="130" cy="184" r="1.8" fill="#64748b" />
          <circle cx="130" cy="193" r="1.8" fill="#64748b" />
        </>
      )}

      {/* Neck & soft chin shadow */}
      <rect x="116" y="132" width="28" height="36" rx="12" fill={skinTone} />
      <ellipse cx="130" cy="142" rx="14" ry="8" fill={skinShade} opacity="0.55" />

      {/* Back Hair / Hijab drape */}
      {hairStyle === 'hijab' && (
        <>
          <path
            d="M78 182 C72 108, 86 42, 130 42 C174 42, 188 108, 182 182 C164 206, 96 206, 78 182 Z"
            fill={shirtAccent}
          />
          <path
            d="M84 180 C81 116, 93 52, 130 50 C167 52, 179 116, 176 180 C162 197, 98 197, 84 180 Z"
            fill="#6366f1"
            opacity="0.28"
          />
          <path
            d="M90 120 C88 76, 104 54, 130 54 C156 54, 172 76, 170 120 C166 150, 150 162, 130 162 C110 162, 94 150, 90 120 Z"
            fill="#0f172a"
            opacity="0.1"
          />
        </>
      )}
      {hairStyle === 'wavy' && (
        <path
          d="M78 158 C70 96, 84 40, 130 40 C176 40, 190 96, 182 158 C176 174, 160 176, 148 168 L112 168 C100 176, 84 174, 78 158 Z"
          fill={hairColor}
        />
      )}
      {hairStyle === 'short' && (
        <path
          d="M93 96 C90 56, 107 40, 130 40 C153 40, 170 56, 167 96 Z"
          fill={hairColor}
        />
      )}
      {hairStyle === 'fade' && (
        <path
          d="M96 90 C94 52, 110 38, 130 38 C150 38, 166 52, 164 90 C160 66, 148 56, 130 56 C112 56, 100 66, 96 90 Z"
          fill={hairColor}
        />
      )}

      {/* Ears */}
      {hairStyle !== 'hijab' && (
        <>
          <ellipse cx="93" cy="105" rx="6.5" ry="11" fill={skinShade} />
          <ellipse cx="167" cy="105" rx="6.5" ry="11" fill={skinShade} />
          <ellipse cx="93" cy="106" rx="3.2" ry="6" fill={skinTone} opacity="0.55" />
          <ellipse cx="167" cy="106" rx="3.2" ry="6" fill={skinTone} opacity="0.55" />
        </>
      )}

      {/* Face */}
      <ellipse cx="130" cy="102" rx="36" ry="45" fill={skinTone} />

      {/* Subtle cheekbone highlights */}
      <ellipse cx="109" cy="112" rx="9" ry="5" fill="#e11d48" opacity="0.06" />
      <ellipse cx="151" cy="112" rx="9" ry="5" fill="#e11d48" opacity="0.06" />

      {/* Subtle neat beard */}
      {beard && (
        <path
          d="M97 113 C99 138, 113 148, 130 148 C147 148, 161 138, 163 113 C158 128, 146 135, 130 135 C114 135, 102 128, 97 113 Z"
          fill={hairColor}
          opacity="0.28"
        />
      )}

      {/* Hair front fringe */}
      {hairStyle === 'short' && (
        <path
          d="M93 92 C92 58, 108 48, 130 48 C152 48, 168 58, 167 92 C158 72, 143 66, 130 66 C117 66, 102 72, 93 92 Z"
          fill={hairColor}
        />
      )}
      {hairStyle === 'wavy' && (
        <path
          d="M92 94 C93 60, 108 49, 130 49 C152 49, 167 60, 168 94 C159 73, 144 64, 130 64 C112 64, 100 74, 92 94 Z"
          fill={hairColor}
        />
      )}
      {hairStyle === 'fade' && (
        <path
          d="M95 88 C95 56, 110 47, 130 47 C150 47, 165 56, 165 88 C156 68, 142 61, 130 61 C118 61, 104 68, 95 88 Z"
          fill={hairColor}
        />
      )}

      {/* Eyebrows */}
      <path d="M108 92 Q115 88 122 92" stroke={hairStyle === 'hijab' ? '#3b2b22' : hairColor} strokeWidth="2.8" strokeLinecap="round" fill="none" />
      <path d="M138 92 Q145 88 152 92" stroke={hairStyle === 'hijab' ? '#3b2b22' : hairColor} strokeWidth="2.8" strokeLinecap="round" fill="none" />

      {/* Eyes + subtle catchlight */}
      <ellipse cx="115" cy="102" rx="3.4" ry="3.6" fill="#181210" />
      <ellipse cx="145" cy="102" rx="3.4" ry="3.6" fill="#181210" />
      <circle cx="116.2" cy="100.8" r="1" fill="#ffffff" />
      <circle cx="146.2" cy="100.8" r="1" fill="#ffffff" />

      {/* Optional modern glasses */}
      {glasses && (
        <g stroke="#1e293b" strokeWidth="2" fill="rgba(56,189,248,0.12)">
          <rect x="103" y="94" width="23" height="15" rx="4.5" />
          <rect x="134" y="94" width="23" height="15" rx="4.5" />
          <line x1="126" y1="101" x2="134" y2="101" />
          <line x1="94" y1="99" x2="103" y2="100" />
          <line x1="157" y1="100" x2="166" y2="99" />
        </g>
      )}

      {/* Nose & calm expression */}
      <path d="M130 103 L127.5 117 Q130 119.5 133.5 117" stroke={skinShade} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <path d="M119 127 Q130 133 141 127" stroke="#9f5f4d" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </g>
  );
};

/** High-contrast vector studio portrait fallback for all 4 showcase roles (zero broken images). */
export const CutoutShowcaseSvg: React.FC<{
  category: ShowcaseCategoryDef;
  role: ShowcaseCardRole;
}> = ({ category, role }) => {
  // Card 4: Studio / Multi-Copy Print Sheet output
  if (role === 'studio' && category.id !== 'cv-profile') {
    const cols = category.id === 'stamp-size' ? 3 : 2;
    const rows = category.id === 'stamp-size' ? 2 : 2;
    const cellW = cols === 3 ? 68 : 100;
    const cellH = cols === 3 ? 84 : 104;
    const gap = 10;
    const totalW = cols * cellW + (cols - 1) * gap;
    const totalH = rows * cellH + (rows - 1) * gap;
    const startX = (260 - totalW) / 2;
    const startY = (248 - totalH) / 2;

    return (
      <svg
        viewBox="0 0 260 248"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id={`cz-cs-sheet-bg-${category.id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="260" height="248" fill={`url(#cz-cs-sheet-bg-${category.id})`} />
        <circle cx="215" cy="40" r="68" fill={category.studioAccent} opacity="0.22" />
        <circle cx="42" cy="212" r="58" fill="#6366f1" opacity="0.2" />

        {/* Crisp white photo paper sheet */}
        <rect
          x={startX - 10}
          y={startY - 10}
          width={totalW + 20}
          height={totalH + 20}
          rx="10"
          fill="#f8fafc"
          stroke="#cbd5e1"
          strokeWidth="1"
        />

        {Array.from({ length: rows }).map((_, r) =>
          Array.from({ length: cols }).map((__, c) => {
            const x = startX + c * (cellW + gap);
            const y = startY + r * (cellH + gap);
            return (
              <g key={`${r}-${c}`}>
                <rect
                  x={x}
                  y={y}
                  width={cellW}
                  height={cellH}
                  rx="3"
                  fill={category.solidBg}
                  stroke="#94a3b8"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                />
                <svg x={x} y={y} width={cellW} height={cellH} viewBox="46 32 168 214">
                  <PortraitSubject category={category} />
                </svg>
              </g>
            );
          })
        )}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 260 248"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="w-full h-full block"
    >
      <defs>
        <filter id={`cz-cs-glow-${category.id}`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#38bdf8" floodOpacity="0.85" />
        </filter>
        <linearGradient id={`cz-cs-exec-${category.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="55%" stopColor="#4338ca" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>

      {/* Card 1: Original raw home/office background with realistic room elements */}
      {role === 'original' && (
        <g>
          <rect x="0" y="0" width="260" height="248" fill={category.rawWallBg} />
          {/* Framed picture on wall */}
          <rect x="16" y="22" width="56" height="72" rx="4" fill={category.rawWallAccent} opacity="0.65" />
          <rect x="23" y="29" width="42" height="58" rx="2" fill="#f1f5f9" opacity="0.72" />
          {/* Window/curtain stripes */}
          <rect x="192" y="14" width="54" height="148" rx="3" fill={category.rawWallAccent} opacity="0.58" />
          <line x1="204" y1="22" x2="204" y2="156" stroke="#64748b" strokeWidth="2" opacity="0.5" />
          <line x1="219" y1="22" x2="219" y2="156" stroke="#64748b" strokeWidth="2" opacity="0.5" />
          <line x1="234" y1="22" x2="234" y2="156" stroke="#64748b" strokeWidth="2" opacity="0.5" />
          {/* Soft uneven wall shadow behind subject */}
          <ellipse cx="144" cy="126" rx="76" ry="88" fill="#0f172a" opacity="0.12" />
        </g>
      )}

      {/* Card 2: Transparent Cutout — stays completely clear so CSS checkerboard shines through */}
      {role === 'cutout' && <rect x="0" y="0" width="260" height="248" fill="transparent" />}

      {/* Card 3: Official Solid Backdrop (Royal Blue or Pure White) */}
      {role === 'backdrop' && (
        <rect x="0" y="0" width="260" height="248" fill={category.solidBg} />
      )}

      {/* Card 4 for CV & Profile: Styled soft executive gradient backdrop */}
      {role === 'studio' && (
        <g>
          <rect x="0" y="0" width="260" height="248" fill={`url(#cz-cs-exec-${category.id})`} />
          <circle cx="206" cy="52" r="72" fill="#38bdf8" opacity="0.22" />
          <circle cx="46" cy="198" r="64" fill="#a5b4fc" opacity="0.18" />
        </g>
      )}

      <PortraitSubject category={category} edgeGlow={role === 'cutout'} />
    </svg>
  );
};
