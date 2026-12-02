import React from 'react';
import { User } from 'firebase/auth';
import {
  Bot,
  Cloud,
  CloudOff,
  Compass,
  ExternalLink,
  Flame,
  HelpCircle,
  Layers,
  LogOut,
  Moon,
  Play,
  Sliders,
  Sparkles,
  Sun,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { CHALLENGES, getLevelById, getSkinById, LEVELS, SKINS } from '../game/catalog';
import { getTranslations } from '../game/i18n';
import { ActiveModal, GameSettings, PlayerProgress } from '../game/types';

interface TitleMenuProps {
  progress: PlayerProgress;
  settings: GameSettings;
  user: User | null;
  cloudBusy: boolean;
  cloudStatusMsg: string | null;
  onDismissCloudMsg: () => void;
  onStartPlay: (tutorial: boolean) => void;
  onOpenModal: (modal: ActiveModal) => void;
  onHoverSfx: () => void;
  onSignIn: () => void;
  onSignInRedirect: () => void;
  onOpenCloudSyncTab: () => void;
  onToggleTheme: () => void;
  onQuitGame: () => void;
}

export const TitleMenu: React.FC<TitleMenuProps> = ({
  progress,
  settings,
  user,
  cloudBusy,
  cloudStatusMsg,
  onDismissCloudMsg,
  onStartPlay,
  onOpenModal,
  onHoverSfx,
  onSignIn,
  onSignInRedirect,
  onOpenCloudSyncTab,
  onToggleTheme,
  onQuitGame,
}) => {
  const t = getTranslations(settings.language);
  const isLight = settings.theme === 'light';
  const currentLevel = getLevelById(progress.selectedLevel);
  const currentSkin = getSkinById(progress.selectedSkin);

  const pillCls = isLight
    ? 'border-slate-300 bg-white/94 text-slate-800 shadow-lg'
    : 'border-white/15 bg-[#0a0c1e]/92 text-slate-200 shadow-lg';

  const cardSurfaceCls = isLight
    ? 'border-slate-300 bg-white/95 text-slate-900 shadow-[0_24px_60px_rgba(15,23,42,0.16)]'
    : 'border-white/15 bg-[#090b1d]/92 text-white shadow-[0_24px_80px_rgba(0,0,0,0.85)]';

  const tileBtnCls = isLight
    ? 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100'
    : 'border-white/12 bg-white/5 text-white';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-5 sm:p-8 select-none">
      {/* Top Bar: Top-Left Shards | Top-Right Theme Toggle + Cloud Account + HELP */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div
            className={`pointer-events-auto rr-btn-micro flex items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-xl ${
              isLight ? 'border-amber-400/60 bg-white/94 text-slate-900' : 'border-amber-400/35 bg-[#0a0c1e]/92 text-white'
            }`}
          >
            <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <div className={`text-[10px] font-bold uppercase tracking-widest ${isLight ? 'text-amber-700' : 'text-amber-300/80'}`}>
                Cosmic Shards
              </div>
              <div className="text-lg font-black tabular-nums leading-tight">
                {progress.shards}
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            {/* Dark / Light Tone Switch */}
            <button
              type="button"
              data-testid="theme-toggle-btn"
              aria-label={isLight ? t.darkTone : t.lightTone}
              onClick={onToggleTheme}
              onMouseEnter={onHoverSfx}
              className={`rr-btn-micro flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-extrabold transition ${pillCls} hover:border-amber-400`}
            >
              {isLight ? (
                <>
                  <Moon className="w-4 h-4 text-indigo-600" />
                  <span>{t.darkTone}</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-amber-300" />
                  <span>{t.lightTone}</span>
                </>
              )}
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => onOpenModal('options')}
                onMouseEnter={onHoverSfx}
                className={`rr-btn-micro flex items-center gap-2.5 rounded-2xl border px-3.5 py-2 text-xs font-bold shadow-lg ${
                  isLight
                    ? 'border-cyan-500/50 bg-white/95 text-cyan-800 hover:border-cyan-600'
                    : 'border-cyan-400/35 bg-[#0a0c1e]/92 text-cyan-200 hover:border-cyan-300'
                }`}
              >
                <Cloud className="w-4 h-4 text-cyan-500" />
                <span className="max-w-[140px] truncate">{user.displayName || t.cloudPilot}</span>
                <span className="rounded bg-cyan-600 px-2 py-0.5 text-[10px] text-white font-black">
                  {settings.autoSaveCloud ? t.autoTag : t.manualTag}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={cloudBusy}
                onClick={onSignIn}
                onMouseEnter={onHoverSfx}
                className={`rr-btn-micro flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold shadow-lg disabled:opacity-50 ${pillCls} hover:border-amber-400`}
              >
                <CloudOff className="w-4 h-4 text-slate-400" />
                <span>{cloudBusy ? t.connecting : t.signInCloud}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="top-right-help-btn"
              aria-label={t.help}
              onClick={() => onOpenModal('help')}
              onMouseEnter={onHoverSfx}
              className={`rr-btn-micro flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-black tracking-wide shadow-xl transition ${
                isLight
                  ? 'border-indigo-500 bg-indigo-600 text-white hover:bg-indigo-500'
                  : 'border-indigo-400/70 bg-indigo-600/90 text-white hover:bg-indigo-500'
              }`}
            >
              <HelpCircle className="w-4 h-4 shrink-0" />
              <span>{t.help}</span>
            </button>
          </div>
        </div>

        {/* Cloud Auth Status & Embedded-Frame Fallback Banner */}
        {cloudStatusMsg && (
          <div
            role="status"
            className={`pointer-events-auto ml-auto max-w-xl rounded-2xl border px-4 py-2.5 text-xs shadow-xl flex flex-wrap items-center gap-2 ${
              isLight
                ? 'border-cyan-400 bg-white/96 text-slate-800'
                : 'border-cyan-400/40 bg-[#0a1026]/95 text-cyan-100'
            }`}
          >
            <span className="flex-1 min-w-[200px] font-semibold">{cloudStatusMsg}</span>
            {!user && (
              <>
                <button
                  type="button"
                  data-testid="banner-save-without-google-btn"
                  onClick={onOpenCloudSyncTab}
                  className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-black text-slate-950 hover:bg-emerald-400"
                >
                  {t.openLocalSaveBtn}
                </button>
                <button
                  type="button"
                  data-testid="banner-redirect-signin-btn"
                  disabled={cloudBusy}
                  onClick={onSignInRedirect}
                  className="rounded-lg bg-cyan-500 px-2.5 py-1 text-[11px] font-black text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                >
                  {cloudBusy ? t.connecting : t.signInRedirectBtn}
                </button>
                <a
                  href={typeof window !== 'undefined' ? window.location.href : '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/50 px-2.5 py-1 text-[11px] font-bold text-cyan-500 hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  {t.openNewTabBtn}
                </a>
              </>
            )}
            <button
              type="button"
              aria-label={t.close}
              onClick={onDismissCloudMsg}
              className="rounded-md p-1 opacity-70 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Center-Left Command Deck */}
      <div className="my-auto flex flex-col lg:flex-row items-center lg:items-end justify-between gap-6 max-w-6xl w-full mx-auto">
        <div className={`pointer-events-auto rr-deck-enter w-full max-w-[445px] rounded-3xl border p-6 sm:p-7 ${cardSurfaceCls}`}>
          {/* Bespoke Inline SVG Title Emblem */}
          <div className="mb-4">
            <svg
              viewBox="0 0 420 92"
              className="w-full h-auto"
              role="img"
              aria-label="Rainbow Road 3D Cosmic Odyssey"
            >
              <defs>
                <linearGradient id="rrSpectrum" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ff2a85" />
                  <stop offset="28%" stopColor="#ff9e00" />
                  <stop offset="52%" stopColor="#eab308" />
                  <stop offset="76%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#9333ea" />
                </linearGradient>
              </defs>
              <path
                d="M12 16 L34 6 L386 6 L408 16"
                fill="none"
                stroke="url(#rrSpectrum)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <text
                x="210"
                y="52"
                textAnchor="middle"
                fill="url(#rrSpectrum)"
                fontSize="36"
                fontWeight="900"
                letterSpacing="3"
                fontFamily="system-ui, -apple-system, sans-serif"
              >
                RAINBOW ROAD
              </text>
              <text
                x="210"
                y="75"
                textAnchor="middle"
                fill={isLight ? '#475569' : '#cbd5e1'}
                fontSize="12"
                fontWeight="800"
                letterSpacing="5.5"
                fontFamily="system-ui, -apple-system, sans-serif"
              >
                COSMIC ODYSSEY 3D
              </text>
              <line
                x1="44"
                y1="86"
                x2="376"
                y2="86"
                stroke={isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.2)'}
                strokeWidth="1.5"
              />
            </svg>
          </div>

          {/* Active Loadout Strip */}
          <div className="grid grid-cols-2 gap-2.5 mb-4">
            <button
              type="button"
              onClick={() => onOpenModal('levels')}
              onMouseEnter={onHoverSfx}
              className={`rr-btn-micro text-left rounded-2xl border px-3.5 py-2.5 hover:border-amber-400/80 ${tileBtnCls}`}
            >
              <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: currentLevel.accentColor }}
                />
                {t.levelLabel} {currentLevel.id}
              </div>
              <div className="text-xs font-extrabold leading-snug truncate">
                {currentLevel.name}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('skins')}
              onMouseEnter={onHoverSfx}
              className={`rr-btn-micro text-left rounded-2xl border px-3.5 py-2.5 hover:border-cyan-400/80 ${tileBtnCls}`}
            >
              <div className={`text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {t.skinAndPower}
              </div>
              <div className={`text-xs font-extrabold leading-snug truncate ${isLight ? 'text-cyan-700' : 'text-cyan-300'}`}>
                {currentSkin.name}
              </div>
            </button>
          </div>

          {/* Primary Singleplayer Action */}
          <button
            type="button"
            data-start="true"
            onClick={() => onStartPlay(false)}
            onMouseEnter={onHoverSfx}
            className="rr-btn-micro w-full mb-3 flex items-center justify-between rounded-2xl bg-amber-400 px-5 py-3.5 text-slate-950 font-black text-lg tracking-wide shadow-[0_10px_30px_rgba(251,191,36,0.35)] hover:bg-amber-300"
          >
            <span className="flex items-center gap-3">
              <Play className="w-6 h-6 fill-slate-950" />
              {t.playNow}
            </span>
            <span className="rounded-lg bg-slate-950/15 px-2.5 py-1 text-xs font-extrabold">
              {t.enterKey}
            </span>
          </button>

          {/* Creative Hub Grid */}
          <div className="grid grid-cols-2 gap-2.5 mb-2.5">
            <button
              type="button"
              onClick={() => onOpenModal('levels')}
              onMouseEnter={onHoverSfx}
              className={`rr-btn-micro flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-bold hover:border-emerald-400 ${tileBtnCls}`}
            >
              <Layers className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>{t.levels} ({progress.unlockedLevel}/{LEVELS.length})</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('skins')}
              onMouseEnter={onHoverSfx}
              className={`rr-btn-micro flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-bold hover:border-cyan-400 ${tileBtnCls}`}
            >
              <Compass className="w-4 h-4 text-cyan-500 shrink-0" />
              <span>{t.skins} ({progress.unlockedSkins.length}/{SKINS.length})</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('challenges')}
              onMouseEnter={onHoverSfx}
              className={`rr-btn-micro flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-bold hover:border-rose-400 ${tileBtnCls}`}
            >
              <Flame className="w-4 h-4 text-rose-500 shrink-0" />
              <span>
                {t.challenges} ({progress.completedChallenges.length}/{CHALLENGES.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('options')}
              onMouseEnter={onHoverSfx}
              className={`rr-btn-micro flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-bold hover:border-amber-400 ${tileBtnCls}`}
            >
              <Sliders className="w-4 h-4 text-amber-500 shrink-0" />
              <span>{t.settings}</span>
            </button>
          </div>

          {/* Dedicated Row: Local 2P Infinite Mode + Tutorial Bot */}
          <div className="grid grid-cols-12 gap-2.5 mb-2.5">
            <button
              type="button"
              onClick={() => onOpenModal('local2p')}
              onMouseEnter={onHoverSfx}
              className={`rr-btn-micro col-span-7 flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-black ${
                isLight
                  ? 'border-cyan-500/50 bg-cyan-50 text-cyan-800 hover:bg-cyan-100'
                  : 'border-cyan-400/45 bg-cyan-950/35 text-cyan-200 hover:border-cyan-300 hover:bg-cyan-900/50'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>{t.local2p}</span>
            </button>

            <button
              type="button"
              onClick={() => onStartPlay(true)}
              onMouseEnter={onHoverSfx}
              className={`rr-btn-micro col-span-5 flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold ${
                isLight
                  ? 'border-purple-400/50 bg-purple-50 text-purple-800 hover:bg-purple-100'
                  : 'border-purple-400/40 bg-purple-950/30 text-purple-200 hover:border-purple-300 hover:bg-purple-900/45'
              }`}
            >
              <Bot className="w-4 h-4 shrink-0" />
              <span>{t.tutorialBot}</span>
            </button>
          </div>

          {/* Custom Levels Studio Button */}
          <button
            type="button"
            data-testid="open-custom-levels-btn"
            onClick={() => onOpenModal('custom_levels')}
            onMouseEnter={onHoverSfx}
            className={`rr-btn-micro w-full mb-2.5 flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-black ${
              isLight
                ? 'border-fuchsia-500/50 bg-fuchsia-50 text-fuchsia-800 hover:bg-fuchsia-100'
                : 'border-fuchsia-400/45 bg-fuchsia-950/30 text-fuchsia-200 hover:border-fuchsia-300 hover:bg-fuchsia-900/45'
            }`}
          >
            <Wrench className="w-4 h-4 shrink-0" />
            <span>{t.customLevelsBtn}</span>
          </button>

          {/* Quit Game Button */}
          <button
            type="button"
            data-testid="quit-game-button"
            onClick={onQuitGame}
            onMouseEnter={onHoverSfx}
            className={`rr-btn-micro w-full flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold ${
              isLight
                ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                : 'border-rose-500/35 bg-rose-950/25 text-rose-200 hover:border-rose-400 hover:bg-rose-900/45'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.quitGame}</span>
          </button>
        </div>

        {/* Right Showcase Label */}
        <div
          className={`hidden lg:block pointer-events-none rounded-2xl border px-4 py-3 text-right shadow-xl ${cardSurfaceCls}`}
        >
          <div className={`text-[10px] font-bold uppercase tracking-[0.22em] mb-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            {t.equippedPower}
          </div>
          <div className="text-xl font-black">{currentSkin.powerName}</div>
          <div className={`text-xs max-w-[260px] ml-auto mt-1 ${isLight ? 'text-cyan-700' : 'text-cyan-300/90'}`}>
            {currentSkin.powerDescription}
          </div>
        </div>
      </div>

      {/* Bottom Hint + Copyright & Original IP Notice */}
      <div className="flex flex-col items-center gap-1 text-center">
        <div className={`text-xs font-semibold tracking-wider ${isLight ? 'text-slate-700' : 'text-slate-300/85'}`}>
          {t.titleHint}
        </div>
        <div
          data-testid="copyright-footer"
          className={`text-[11px] font-bold tracking-wide ${isLight ? 'text-slate-600' : 'text-slate-400/90'}`}
        >
          {t.copyrightShort}
        </div>
      </div>
    </div>
  );
};
