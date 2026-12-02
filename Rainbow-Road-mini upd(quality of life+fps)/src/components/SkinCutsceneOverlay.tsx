import React from 'react';
import { getSkinById } from '../game/catalog';
import { UiDictionary } from '../game/i18n';
import { ImpactMode, SkinCutsceneSnapshot } from '../game/types';
import { SKIN_CUTSCENE_PROFILES } from './cutscenes/cutsceneChoreography';
import { SkinCutsceneArt } from './cutscenes/SkinCutsceneArt';
import { SkinCutsceneVfx } from './cutscenes/SkinCutsceneVfx';

interface SkinCutsceneOverlayProps {
  cutscene: SkinCutsceneSnapshot | null;
  is2P: boolean;
  scope?: 'full' | 'left' | 'right';
  impactMode?: ImpactMode;
  t: UiDictionary;
}

export const SkinCutsceneOverlay: React.FC<SkinCutsceneOverlayProps> = ({
  cutscene,
  is2P,
  scope = 'full',
  impactMode = null,
  t,
}) => {
  if (!cutscene) return null;

  const skin = getSkinById(cutscene.skinId);
  const profile = SKIN_CUTSCENE_PROFILES[skin.id];
  const callout = t.skinCutsceneCallout[skin.id] || skin.powerName;
  const isImpact = cutscene.phase === 'impact';
  const isClimax = cutscene.phase === 'climax';
  const isScopedHalf = scope !== 'full';

  const containerCls =
    scope === 'left'
      ? 'fixed inset-y-0 left-0 w-1/2 z-20 pointer-events-none overflow-hidden select-none flex items-center justify-center px-3'
      : scope === 'right'
        ? 'fixed inset-y-0 right-0 w-1/2 z-20 pointer-events-none overflow-hidden select-none flex items-center justify-center px-3'
        : 'fixed inset-0 z-20 pointer-events-none overflow-hidden select-none flex items-center justify-center';

  const testId =
    scope === 'left'
      ? 'skin-cutscene-overlay-p1'
      : scope === 'right'
        ? 'skin-cutscene-overlay-p2'
        : 'skin-cutscene-overlay';

  return (
    <div
      key={cutscene.seq}
      data-testid={testId}
      data-player-num={cutscene.playerNum}
      data-skin-id={skin.id}
      data-cutscene-phase={cutscene.phase}
      aria-live="assertive"
      className={containerCls}
    >
      {/* Cinema Letterbox Bars (1P single-player only so 2P split viewports stay clear) */}
      {!is2P && !isScopedHalf && (
        <>
          <div
            aria-hidden="true"
            className="rr-cutscene-letterbox-top absolute top-0 inset-x-0 h-10 sm:h-12 bg-black/95 border-b"
            style={{ borderColor: `${skin.primaryColor}88` }}
          />
          <div
            aria-hidden="true"
            className="rr-cutscene-letterbox-bottom absolute bottom-0 inset-x-0 h-10 sm:h-12 bg-black/95 border-t"
            style={{ borderColor: `${skin.secondaryColor}88` }}
          />
        </>
      )}

      {/* Per-Player Scoped Impact Frame Flash in 2P (never bleeds into the other screen) */}
      {isScopedHalf && impactMode === 'invert' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-white/85 mix-blend-difference pointer-events-none"
        />
      )}
      {isScopedHalf && impactMode === 'flash' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-white/75 pointer-events-none"
        />
      )}
      {isScopedHalf && impactMode === 'chroma' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{ boxShadow: `inset 0 0 42px ${skin.primaryColor}99` }}
        />
      )}
      {isScopedHalf && impactMode === 'nova' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-fuchsia-400/20 pointer-events-none"
          style={{ boxShadow: 'inset 0 0 54px rgba(244, 114, 182, 0.78)' }}
        />
      )}

      {/* Multi-Phase Impact Flash & Chromatic Climax Backdrop */}
      {isImpact && (
        <div
          aria-hidden="true"
          className="rr-impact-flash absolute inset-0"
          style={{ background: profile.impactBg }}
        />
      )}
      {isClimax && (
        <div
          aria-hidden="true"
          className="rr-impact-flash absolute inset-0"
          style={{ background: profile.climaxBg }}
        />
      )}

      {/* Bespoke Per-Skin VFX Layer */}
      <SkinCutsceneVfx
        skinId={skin.id}
        primary={skin.primaryColor}
        secondary={skin.secondaryColor}
        phase={cutscene.phase}
        is2P={is2P}
      />

      {/* Tri-Color Kinetic Slash Beams */}
      <div
        aria-hidden="true"
        className="rr-cutscene-slash absolute top-[19%] inset-x-0 h-2.5 sm:h-3 shadow-lg"
        style={{
          background: `linear-gradient(90deg, transparent, ${profile.slashColors[0]}, #ffffff, ${profile.slashColors[1]}, transparent)`,
        }}
      />
      <div
        aria-hidden="true"
        className="rr-cutscene-slash absolute bottom-[19%] inset-x-0 h-2.5 sm:h-3 shadow-lg"
        style={{
          background: `linear-gradient(90deg, transparent, ${profile.slashColors[2]}, #ffffff, ${profile.slashColors[0]}, transparent)`,
        }}
      />

      {/* Angled Anime Character Cut-In Banner */}
      <div
        className={`rr-cutscene-card relative z-10 flex items-center rounded-3xl border-2 shadow-2xl ${
          isScopedHalf
            ? 'gap-3 px-4 py-3 max-w-full scale-[0.84] sm:scale-90'
            : `gap-4 sm:gap-5 px-5 sm:px-7 py-3.5 sm:py-4 max-w-[92vw] ${is2P ? '-translate-y-24 scale-90' : ''}`
        }`}
        style={{
          backgroundColor: isImpact ? '#ffffff' : isClimax ? 'rgba(9, 12, 32, 0.96)' : 'rgba(5, 8, 22, 0.92)',
          borderColor: isImpact ? '#060814' : skin.primaryColor,
          boxShadow: `0 0 64px ${profile.auraGlow}99`,
          rotate: `${profile.bannerAngle}deg`,
        }}
      >
        <SkinCutsceneArt
          skinId={skin.id}
          primary={skin.primaryColor}
          secondary={skin.secondaryColor}
          phase={cutscene.phase}
        />

        <div className="text-left min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span
              className="rounded-md px-2 py-0.5 text-[10px] font-black tracking-[0.2em] uppercase"
              style={{
                backgroundColor: isImpact ? '#060814' : skin.primaryColor,
                color: isImpact ? '#ffffff' : '#090b1d',
              }}
            >
              {is2P ? `P${cutscene.playerNum} · ${t.cutsceneLabel}` : profile.codeName}
            </span>
            <span
              className={`text-[11px] font-black tracking-wider uppercase ${
                isImpact ? 'text-slate-700' : 'text-slate-300'
              }`}
            >
              {skin.name}
            </span>
          </div>

          <div
            className={`${isScopedHalf ? 'text-lg sm:text-2xl' : 'text-xl sm:text-3xl'} font-black tracking-wide uppercase leading-none`}
            style={{ color: isImpact ? '#04040e' : '#ffffff' }}
          >
            {callout}
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span
              className="text-xs font-extrabold tracking-widest uppercase"
              style={{ color: isImpact ? '#334155' : skin.secondaryColor }}
            >
              {skin.powerName}
            </span>
            <span
              className="rounded border px-1.5 py-0.5 text-[9px] font-black tracking-widest uppercase"
              style={{
                borderColor: isImpact ? '#334155' : `${skin.primaryColor}88`,
                color: isImpact ? '#0f172a' : skin.primaryColor,
              }}
            >
              {profile.accentWord}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
