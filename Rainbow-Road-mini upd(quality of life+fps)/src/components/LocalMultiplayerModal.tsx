import React, { useState } from 'react';
import { Lock, Play, Sparkles, Trophy, Users, X } from 'lucide-react';
import { SKINS } from '../game/catalog';
import { getTranslations } from '../game/i18n';
import { GameSettings, PlayerProgress, SkinId } from '../game/types';

interface LocalMultiplayerModalProps {
  progress: PlayerProgress;
  settings: GameSettings;
  onStartInfinite2P: (p1Skin: SkinId, p2Skin: SkinId) => void;
  onClose: () => void;
  onHoverSfx: () => void;
}

function formatKeyHint(code: string): string {
  return code
    .replace('Key', '')
    .replace('ArrowLeft', '←')
    .replace('ArrowRight', '→')
    .replace('ArrowUp', '↑')
    .replace('ArrowDown', '↓')
    .replace('Space', 'SPACE')
    .replace('Enter', 'ENTER');
}

export const LocalMultiplayerModal: React.FC<LocalMultiplayerModalProps> = ({
  progress,
  settings,
  onStartInfinite2P,
  onClose,
  onHoverSfx,
}) => {
  const [p1Skin, setP1Skin] = useState<SkinId>(progress.selectedSkin);
  const [p2Skin, setP2Skin] = useState<SkinId>(
    progress.unlockedSkins.find((s) => s !== progress.selectedSkin) ?? progress.selectedSkin
  );

  const t = getTranslations(settings.language);
  const isLight = settings.theme === 'light';

  const dialogCls = isLight
    ? 'border-cyan-300 bg-white text-slate-900'
    : 'border-cyan-400/30 bg-[#0a0d22] text-white';

  const mutedCls = isLight ? 'text-slate-600' : 'text-slate-400';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.local2pTitle}
        className={`rr-modal-pop w-full max-w-3xl rounded-3xl border p-6 shadow-2xl max-h-[90vh] flex flex-col ${dialogCls}`}
      >
        <div className="flex items-center justify-between mb-4 gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-black tracking-wide text-cyan-500">
              <Users className="w-6 h-6" />
              {t.local2pTitle}
            </h2>
            <p className={`text-xs ${mutedCls}`}>{t.local2pSubtitle}</p>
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4 text-xs">
          <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3 flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <div className="text-[10px] font-bold uppercase text-amber-500">{t.infiniteRecordLabel}</div>
              <div className="text-base font-black tabular-nums">{progress.bestInfiniteDistance}m</div>
            </div>
          </div>

          <div className="rounded-2xl border border-cyan-400/40 bg-cyan-500/10 p-3">
            <div className="text-[10px] font-black uppercase text-cyan-500 mb-0.5">{t.p1LeftLabel}</div>
            <div className="font-bold">
              {t.steerLabel}:{' '}
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">
                {formatKeyHint(settings.keyBindings.left)} / {formatKeyHint(settings.keyBindings.right)}
              </kbd>{' '}
              · {t.powerLabel}:{' '}
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">
                {formatKeyHint(settings.keyBindings.power)}
              </kbd>
            </div>
          </div>

          <div className="rounded-2xl border border-pink-400/40 bg-pink-500/10 p-3">
            <div className="text-[10px] font-black uppercase text-pink-500 mb-0.5">{t.p2RightLabel}</div>
            <div className="font-bold">
              {t.steerLabel}:{' '}
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-pink-300">
                {formatKeyHint(settings.p2KeyBindings.left)} / {formatKeyHint(settings.p2KeyBindings.right)}
              </kbd>{' '}
              · {t.powerLabel}:{' '}
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-pink-300">
                {formatKeyHint(settings.p2KeyBindings.power)}
              </kbd>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto pr-1 mb-5">
          {[
            { label: 'P1', color: '#06b6d4', selected: p1Skin, setSelected: setP1Skin },
            { label: 'P2', color: '#ec4899', selected: p2Skin, setSelected: setP2Skin },
          ].map((player) => (
            <div
              key={player.label}
              className={`rounded-2xl border p-4 ${
                isLight ? 'border-slate-200 bg-slate-50' : 'border-white/12 bg-white/[0.03]'
              }`}
            >
              <div className="text-xs font-black tracking-widest mb-3" style={{ color: player.color }}>
                {t.skins.toUpperCase()} {player.label}
              </div>
              <div className="space-y-2">
                {SKINS.map((skin) => {
                  const unlocked = progress.unlockedSkins.includes(skin.id);
                  const active = player.selected === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => player.setSelected(skin.id)}
                      onMouseEnter={onHoverSfx}
                      className={`rr-btn-micro w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                        active
                          ? isLight
                            ? 'border-cyan-500 bg-cyan-50'
                            : 'border-white bg-white/15'
                          : unlocked
                            ? isLight
                              ? 'border-slate-200 bg-white hover:border-slate-400'
                              : 'border-white/10 bg-black/35 hover:border-white/30'
                            : 'border-slate-500/20 bg-black/15 opacity-45 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-5 h-5 rounded-full border border-white/50 shrink-0"
                          style={{
                            background: `radial-gradient(circle at 30% 30%, ${skin.primaryColor}, ${skin.secondaryColor})`,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-black truncate">{skin.name}</div>
                          <div className={`text-[10px] truncate ${mutedCls}`}>{skin.powerName}</div>
                        </div>
                      </div>

                      {!unlocked && <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-500/20 flex flex-wrap items-center justify-between gap-3">
          <div className={`flex items-center gap-1.5 text-xs ${mutedCls}`}>
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>{t.shardsSharedHint}</span>
          </div>

          <button
            type="button"
            onClick={() => onStartInfinite2P(p1Skin, p2Skin)}
            onMouseEnter={onHoverSfx}
            className="rr-btn-micro flex items-center gap-2 rounded-xl bg-cyan-400 px-6 py-3 text-sm font-black text-slate-950 hover:bg-cyan-300 shadow-[0_8px_24px_rgba(34,211,238,0.3)]"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            {t.startLocal2pBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
