import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Flame, Play, Sparkles, X } from 'lucide-react';
import { CHALLENGES, getLevelById } from '../game/catalog';
import { getTranslations } from '../game/i18n';
import { formatChallengeRemainingTime, getChallengeCooldownRemainingMs } from '../game/rules';
import { ChallengeCadence, ChallengeConfig, LanguageCode, PlayerProgress, ThemeMode } from '../game/types';

interface ChallengeModalProps {
  progress: PlayerProgress;
  language: LanguageCode;
  theme: ThemeMode;
  onStartChallenge: (challenge: ChallengeConfig) => void;
  onClose: () => void;
  onHoverSfx: () => void;
}

type CadenceFilter = 'all' | ChallengeCadence;

export const ChallengeModal: React.FC<ChallengeModalProps> = ({
  progress,
  language,
  theme,
  onStartChallenge,
  onClose,
  onHoverSfx,
}) => {
  const [filter, setFilter] = useState<CadenceFilter>('all');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const t = getTranslations(language);
  const isLight = theme === 'light';

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const cadenceTabs: { id: CadenceFilter; label: string }[] = [
    { id: 'all', label: t.filterAll },
    { id: 'classic', label: t.filterClassic },
    { id: 'daily', label: t.filterDaily },
    { id: 'weekly', label: t.filterWeekly },
  ];

  const visibleChallenges =
    filter === 'all' ? CHALLENGES : CHALLENGES.filter((c) => c.cadence === filter);

  const dialogCls = isLight
    ? 'border-rose-300 bg-white text-slate-900'
    : 'border-rose-400/25 bg-[#0a0d22] text-white';

  const mutedCls = isLight ? 'text-slate-600' : 'text-slate-300';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.challengesTitle}
        className={`rr-modal-pop w-full max-w-3xl rounded-3xl border p-6 shadow-2xl max-h-[90vh] flex flex-col ${dialogCls}`}
      >
        <div className="flex items-center justify-between mb-3 gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-black tracking-wide text-rose-500">
              <Flame className="w-6 h-6" />
              {t.challengesTitle}
            </h2>
            <p className={`text-xs ${mutedCls}`}>{t.challengesSubtitle}</p>
          </div>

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

        <div className="flex flex-wrap gap-2 mb-4" role="tablist" aria-label={t.challengesTitle}>
          {cadenceTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                onMouseEnter={onHoverSfx}
                className={`rr-btn-micro rounded-xl px-3.5 py-2 text-xs font-black border transition ${
                  active
                    ? 'border-rose-400 bg-rose-500 text-white shadow-md'
                    : isLight
                      ? 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                      : 'border-white/12 bg-white/5 text-slate-300 hover:border-white/30 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-3 overflow-y-auto pr-1">
          {visibleChallenges.map((ch) => {
            const completed = progress.completedChallenges.includes(ch.id);
            const lvl = getLevelById(ch.levelId);
            const cooldownRemainingMs = getChallengeCooldownRemainingMs(
              ch,
              progress.challengeLastCompletedAt,
              nowMs
            );
            const isLockedOnCooldown = cooldownRemainingMs > 0;

            const cadenceLabel =
              ch.cadence === 'daily'
                ? t.cadenceDaily
                : ch.cadence === 'weekly'
                  ? t.cadenceWeekly
                  : t.cadenceClassic;

            const cadenceBadgeClass =
              ch.cadence === 'daily'
                ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-500'
                : ch.cadence === 'weekly'
                  ? 'border-purple-400/50 bg-purple-500/15 text-purple-500'
                  : 'border-slate-500/40 bg-slate-500/15 text-slate-500';

            return (
              <div
                key={ch.id}
                data-testid={`challenge-card-${ch.id}`}
                className={`rounded-2xl border p-4 transition ${
                  isLockedOnCooldown
                    ? isLight
                      ? 'border-slate-200 bg-slate-100 opacity-85'
                      : 'border-slate-700/80 bg-slate-900/55 opacity-85'
                    : completed
                      ? isLight
                        ? 'border-emerald-400 bg-emerald-50'
                        : 'border-emerald-400/45 bg-emerald-950/20'
                      : isLight
                        ? 'border-slate-200 bg-slate-50 hover:border-slate-400'
                        : 'border-white/12 bg-white/[0.04] hover:border-white/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-black text-slate-950"
                        style={{ backgroundColor: ch.accentColor }}
                      >
                        {t.difficultyLabels[ch.difficulty]}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-black ${cadenceBadgeClass}`}
                      >
                        <Calendar className="w-3 h-3" />
                        {cadenceLabel}
                      </span>
                      <h3 className="text-base font-black">{ch.name}</h3>
                      {completed && !isLockedOnCooldown && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-500">
                          <CheckCircle2 className="w-3 h-3" /> {t.completedBadge}
                        </span>
                      )}
                    </div>

                    <p className={`text-xs mb-2.5 ${mutedCls}`}>{ch.description}</p>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span className={`rounded-lg border px-2 py-1 ${isLight ? 'border-slate-200 bg-white text-slate-800' : 'border-white/10 bg-black/40 text-slate-200'}`}>
                        {t.levelLabel} {lvl.id} ({lvl.dominantColorName})
                      </span>
                      <span className={`rounded-lg border px-2 py-1 text-cyan-500 tabular-nums ${isLight ? 'border-slate-200 bg-white' : 'border-white/10 bg-black/40'}`}>
                        {ch.speedMultiplier.toFixed(2)}x
                      </span>
                      {ch.cadence !== 'classic' && !isLockedOnCooldown && (
                        <span className="rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2 py-1 text-emerald-500">
                          {t.unlimitedRetriesHint}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-1.5 text-sm font-black text-amber-500 tabular-nums">
                      <Sparkles className="w-4 h-4" />
                      <span>+{ch.rewardShards} {t.shardsLabel}</span>
                    </div>

                    {isLockedOnCooldown ? (
                      <button
                        type="button"
                        disabled
                        className="flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800/90 px-4 py-2 text-xs font-black text-slate-300 cursor-not-allowed tabular-nums"
                      >
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        <span>{t.retryInLabel} {formatChallengeRemainingTime(cooldownRemainingMs)}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onStartChallenge(ch)}
                        onMouseEnter={onHoverSfx}
                        className="rr-btn-micro flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-black text-white hover:bg-rose-400 shadow-lg"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        {completed && ch.cadence === 'classic' ? t.replayChallengeBtn : t.startChallengeBtn}
                      </button>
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
