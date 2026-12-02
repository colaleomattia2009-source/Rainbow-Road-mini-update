import React from 'react';
import {
  Bot,
  Cloud,
  Compass,
  Copyright,
  FileJson,
  Flame,
  Gamepad2,
  HardDrive,
  KeyRound,
  Rocket,
  Sparkles,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { POWERUP_META, SKINS } from '../game/catalog';
import { getTranslations } from '../game/i18n';
import { LanguageCode, ThemeMode } from '../game/types';

interface HelpModalProps {
  language: LanguageCode;
  theme: ThemeMode;
  onClose: () => void;
  onStartTutorial: () => void;
  onHoverSfx: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({
  language,
  theme,
  onClose,
  onStartTutorial,
  onHoverSfx,
}) => {
  const t = getTranslations(language);
  const isLight = theme === 'light';

  const dialogCls = isLight
    ? 'border-indigo-300 bg-white text-slate-900'
    : 'border-indigo-400/25 bg-[#0a0d22] text-white';

  const sectionCls = isLight
    ? 'border-slate-200 bg-slate-50 text-slate-800'
    : 'border-white/10 bg-white/[0.04] text-slate-200';

  const subCardCls = isLight
    ? 'border-slate-200 bg-white text-slate-800'
    : 'border-white/10 bg-black/35 text-slate-200';

  const mutedCls = isLight ? 'text-slate-600' : 'text-slate-300';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.helpTitle}
        data-testid="help-modal-dialog"
        className={`rr-modal-pop w-full max-w-3xl rounded-3xl border p-6 shadow-2xl max-h-[90vh] flex flex-col ${dialogCls}`}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-black tracking-wide text-indigo-500">
              {t.helpTitle}
            </h2>
            <p className={`text-xs ${mutedCls}`}>{t.helpSubtitle}</p>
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

        <div className="overflow-y-auto pr-1 space-y-4 text-xs leading-relaxed">
          {/* Quick Start (Beginner 1-2-3) */}
          <section
            data-testid="help-quickstart-section"
            className={`rounded-2xl border p-4 ${
              isLight
                ? 'border-indigo-300 bg-indigo-50/80 text-slate-900'
                : 'border-indigo-400/35 bg-indigo-950/25 text-white'
            }`}
          >
            <h3 className="flex items-center gap-2 text-sm font-black text-indigo-400 mb-3">
              <Rocket className="w-4 h-4" /> {t.helpQuickStartTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className={`rounded-xl border p-3 ${subCardCls}`}>
                <div className="font-black text-amber-500 mb-1">{t.helpQuickStep1Title}</div>
                <p className={`text-[11px] ${mutedCls}`}>{t.helpQuickStep1Desc}</p>
              </div>
              <div className={`rounded-xl border p-3 ${subCardCls}`}>
                <div className="font-black text-cyan-500 mb-1">{t.helpQuickStep2Title}</div>
                <p className={`text-[11px] ${mutedCls}`}>{t.helpQuickStep2Desc}</p>
              </div>
              <div className={`rounded-xl border p-3 ${subCardCls}`}>
                <div className="font-black text-emerald-500 mb-1">{t.helpQuickStep3Title}</div>
                <p className={`text-[11px] ${mutedCls}`}>{t.helpQuickStep3Desc}</p>
              </div>
            </div>
          </section>

          {/* 1. Controls */}
          <section className={`rounded-2xl border p-4 ${sectionCls}`}>
            <h3 className="flex items-center gap-2 text-sm font-black text-amber-500 mb-2">
              <Gamepad2 className="w-4 h-4" /> 1. {t.playNow} &amp; {t.tabControls}
            </h3>
            <ul className={`space-y-1.5 list-disc list-inside ${mutedCls}`}>
              <li>
                <strong>{t.steerLeft} / {t.steerRight}</strong>: <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">A</kbd> /{' '}
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">D</kbd>,{' '}
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">← / →</kbd> or touch buttons.
              </li>
              <li>
                <strong>{t.activatePower}</strong>: <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">SPACE</kbd> /{' '}
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">E</kbd> triggers your Skin Cutscene &amp; special ability!
              </li>
              <li>
                <strong>{t.shieldReady}</strong>: Automatically deflects you onto a safe lane ahead if you hit a hole.
              </li>
            </ul>
          </section>

          {/* 2. Game Modes */}
          <section className={`rounded-2xl border p-4 ${sectionCls}`}>
            <h3 className="flex items-center gap-2 text-sm font-black text-cyan-500 mb-2">
              <Compass className="w-4 h-4" /> 2. {t.levels}, {t.challenges} &amp; {t.local2p}
            </h3>
            <ul className={`space-y-1.5 list-disc list-inside ${mutedCls}`}>
              <li>
                <strong>{t.levels}</strong>: {t.levelsSubtitle}
              </li>
              <li>
                <strong className="inline-flex items-center gap-1 text-rose-500"><Flame className="w-3.5 h-3.5" /> {t.challenges}</strong>: {t.challengesSubtitle}
              </li>
              <li>
                <strong className="inline-flex items-center gap-1 text-cyan-500"><Users className="w-3.5 h-3.5" /> {t.local2p}</strong>: {t.local2pSubtitle}
              </li>
              <li>
                <strong>{t.tabCustomMusic}</strong>: {t.customMusicDesc}
              </li>
            </ul>
          </section>

          {/* 3. Custom Levels & 3D Studio */}
          <section className={`rounded-2xl border p-4 ${sectionCls}`}>
            <h3 className="flex items-center gap-2 text-sm font-black text-fuchsia-400 mb-2">
              <Wrench className="w-4 h-4" /> 3. {t.helpCustomEditorTitle}
            </h3>
            <ul className={`space-y-1.5 list-disc list-inside ${mutedCls}`}>
              {t.helpCustomEditorBullets.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </section>

          {/* 4. Map Power-ups */}
          <section className={`rounded-2xl border p-4 ${sectionCls}`}>
            <h3 className="flex items-center gap-2 text-sm font-black text-emerald-500 mb-2">
              <Sparkles className="w-4 h-4" /> 4. Power-Up &amp; Impact Nova
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(['nova', 'shield', 'turbo', 'magnet', 'bridge', 'shard'] as const).map((key) => {
                const item = POWERUP_META[key];
                return (
                  <div
                    key={key}
                    className={`rounded-xl border p-2.5 flex items-start gap-2.5 ${subCardCls}`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full mt-0.5 shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <div>
                      <div className="font-extrabold">{item.name}</div>
                      <div className={`text-[11px] ${mutedCls}`}>{item.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 5. Skin Powers */}
          <section className={`rounded-2xl border p-4 ${sectionCls}`}>
            <h3 className="flex items-center gap-2 text-sm font-black text-amber-500 mb-2">
              <Zap className="w-4 h-4" /> 5. {t.skins} ({SKINS.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SKINS.map((s) => (
                <div key={s.id} className={`rounded-xl border p-2.5 ${subCardCls}`}>
                  <div className="font-extrabold">
                    {s.name} — <span className="text-amber-500">{s.powerName}</span>
                  </div>
                  <div className={`text-[11px] ${mutedCls}`}>{s.powerDescription}</div>
                </div>
              ))}
            </div>
          </section>

          {/* 6. Saving Progress (Schematic Breakdown of All 4 Save Types) */}
          <section
            data-testid="help-save-types-section"
            className={`rounded-2xl border p-4 space-y-3 ${sectionCls}`}
          >
            <div>
              <h3 className="flex items-center gap-2 text-sm font-black text-sky-500 mb-1">
                <Cloud className="w-4 h-4" /> 6. {t.helpSaveDetailsTitle}
              </h3>
              <p className={mutedCls}>{t.helpSaveSimpleDesc}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {t.helpSaveSchemaCards.map((card) => {
                const styleMap = {
                  local: {
                    Icon: HardDrive,
                    border: isLight ? 'border-emerald-300 bg-emerald-50/70' : 'border-emerald-400/35 bg-emerald-950/20',
                    accent: 'text-emerald-500',
                    badge: isLight ? 'bg-emerald-200 text-emerald-900' : 'bg-emerald-500/20 text-emerald-300',
                  },
                  sync: {
                    Icon: KeyRound,
                    border: isLight ? 'border-amber-300 bg-amber-50/70' : 'border-amber-400/35 bg-amber-950/20',
                    accent: 'text-amber-500',
                    badge: isLight ? 'bg-amber-200 text-amber-900' : 'bg-amber-500/20 text-amber-300',
                  },
                  json: {
                    Icon: FileJson,
                    border: isLight ? 'border-purple-300 bg-purple-50/70' : 'border-purple-400/35 bg-purple-950/20',
                    accent: 'text-purple-400',
                    badge: isLight ? 'bg-purple-200 text-purple-900' : 'bg-purple-500/20 text-purple-300',
                  },
                  cloud: {
                    Icon: Cloud,
                    border: isLight ? 'border-sky-300 bg-sky-50/70' : 'border-sky-400/35 bg-sky-950/20',
                    accent: 'text-sky-400',
                    badge: isLight ? 'bg-sky-200 text-sky-900' : 'bg-sky-500/20 text-sky-300',
                  },
                }[card.id];
                const Icon = styleMap.Icon;
                return (
                  <div
                    key={card.id}
                    data-testid={`help-save-card-${card.id}`}
                    className={`rounded-xl border p-3 flex flex-col gap-1.5 ${styleMap.border}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 font-black text-xs ${styleMap.accent}`}>
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{card.title}</span>
                      </span>
                      <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-black tracking-wider shrink-0 ${styleMap.badge}`}>
                        {card.badge}
                      </span>
                    </div>
                    <p className={`text-[11px] ${mutedCls}`}>
                      <strong className={isLight ? 'text-slate-900' : 'text-white'}>{card.howLabel}:</strong>{' '}
                      {card.how}
                    </p>
                    <p className={`text-[11px] ${mutedCls}`}>
                      <strong className={styleMap.accent}>{card.whenLabel}:</strong>{' '}
                      {card.when}
                    </p>
                  </div>
                );
              })}
            </div>

            <div
              className={`rounded-xl border px-3 py-2 text-[11px] font-bold ${
                isLight ? 'border-sky-300 bg-white text-sky-900' : 'border-sky-400/30 bg-black/35 text-sky-200'
              }`}
            >
              {t.helpSaveFlowSummary}
            </div>
          </section>

          {/* 7. Copyright */}
          <section className={`rounded-2xl border p-4 ${sectionCls}`}>
            <h3 className="flex items-center gap-2 text-sm font-black text-amber-500 mb-1">
              <Copyright className="w-4 h-4" /> {t.copyrightTitle}
            </h3>
            <p className={mutedCls}>{t.copyrightBody}</p>
          </section>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-500/20 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onStartTutorial}
            onMouseEnter={onHoverSfx}
            className="rr-btn-micro flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-black text-white hover:bg-purple-500"
          >
            <Bot className="w-4 h-4" />
            {t.helpStartTutorial}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rr-btn-micro rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300"
          >
            {t.helpGotIt}
          </button>
        </div>
      </div>
    </div>
  );
};
