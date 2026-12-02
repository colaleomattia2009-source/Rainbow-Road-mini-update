import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  HelpCircle,
  Pause,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { getLevelById, getSkinById, POWERUP_META } from '../game/catalog';
import { getTranslations, UiDictionary } from '../game/i18n';
import { GameSettings, HudSnapshot, Local2PPlayerHud, PlayerProgress, SkinId } from '../game/types';
import { SkinCutsceneOverlay } from './SkinCutsceneOverlay';

interface GameHudProps {
  hud: HudSnapshot;
  progress: PlayerProgress;
  settings: GameSettings;
  isTutorial: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onOpenHelp: () => void;
  onTriggerPower: () => void;
  onTouchSteer: (dir: -1 | 0 | 1) => void;
  onResumeTutorial: () => void;
}

function formatHudKey(code: string): string {
  return code
    .replace('Key', '')
    .replace('ArrowLeft', '←')
    .replace('ArrowRight', '→')
    .replace('ArrowUp', '↑')
    .replace('ArrowDown', '↓')
    .replace('Space', 'SPACE')
    .replace('Enter', 'ENTER')
    .toUpperCase();
}

interface ActiveEffectCard {
  id: string;
  label: string;
  remaining: number;
  duration: number;
  color: string;
}

const Player2PHudColumn: React.FC<{
  playerNum: 1 | 2;
  data: Local2PPlayerHud;
  skinId: SkinId;
  keyHint: string;
  align: 'left' | 'right';
  isLight: boolean;
  t: UiDictionary;
}> = ({ playerNum, data, skinId, keyHint, align, isLight, t }) => {
  const skin = getSkinById(skinId);
  const accent = playerNum === 1 ? '#0891b2' : '#db2777';
  const accentText = isLight ? accent : playerNum === 1 ? '#22d3ee' : '#f472b6';

  const effects: ActiveEffectCard[] = [];
  if (data.shieldInvulnRemaining > 0) {
    effects.push({
      id: 'shield-invuln',
      label: t.shieldReady,
      remaining: data.shieldInvulnRemaining,
      duration: 2.0,
      color: '#10b981',
    });
  }
  if (data.activePowerUp && data.activePowerUpRemaining > 0) {
    const meta = POWERUP_META[data.activePowerUp];
    effects.push({
      id: `pu-${data.activePowerUp}`,
      label: data.activePowerUp === 'bridge' ? t.bridgeHudLabel : meta.name.toUpperCase(),
      remaining: data.activePowerUpRemaining,
      duration: Math.max(2.0, meta.duration || 4.0),
      color: meta.color,
    });
  }
  if (data.magnetRemaining > 0 && data.activePowerUp !== 'magnet') {
    effects.push({
      id: 'pu-magnet',
      label: POWERUP_META.magnet.name.toUpperCase(),
      remaining: data.magnetRemaining,
      duration: POWERUP_META.magnet.duration,
      color: POWERUP_META.magnet.color,
    });
  }
  if (data.skinPowerActiveRemaining > 0) {
    effects.push({
      id: `skin-${skin.id}`,
      label: skin.id === 'chronos' ? t.dodgeHudLabel : skin.powerName.toUpperCase(),
      remaining: data.skinPowerActiveRemaining,
      duration: Math.max(0.7, skin.powerDuration),
      color: skin.primaryColor,
    });
  }

  const cardBg = isLight
    ? 'bg-white/92 border-slate-300 text-slate-900'
    : 'bg-[#080b1c]/92 border-white/15 text-white';

  return (
    <div className={`flex flex-col ${align === 'right' ? 'items-end text-right' : 'items-start text-left'} gap-2`}>
      <div
        className={`rounded-2xl border px-3.5 py-2.5 shadow-xl min-w-[215px] ${cardBg}`}
        style={{ borderColor: `${accentText}66` }}
      >
        <div className="flex items-center justify-between gap-3 mb-1">
          <span className="text-[11px] font-black tracking-widest" style={{ color: accentText }}>
            P{playerNum} · {skin.name}
          </span>
          {!data.alive ? (
            <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-black text-white">
              OUT!
            </span>
          ) : (
            <span className={`text-[11px] font-bold tabular-nums ${isLight ? 'text-amber-600' : 'text-amber-300'}`}>
              +{data.shards} Shards
            </span>
          )}
        </div>

        <div className="flex items-baseline gap-3">
          <span className="text-2xl font-black tabular-nums">{data.distance}m</span>
          <span className={`text-xs font-extrabold tabular-nums ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
            {data.speed} km/h
          </span>
        </div>

        <div className="mt-1.5 flex items-center gap-2 text-[10px] font-bold">
          {data.shieldCharges > 0 && (
            <span className="inline-flex items-center gap-1 rounded bg-cyan-950/80 border border-cyan-400/40 px-1.5 py-0.5 text-cyan-300">
              <Shield className="w-3 h-3" /> x{data.shieldCharges}
            </span>
          )}
          <span className={`ml-auto ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{keyHint}</span>
        </div>
      </div>

      {data.alive && effects.length > 0 && (
        <div className="flex flex-col gap-1.5 w-full max-w-[265px]">
          {effects.map((eff) => {
            const pct = Math.max(0, Math.min(100, (eff.remaining / eff.duration) * 100));
            const expiring = eff.remaining <= 1.5;
            return (
              <div
                key={eff.id}
                className={`rounded-xl border-2 px-3 py-1.5 shadow-xl ${
                  isLight ? 'bg-white/96 text-slate-900' : 'bg-[#070a1c]/96 text-white'
                }`}
                style={{ borderColor: expiring ? '#fb7185' : eff.color }}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-black">
                  <span style={{ color: eff.color }} className="whitespace-nowrap">
                    {eff.label}
                  </span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-black tabular-nums ${
                      expiring
                        ? 'animate-pulse bg-rose-500 text-white'
                        : isLight
                          ? 'bg-slate-200 text-slate-900'
                          : 'bg-white/10 text-white'
                    }`}
                  >
                    {expiring ? `${t.expiringState} ${eff.remaining.toFixed(1)}s` : `${eff.remaining.toFixed(1)}s`}
                  </span>
                </div>
                <div className={`mt-1 h-1.5 w-full overflow-hidden rounded-full ${isLight ? 'bg-slate-200' : 'bg-white/15'}`}>
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: expiring ? '#fb7185' : eff.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  progress,
  settings,
  isTutorial,
  onToggleMute,
  onTogglePause,
  onOpenHelp,
  onTriggerPower,
  onTouchSteer,
  onResumeTutorial,
}) => {
  const t = getTranslations(settings.language);
  const isLight = settings.theme === 'light';
  const level = getLevelById(progress.selectedLevel);
  const skin = getSkinById(progress.selectedSkin);
  const activePu = hud.activePowerUp ? POWERUP_META[hud.activePowerUp] : null;
  const is2P = hud.mode === 'infinite2p' && !!hud.local2p;

  const panelCls = isLight
    ? 'border-slate-300 bg-white/92 text-slate-900 shadow-lg'
    : 'border-white/15 bg-[#080b1c]/88 text-white shadow-xl';

  const iconBtnCls = isLight
    ? 'border-slate-300 bg-white/92 text-slate-700 hover:border-amber-500 hover:text-amber-600'
    : 'border-white/15 bg-[#080b1c]/90 text-slate-200 hover:border-amber-400 hover:text-amber-300';

  const activeEffects1P: ActiveEffectCard[] = [];
  if (!is2P) {
    if (hud.shieldInvulnRemaining > 0) {
      activeEffects1P.push({
        id: 'shield-invuln',
        label: t.shieldReady,
        remaining: hud.shieldInvulnRemaining,
        duration: 2.0,
        color: '#10b981',
      });
    }
    if (activePu && hud.activePowerUpRemaining > 0) {
      activeEffects1P.push({
        id: `pu-${hud.activePowerUp}`,
        label: hud.activePowerUp === 'bridge' ? t.bridgeHudLabel : activePu.name.toUpperCase(),
        remaining: hud.activePowerUpRemaining,
        duration: Math.max(2.0, activePu.duration || 4.0),
        color: activePu.color,
      });
    }
    if (hud.magnetRemaining > 0 && hud.activePowerUp !== 'magnet') {
      activeEffects1P.push({
        id: 'pu-magnet',
        label: POWERUP_META.magnet.name.toUpperCase(),
        remaining: hud.magnetRemaining,
        duration: POWERUP_META.magnet.duration,
        color: POWERUP_META.magnet.color,
      });
    }
    if (hud.skinPowerActiveRemaining > 0) {
      activeEffects1P.push({
        id: `skin-${skin.id}`,
        label: skin.id === 'chronos' ? t.dodgeHudLabel : skin.powerName.toUpperCase(),
        remaining: hud.skinPowerActiveRemaining,
        duration: Math.max(0.7, skin.powerDuration),
        color: skin.primaryColor,
      });
    }
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 sm:p-5 select-none">
      {/* Dedicated Per-Skin Ability Cutscene + Impact Frames */}
      {is2P && hud.local2p ? (
        <>
          <SkinCutsceneOverlay
            key="p1-cutscene"
            cutscene={hud.local2p.p1.cutscene}
            impactMode={hud.local2p.p1.impactMode}
            scope="left"
            is2P
            t={t}
          />
          <SkinCutsceneOverlay
            key="p2-cutscene"
            cutscene={hud.local2p.p2.cutscene}
            impactMode={hud.local2p.p2.impactMode}
            scope="right"
            is2P
            t={t}
          />
        </>
      ) : (
        <SkinCutsceneOverlay cutscene={hud.cutscene} scope="full" is2P={false} t={t} />
      )}

      {/* Split-Screen Center Divider for Local 2P Infinite */}
      {is2P && (
        <div
          aria-hidden="true"
          className={`fixed inset-y-0 left-1/2 w-[2px] -translate-x-1/2 pointer-events-none ${
            isLight ? 'bg-slate-900/25' : 'bg-white/35'
          }`}
        />
      )}

      {/* Per-Player Power-up Impact Frame Flash & Banner in 2P */}
      {is2P &&
        hud.local2p &&
        [
          { p: hud.local2p.p1, posCls: 'fixed inset-y-0 left-0 w-1/2' },
          { p: hud.local2p.p2, posCls: 'fixed inset-y-0 right-0 w-1/2' },
        ].map(
          ({ p, posCls }, idx) =>
            p.impactTitle &&
            !p.cutscene && (
              <div key={idx} className={`${posCls} z-20 pointer-events-none overflow-hidden`}>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none border-[5px] opacity-85"
                  style={{ borderColor: p.impactColor || '#f472b6' }}
                />
                <div className="absolute top-28 left-1/2 -translate-x-1/2 pointer-events-none">
                  <div
                    className={`rr-impact-banner rounded-2xl border-2 px-5 py-2 text-center shadow-2xl ${
                      isLight ? 'bg-white/96' : 'bg-[#070918]/95'
                    }`}
                    style={{ borderColor: p.impactColor || '#f472b6' }}
                  >
                    <div
                      className="text-sm sm:text-base font-black tracking-[0.16em] uppercase whitespace-nowrap"
                      style={{ color: p.impactColor || '#f472b6' }}
                    >
                      {p.impactTitle}
                    </div>
                  </div>
                </div>
              </div>
            )
        )}

      {/* Power-up Impact Frame Flash & Banner in 1P */}
      {!is2P && hud.impactTitle && !hud.cutscene && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none border-[6px] opacity-85"
            style={{ borderColor: hud.impactColor || '#f472b6' }}
          />
          <div className="fixed top-24 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
            <div
              className={`rr-impact-banner rounded-2xl border-2 px-6 py-2.5 text-center shadow-2xl ${
                isLight ? 'bg-white/96' : 'bg-[#070918]/95'
              }`}
              style={{ borderColor: hud.impactColor || '#f472b6' }}
            >
              <div
                className="text-base sm:text-xl font-black tracking-[0.18em] uppercase"
                style={{ color: hud.impactColor || '#f472b6' }}
              >
                {hud.impactTitle}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Top Perimeter */}
      {is2P && hud.local2p ? (
        <div className="flex items-start justify-between gap-3">
          <Player2PHudColumn
            playerNum={1}
            data={hud.local2p.p1}
            skinId={hud.local2p.p1Skin}
            keyHint={`${formatHudKey(settings.keyBindings.left)}/${formatHudKey(settings.keyBindings.right)} · ${formatHudKey(settings.keyBindings.power)}`}
            align="left"
            isLight={isLight}
            t={t}
          />

          <div className="flex flex-col items-center gap-1.5">
            <div
              className={`rounded-xl border px-3 py-1 text-[10px] font-black tracking-widest ${
                isLight ? 'border-slate-300 bg-white/92 text-amber-600' : 'border-white/20 bg-[#080b1c]/92 text-amber-300'
              }`}
            >
              {t.local2p.toUpperCase()}
            </div>
            <div className="flex items-center gap-1.5">
              {settings.showFps && (
                <span className={`rounded-lg border px-2 py-1.5 text-[10px] font-mono font-bold tabular-nums ${panelCls} text-emerald-500`}>
                  {hud.fps} FPS
                </span>
              )}
              <button
                type="button"
                tabIndex={-1}
                aria-label={settings.isMuted ? t.audioOn : t.audioOff}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className={`pointer-events-auto rounded-xl border p-2 ${iconBtnCls}`}
              >
                {settings.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label={t.pauseGame}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTogglePause();
                }}
                className={`pointer-events-auto rounded-xl border p-2 ${iconBtnCls}`}
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          <Player2PHudColumn
            playerNum={2}
            data={hud.local2p.p2}
            skinId={hud.local2p.p2Skin}
            keyHint={`${formatHudKey(settings.p2KeyBindings.left)}/${formatHudKey(settings.p2KeyBindings.right)} · ${formatHudKey(settings.p2KeyBindings.power)}`}
            align="right"
            isLight={isLight}
            t={t}
          />
        </div>
      ) : (
        <div className="flex items-start justify-between gap-3">
          {/* Top-Left: Level Progress & Speed */}
          <div className={`rounded-2xl border px-4 py-2.5 min-w-[210px] ${panelCls}`}>
            <div className="flex items-center justify-between gap-3 mb-1">
              <span
                className="text-[10px] font-black uppercase tracking-widest truncate"
                style={{ color: hud.mode === 'custom' ? '#22d3ee' : level.accentColor }}
              >
                {hud.mode === 'custom' && hud.customLevelName
                  ? `CUSTOM · ${hud.customLevelName}`
                  : `LVL ${level.id} · ${level.name}`}
              </span>
              {settings.showFps && (
                <span className={`text-[10px] font-mono font-bold tabular-nums ${isLight ? 'text-emerald-600' : 'text-emerald-300'}`}>
                  {hud.fps} FPS
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-black tabular-nums">{hud.percent}%</span>
              <span className={`text-xs font-bold tabular-nums ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                {hud.distance}m
              </span>
              <span className={`ml-auto text-xs font-extrabold tabular-nums ${isLight ? 'text-cyan-700' : 'text-cyan-300'}`}>
                {hud.speed} km/h
              </span>
            </div>

            <div className={`mt-1.5 h-1.5 w-full overflow-hidden rounded-full ${isLight ? 'bg-slate-200' : 'bg-white/10'}`}>
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${hud.percent}%`,
                  backgroundColor: hud.mode === 'custom' ? '#22d3ee' : level.accentColor,
                }}
              />
            </div>
          </div>

          {/* Top-Center: Active Effects Expiration Bars + Shield / Challenge / Tutorial */}
          <div className="flex flex-col items-center gap-2 min-w-[300px] sm:min-w-[340px]">
            {isTutorial && (
              <div className="rounded-xl border border-purple-400/50 bg-purple-950/90 px-3.5 py-1 text-[11px] font-black tracking-widest text-purple-200">
                {t.tutorialAutopilotActive}
              </div>
            )}

            {hud.mode === 'challenge' && hud.activeChallengeName && (
              <div className="flex items-center gap-1.5 rounded-xl border border-rose-400/50 bg-rose-950/90 px-3.5 py-1 text-[11px] font-black tracking-widest text-rose-200">
                <Flame className="w-3.5 h-3.5 text-rose-400" />
                {hud.activeChallengeName}
              </div>
            )}

            {hud.shieldCharges > 0 && (
              <div className="flex items-center gap-2 rounded-xl border-2 border-cyan-400/65 bg-[#071626]/95 px-4 py-1.5 text-xs font-black text-cyan-200 shadow-xl tabular-nums">
                <Shield className="w-4 h-4 text-cyan-300 fill-cyan-400/30" />
                <span>{t.shieldReady} ×{hud.shieldCharges}</span>
              </div>
            )}

            {activeEffects1P.map((eff) => {
              const pct = Math.max(0, Math.min(100, (eff.remaining / eff.duration) * 100));
              const expiring = eff.remaining <= 1.5;
              return (
                <div
                  key={eff.id}
                  data-testid={`active-effect-${eff.id}`}
                  className={`w-full max-w-[350px] rounded-2xl border-2 px-4 py-2 shadow-2xl ${
                    isLight ? 'bg-white/96 text-slate-900' : 'bg-[#070a1c]/96 text-white'
                  }`}
                  style={{ borderColor: expiring ? '#fb7185' : eff.color }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="flex items-center gap-1.5 text-xs font-black tracking-wide whitespace-nowrap"
                      style={{ color: eff.color }}
                    >
                      <Zap className="w-4 h-4 shrink-0" />
                      {eff.label}
                    </span>
                    <span
                      className={`shrink-0 rounded-md px-2.5 py-0.5 text-xs font-black tabular-nums ${
                        expiring
                          ? 'animate-pulse bg-rose-500 text-white'
                          : isLight
                            ? 'bg-slate-200 text-slate-900'
                            : 'bg-white/12 text-white'
                      }`}
                    >
                      {expiring ? `${t.expiringState} ${eff.remaining.toFixed(1)}s` : `${eff.remaining.toFixed(1)}s`}
                    </span>
                  </div>
                  <div className={`mt-1.5 h-2 w-full overflow-hidden rounded-full ${isLight ? 'bg-slate-200' : 'bg-white/15'}`}>
                    <div
                      className="h-full transition-all duration-75"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: expiring ? '#fb7185' : eff.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Top-Right: Shards (hidden in Tutorial) + Utility Icon Controls */}
          <div className="flex items-center gap-2">
            {!isTutorial && (
              <div className={`rounded-2xl border px-3.5 py-2 flex items-center gap-2 ${panelCls}`}>
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-black tabular-nums">+{hud.shardsRun}</span>
              </div>
            )}

            <button
              type="button"
              tabIndex={-1}
              aria-label={settings.isMuted ? t.audioOn : t.audioOff}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className={`pointer-events-auto rr-btn-micro rounded-xl border p-2.5 ${iconBtnCls}`}
            >
              {settings.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={t.help}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenHelp();
              }}
              className={`pointer-events-auto rr-btn-micro rounded-xl border p-2.5 ${iconBtnCls}`}
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={t.pauseGame}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              className={`pointer-events-auto rr-btn-micro rounded-xl border p-2.5 ${iconBtnCls}`}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Tutorial Bullet-Time Banner */}
      {hud.tutorialTitle && (
        <div
          className={`pointer-events-auto rr-modal-pop mx-auto max-w-lg rounded-2xl border-2 border-amber-400 px-6 py-4 text-center shadow-2xl ${
            isLight ? 'bg-white/96 text-slate-900' : 'bg-[#080b1e]/95 text-white'
          }`}
        >
          <div className="text-sm font-black tracking-widest text-amber-500 mb-1">
            {hud.tutorialTitle}
          </div>
          <p className={`text-xs font-semibold mb-3 ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
            {hud.tutorialDesc}
          </p>
          <button
            type="button"
            onClick={onResumeTutorial}
            className="rr-btn-micro rounded-lg bg-amber-400 px-3.5 py-1.5 text-[11px] font-black text-slate-950"
          >
            {t.continueSpaceBtn}
          </button>
        </div>
      )}

      {/* Bottom Perimeter */}
      {is2P && hud.local2p ? (
        <div className="grid grid-cols-2 gap-6 items-end">
          {[
            {
              label: `P1 ${t.powerLabel.toUpperCase()} [${formatHudKey(settings.keyBindings.power)}]`,
              p: hud.local2p.p1,
              skinId: hud.local2p.p1Skin,
              align: 'justify-start',
            },
            {
              label: `P2 ${t.powerLabel.toUpperCase()} [${formatHudKey(settings.p2KeyBindings.power)}]`,
              p: hud.local2p.p2,
              skinId: hud.local2p.p2Skin,
              align: 'justify-end',
            },
          ].map((item) => {
            const pSkin = getSkinById(item.skinId);
            const activePct =
              item.p.skinPowerActiveRemaining > 0
                ? Math.max(
                    0,
                    Math.min(
                      100,
                      (item.p.skinPowerActiveRemaining / Math.max(0.7, pSkin.powerDuration)) * 100
                    )
                  )
                : item.p.skinPowerReady
                  ? 100
                  : Math.round(item.p.skinPowerCooldownRatio * 100);
            return (
              <div key={item.label} className={`flex ${item.align}`}>
                <div className={`rounded-xl border px-3.5 py-2 min-w-[245px] ${panelCls}`}>
                  <div className="flex items-center justify-between gap-3 text-[11px] font-black mb-1">
                    <span className={isLight ? 'text-cyan-700' : 'text-cyan-300'}>{pSkin.powerName}</span>
                    <span
                      className={`tabular-nums ${
                        item.p.skinPowerActiveRemaining > 0
                          ? 'text-amber-500 text-xs'
                          : isLight
                            ? 'text-slate-600'
                            : 'text-slate-300'
                      }`}
                    >
                      {!item.p.alive
                        ? 'OUT'
                        : item.p.skinPowerActiveRemaining > 0
                          ? `${t.activeState} · ${item.p.skinPowerActiveRemaining.toFixed(1)}s`
                          : item.p.skinPowerReady
                            ? item.label
                            : `${Math.round(item.p.skinPowerCooldownRatio * 100)}%`}
                    </span>
                  </div>
                  <div className={`h-2 w-full overflow-hidden rounded-full ${isLight ? 'bg-slate-200' : 'bg-white/10'}`}>
                    <div
                      className="h-full transition-all duration-100"
                      style={{
                        width: `${activePct}%`,
                        backgroundColor:
                          item.p.skinPowerActiveRemaining > 0
                            ? '#facc15'
                            : item.p.skinPowerReady
                              ? pSkin.primaryColor
                              : '#64748b',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex items-end justify-between gap-4">
          <button
            type="button"
            tabIndex={-1}
            aria-label={t.steerLeft}
            onPointerDown={() => onTouchSteer(-1)}
            onPointerUp={() => onTouchSteer(0)}
            onPointerLeave={() => onTouchSteer(0)}
            className={`pointer-events-auto sm:hidden rounded-2xl border p-4 active:bg-amber-400 active:text-slate-950 ${panelCls}`}
          >
            <ChevronLeft className="w-7 h-7" />
          </button>

          {/* Skin Special Power Meter */}
          <div className="mx-auto pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-skin-power-btn"
              disabled={isTutorial || !hud.skinPowerReady}
              onClick={(e) => {
                e.currentTarget.blur();
                onTriggerPower();
              }}
              className={`rr-btn-micro rounded-2xl border px-4 py-2.5 shadow-xl min-w-[250px] text-left ${
                isTutorial
                  ? `${panelCls} opacity-55 cursor-not-allowed`
                  : hud.skinPowerActiveRemaining > 0
                    ? isLight
                      ? 'border-amber-500 bg-amber-50 text-slate-900'
                      : 'border-amber-400 bg-[#1a1204]/95 text-white'
                    : hud.skinPowerReady
                      ? isLight
                        ? 'border-cyan-500 bg-white/95 text-slate-900 hover:bg-cyan-50'
                        : 'border-cyan-400 bg-[#081529]/92 text-white hover:bg-cyan-950/90'
                      : `${panelCls} opacity-90`
              }`}
            >
              <div className="flex items-center justify-between gap-3 text-xs font-black mb-1">
                <span
                  className={`flex items-center gap-1.5 ${
                    isTutorial
                      ? isLight
                        ? 'text-slate-500'
                        : 'text-slate-400'
                      : hud.skinPowerActiveRemaining > 0
                        ? 'text-amber-500'
                        : isLight
                          ? 'text-cyan-700'
                          : 'text-cyan-300'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  {skin.powerName}
                </span>
                <span
                  className={`rounded px-2 py-0.5 text-[11px] tabular-nums ${
                    !isTutorial && hud.skinPowerActiveRemaining > 0
                      ? 'bg-amber-400 text-slate-950 font-black'
                      : isLight
                        ? 'bg-slate-200 text-slate-800'
                        : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {isTutorial
                    ? t.tutorialPowersDisabledHint
                    : hud.skinPowerActiveRemaining > 0
                      ? `${t.activeState} · ${hud.skinPowerActiveRemaining.toFixed(1)}s`
                      : hud.skinPowerReady
                        ? `${t.powerReady} [${formatHudKey(settings.keyBindings.power)}]`
                        : `${Math.round(hud.skinPowerCooldownRatio * 100)}%`}
                </span>
              </div>
              <div className={`h-2 w-full overflow-hidden rounded-full ${isLight ? 'bg-slate-200' : 'bg-white/10'}`}>
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${
                      isTutorial
                        ? 0
                        : hud.skinPowerActiveRemaining > 0
                          ? Math.max(
                              0,
                              Math.min(
                                100,
                                (hud.skinPowerActiveRemaining / Math.max(0.7, skin.powerDuration)) * 100
                              )
                            )
                          : hud.skinPowerReady
                            ? 100
                            : Math.round(hud.skinPowerCooldownRatio * 100)
                    }%`,
                    backgroundColor:
                      !isTutorial && hud.skinPowerActiveRemaining > 0
                        ? '#facc15'
                        : !isTutorial && hud.skinPowerReady
                          ? skin.primaryColor
                          : '#64748b',
                  }}
                />
              </div>
            </button>
          </div>

          <button
            type="button"
            tabIndex={-1}
            aria-label={t.steerRight}
            onPointerDown={() => onTouchSteer(1)}
            onPointerUp={() => onTouchSteer(0)}
            onPointerLeave={() => onTouchSteer(0)}
            className={`pointer-events-auto sm:hidden rounded-2xl border p-4 active:bg-amber-400 active:text-slate-950 ${panelCls}`}
          >
            <ChevronRight className="w-7 h-7" />
          </button>
        </div>
      )}
    </div>
  );
};
