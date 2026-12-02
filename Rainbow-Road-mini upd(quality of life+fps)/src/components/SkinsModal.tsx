import React, { useState } from 'react';
import { Check, Eye, Lock, Sparkles, X, Zap } from 'lucide-react';
import { getSkinById, SKINS } from '../game/catalog';
import { getTranslations } from '../game/i18n';
import { canUnlockSkin } from '../game/rules';
import { LanguageCode, PlayerProgress, ShaderQuality, SkinId, ThemeMode } from '../game/types';
import { SkinPreview3D } from './SkinPreview3D';

interface SkinsModalProps {
  progress: PlayerProgress;
  shaderQuality: ShaderQuality;
  language: LanguageCode;
  theme: ThemeMode;
  onSelectSkin: (skinId: SkinId) => void;
  onInspectSkin: (skinId: SkinId) => void;
  onUnlockSkin: (skinId: SkinId) => void;
  onClose: () => void;
  onHoverSfx: () => void;
}

export const SkinsModal: React.FC<SkinsModalProps> = ({
  progress,
  shaderQuality,
  language,
  theme,
  onSelectSkin,
  onInspectSkin,
  onUnlockSkin,
  onClose,
  onHoverSfx,
}) => {
  const [inspectedId, setInspectedId] = useState<SkinId>(progress.selectedSkin);
  const t = getTranslations(language);
  const isLight = theme === 'light';

  const inspectedSkin = getSkinById(inspectedId);
  const isUnlocked = progress.unlockedSkins.includes(inspectedSkin.id);
  const isEquipped = progress.selectedSkin === inspectedSkin.id;
  const unlockCheck = canUnlockSkin(progress, inspectedSkin.id);

  const handleInspect = (skinId: SkinId) => {
    setInspectedId(skinId);
    onInspectSkin(skinId);
  };

  const dialogCls = isLight
    ? 'border-slate-300 bg-white text-slate-900'
    : 'border-white/15 bg-[#0a0d22] text-white';

  const mutedCls = isLight ? 'text-slate-600' : 'text-slate-400';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.skinsTitle}
        className={`rr-modal-pop w-full max-w-4xl rounded-3xl border p-6 shadow-2xl max-h-[92vh] flex flex-col ${dialogCls}`}
      >
        <div className="flex items-center justify-between mb-4 gap-3">
          <div>
            <h2 className="text-2xl font-black tracking-wide text-cyan-500">
              {t.skinsTitle}
            </h2>
            <p className={`text-xs ${mutedCls}`}>{t.skinsSubtitle}</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-sm font-black text-amber-500 tabular-nums">
              <Sparkles className="w-4 h-4" />
              <span>{progress.shards} {t.shardsLabel}</span>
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
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 overflow-y-auto pr-1 flex-1 min-h-0">
          <div className="md:col-span-5 space-y-2.5">
            {SKINS.map((skin) => {
              const skinUnlocked = progress.unlockedSkins.includes(skin.id);
              const skinEquipped = progress.selectedSkin === skin.id;
              const isInspecting = inspectedId === skin.id;

              return (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => handleInspect(skin.id)}
                  onMouseEnter={onHoverSfx}
                  className={`rr-btn-micro w-full text-left rounded-2xl border p-3.5 transition ${
                    isInspecting
                      ? isLight
                        ? 'border-cyan-500 bg-cyan-50 shadow-md'
                        : 'border-cyan-400 bg-cyan-950/35 shadow-[0_0_24px_rgba(34,211,238,0.18)]'
                      : isLight
                        ? 'border-slate-200 bg-slate-50 hover:border-slate-400'
                        : 'border-white/12 bg-white/[0.04] hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-6 h-6 rounded-full border-2 border-white/60 shrink-0"
                        style={{
                          background: `radial-gradient(circle at 30% 30%, ${skin.primaryColor}, ${skin.secondaryColor})`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="font-black text-sm truncate">{skin.name}</div>
                        <div className="text-[11px] text-amber-500 font-bold truncate">
                          {skin.powerName}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {skinEquipped ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                          <Check className="w-3 h-3" /> {t.activeBadge}
                        </span>
                      ) : skinUnlocked ? (
                        <span className="rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                          {t.unlockedBadge}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-slate-500/40 bg-slate-800/90 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                          <Lock className="w-3 h-3 text-amber-400" /> {skin.costShards}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div
            className={`md:col-span-7 rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
              isLight ? 'border-slate-200 bg-slate-50' : 'border-white/12 bg-white/[0.03]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-black">{inspectedSkin.name}</h3>
                  {!isUnlocked && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-[10px] font-black text-amber-500">
                      <Eye className="w-3 h-3" /> {t.locked3dBadge}
                    </span>
                  )}
                </div>
                <p className={`text-xs ${mutedCls}`}>{inspectedSkin.tagline}</p>
              </div>
              <span className={`text-[11px] font-bold text-right max-w-[180px] ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`}>
                {inspectedSkin.shaderDescription}
              </span>
            </div>

            <div className="h-[220px] sm:h-[250px] w-full">
              <SkinPreview3D skinId={inspectedSkin.id} shaderQuality={shaderQuality} />
            </div>

            <div className={`rounded-xl border p-3 ${isLight ? 'border-slate-200 bg-white' : 'border-white/10 bg-black/40'}`}>
              <div className="flex items-center gap-1.5 text-xs font-black text-amber-500 mb-1">
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {t.activePowerLabel}: {inspectedSkin.powerName}
                </span>
                <span className={`ml-auto text-[11px] tabular-nums ${mutedCls}`}>
                  {t.cooldownLabel} {inspectedSkin.powerCooldown}s
                </span>
              </div>
              <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                {inspectedSkin.powerDescription}
              </p>
            </div>

            {isUnlocked ? (
              <button
                type="button"
                onClick={() => onSelectSkin(inspectedSkin.id)}
                onMouseEnter={onHoverSfx}
                className={`rr-btn-micro w-full rounded-xl py-3 text-xs font-black tracking-wide transition ${
                  isEquipped
                    ? 'bg-cyan-400 text-slate-950'
                    : 'border border-cyan-500/60 bg-cyan-500/20 text-cyan-500 hover:bg-cyan-500/30'
                }`}
              >
                {isEquipped ? (
                  <span className="flex items-center justify-center gap-1.5">
                    <Check className="w-4 h-4" /> {t.skinEquippedBtn}
                  </span>
                ) : (
                  t.equipSkinBtn
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={!unlockCheck.ok}
                onClick={() => onUnlockSkin(inspectedSkin.id)}
                onMouseEnter={onHoverSfx}
                className={`rr-btn-micro w-full rounded-xl py-3 text-xs font-black tracking-wide flex items-center justify-center gap-2 transition ${
                  unlockCheck.ok
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-lg'
                    : 'bg-slate-800/85 text-slate-400 border border-slate-700 cursor-not-allowed'
                }`}
              >
                {unlockCheck.ok ? (
                  <>
                    <Sparkles className="w-4 h-4" /> {t.unlockNowBtn} ({inspectedSkin.costShards} {t.shardsLabel})
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" /> {t.needShardsLabel} {inspectedSkin.costShards} {t.shardsLabel}
                    {inspectedSkin.unlockLevelRequired
                      ? ` (${t.orCompleteLevel} ${inspectedSkin.unlockLevelRequired - 1})`
                      : ''}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
