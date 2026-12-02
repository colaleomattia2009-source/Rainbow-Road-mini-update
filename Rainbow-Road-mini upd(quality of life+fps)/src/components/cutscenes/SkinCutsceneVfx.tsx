import React from 'react';
import { SkinCutsceneSnapshot, SkinId } from '../../game/types';

interface SkinCutsceneVfxProps {
  skinId: SkinId;
  primary: string;
  secondary: string;
  phase: SkinCutsceneSnapshot['phase'];
  is2P: boolean;
}

const PETAL_POSITIONS = [
  { left: '8%', top: '12%', delay: '0ms', tx: '120px', ty: '180px', rot: '220deg' },
  { left: '20%', top: '25%', delay: '50ms', tx: '160px', ty: '140px', rot: '-180deg' },
  { left: '34%', top: '10%', delay: '90ms', tx: '90px', ty: '210px', rot: '260deg' },
  { left: '52%', top: '16%', delay: '30ms', tx: '-110px', ty: '190px', rot: '-210deg' },
  { left: '68%', top: '14%', delay: '70ms', tx: '-150px', ty: '170px', rot: '190deg' },
  { left: '84%', top: '22%', delay: '20ms', tx: '-130px', ty: '200px', rot: '-240deg' },
  { left: '14%', top: '68%', delay: '40ms', tx: '180px', ty: '-120px', rot: '160deg' },
  { left: '78%', top: '72%', delay: '60ms', tx: '-180px', ty: '-130px', rot: '-190deg' },
  { left: '42%', top: '80%', delay: '80ms', tx: '100px', ty: '-160px', rot: '210deg' },
  { left: '60%', top: '76%', delay: '100ms', tx: '-120px', ty: '-150px', rot: '-170deg' },
];

export const SkinCutsceneVfx: React.FC<SkinCutsceneVfxProps> = ({
  skinId,
  primary,
  secondary,
  phase,
  is2P,
}) => {
  const opacityCls = is2P ? 'opacity-55' : 'opacity-90';

  if (skinId === 'sakura') {
    return (
      <div className={`absolute inset-0 pointer-events-none overflow-hidden ${opacityCls}`} aria-hidden="true">
        <svg viewBox="0 0 1200 700" className="rr-cutscene-speedlines absolute inset-0 w-full h-full">
          <path
            d="M-60,520 Q420,160 1260,210"
            fill="none"
            stroke={primary}
            strokeWidth="22"
            strokeOpacity="0.45"
            strokeLinecap="round"
          />
          <path
            d="M-60,550 Q450,190 1260,250"
            fill="none"
            stroke="#ffffff"
            strokeWidth="5"
            strokeOpacity="0.7"
            strokeLinecap="round"
          />
        </svg>
        {PETAL_POSITIONS.map((p, i) => (
          <svg
            key={i}
            viewBox="0 0 32 32"
            className="rr-cutscene-petal absolute w-7 h-7"
            style={
              {
                left: p.left,
                top: p.top,
                animationDelay: p.delay,
                '--px': p.tx,
                '--py': p.ty,
                '--prot': p.rot,
              } as React.CSSProperties
            }
          >
            <path
              d="M16,2 C24,10 24,22 16,30 C8,22 8,10 16,2 Z"
              fill={i % 2 === 0 ? primary : '#fbcfe8'}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          </svg>
        ))}
      </div>
    );
  }

  if (skinId === 'solar') {
    return (
      <div className={`absolute inset-0 pointer-events-none flex items-center justify-center ${opacityCls}`} aria-hidden="true">
        <svg viewBox="0 0 800 800" className="rr-cutscene-speedlines absolute w-[145vmax] h-[145vmax]">
          {Array.from({ length: 18 }, (_, i) => (
            <polygon
              key={i}
              points="400,400 790,378 790,422"
              fill={i % 2 === 0 ? primary : secondary}
              fillOpacity={i % 3 === 0 ? 0.55 : 0.25}
              transform={`rotate(${i * 20} 400 400)`}
            />
          ))}
        </svg>
        <div
          className="rr-cutscene-pulse-ring absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full border-4"
          style={{ borderColor: primary }}
        />
        <div
          className="rr-cutscene-pulse-ring absolute w-96 h-96 sm:w-[32rem] sm:h-[32rem] rounded-full border-2"
          style={{ borderColor: secondary, animationDelay: '90ms' }}
        />
      </div>
    );
  }

  if (skinId === 'aurora') {
    return (
      <div className={`absolute inset-0 pointer-events-none overflow-hidden ${opacityCls}`} aria-hidden="true">
        <svg viewBox="0 0 1200 700" preserveAspectRatio="none" className="rr-cutscene-aurora w-full h-full">
          <path
            d="M-80,190 Q280,50 620,180 T1280,120 L1280,260 Q620,310 -80,270 Z"
            fill={primary}
            fillOpacity="0.28"
          />
          <path
            d="M-80,510 Q320,390 700,520 T1280,450 L1280,580 Q620,620 -80,590 Z"
            fill={secondary}
            fillOpacity="0.28"
          />
          <path
            d="M-40,350 Q360,230 740,360 T1240,300"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeOpacity="0.65"
          />
        </svg>
      </div>
    );
  }

  if (skinId === 'chronos') {
    return (
      <div className={`absolute inset-0 pointer-events-none flex items-center justify-center ${opacityCls}`} aria-hidden="true">
        <svg viewBox="0 0 900 900" className="rr-cutscene-speedlines w-[95vmin] h-[95vmin]">
          <circle cx="450" cy="450" r="320" fill="none" stroke={primary} strokeWidth="3" strokeDasharray="18 12" />
          <circle cx="450" cy="450" r="245" fill="none" stroke={secondary} strokeWidth="2.5" strokeDasharray="8 10" />
          <line x1="450" y1="60" x2="450" y2="180" stroke="#ffffff" strokeWidth="4" />
          <line x1="450" y1="720" x2="450" y2="840" stroke="#ffffff" strokeWidth="4" />
          <line x1="60" y1="450" x2="180" y2="450" stroke="#ffffff" strokeWidth="4" />
          <line x1="720" y1="450" x2="840" y2="450" stroke="#ffffff" strokeWidth="4" />
          <polygon points="450,90 760,270 760,630 450,810 140,630 140,270" fill="none" stroke={primary} strokeWidth="2.5" strokeOpacity="0.55" />
        </svg>
        <div
          className="rr-cutscene-afterimage absolute w-64 h-64 rounded-full border-2"
          style={{ borderColor: primary }}
        />
      </div>
    );
  }

  if (skinId === 'magnetar') {
    return (
      <div className={`absolute inset-0 pointer-events-none flex items-center justify-center ${opacityCls}`} aria-hidden="true">
        <svg viewBox="0 0 1000 700" className="rr-cutscene-speedlines w-full h-full">
          {[140, 220, 300].map((r, i) => (
            <ellipse
              key={r}
              cx="500"
              cy="350"
              rx={r * 1.45}
              ry={r * 0.65}
              fill="none"
              stroke={i % 2 === 0 ? primary : secondary}
              strokeWidth="4"
              strokeDasharray="16 10"
            />
          ))}
        </svg>
        <div
          className="rr-cutscene-pulse-ring absolute w-80 h-80 rounded-full border-4"
          style={{ borderColor: primary }}
        />
      </div>
    );
  }

  if (skinId === 'zenith') {
    return (
      <div className={`absolute inset-0 pointer-events-none flex items-center justify-center ${opacityCls}`} aria-hidden="true">
        <svg viewBox="0 0 1200 700" className="rr-cutscene-shockcone w-full h-full">
          <polygon points="600,120 1120,620 80,620" fill="none" stroke={primary} strokeWidth="5" strokeOpacity="0.7" />
          <polygon points="600,200 980,620 220,620" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeOpacity="0.8" />
          <polygon points="600,280 860,620 340,620" fill="none" stroke={secondary} strokeWidth="4" strokeOpacity="0.75" />
        </svg>
      </div>
    );
  }

  if (skinId === 'omega') {
    return (
      <div className={`absolute inset-0 pointer-events-none flex items-center justify-center ${opacityCls}`} aria-hidden="true">
        <svg viewBox="0 0 900 900" className="rr-cutscene-speedlines w-[135vmax] h-[135vmax]">
          {Array.from({ length: 16 }, (_, i) => (
            <polygon
              key={i}
              points="450,450 860,420 820,468"
              fill={i % 2 === 0 ? primary : '#05050d'}
              stroke={secondary}
              strokeWidth="2"
              fillOpacity={0.65}
              transform={`rotate(${i * 22.5} 450 450)`}
            />
          ))}
          <circle
            cx="450"
            cy="450"
            r="165"
            fill="#020206"
            fillOpacity={phase === 'impact' ? 0.35 : 0.72}
            stroke={primary}
            strokeWidth="7"
          />
        </svg>
      </div>
    );
  }

  if (skinId === 'celestial') {
    return (
      <div className={`absolute inset-0 pointer-events-none flex items-center justify-center ${opacityCls}`} aria-hidden="true">
        <svg viewBox="0 0 1200 700" className="rr-cutscene-wings w-full max-w-5xl h-auto">
          <path
            d="M540,350 C420,160 220,120 60,210 C190,260 280,310 380,350 C250,370 150,410 80,480 C240,470 400,430 540,380 Z"
            fill={primary}
            fillOpacity="0.34"
            stroke="#ffffff"
            strokeWidth="3.5"
          />
          <path
            d="M660,350 C780,160 980,120 1140,210 C1010,260 920,310 820,350 C950,370 1050,410 1120,480 C960,470 800,430 660,380 Z"
            fill={secondary}
            fillOpacity="0.34"
            stroke="#ffffff"
            strokeWidth="3.5"
          />
          <line x1="600" y1="0" x2="600" y2="700" stroke={primary} strokeWidth="6" strokeOpacity="0.45" />
        </svg>
      </div>
    );
  }

  // Prism spectral refraction rays
  return (
    <div className={`absolute inset-0 pointer-events-none flex items-center justify-center ${opacityCls}`} aria-hidden="true">
      <svg viewBox="0 0 800 800" className="rr-cutscene-speedlines absolute w-[150vmax] h-[150vmax]">
        {Array.from({ length: 24 }, (_, idx) => {
          const palette = ['#22d3ee', '#facc15', '#ec4899', '#a855f7'];
          return (
            <polygon
              key={idx}
              points="400,400 792,385 792,415"
              fill={palette[idx % palette.length]}
              fillOpacity={idx % 3 === 0 ? 0.62 : 0.28}
              transform={`rotate(${idx * 15} 400 400)`}
            />
          );
        })}
      </svg>
    </div>
  );
};
