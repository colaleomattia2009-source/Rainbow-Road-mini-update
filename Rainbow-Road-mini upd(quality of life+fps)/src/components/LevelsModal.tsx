import React from 'react';
import { Check, Lock, Play, Wrench, X } from 'lucide-react';
import { LEVELS } from '../game/catalog';
import { getTranslations } from '../game/i18n';
import { BestByLevel, LanguageCode, PlayerProgress, ThemeMode } from '../game/types';

interface LevelsModalProps {
  progress: PlayerProgress;
  language: LanguageCode;
  theme: ThemeMode;
  onSelectLevel: (levelId: number) => void;
  onPlayLevel: (levelId: number) => void;
  onOpenCustomLevels?: () => void;
  onClose: () => void;
  onHoverSfx: () => void;
}

export const LevelsModal: React.FC<LevelsModalProps> = ({
  progress,
  language,
  theme,
  onSelectLevel,
  onPlayLevel,
  onOpenCustomLevels,
  onClose,
  onHoverSfx,
}) => {
  const t = getTranslations(language);
  const isLight = theme === 'light';

  const dialogCls = isLight
    ? 'border-slate-300 bg-white text-slate-900'
    : 'border-white/15 bg-[#0a0d22] text-white';

  const mutedCls = isLight ? 'text-slate-600' : 'text-slate-300';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.levelsTitle}
        className={`rr-modal-pop w-full max-w-2xl rounded-3xl border p-6 shadow-2xl max-h-[90vh] flex flex-col ${dialogCls}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-2xl font-black tracking-wide text-emerald-500">
              {t.levelsTitle}
            </h2>
            <p className={`text-xs ${mutedCls}`}>{t.levelsSubtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenCustomLevels && (
              <button
                type="button"
                onClick={onOpenCustomLevels}
                onMouseEnter={onHoverSfx}
                className={`rr-btn-micro flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black ${
                  isLight
                    ? 'border-fuchsia-400 bg-fuchsia-50 text-fuchsia-800 hover:bg-fuchsia-100'
                    : 'border-fuchsia-400/45 bg-fuchsia-950/40 text-fuchsia-200 hover:border-fuchsia-300'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>{t.customLevelsBtn}</span>
              </button>
            )}
            <button
              type="button"
              aria-label={t.close}
              onClick={onClose}
              onMouseEnter={onHoverSfx}
              className={`rr-btn-micro rounded-xl border p-2 ${
                isLight
                  ? 'border-slate-300 bg-slate-100 text-slate-700 hover:text-slate-950'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:text-white'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="space-y-3 overflow-y-auto pr-1">
          {LEVELS.map((lvl) => {
            const unlocked = lvl.id <= progress.unlockedLevel;
            const selected = lvl.id === progress.selectedLevel;
            const bestKey = `l${lvl.id}` as keyof BestByLevel;
            const bestPct = progress.bestByLevel[bestKey] ?? 0;

            return (
              <div
                key={lvl.id}
                className={`rounded-2xl border p-4 transition ${
                  selected
                    ? isLight
                      ? 'border-amber-500 bg-amber-50'
                      : 'border-amber-400 bg-amber-950/20'
                    : unlocked
                      ? isLight
                        ? 'border-slate-200 bg-slate-50 hover:border-slate-400'
                        : 'border-white/12 bg-white/5 hover:border-white/30'
                      : isLight
                        ? 'border-slate-200 bg-slate-100/60 opacity-60'
                        : 'border-white/5 bg-white/[0.02] opacity-60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span
                        className="rounded-md px-2 py-0.5 text-[11px] font-black text-slate-950"
                        style={{ backgroundColor: lvl.accentColor }}
                      >
                        LVL {lvl.id} · {lvl.difficultyLabel}
                      </span>
                      <h3 className="text-base font-extrabold truncate">{lvl.name}</h3>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                          isLight ? 'border-slate-300 bg-white' : 'border-white/15 bg-black/40'
                        }`}
                        style={{ color: lvl.accentColor }}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: lvl.accentColor }}
                        />
                        {lvl.dominantColorName}
                      </span>
                    </div>
                    <p className={`text-xs mb-2 ${mutedCls}`}>{lvl.subtitle}</p>

                    <div className={`flex items-center gap-4 text-[11px] font-semibold tabular-nums ${mutedCls}`}>
                      <span>
                        {t.lengthLabel}: {lvl.length}m
                      </span>
                      <span>
                        {t.baseSpeedLabel}: {Math.round(lvl.baseSpeed * 120)} km/h
                      </span>
                      <span className="text-amber-500">
                        {t.recordLabel}: {bestPct}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {unlocked ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelectLevel(lvl.id)}
                          onMouseEnter={onHoverSfx}
                          className={`rr-btn-micro rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                            selected
                              ? 'bg-amber-400 text-slate-950'
                              : isLight
                                ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                                : 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
                          }`}
                        >
                          {selected ? (
                            <span className="flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> {t.selectedBtn}
                            </span>
                          ) : (
                            t.selectBtn
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onPlayLevel(lvl.id)}
                          onMouseEnter={onHoverSfx}
                          className="rr-btn-micro flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400"
                        >
                          <Play className="w-3.5 h-3.5 fill-slate-950" />
                          {t.startBtn}
                        </button>
                      </>
                    ) : (
                      <div className="flex items-center gap-1.5 rounded-xl border border-slate-500/40 bg-slate-800/80 px-3 py-2 text-xs font-bold text-slate-300">
                        <Lock className="w-3.5 h-3.5" />
                        {t.completePrevLevel} {lvl.id - 1}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
