import React from 'react';
import { SkinCutsceneSnapshot, SkinId } from '../../game/types';

interface SkinCutsceneArtProps {
  skinId: SkinId;
  primary: string;
  secondary: string;
  phase: SkinCutsceneSnapshot['phase'];
}

export const SkinCutsceneArt: React.FC<SkinCutsceneArtProps> = ({
  skinId,
  primary,
  secondary,
  phase,
}) => {
  const isImpact = phase === 'impact';
  const strokeMain = isImpact ? '#060814' : primary;
  const strokeAlt = isImpact ? '#1e293b' : secondary;
  const coreLight = isImpact ? '#060814' : '#ffffff';

  switch (skinId) {
    case 'prism':
      return (
        <svg viewBox="0 0 140 140" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" aria-hidden="true">
          <polygon
            points="70,8 128,110 12,110"
            fill={isImpact ? '#ffffff' : 'rgba(34,211,238,0.16)'}
            stroke={strokeMain}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <polygon
            points="70,26 108,96 32,96"
            fill={strokeAlt}
            fillOpacity={isImpact ? 0.25 : 0.35}
            stroke={coreLight}
            strokeWidth="2.5"
          />
          <line x1="6" y1="74" x2="54" y2="58" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
          <line x1="86" y1="54" x2="134" y2="34" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
          <line x1="88" y1="62" x2="134" y2="62" stroke="#22d3ee" strokeWidth="4" strokeLinecap="round" />
          <line x1="86" y1="70" x2="134" y2="90" stroke="#ec4899" strokeWidth="4" strokeLinecap="round" />
          <polygon points="70,46 82,66 70,86 58,66" fill={coreLight} />
        </svg>
      );

    case 'sakura':
      return (
        <svg viewBox="0 0 140 140" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" aria-hidden="true">
          <circle
            cx="70"
            cy="70"
            r="58"
            fill="none"
            stroke={strokeAlt}
            strokeWidth="2.5"
            strokeDasharray="10 6"
          />
          {[0, 72, 144, 216, 288].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 70 70)`}>
              <path
                d="M70,14 C84,26 88,46 70,58 C52,46 56,26 70,14 Z"
                fill={strokeMain}
                fillOpacity={isImpact ? 0.9 : 0.88}
                stroke={coreLight}
                strokeWidth="2"
              />
              <line x1="70" y1="24" x2="70" y2="48" stroke={coreLight} strokeWidth="2" strokeLinecap="round" />
            </g>
          ))}
          <circle cx="70" cy="70" r="14" fill="#fde047" stroke={strokeMain} strokeWidth="3" />
          <circle cx="70" cy="70" r="5" fill={coreLight} />
        </svg>
      );

    case 'solar':
      return (
        <svg viewBox="0 0 140 140" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" aria-hidden="true">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg, idx) => (
            <polygon
              key={deg}
              points={idx % 2 === 0 ? '70,4 78,34 62,34' : '70,14 75,36 65,36'}
              fill={idx % 2 === 0 ? strokeMain : strokeAlt}
              transform={`rotate(${deg} 70 70)`}
            />
          ))}
          <circle cx="70" cy="70" r="34" fill={strokeMain} stroke={coreLight} strokeWidth="4" />
          <circle cx="70" cy="70" r="22" fill={strokeAlt} fillOpacity="0.65" />
          <circle cx="70" cy="70" r="11" fill={coreLight} />
        </svg>
      );

    case 'aurora':
      return (
        <svg viewBox="0 0 140 140" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" aria-hidden="true">
          <polygon
            points="70,10 122,40 122,100 70,130 18,100 18,40"
            fill="none"
            stroke={strokeAlt}
            strokeWidth="3"
          />
          <path
            d="M14,88 Q42,24 72,68 T126,34"
            fill="none"
            stroke={strokeMain}
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M14,104 Q46,42 76,84 T126,54"
            fill="none"
            stroke={strokeAlt}
            strokeWidth="7"
            strokeLinecap="round"
          />
          <polygon points="70,42 82,70 70,98 58,70" fill={coreLight} stroke={strokeMain} strokeWidth="2.5" />
        </svg>
      );

    case 'chronos':
      return (
        <svg viewBox="0 0 140 140" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" aria-hidden="true">
          <polygon
            points="70,8 124,39 124,101 70,132 16,101 16,39"
            fill="none"
            stroke={strokeMain}
            strokeWidth="4.5"
          />
          <circle
            cx="70"
            cy="70"
            r="38"
            fill="none"
            stroke={strokeAlt}
            strokeWidth="3.5"
            strokeDasharray="10 6"
          />
          <line x1="70" y1="18" x2="70" y2="34" stroke={coreLight} strokeWidth="3" />
          <line x1="70" y1="106" x2="70" y2="122" stroke={coreLight} strokeWidth="3" />
          <line x1="18" y1="70" x2="34" y2="70" stroke={coreLight} strokeWidth="3" />
          <line x1="106" y1="70" x2="122" y2="70" stroke={coreLight} strokeWidth="3" />
          <polyline
            points="70,34 70,70 98,84"
            fill="none"
            stroke={coreLight}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="70" cy="70" r="8" fill={strokeMain} />
        </svg>
      );

    case 'magnetar':
      return (
        <svg viewBox="0 0 140 140" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" aria-hidden="true">
          <ellipse
            cx="70"
            cy="70"
            rx="58"
            ry="24"
            fill="none"
            stroke={strokeMain}
            strokeWidth="3.5"
            transform="rotate(35 70 70)"
          />
          <ellipse
            cx="70"
            cy="70"
            rx="58"
            ry="24"
            fill="none"
            stroke={strokeAlt}
            strokeWidth="3.5"
            transform="rotate(-35 70 70)"
          />
          <polygon
            points="70,20 100,70 70,120 40,70"
            fill={strokeMain}
            fillOpacity={isImpact ? 0.45 : 0.65}
            stroke={coreLight}
            strokeWidth="3.5"
          />
          <circle cx="70" cy="70" r="12" fill={coreLight} />
        </svg>
      );

    case 'zenith':
      return (
        <svg viewBox="0 0 140 140" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" aria-hidden="true">
          <path
            d="M16,100 L70,18 L124,100"
            fill="none"
            stroke={strokeAlt}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M32,118 L70,54 L108,118"
            fill="none"
            stroke={strokeMain}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon
            points="70,12 90,64 76,64 96,124 48,68 62,68"
            fill={strokeMain}
            stroke={coreLight}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'omega':
      return (
        <svg viewBox="0 0 140 140" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" aria-hidden="true">
          <ellipse
            cx="70"
            cy="70"
            rx="62"
            ry="20"
            fill="none"
            stroke={strokeMain}
            strokeWidth="5"
            transform="rotate(-20 70 70)"
          />
          <ellipse
            cx="70"
            cy="70"
            rx="54"
            ry="15"
            fill="none"
            stroke={strokeAlt}
            strokeWidth="3"
            transform="rotate(14 70 70)"
          />
          <circle cx="70" cy="70" r="28" fill="#03030a" stroke={strokeMain} strokeWidth="4.5" />
          <circle cx="70" cy="70" r="18" fill="#000000" stroke={coreLight} strokeWidth="2" strokeDasharray="5 4" />
          <circle cx="70" cy="70" r="7" fill={strokeMain} />
        </svg>
      );

    case 'celestial':
      return (
        <svg viewBox="0 0 140 140" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" aria-hidden="true">
          <ellipse cx="70" cy="24" rx="34" ry="8" fill="none" stroke={strokeMain} strokeWidth="4.5" />
          <path
            d="M12,72 C24,38 50,40 70,66 C90,40 116,38 128,72 C110,94 88,92 70,82 C52,92 30,94 12,72 Z"
            fill={strokeAlt}
            fillOpacity={isImpact ? 0.5 : 0.65}
            stroke={strokeMain}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <polygon
            points="70,38 78,62 104,70 78,78 70,108 62,78 36,70 62,62"
            fill={coreLight}
            stroke={strokeMain}
            strokeWidth="2.5"
          />
        </svg>
      );
  }
};
