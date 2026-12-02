import React from 'react';
import {
  ArrowLeft,
  Monitor,
  Moon,
  Music,
  Play,
  Sliders,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MUSIC_TRACKS } from '../game/catalog';
import { getTranslations } from '../game/i18n';
import { CustomTrackMeta, GameSettings, MusicStyleId, VSyncMode } from '../game/types';

interface SimpleSettingsModalProps {
  settings: GameSettings;
  customTracks: CustomTrackMeta[];
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onBackToPause: () => void;
  onResume: () => void;
  onHoverSfx: () => void;
}

export const SimpleSettingsModal: React.FC<SimpleSettingsModalProps> = ({
  settings,
  customTracks,
  onUpdateSettings,
  onBackToPause,
  onResume,
  onHoverSfx,
}) => {
  const t = getTranslations(settings.language);
  const isLight = settings.theme === 'light';

  const dialogCls = isLight
    ? 'border-slate-300 bg-white text-slate-900'
    : 'border-white/15 bg-[#0a0d22] text-white';

  const cardCls = isLight
    ? 'border-slate-200 bg-slate-50 text-slate-900'
    : 'border-white/10 bg-white/[0.04] text-white';

  const mutedCls = isLight ? 'text-slate-600' : 'text-slate-300';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        data-testid="simple-settings-modal"
        aria-label={t.simpleSettingsTitle}
        className={`rr-modal-pop w-full max-w-lg rounded-3xl border p-6 shadow-2xl max-h-[90vh] flex flex-col ${dialogCls}`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-cyan-500" />
            <div>
              <h2 className="text-xl font-black tracking-wide text-cyan-500">
                {t.simpleSettingsTitle}
              </h2>
              <p className={`text-xs ${mutedCls}`}>{t.simpleSettingsSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label={t.close}
            onClick={onBackToPause}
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

        <div className="space-y-4 overflow-y-auto pr-1">
          {/* Audio Quick Controls */}
          <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-cyan-500">
                <Volume2 className="w-4 h-4" />
                {t.tabAudio}
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ isMuted: !settings.isMuted })}
                onMouseEnter={onHoverSfx}
                className={`rr-btn-micro flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black ${
                  settings.isMuted
                    ? 'bg-rose-500 text-white'
                    : 'bg-emerald-500 text-slate-950'
                }`}
              >
                {settings.isMuted ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                {settings.isMuted ? t.audioOff : t.audioOn}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="text-xs font-bold block">
                <span className="flex justify-between mb-1">
                  <span>{t.masterVol}</span>
                  <span className="tabular-nums text-cyan-500">
                    {Math.round(settings.masterVolume * 100)}%
                  </span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) =>
                    onUpdateSettings({ masterVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-cyan-400"
                />
              </label>

              <label className="text-xs font-bold block">
                <span className="flex justify-between mb-1">
                  <span>{t.musicVol}</span>
                  <span className="tabular-nums text-purple-500">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  onChange={(e) =>
                    onUpdateSettings({ musicVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-purple-400"
                />
              </label>

              <label className="text-xs font-bold block">
                <span className="flex justify-between mb-1">
                  <span>{t.sfxVol}</span>
                  <span className="tabular-nums text-amber-500">
                    {Math.round(settings.sfxVolume * 100)}%
                  </span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  onChange={(e) =>
                    onUpdateSettings({ sfxVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </label>
            </div>

            <div className="pt-1">
              <div className={`flex items-center gap-1.5 text-[11px] font-bold mb-1.5 ${mutedCls}`}>
                <Music className="w-3.5 h-3.5 text-purple-500" />
                <span>{t.proceduralSoundtrack}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MUSIC_TRACKS.map((tr) => {
                  const active =
                    !settings.activeCustomTrackId && settings.musicStyle === tr.id;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          musicStyle: tr.id as MusicStyleId,
                          activeCustomTrackId: null,
                        })
                      }
                      onMouseEnter={onHoverSfx}
                      className={`rr-btn-micro rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        active
                          ? 'bg-purple-500 text-white'
                          : isLight
                            ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                            : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {tr.name}
                    </button>
                  );
                })}
                {customTracks.map((ct) => {
                  const active = settings.activeCustomTrackId === ct.id;
                  return (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => onUpdateSettings({ activeCustomTrackId: ct.id })}
                      onMouseEnter={onHoverSfx}
                      className={`rr-btn-micro rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        active
                          ? 'bg-emerald-500 text-slate-950'
                          : isLight
                            ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                            : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      ♫ {ct.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Display & Gameplay */}
          <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-500">
              <Monitor className="w-4 h-4" />
              {t.tabGraphics}
            </div>

            <label className="text-xs font-bold block">
              <span className="flex justify-between mb-1">
                <span>{t.cameraFov}</span>
                <span className="tabular-nums text-amber-500">{settings.fov}°</span>
              </span>
              <input
                type="range"
                min={60}
                max={105}
                step={1}
                value={settings.fov}
                onChange={(e) => onUpdateSettings({ fov: parseInt(e.target.value, 10) })}
                className="w-full accent-amber-400"
              />
            </label>

            <label className="text-xs font-bold block">
              <span className="flex justify-between mb-1">
                <span>{t.brightnessLabel}</span>
                <span className="tabular-nums text-amber-500">{settings.brightness ?? 100}%</span>
              </span>
              <input
                data-testid="simple-slider-brightness"
                type="range"
                min={70}
                max={130}
                step={5}
                value={settings.brightness ?? 100}
                onChange={(e) => onUpdateSettings({ brightness: parseInt(e.target.value, 10) })}
                className="w-full accent-amber-400"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-500/25 px-3 py-2 text-xs">
              <span className="font-bold">{t.vsyncLabel}</span>
              <div className="inline-flex gap-1">
                {(
                  [
                    { id: 'on', label: t.vsyncOn },
                    { id: 'off', label: t.vsyncOff },
                    { id: 'adaptive', label: t.vsyncAdaptive },
                  ] as { id: VSyncMode; label: string }[]
                ).map((mode) => {
                  const active = (settings.vsyncMode || 'adaptive') === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      data-testid={`simple-vsync-${mode.id}-btn`}
                      onClick={() => onUpdateSettings({ vsyncMode: mode.id })}
                      onMouseEnter={onHoverSfx}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                        active
                          ? 'bg-cyan-400 text-slate-950'
                          : isLight
                            ? 'bg-white border border-slate-300 text-slate-700'
                            : 'bg-white/5 border border-white/15 text-slate-300'
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ cameraShake: !settings.cameraShake })}
                onMouseEnter={onHoverSfx}
                className={`rr-btn-micro rounded-xl border px-3 py-2 text-xs font-bold ${
                  settings.cameraShake
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-500'
                    : isLight
                      ? 'border-slate-300 bg-white text-slate-600'
                      : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {t.cameraShake}: {settings.cameraShake ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ showFps: !settings.showFps })}
                onMouseEnter={onHoverSfx}
                className={`rr-btn-micro rounded-xl border px-3 py-2 text-xs font-bold ${
                  settings.showFps
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-500'
                    : isLight
                      ? 'border-slate-300 bg-white text-slate-600'
                      : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {t.showFps}: {settings.showFps ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
                }
                onMouseEnter={onHoverSfx}
                className={`rr-btn-micro flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
                  isLight
                    ? 'border-amber-400 bg-amber-100 text-amber-800'
                    : 'border-indigo-400/50 bg-indigo-950/60 text-indigo-200'
                }`}
              >
                {isLight ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                {isLight ? t.lightTone : t.darkTone}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onBackToPause}
            onMouseEnter={onHoverSfx}
            className={`rr-btn-micro flex-1 flex items-center justify-center gap-2 rounded-2xl border py-3 text-xs font-extrabold ${
              isLight
                ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
                : 'border-white/15 bg-white/5 text-white hover:bg-white/10'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            {t.backToPauseBtn}
          </button>

          <button
            type="button"
            onClick={onResume}
            onMouseEnter={onHoverSfx}
            className="rr-btn-micro flex-1 flex items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3 text-xs font-black text-slate-950 hover:bg-amber-300"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            {t.resume}
          </button>
        </div>
      </div>
    </div>
  );
};
