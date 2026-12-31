import React from 'react';
import type { BentoFeatureDef } from '../data/homeExploreData';

/** Original lightweight animated SVG visuals for the 6 real Bento feature cards (transform/opacity only). */
export const BentoMiniVisual: React.FC<{ id: BentoFeatureDef['id'] }> = ({ id }) => {
  if (id === 'cutout') {
    return (
      <svg viewBox="0 0 220 78" aria-hidden="true" className="w-full h-full">
        <defs>
          <linearGradient id="cz-ptb-cut" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#00c6ff" />
            <stop offset="50%" stopColor="#3b3bff" />
            <stop offset="100%" stopColor="#8b2cf5" />
          </linearGradient>
        </defs>
        <rect x="8" y="10" width="204" height="58" rx="12" fill="currentColor" opacity="0.06" />
        {/* Engine chain nodes */}
        {[
          { x: 24, label: 'Cloud HD' },
          { x: 76, label: '1024' },
          { x: 122, label: '512' },
          { x: 164, label: 'Fallback' }
        ].map((node, idx) => (
          <g key={node.label} className="cz-ptb-node" style={{ animationDelay: `${idx * 0.45}s` }}>
            <rect
              x={node.x}
              y="26"
              width={idx === 0 || idx === 3 ? 42 : 36}
              height="26"
              rx="8"
              fill={idx === 0 ? 'url(#cz-ptb-cut)' : '#3b3bff'}
              opacity={idx === 0 ? 0.92 : idx === 3 ? 0.42 : 0.72}
            />
            <text
              x={node.x + (idx === 0 || idx === 3 ? 21 : 18)}
              y="42"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="7.5"
              fontWeight="700"
              fontFamily="system-ui, sans-serif"
            >
              {node.label}
            </text>
          </g>
        ))}
        <path d="M68 39 H74 M114 39 H120 M160 39 H163" stroke="#00c6ff" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'backdrop') {
    return (
      <svg viewBox="0 0 140 78" aria-hidden="true" className="w-full h-full">
        <rect x="14" y="10" width="54" height="58" rx="10" className="cz-ptb-bg-cycle" stroke="#94a3b8" strokeWidth="1" />
        <circle cx="41" cy="31" r="10" fill="#e5b898" />
        <path d="M25 60 C27 46, 55 46, 57 60 Z" fill="#1e293b" />
        <g>
          <circle cx="88" cy="24" r="9" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.2" />
          <circle cx="112" cy="24" r="9" fill="#d6eaf8" stroke="#60a5fa" strokeWidth="1.2" />
          <circle cx="88" cy="50" r="9" fill="#2563eb" />
          <circle cx="112" cy="50" r="9" fill="#475569" />
        </g>
      </svg>
    );
  }

  if (id === 'hair') {
    return (
      <svg viewBox="0 0 140 78" aria-hidden="true" className="w-full h-full">
        <circle cx="62" cy="40" r="24" fill="#00c6ff" opacity="0.14" stroke="#00c6ff" strokeWidth="1.2" />
        <path d="M44 58 C46 30, 78 30, 80 58" fill="#1e293b" opacity="0.9" />
        <circle cx="62" cy="44" r="11" fill="#e5b898" />
        <g className="cz-ptb-brush">
          <circle cx="54" cy="25" r="7" fill="rgba(255,61,154,0.22)" stroke="#ff3d9a" strokeWidth="1.8" />
          <line x1="59" y1="20" x2="73" y2="8" stroke="#8b2cf5" strokeWidth="2.8" strokeLinecap="round" />
        </g>
        <text x="108" y="42" textAnchor="middle" fill="currentColor" opacity="0.6" fontSize="10" fontWeight="700" fontFamily="monospace">
          800%
        </text>
      </svg>
    );
  }

  if (id === 'sizes') {
    return (
      <svg viewBox="0 0 140 78" aria-hidden="true" className="w-full h-full">
        <rect x="20" y="24" width="24" height="30" rx="3" fill="none" stroke="#00c6ff" strokeWidth="1.75" />
        <rect x="52" y="16" width="32" height="42" rx="3" fill="none" stroke="#3b3bff" strokeWidth="2" className="cz-ptb-frame-pulse" />
        <rect x="92" y="18" width="34" height="34" rx="3" fill="none" stroke="#8b2cf5" strokeWidth="1.75" />
        <text x="32" y="68" textAnchor="middle" fill="currentColor" opacity="0.6" fontSize="7.5" fontFamily="monospace">20×25</text>
        <text x="68" y="68" textAnchor="middle" fill="currentColor" opacity="0.75" fontSize="7.5" fontWeight="700" fontFamily="monospace">35×45</text>
        <text x="109" y="68" textAnchor="middle" fill="currentColor" opacity="0.6" fontSize="7.5" fontFamily="monospace">2×2 in</text>
      </svg>
    );
  }

  if (id === 'compress') {
    return (
      <svg viewBox="0 0 140 78" aria-hidden="true" className="w-full h-full">
        <rect x="14" y="22" width="112" height="10" rx="5" fill="currentColor" opacity="0.1" />
        <rect x="14" y="22" width="112" height="10" rx="5" fill="#94a3b8" opacity="0.4" />
        <rect x="14" y="46" width="112" height="10" rx="5" fill="currentColor" opacity="0.1" />
        <rect x="14" y="46" width="84" height="10" rx="5" fill="#00c6ff" className="cz-ptb-shrink" />
        <text x="14" y="17" fill="currentColor" opacity="0.6" fontSize="8" fontFamily="monospace">Original JPG</text>
        <text x="14" y="69" fill="#3b3bff" fontSize="8.5" fontWeight="700" fontFamily="monospace">Target &lt; 50 KB</text>
      </svg>
    );
  }

  // Print sheet grid
  return (
    <svg viewBox="0 0 260 72" aria-hidden="true" className="w-full h-full">
      <rect x="14" y="6" width="232" height="60" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
      {Array.from({ length: 8 }).map((_, i) => (
        <g key={i} className="cz-ptb-tile" style={{ animationDelay: `${i * 0.14}s` }}>
          <rect
            x={26 + i * 26.5}
            y={12}
            width="20"
            height="28"
            rx="3"
            fill={i % 2 === 0 ? '#dbeafe' : '#ede9fe'}
            stroke="#3b3bff"
            strokeWidth="0.9"
            strokeDasharray="2 1.5"
          />
          <circle cx={36 + i * 26.5} cy={22} r="3.6" fill="#e5b898" />
          <path d={`M${30 + i * 26.5} 39 C${31 + i * 26.5} 30, ${41 + i * 26.5} 30, ${42 + i * 26.5} 39 Z`} fill="#1e293b" />
        </g>
      ))}
      <text x="130" y="56" textAnchor="middle" fill="#334155" fontSize="8" fontWeight="600" fontFamily="monospace">
        4×6 / A4 · 8, 12, or 24 copies · 300 DPI cut guides
      </text>
    </svg>
  );
};
