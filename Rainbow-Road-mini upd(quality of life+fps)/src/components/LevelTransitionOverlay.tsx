import React from 'react';
import { getTranslations } from '../game/i18n';
import { LanguageCode, LevelConfig, ThemeMode } from '../game/types';

interface LevelTransitionOverlayProps {
  level: LevelConfig | null;
  transitionKey: number;
  language: LanguageCode;
  theme: ThemeMode;
}

export const LevelTransitionOverlay: React.FC<LevelTransitionOverlayProps> = ({
  level,
  transitionKey,
  language,
  theme,
}) => {
  if (!level) return null;

  const t = getTranslations(language);
  const isLight = theme === 'light';

  return (
    <div
      key={transitionKey}
      data-testid="level-transition-overlay"
      data-level-id={level.id}
      aria-live="polite"
      className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center overflow-hidden select-none"
    >
      <div
        className="rr-transition-curtain absolute inset-0"
        style={{
          backgroundColor: isLight ? '#f1f5f9' : '#050716',
          backgroundImage: isLight
            ? `radial-gradient(circle at 50% 50%, ${level.accentColor}44 0%, rgba(241, 245, 249, 0.96) 58%, #e2e8f0 100%)`
            : `radial-gradient(circle at 50% 50%, ${level.accentColor}52 0%, rgba(5, 7, 22, 0.94) 55%, #02030a 100%)`,
        }}
      />

      <div
        className="rr-transition-streak absolute inset-y-0 -left-1/4 w-[150%]"
        style={{
          background: `linear-gradient(105deg, transparent 20%, ${level.accentColor}38 45%, ${level.accentColor}99 50%, ${level.accentColor}38 55%, transparent 80%)`,
        }}
      />

      <div
        className={`rr-transition-badge relative z-10 flex flex-col items-center rounded-3xl border-2 px-8 py-6 text-center shadow-2xl ${
          isLight ? 'bg-white/95 text-slate-900' : 'bg-[#070a1b]/95 text-white'
        }`}
        style={{
          borderColor: level.accentColor,
          boxShadow: `0 0 64px ${level.accentColor}55`,
        }}
      >
        <div
          className="mb-2 inline-flex items-center gap-2 rounded-lg px-3 py-1 text-xs font-black tracking-[0.22em] text-slate-950 uppercase"
          style={{ backgroundColor: level.accentColor }}
        >
          {t.sectorLabel} 0{level.id} · {level.dominantColorName}
        </div>
        <div className="text-2xl sm:text-3xl font-black tracking-wide">{level.name}</div>
        <div className={`mt-1 text-xs font-semibold max-w-sm ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
          {level.subtitle}
        </div>
      </div>
    </div>
  );
};
