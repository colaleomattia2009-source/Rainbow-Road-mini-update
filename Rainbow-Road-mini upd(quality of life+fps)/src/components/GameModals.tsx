import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Clock,
  CloudUpload,
  Edit3,
  Flame,
  Home,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { getChallengeById, getSkinById, LEVELS } from '../game/catalog';
import { getTranslations } from '../game/i18n';
import { formatChallengeRemainingTime, getChallengeCooldownRemainingMs } from '../game/rules';
import { GamePhase, LanguageCode, RunOutcome, ThemeMode } from '../game/types';

interface GameModalsProps {
  phase: GamePhase;
  outcome: RunOutcome | null;
  confirmResetOpen: boolean;
  shouldShowBackupPrompt: boolean;
  cloudSaveDoneForRun: boolean;
  challengeLastCompletedAt: Record<string, number>;
  user: User | null;
  cloudBusy: boolean;
  language: LanguageCode;
  theme: ThemeMode;
  onResume: () => void;
  onRequestReset: () => void;
  onConfirmReset: () => void;
  onCancelReset: () => void;
  onOpenOptions: () => void;
  onReturnToTitle: () => void;
  onRetry: () => void;
  onNextLevel: (levelId: number) => void;
  onEditCustomLevel?: (customLevelId: string) => void;
  onSaveToCloudNow: () => void;
  onSkipCloudSave: () => void;
  onSignInAndSave: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  phase,
  outcome,
  confirmResetOpen,
  shouldShowBackupPrompt,
  cloudSaveDoneForRun,
  challengeLastCompletedAt,
  user,
  cloudBusy,
  language,
  theme,
  onResume,
  onRequestReset,
  onConfirmReset,
  onCancelReset,
  onOpenOptions,
  onReturnToTitle,
  onRetry,
  onNextLevel,
  onEditCustomLevel,
  onSaveToCloudNow,
  onSkipCloudSave,
  onSignInAndSave,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (phase !== 'gameover' || !outcome?.challengeId || !outcome.victory) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [phase, outcome?.challengeId, outcome?.victory]);

  const t = getTranslations(language);
  const isLight = theme === 'light';

  const dialogCls = isLight
    ? 'border-slate-300 bg-white text-slate-900'
    : 'border-white/15 bg-[#0a0d22] text-white';

  const rowBtnCls = isLight
    ? 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100'
    : 'border-white/12 bg-white/5 text-white';

  const metricCardCls = isLight
    ? 'border-slate-200 bg-slate-50 text-slate-900'
    : 'border-white/10 bg-white/5 text-white';

  const mutedCls = isLight ? 'text-slate-600' : 'text-slate-300';

  if (phase === 'paused') {
    if (confirmResetOpen) {
      return (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.confirmRestartTitle}
            className={`rr-modal-pop w-full max-w-md rounded-3xl border border-rose-500/40 p-6 text-center shadow-2xl ${
              isLight ? 'bg-white text-slate-900' : 'bg-[#0a0d22] text-white'
            }`}
          >
            <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h2 className="text-2xl font-black text-rose-500 mb-2">{t.confirmRestartTitle}</h2>
            <p className={`text-sm mb-6 ${mutedCls}`}>{t.confirmRestartDesc}</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onConfirmReset}
                className="rr-btn-micro flex-1 rounded-xl bg-rose-600 py-3 text-xs font-black text-white hover:bg-rose-500"
              >
                {t.yesRestart}
              </button>
              <button
                type="button"
                onClick={onCancelReset}
                className={`rr-btn-micro flex-1 rounded-xl border py-3 text-xs font-bold ${rowBtnCls}`}
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.paused}
          className={`rr-modal-pop w-full max-w-md rounded-3xl border border-amber-400/40 p-6 shadow-2xl ${
            isLight ? 'bg-white text-slate-900' : 'bg-[#0a0d22] text-white'
          }`}
        >
          <h2 className="text-3xl font-black text-center text-amber-500 tracking-wide mb-6">
            {t.paused}
          </h2>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onResume}
              className="rr-btn-micro w-full flex items-center justify-between rounded-2xl bg-amber-400 px-5 py-3.5 text-sm font-black text-slate-950 hover:bg-amber-300"
            >
              <span className="flex items-center gap-2.5">
                <Play className="w-4 h-4 fill-slate-950" /> {t.resume}
              </span>
              <span className="text-xs opacity-75">ESC</span>
            </button>

            <button
              type="button"
              onClick={onRequestReset}
              className={`rr-btn-micro w-full flex items-center gap-2.5 rounded-2xl border px-5 py-3.5 text-sm font-bold hover:border-orange-400/60 ${rowBtnCls}`}
            >
              <RotateCcw className="w-4 h-4 text-orange-500" />
              <span>{t.restartRun}</span>
            </button>

            <button
              type="button"
              data-testid="pause-simple-settings-btn"
              onClick={onOpenOptions}
              className={`rr-btn-micro w-full flex items-center gap-2.5 rounded-2xl border px-5 py-3.5 text-sm font-bold hover:border-cyan-400/60 ${rowBtnCls}`}
            >
              <Sliders className="w-4 h-4 text-cyan-500" />
              <span>{t.simpleSettingsBtn}</span>
            </button>

            <button
              type="button"
              onClick={onReturnToTitle}
              className={`rr-btn-micro w-full flex items-center gap-2.5 rounded-2xl border px-5 py-3.5 text-sm font-bold hover:border-indigo-400/60 ${rowBtnCls}`}
            >
              <Home className="w-4 h-4 text-indigo-500" />
              <span>{t.mainMenu}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'gameover' && outcome) {
    const hasNextLevel =
      !outcome.isTutorial &&
      outcome.mode !== 'custom' &&
      !outcome.challengeId &&
      !outcome.isInfinite2P &&
      outcome.victory &&
      outcome.levelId < LEVELS.length;

    const unlockedSkinCfg = outcome.newlyUnlockedSkin
      ? getSkinById(outcome.newlyUnlockedSkin)
      : null;

    const challengeCfg = outcome.challengeId ? getChallengeById(outcome.challengeId) : undefined;
    const challengeRemMs =
      challengeCfg && outcome.victory
        ? getChallengeCooldownRemainingMs(challengeCfg, challengeLastCompletedAt, nowMs)
        : 0;
    const challengeLocked = Boolean(
      challengeCfg && challengeCfg.cadence !== 'classic' && outcome.victory && challengeRemMs > 0
    );

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            outcome.isInfinite2P
              ? t.local2pTitle
              : outcome.isTutorial
                ? t.tutorialCompleted
                : outcome.victory
                  ? t.victory
                  : t.wipeout
          }
          className={`rr-modal-pop w-full max-w-lg rounded-3xl border p-6 text-center shadow-2xl ${dialogCls}`}
        >
          {outcome.isInfinite2P ? (
            <>
              <Users className="w-12 h-12 text-cyan-500 mx-auto mb-2" />
              <h2 className="text-3xl font-black text-cyan-500 tracking-wide">
                {outcome.winnerPlayer === 1
                  ? 'PLAYER 1 WINS!'
                  : outcome.winnerPlayer === 2
                    ? 'PLAYER 2 WINS!'
                    : 'COSMIC DRAW!'}
              </h2>
              <p className={`text-xs mt-1 mb-4 ${mutedCls}`}>{t.local2pTitle}</p>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div
                  className={`rounded-2xl border p-3 ${
                    outcome.winnerPlayer === 1 ? 'border-cyan-400 bg-cyan-500/15' : metricCardCls
                  }`}
                >
                  <div className="text-[10px] font-black uppercase text-cyan-500">
                    P1 ({getSkinById(outcome.p1Skin).name})
                  </div>
                  <div className="text-2xl font-black tabular-nums mt-0.5">{outcome.p1Distance}m</div>
                </div>
                <div
                  className={`rounded-2xl border p-3 ${
                    outcome.winnerPlayer === 2 ? 'border-pink-400 bg-pink-500/15' : metricCardCls
                  }`}
                >
                  <div className="text-[10px] font-black uppercase text-pink-500">
                    P2 ({getSkinById(outcome.p2Skin).name})
                  </div>
                  <div className="text-2xl font-black tabular-nums mt-0.5">{outcome.p2Distance}m</div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3 mb-4">
                <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2 text-sm font-black text-amber-500 tabular-nums flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> +{outcome.shardsEarned} {t.shardsLabel}
                </div>
              </div>
            </>
          ) : outcome.isTutorial ? (
            <>
              <Bot className="w-12 h-12 text-purple-500 mx-auto mb-2" />
              <h2 className="text-3xl font-black text-purple-500 tracking-wide">
                {outcome.victory ? t.tutorialCompleted : t.tutorialStopped}
              </h2>
              <p className={`text-xs mt-1 mb-5 ${mutedCls}`}>{outcome.levelName}</p>
            </>
          ) : outcome.victory ? (
            <>
              {outcome.challengeId ? (
                <Flame className="w-12 h-12 text-rose-500 mx-auto mb-2" />
              ) : (
                <Trophy className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
              )}
              <h2 className="text-3xl font-black text-emerald-500 tracking-wide">
                {outcome.challengeId ? t.challengeCleared : t.victory}
              </h2>
              <p className={`text-xs mt-1 mb-5 ${mutedCls}`}>
                <strong>{outcome.challengeName || outcome.levelName}</strong>
              </p>
            </>
          ) : (
            <>
              <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-2" />
              <h2 className="text-3xl font-black text-rose-500 tracking-wide">{t.wipeout}</h2>
              <p className={`text-xs mt-1 mb-5 ${mutedCls}`}>
                <strong>{outcome.challengeName || outcome.levelName}</strong>
              </p>
            </>
          )}

          {!outcome.isInfinite2P && (
            <div className="grid grid-cols-3 gap-2.5 mb-4">
              <div className={`rounded-2xl border p-3 ${metricCardCls}`}>
                <div className={`text-[10px] font-bold uppercase ${mutedCls}`}>{t.progressLabel}</div>
                <div className="text-xl font-black tabular-nums">{outcome.percent}%</div>
              </div>
              <div className={`rounded-2xl border p-3 ${metricCardCls}`}>
                <div className={`text-[10px] font-bold uppercase ${mutedCls}`}>{t.distanceLabel}</div>
                <div className="text-xl font-black text-cyan-500 tabular-nums">{outcome.distance}m</div>
              </div>
              <div className={`rounded-2xl border p-3 ${metricCardCls}`}>
                <div className={`text-[10px] font-bold uppercase ${mutedCls}`}>{t.shardsLabel}</div>
                <div className="text-xl font-black text-amber-500 tabular-nums flex items-center justify-center gap-1">
                  <Sparkles className="w-4 h-4" />+
                  {outcome.shardsEarned + outcome.challengeRewardShards}
                </div>
              </div>
            </div>
          )}

          {(outcome.newlyUnlockedLevel || unlockedSkinCfg || outcome.challengeRewardShards > 0) && (
            <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-3 mb-4 text-xs font-bold text-emerald-500 space-y-1">
              {outcome.challengeRewardShards > 0 && (
                <div className="text-amber-500">+{outcome.challengeRewardShards} Cosmic Shards!</div>
              )}
              {outcome.newlyUnlockedLevel && (
                <div>
                  {t.levelLabel} {outcome.newlyUnlockedLevel}!
                </div>
              )}
              {unlockedSkinCfg && <div>{unlockedSkinCfg.name}!</div>}
            </div>
          )}

          {shouldShowBackupPrompt && !cloudSaveDoneForRun && (
            <div className="rounded-2xl border border-cyan-400/40 bg-cyan-500/10 p-3.5 mb-4 text-left">
              <div className="flex items-center gap-2 text-xs font-black text-cyan-500 mb-1">
                <CloudUpload className="w-4 h-4" />
                {t.saveNow}?
              </div>
              <p className={`text-[11px] mb-3 ${mutedCls}`}>{t.autoSaveDesc}</p>
              <div className="flex flex-wrap gap-2">
                {user ? (
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={onSaveToCloudNow}
                    className="rr-btn-micro flex-1 rounded-xl bg-cyan-400 py-2 px-3 text-xs font-black text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
                  >
                    {cloudBusy ? t.connecting : t.saveNow}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={onSignInAndSave}
                    className="rr-btn-micro flex-1 rounded-xl bg-cyan-400 py-2 px-3 text-xs font-black text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
                  >
                    {t.signInGoogle}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSkipCloudSave}
                  className={`rr-btn-micro rounded-xl border py-2 px-3 text-xs font-bold ${rowBtnCls}`}
                >
                  {t.cancel}
                </button>
              </div>
            </div>
          )}

          {cloudSaveDoneForRun && (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 mb-4 text-xs font-bold text-emerald-500">
              {t.saveNow} OK!
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {hasNextLevel && (
              <button
                type="button"
                data-start="true"
                onClick={() => onNextLevel(outcome.levelId + 1)}
                className="rr-btn-micro flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-400 py-3 px-4 text-sm font-black text-slate-950 hover:bg-emerald-300"
              >
                <span>{t.nextLevel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {challengeLocked ? (
              <button
                type="button"
                disabled
                data-testid="challenge-locked-cooldown-btn"
                className={`flex-1 flex items-center justify-center gap-2 rounded-xl border py-3 px-4 text-xs font-black cursor-not-allowed opacity-75 ${rowBtnCls}`}
              >
                <Clock className="w-4 h-4 text-amber-400" />
                <span>
                  {t.challengeCompletedLockedBadge} · {t.retryInLabel}{' '}
                  {formatChallengeRemainingTime(challengeRemMs)}
                </span>
              </button>
            ) : (
              <button
                type="button"
                data-start={!hasNextLevel ? 'true' : undefined}
                onClick={onRetry}
                className="rr-btn-micro flex-1 flex items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 px-4 text-sm font-black text-slate-950 hover:bg-amber-300"
              >
                <RotateCcw className="w-4 h-4" />
                <span>
                  {outcome.isTutorial
                    ? t.retry
                    : outcome.isInfinite2P
                      ? t.rematch
                      : outcome.victory
                        ? t.replay
                        : t.retry}
                </span>
              </button>
            )}

            {outcome.mode === 'custom' && outcome.customLevelId && onEditCustomLevel && (
              <button
                type="button"
                onClick={() => onEditCustomLevel(outcome.customLevelId!)}
                className="rr-btn-micro flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500 py-3 px-4 text-sm font-black text-slate-950 hover:bg-cyan-400"
              >
                <Edit3 className="w-4 h-4" />
                <span>{t.customEditBtn}</span>
              </button>
            )}

            <button
              type="button"
              data-start={challengeLocked ? 'true' : undefined}
              onClick={onReturnToTitle}
              className={`rr-btn-micro rounded-xl border py-3 px-4 text-sm font-bold ${rowBtnCls}`}
            >
              {t.mainMenu}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
