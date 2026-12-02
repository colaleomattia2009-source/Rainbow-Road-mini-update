import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  Copyright,
  Disc3,
  Download,
  ExternalLink,
  FolderPlus,
  Globe,
  Keyboard,
  KeyRound,
  Monitor,
  Moon,
  Music,
  Play,
  Square,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BACKUP_FREQUENCY_OPTIONS,
  DEFAULT_SETTINGS,
  GRAPHICS_PRESETS,
  MUSIC_TRACKS,
} from '../game/catalog';
import { getTranslations, SUPPORTED_LANGUAGES } from '../game/i18n';
import {
  BackupFrequency,
  CustomMusicCategory,
  CustomTrackMeta,
  DensityLevel,
  EditorKeyBindings,
  GameSettings,
  GraphicsQuality,
  KeyBindings,
  LanguageCode,
  MusicStyleId,
  OptionsTab,
  P2KeyBindings,
  PlayerProgress,
  ShaderQuality,
  VSyncMode,
} from '../game/types';
import {
  CUSTOM_AUDIO_ACCEPT,
  CUSTOM_MUSIC_CATEGORIES,
  MAX_CUSTOM_TRACKS,
} from '../services/customMusicStorage';
import { getFirebaseDeployInfo, setSameOriginAuthEnabled } from '../services/firebase';

interface OptionsModalProps {
  settings: GameSettings;
  progress: PlayerProgress;
  user: User | null;
  cloudBusy: boolean;
  cloudStatusMsg: string | null;
  customTracks: CustomTrackMeta[];
  customMusicError: string | null;
  initialTab?: OptionsTab;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onPreviewMusic: (style: MusicStyleId) => void;
  onUploadCustomTrack: (file: File, category: CustomMusicCategory) => void;
  onUpdateCustomTrackCategory: (trackId: string, category: CustomMusicCategory) => void;
  onDeleteCustomTrack: (trackId: string) => void;
  onPreviewCustomTrack: (trackId: string) => void;
  onStopCustomPreview: () => void;
  onSignIn: () => void;
  onSignInRedirect: () => void;
  onSignOut: () => void;
  onManualCloudSave: () => void;
  onManualCloudLoad: () => void;
  onDeleteCloudSave: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onGenerateSyncCode: () => string;
  onRestoreSyncCode: (code: string) => { ok: boolean; message: string };
  onClose: () => void;
  onHoverSfx: () => void;
}

type RebindTarget =
  | { player: 1; key: keyof KeyBindings }
  | { player: 2; key: keyof P2KeyBindings }
  | { player: 'editor'; key: keyof EditorKeyBindings };

export const OptionsModal: React.FC<OptionsModalProps> = ({
  settings,
  progress,
  user,
  cloudBusy,
  cloudStatusMsg,
  customTracks,
  customMusicError,
  initialTab = 'audio',
  onUpdateSettings,
  onPreviewMusic,
  onUploadCustomTrack,
  onUpdateCustomTrackCategory,
  onDeleteCustomTrack,
  onPreviewCustomTrack,
  onStopCustomPreview,
  onSignIn,
  onSignInRedirect,
  onSignOut,
  onManualCloudSave,
  onManualCloudLoad,
  onDeleteCloudSave,
  onExportBackup,
  onImportBackup,
  onGenerateSyncCode,
  onRestoreSyncCode,
  onClose,
  onHoverSfx,
}) => {
  const [tab, setTab] = useState<OptionsTab>(initialTab);
  const [rebinding, setRebinding] = useState<RebindTarget | null>(null);
  const [uploadCategory, setUploadCategory] = useState<CustomMusicCategory>('boss');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CustomMusicCategory>('all');
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [generatedSyncCode, setGeneratedSyncCode] = useState<string>('');
  const [syncCodeInput, setSyncCodeInput] = useState<string>('');
  const [syncCodeFeedback, setSyncCodeFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedSync, setCopiedSync] = useState(false);
  const [copiedHost, setCopiedHost] = useState(false);
  const deployInfo = getFirebaseDeployInfo();
  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const t = getTranslations(settings.language);
  const isLight = settings.theme === 'light';

  useEffect(() => {
    if (!rebinding) return;
    const handler = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (rebinding.player === 1) {
        onUpdateSettings({
          keyBindings: {
            ...settings.keyBindings,
            [rebinding.key]: e.code,
          },
        });
      } else if (rebinding.player === 2) {
        onUpdateSettings({
          p2KeyBindings: {
            ...settings.p2KeyBindings,
            [rebinding.key]: e.code,
          },
        });
      } else {
        onUpdateSettings({
          editorKeyBindings: {
            ...(settings.editorKeyBindings || DEFAULT_SETTINGS.editorKeyBindings),
            [rebinding.key]: e.code,
          },
        });
      }
      setRebinding(null);
    };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [
    rebinding,
    settings.keyBindings,
    settings.p2KeyBindings,
    settings.editorKeyBindings,
    onUpdateSettings,
  ]);

  const applyQualityPreset = (preset: GraphicsQuality) => {
    onUpdateSettings({
      graphicsQuality: preset,
      ...GRAPHICS_PRESETS[preset],
    });
  };

  const formatCode = (code: string) =>
    code
      .replace('Key', '')
      .replace('ArrowLeft', '←')
      .replace('ArrowRight', '→')
      .replace('ArrowUp', '↑')
      .replace('ArrowDown', '↓')
      .replace('Space', 'SPACE')
      .replace('Enter', 'ENTER');

  const lastBackupStr =
    progress.lastBackupTimestamp > 0
      ? new Date(progress.lastBackupTimestamp).toLocaleString(settings.language)
      : t.neverBackedUp;

  const dialogCls = isLight
    ? 'border-slate-300 bg-white text-slate-900'
    : 'border-white/15 bg-[#0a0d22] text-white';

  const cardCls = isLight
    ? 'border-slate-200 bg-slate-50 text-slate-900'
    : 'border-white/10 bg-white/[0.04] text-white';

  const subCardCls = isLight
    ? 'border-slate-200 bg-white text-slate-900'
    : 'border-white/10 bg-black/30 text-white';

  const selectCls = isLight
    ? 'border-slate-300 bg-white text-slate-900'
    : 'border-white/15 bg-[#070918] text-white';

  const mutedTextCls = isLight ? 'text-slate-600' : 'text-slate-400';

  const activeCustomTrack = customTracks.find((tr) => tr.id === settings.activeCustomTrackId) ?? null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.settingsTitle}
        className={`rr-modal-pop w-full max-w-3xl rounded-3xl border p-6 shadow-2xl max-h-[90vh] flex flex-col ${dialogCls}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-black tracking-wide text-amber-500">
              {t.settingsTitle}
            </h2>
            <p className={`text-xs ${mutedTextCls}`}>{t.settingsSubtitle}</p>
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

        {/* Always-Visible World Language & Dark/Light Tone Strip */}
        <div className={`rounded-2xl border p-3 mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3 ${cardCls}`}>
          <div>
            <label
              htmlFor="select-world-language"
              className={`flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider mb-1 ${
                isLight ? 'text-indigo-700' : 'text-indigo-300'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              {t.languageLabel}
            </label>
            <select
              id="select-world-language"
              data-testid="language-select"
              value={settings.language}
              onChange={(e) => onUpdateSettings({ language: e.target.value as LanguageCode })}
              className={`w-full rounded-xl border px-3 py-2 text-xs font-bold ${selectCls}`}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} — {lang.englishName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div
              className={`flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider mb-1 ${
                isLight ? 'text-amber-700' : 'text-amber-300'
              }`}
            >
              {isLight ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {t.themeLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="theme-dark-btn"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-black transition ${
                  settings.theme === 'dark'
                    ? 'border-amber-400 bg-slate-900 text-amber-300'
                    : isLight
                      ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      : 'border-white/10 bg-black/30 text-slate-300'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>{t.themeDarkBtn}</span>
              </button>
              <button
                type="button"
                data-testid="theme-light-btn"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-black transition ${
                  settings.theme === 'light'
                    ? 'border-amber-500 bg-amber-100 text-slate-950'
                    : isLight
                      ? 'border-slate-300 bg-white text-slate-700'
                      : 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>{t.themeLightBtn}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div role="tablist" className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
          {(
            [
              { id: 'audio', label: t.tabAudio, icon: Music },
              { id: 'custom_music', label: `${t.tabCustomMusic} (${customTracks.length}/5)`, icon: Disc3 },
              { id: 'graphics', label: t.tabGraphics, icon: Monitor },
              { id: 'controls', label: t.tabControls, icon: Keyboard },
              { id: 'cloud', label: t.tabCloud, icon: Cloud },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                data-testid={`options-tab-${item.id}`}
                aria-selected={active}
                onClick={() => setTab(item.id)}
                onMouseEnter={onHoverSfx}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-extrabold transition border ${
                  active
                    ? 'border-amber-400 bg-amber-400 text-slate-950'
                    : isLight
                      ? 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="overflow-y-auto pr-1 space-y-4 flex-1">
          {tab === 'audio' && (
            <>
              {/* Active Custom Track Indicator or Shortcut to Custom Music Studio */}
              <div
                className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                  activeCustomTrack
                    ? isLight
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                      : 'border-emerald-400/45 bg-emerald-950/25 text-emerald-100'
                    : isLight
                      ? 'border-purple-300 bg-purple-50 text-purple-950'
                      : 'border-purple-400/35 bg-purple-950/20 text-purple-100'
                }`}
              >
                <div>
                  <div className="text-xs font-black">
                    {activeCustomTrack
                      ? `${t.usingCustomTrackBadge}: ${activeCustomTrack.name}`
                      : t.customMusicBannerTitle}
                  </div>
                  <div className={`text-[11px] ${mutedTextCls}`}>
                    {t.customMusicBannerDesc}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {activeCustomTrack && (
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ activeCustomTrackId: null })}
                      className="rounded-xl border border-amber-400/60 bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-amber-300"
                    >
                      {t.switchToProcedural}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setTab('custom_music')}
                    className="rounded-xl bg-purple-600 px-3 py-1.5 text-xs font-black text-white hover:bg-purple-500"
                  >
                    {t.openCustomMusicBtn}
                  </button>
                </div>
              </div>

              <div className={`rounded-2xl border p-4 ${cardCls}`}>
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-sm font-extrabold ${isLight ? 'text-purple-700' : 'text-purple-300'}`}>
                    {t.proceduralSoundtrack}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ activeCustomTrackId: null });
                      onPreviewMusic(settings.musicStyle);
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-purple-500 transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    {t.previewBtn}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MUSIC_TRACKS.map((track) => {
                    const selected = !settings.activeCustomTrackId && settings.musicStyle === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ musicStyle: track.id, activeCustomTrackId: null });
                          onPreviewMusic(track.id);
                        }}
                        onMouseEnter={onHoverSfx}
                        className={`text-left rounded-xl border p-3 transition ${
                          selected
                            ? isLight
                              ? 'border-amber-500 bg-amber-50'
                              : 'border-amber-400 bg-amber-950/30'
                            : `${subCardCls} hover:border-amber-400/50`
                        }`}
                      >
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-xs font-black">{track.name}</span>
                          <span className="text-[10px] font-bold text-amber-500 tabular-nums">
                            {track.bpm} BPM
                          </span>
                        </div>
                        <p className={`text-[11px] ${mutedTextCls}`}>{track.mood}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ isMuted: !settings.isMuted })}
                    className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition ${
                      settings.isMuted
                        ? 'bg-rose-600 text-white'
                        : 'bg-emerald-600 text-white hover:bg-emerald-500'
                    }`}
                  >
                    {settings.isMuted ? (
                      <>
                        <VolumeX className="w-4 h-4" /> {t.audioOff}
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4" /> {t.audioOn}
                      </>
                    )}
                  </button>

                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.reverbEnabled}
                      onChange={(e) => onUpdateSettings({ reverbEnabled: e.target.checked })}
                      className="h-4 w-4 accent-amber-400"
                    />
                    {t.reverbLabel}
                  </label>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <label htmlFor="slider-master">{t.masterVol}</label>
                    <span className="tabular-nums text-amber-500">
                      {Math.round(settings.masterVolume * 100)}%
                    </span>
                  </div>
                  <input
                    id="slider-master"
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.masterVolume * 100)}
                    onChange={(e) => onUpdateSettings({ masterVolume: Number(e.target.value) / 100 })}
                    className="w-full accent-amber-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <label htmlFor="slider-music">{t.musicVol}</label>
                    <span className="tabular-nums text-amber-500">
                      {Math.round(settings.musicVolume * 100)}%
                    </span>
                  </div>
                  <input
                    id="slider-music"
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.musicVolume * 100)}
                    onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })}
                    className="w-full accent-amber-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <label htmlFor="slider-sfx">{t.sfxVol}</label>
                    <span className="tabular-nums text-amber-500">
                      {Math.round(settings.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    id="slider-sfx"
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.sfxVolume * 100)}
                    onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })}
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>
            </>
          )}

          {tab === 'custom_music' && (
            <div className="space-y-4">
              <div className={`rounded-2xl border p-4 ${cardCls}`}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                  <div>
                    <h3 className={`text-sm font-black ${isLight ? 'text-purple-700' : 'text-purple-300'}`}>
                      {t.customMusicTitle}
                    </h3>
                    <p className={`text-xs mt-0.5 ${mutedTextCls}`}>{t.customMusicDesc}</p>
                  </div>
                  <div className="rounded-xl border border-amber-400/50 bg-amber-400/15 px-3 py-1.5 text-xs font-black text-amber-500 tabular-nums">
                    {t.slotsUsed}: {customTracks.length} / {MAX_CUSTOM_TRACKS}
                  </div>
                </div>

                <div className="mt-3">
                  <div className={`text-[11px] font-extrabold uppercase mb-1.5 ${mutedTextCls}`}>
                    {t.customCategoryLabel}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CUSTOM_MUSIC_CATEGORIES.map((cat) => {
                      const activeCat = uploadCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          data-testid={`upload-category-${cat}`}
                          onClick={() => setUploadCategory(cat)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                            activeCat
                              ? 'border-purple-400 bg-purple-600 text-white'
                              : `${subCardCls} hover:border-purple-400/60`
                          }`}
                        >
                          {t.customCategories[cat]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <input
                    ref={musicInputRef}
                    type="file"
                    accept={CUSTOM_AUDIO_ACCEPT}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) onUploadCustomTrack(file, uploadCategory);
                    }}
                  />
                  <button
                    type="button"
                    data-testid="import-custom-track-btn"
                    disabled={customTracks.length >= MAX_CUSTOM_TRACKS}
                    onClick={() => musicInputRef.current?.click()}
                    onMouseEnter={onHoverSfx}
                    className="rr-btn-micro flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-black text-white hover:bg-purple-500 disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <FolderPlus className="w-4 h-4" />
                    <span>{t.importTrackBtn}</span>
                  </button>

                  {settings.activeCustomTrackId && (
                    <button
                      type="button"
                      onClick={() => {
                        onStopCustomPreview();
                        setPreviewingId(null);
                        onUpdateSettings({ activeCustomTrackId: null });
                      }}
                      className="rr-btn-micro rounded-xl border border-amber-400/50 bg-amber-400/15 px-3.5 py-2.5 text-xs font-black text-amber-500 hover:bg-amber-400/25"
                    >
                      {t.switchToProcedural}
                    </button>
                  )}

                  {previewingId && (
                    <button
                      type="button"
                      onClick={() => {
                        onStopCustomPreview();
                        setPreviewingId(null);
                      }}
                      className="rr-btn-micro flex items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-2.5 text-xs font-black text-rose-500 hover:bg-rose-500 hover:text-white"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      <span>{t.stopPreviewBtn}</span>
                    </button>
                  )}
                </div>

                {customMusicError && (
                  <div className="mt-3 rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-400">
                    {customMusicError}
                  </div>
                )}
              </div>

              <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
                {customTracks.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pb-1">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                        categoryFilter === 'all'
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-400'
                          : subCardCls
                      }`}
                    >
                      {t.customCategoryAll} ({customTracks.length})
                    </button>
                    {CUSTOM_MUSIC_CATEGORIES.map((cat) => {
                      const count = customTracks.filter((tr) => tr.category === cat).length;
                      if (count === 0) return null;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryFilter(cat)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                            categoryFilter === cat
                              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-400'
                              : subCardCls
                          }`}
                        >
                          {t.customCategories[cat]} ({count})
                        </button>
                      );
                    })}
                  </div>
                )}

                {customTracks.length === 0 ? (
                  <div className={`py-8 text-center text-xs font-semibold ${mutedTextCls}`}>
                    {t.noCustomTracks}
                  </div>
                ) : (
                  customTracks
                    .filter((tr) => categoryFilter === 'all' || tr.category === categoryFilter)
                    .map((tr, idx) => {
                      const isActive = settings.activeCustomTrackId === tr.id;
                      const isPreviewing = previewingId === tr.id;
                      const mb = (tr.sizeBytes / (1024 * 1024)).toFixed(1);
                      return (
                        <div
                          key={tr.id}
                          data-testid={`custom-track-row-${idx}`}
                          className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 ${
                            isActive
                              ? isLight
                                ? 'border-emerald-500 bg-emerald-50'
                                : 'border-emerald-400 bg-emerald-950/30'
                              : subCardCls
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-black truncate">{tr.name}</span>
                              <select
                                aria-label={`${t.customCategoryLabel} ${tr.name}`}
                                value={tr.category || 'other'}
                                onChange={(e) =>
                                  onUpdateCustomTrackCategory(
                                    tr.id,
                                    e.target.value as CustomMusicCategory
                                  )
                                }
                                className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                                  isLight
                                    ? 'border-slate-300 bg-white text-slate-800'
                                    : 'border-white/20 bg-slate-900 text-slate-200'
                                }`}
                              >
                                {CUSTOM_MUSIC_CATEGORIES.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {t.customCategories[cat]}
                                  </option>
                                ))}
                              </select>
                              {isActive && (
                                <span className="rounded bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-slate-950">
                                  {t.activeTrackLabel}
                                </span>
                              )}
                            </div>
                            <div className={`text-[11px] tabular-nums ${mutedTextCls}`}>
                              {mb} MB {tr.durationSec > 0 ? `· ${tr.durationSec}s` : ''}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {isPreviewing ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onStopCustomPreview();
                                  setPreviewingId(null);
                                }}
                                className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-black text-white hover:bg-rose-500 flex items-center gap-1"
                              >
                                <Square className="w-3 h-3 fill-white" />
                                {t.stopPreviewBtn}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setPreviewingId(tr.id);
                                  onPreviewCustomTrack(tr.id);
                                }}
                                className="rounded-lg bg-purple-600 px-2.5 py-1.5 text-[11px] font-black text-white hover:bg-purple-500 flex items-center gap-1"
                              >
                                <Play className="w-3 h-3 fill-white" />
                                {t.previewTrackBtn}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                onStopCustomPreview();
                                setPreviewingId(null);
                                onUpdateSettings({ activeCustomTrackId: tr.id });
                              }}
                              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-black ${
                                isActive
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                              }`}
                            >
                              {t.useTrackBtn}
                            </button>

                            <button
                              type="button"
                              aria-label={`${t.removeTrackBtn} ${tr.name}`}
                              onClick={() => {
                                if (previewingId === tr.id) {
                                  onStopCustomPreview();
                                  setPreviewingId(null);
                                }
                                onDeleteCustomTrack(tr.id);
                              }}
                              className="rounded-lg border border-rose-500/50 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-black text-rose-500 hover:bg-rose-500 hover:text-white flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              {t.removeTrackBtn}
                            </button>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          )}

          {tab === 'graphics' && (
            <div className="space-y-4">
              <div className={`rounded-2xl border p-4 ${cardCls}`}>
                <div className={`text-sm font-extrabold mb-2 ${isLight ? 'text-cyan-700' : 'text-cyan-300'}`}>
                  {t.graphicsPreset}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'low', label: t.presetLow },
                      { id: 'medium', label: t.presetMedium },
                      { id: 'high', label: t.presetHigh },
                      { id: 'ultra', label: t.presetUltra },
                    ] as const
                  ).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => applyQualityPreset(q.id)}
                      className={`rounded-xl py-2 text-xs font-extrabold border transition ${
                        settings.graphicsQuality === q.id
                          ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                          : subCardCls
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className={`rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs ${cardCls}`}>
                <div>
                  <label htmlFor="select-shader" className="block font-bold mb-1.5">
                    {t.shaderQuality}
                  </label>
                  <select
                    id="select-shader"
                    value={settings.shaderQuality}
                    onChange={(e) => onUpdateSettings({ shaderQuality: e.target.value as ShaderQuality })}
                    className={`w-full rounded-xl border px-3 py-2 font-bold ${selectCls}`}
                  >
                    <option value="minimal">{t.presetLow} (PBR)</option>
                    <option value="balanced">{t.presetMedium} (GLSL)</option>
                    <option value="maximum">{t.presetUltra} (Full GLSL)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="select-particles" className="block font-bold mb-1.5">
                    {t.particleDensity}
                  </label>
                  <select
                    id="select-particles"
                    value={settings.particleDensity}
                    onChange={(e) => onUpdateSettings({ particleDensity: e.target.value as DensityLevel })}
                    className={`w-full rounded-xl border px-3 py-2 font-bold ${selectCls}`}
                  >
                    <option value="low">{t.presetLow}</option>
                    <option value="medium">{t.presetMedium}</option>
                    <option value="high">{t.presetHigh}</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="select-pixel-ratio" className="block font-bold mb-1.5">
                    {t.renderScale}
                  </label>
                  <select
                    id="select-pixel-ratio"
                    value={settings.pixelRatioScale}
                    onChange={(e) => onUpdateSettings({ pixelRatioScale: Number(e.target.value) })}
                    className={`w-full rounded-xl border px-3 py-2 font-bold ${selectCls}`}
                  >
                    <option value={0.75}>0.75x (Max FPS)</option>
                    <option value={1}>1.0x (Standard)</option>
                    <option value={1.5}>1.5x (Crisp)</option>
                    <option value={2}>2.0x (Ultra)</option>
                  </select>
                </div>

                <div>
                  <div className="flex justify-between font-bold mb-1.5">
                    <label htmlFor="slider-stars">{t.starDensity}</label>
                    <span className="tabular-nums text-cyan-500">{settings.starDensity}</span>
                  </div>
                  <input
                    id="slider-stars"
                    type="range"
                    min={400}
                    max={4000}
                    step={200}
                    value={settings.starDensity}
                    onChange={(e) => onUpdateSettings({ starDensity: Number(e.target.value) })}
                    className="w-full accent-cyan-400"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex justify-between font-bold mb-1.5">
                    <label htmlFor="slider-fov">{t.cameraFov}</label>
                    <span className="tabular-nums text-cyan-500">{settings.fov}°</span>
                  </div>
                  <input
                    id="slider-fov"
                    type="range"
                    min={64}
                    max={98}
                    value={settings.fov}
                    onChange={(e) => onUpdateSettings({ fov: Number(e.target.value) })}
                    className="w-full accent-cyan-400"
                  />
                </div>

                {/* Screen Brightness Control */}
                <div
                  data-testid="brightness-control"
                  className={`sm:col-span-2 rounded-xl border p-3 ${subCardCls}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="slider-brightness" className="flex items-center gap-1.5 font-extrabold text-xs">
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      <span>{t.brightnessLabel}</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <span
                        data-testid="brightness-value"
                        className="tabular-nums text-xs font-black text-amber-400"
                      >
                        {settings.brightness ?? 100}%
                      </span>
                      {(settings.brightness ?? 100) !== 100 && (
                        <button
                          type="button"
                          data-testid="brightness-reset-btn"
                          onClick={() => onUpdateSettings({ brightness: 100 })}
                          className="rounded-md border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-black text-amber-400 hover:bg-amber-400/25"
                        >
                          {t.brightnessResetBtn}
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    id="slider-brightness"
                    data-testid="slider-brightness"
                    type="range"
                    min={70}
                    max={130}
                    step={5}
                    value={settings.brightness ?? 100}
                    onChange={(e) => onUpdateSettings({ brightness: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                  <p className={`text-[11px] mt-1 ${mutedTextCls}`}>{t.brightnessHint}</p>
                </div>

                {/* V-Sync 3-Mode Control */}
                <div className={`sm:col-span-2 rounded-xl border p-3 ${subCardCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="font-extrabold text-xs">{t.vsyncLabel}</span>
                    <div className="inline-flex rounded-lg border border-slate-500/30 p-0.5 gap-1">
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
                            data-testid={`vsync-${mode.id}-btn`}
                            onClick={() => onUpdateSettings({ vsyncMode: mode.id })}
                            onMouseEnter={onHoverSfx}
                            className={`rounded-md px-3 py-1 text-[11px] font-black transition ${
                              active
                                ? 'bg-cyan-400 text-slate-950'
                                : isLight
                                  ? 'text-slate-700 hover:bg-slate-200'
                                  : 'text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            {mode.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <p className={`text-[11px] ${mutedTextCls}`}>{t.vsyncHint}</p>
                </div>

                <label className="flex items-center gap-2.5 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showFps}
                    onChange={(e) => onUpdateSettings({ showFps: e.target.checked })}
                    className="h-4 w-4 accent-cyan-400"
                  />
                  {t.showFps}
                </label>

                <label className="flex items-center gap-2.5 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.cameraShake}
                    onChange={(e) => onUpdateSettings({ cameraShake: e.target.checked })}
                    className="h-4 w-4 accent-cyan-400"
                  />
                  {t.cameraShake}
                </label>
              </div>
            </div>
          )}

          {tab === 'controls' && (
            <div className="space-y-4">
              <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className={`text-sm font-black ${isLight ? 'text-cyan-700' : 'text-cyan-300'}`}>
                      {t.p1ControlsTitle}
                    </h3>
                    <p className={`text-[11px] ${mutedTextCls}`}>{t.p1ControlsDesc}</p>
                  </div>
                  <button
                    type="button"
                    data-testid="controls-reset-defaults-btn"
                    onClick={() =>
                      onUpdateSettings({
                        keyBindings: { ...DEFAULT_SETTINGS.keyBindings },
                        p2KeyBindings: { ...DEFAULT_SETTINGS.p2KeyBindings },
                        editorKeyBindings: { ...DEFAULT_SETTINGS.editorKeyBindings },
                      })
                    }
                    className={`rr-btn-micro rounded-lg border px-3 py-1.5 text-[11px] font-bold ${subCardCls}`}
                  >
                    {t.resetDefaults}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      { key: 'left', label: t.steerLeft },
                      { key: 'right', label: t.steerRight },
                      { key: 'power', label: t.activatePower },
                      { key: 'pause', label: t.pauseGame },
                    ] as const
                  ).map((item) => {
                    const active = rebinding?.player === 1 && rebinding.key === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setRebinding({ player: 1, key: item.key })}
                        className={`rr-btn-micro flex items-center justify-between rounded-xl border p-3 text-xs font-bold ${
                          active
                            ? 'border-amber-400 bg-amber-400/20 text-amber-500'
                            : `${subCardCls} hover:border-cyan-400/60`
                        }`}
                      >
                        <span>{item.label}</span>
                        <span className="rounded-lg border border-slate-500/40 bg-slate-900 px-2.5 py-1 font-mono text-cyan-300">
                          {active ? t.pressKey : formatCode(settings.keyBindings[item.key])}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={`rounded-2xl border p-4 space-y-3 ${isLight ? 'border-pink-300 bg-pink-50' : 'border-pink-400/20 bg-pink-950/10'}`}>
                <div>
                  <h3 className={`text-sm font-black ${isLight ? 'text-pink-700' : 'text-pink-300'}`}>
                    {t.p2ControlsTitle}
                  </h3>
                  <p className={`text-[11px] ${mutedTextCls}`}>{t.p2ControlsDesc}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { key: 'left', label: `P2 · ${t.steerLeft}` },
                      { key: 'right', label: `P2 · ${t.steerRight}` },
                      { key: 'power', label: `P2 · ${t.activatePower}` },
                    ] as const
                  ).map((item) => {
                    const active = rebinding?.player === 2 && rebinding.key === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setRebinding({ player: 2, key: item.key })}
                        className={`rr-btn-micro flex items-center justify-between rounded-xl border p-3 text-xs font-bold ${
                          active
                            ? 'border-amber-400 bg-amber-400/20 text-amber-500'
                            : `${subCardCls} hover:border-pink-400/60`
                        }`}
                      >
                        <span>{item.label}</span>
                        <span className="rounded-lg border border-slate-500/40 bg-slate-900 px-2.5 py-1 font-mono text-pink-300">
                          {active ? '...' : formatCode(settings.p2KeyBindings[item.key])}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dedicated Custom Level Editor Controls Section */}
              <div
                data-testid="custom-editor-controls-section"
                className={`rounded-2xl border p-4 space-y-3 ${
                  isLight ? 'border-fuchsia-300 bg-fuchsia-50' : 'border-fuchsia-400/25 bg-fuchsia-950/15'
                }`}
              >
                <div>
                  <h3 className={`text-sm font-black ${isLight ? 'text-fuchsia-700' : 'text-fuchsia-300'}`}>
                    {t.editorControlsTitle}
                  </h3>
                  <p className={`text-[11px] ${mutedTextCls}`}>{t.editorControlsDesc}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      { key: 'forward', label: t.editorMoveForward },
                      { key: 'backward', label: t.editorMoveBackward },
                      { key: 'rotateLeft', label: t.editorRotateLeft },
                      { key: 'rotateRight', label: t.editorRotateRight },
                    ] as const
                  ).map((item) => {
                    const active = rebinding?.player === 'editor' && rebinding.key === item.key;
                    const editorKeys = settings.editorKeyBindings || DEFAULT_SETTINGS.editorKeyBindings;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        data-testid={`rebind-editor-${item.key}`}
                        onClick={() => setRebinding({ player: 'editor', key: item.key })}
                        className={`rr-btn-micro flex items-center justify-between rounded-xl border p-3 text-xs font-bold ${
                          active
                            ? 'border-amber-400 bg-amber-400/20 text-amber-500'
                            : `${subCardCls} hover:border-fuchsia-400/70`
                        }`}
                      >
                        <span>{item.label}</span>
                        <span className="rounded-lg border border-slate-500/40 bg-slate-900 px-2.5 py-1 font-mono text-fuchsia-300">
                          {active ? t.pressKey : formatCode(editorKeys[item.key])}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'cloud' && (
            <div className="space-y-4">
              {/* Portable Cross-Account / Ad-Blocker-Proof Sync Code */}
              <div
                data-testid="portable-sync-card"
                className={`rounded-2xl border p-4 space-y-3 ${
                  isLight ? 'border-emerald-300 bg-emerald-50/80' : 'border-emerald-400/30 bg-emerald-950/20'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className={`flex items-center gap-1.5 text-sm font-black ${isLight ? 'text-emerald-800' : 'text-emerald-300'}`}>
                      <KeyRound className="w-4 h-4" />
                      <span>{t.portableSyncTitle}</span>
                    </h3>
                    <p className={`text-xs mt-0.5 ${mutedTextCls}`}>{t.portableSyncDesc}</p>
                  </div>
                  <button
                    type="button"
                    data-testid="copy-sync-code-btn"
                    onClick={async () => {
                      const code = onGenerateSyncCode();
                      setGeneratedSyncCode(code);
                      try {
                        await navigator.clipboard.writeText(code);
                      } catch {
                        // Clipboard permission may be unavailable in restricted contexts; code is shown directly below
                      }
                      setCopiedSync(true);
                      window.setTimeout(() => setCopiedSync(false), 2200);
                    }}
                    onMouseEnter={onHoverSfx}
                    className="rr-btn-micro inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400"
                  >
                    {copiedSync ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{t.copySyncCodeBtn}</span>
                  </button>
                </div>

                {generatedSyncCode && (
                  <input
                    type="text"
                    readOnly
                    data-testid="generated-sync-code"
                    value={generatedSyncCode}
                    onFocus={(e) => e.currentTarget.select()}
                    className={`w-full rounded-xl border px-3 py-2 font-mono text-[11px] font-bold ${selectCls}`}
                  />
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    data-testid="sync-code-input"
                    value={syncCodeInput}
                    onChange={(e) => setSyncCodeInput(e.target.value)}
                    placeholder={t.syncCodePlaceholder}
                    className={`flex-1 rounded-xl border px-3 py-2 font-mono text-xs ${selectCls}`}
                  />
                  <button
                    type="button"
                    data-testid="restore-sync-code-btn"
                    onClick={() => {
                      const res = onRestoreSyncCode(syncCodeInput);
                      setSyncCodeFeedback({ ok: res.ok, text: res.message });
                      if (res.ok) setSyncCodeInput('');
                    }}
                    className="rr-btn-micro rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 hover:bg-amber-300 shrink-0"
                  >
                    {t.restoreSyncCodeBtn}
                  </button>
                </div>

                {syncCodeFeedback && (
                  <div
                    data-testid="sync-code-feedback"
                    className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                      syncCodeFeedback.ok
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-500'
                        : 'border-rose-400/50 bg-rose-500/15 text-rose-500'
                    }`}
                  >
                    {syncCodeFeedback.text}
                  </div>
                )}
              </div>

              <div className={`rounded-2xl border p-4 ${isLight ? 'border-cyan-300 bg-cyan-50' : 'border-cyan-400/25 bg-cyan-950/15'}`}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div>
                    <h3 className={`text-sm font-black ${isLight ? 'text-cyan-800' : 'text-cyan-300'}`}>
                      {t.cloudAccountTitle}
                    </h3>
                    <p className={`text-xs ${mutedTextCls}`}>
                      {user
                        ? `${t.connectedAs} ${user.displayName || user.email || user.uid}`
                        : t.notConnected}
                    </p>
                  </div>

                  {user ? (
                    <button
                      type="button"
                      onClick={onSignOut}
                      disabled={cloudBusy}
                      className="rounded-xl border border-rose-400/50 bg-rose-600/15 px-3.5 py-2 text-xs font-bold text-rose-500 hover:bg-rose-600 hover:text-white transition"
                    >
                      {t.disconnect}
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={onSignIn}
                        disabled={cloudBusy}
                        className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-black text-slate-950 hover:bg-cyan-300 transition"
                      >
                        {cloudBusy ? t.connecting : t.signInGoogle}
                      </button>
                      <button
                        type="button"
                        onClick={onSignInRedirect}
                        disabled={cloudBusy}
                        className="rounded-xl border border-cyan-400/60 px-3 py-2 text-xs font-bold text-cyan-500 hover:bg-cyan-500/10 transition"
                      >
                        {t.signInRedirectBtn}
                      </button>
                    </div>
                  )}
                </div>

                {cloudStatusMsg && (
                  <div
                    data-testid="cloud-account-status-msg"
                    className="mt-2 mb-2 rounded-xl border border-cyan-400/45 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-400"
                  >
                    {cloudStatusMsg}
                  </div>
                )}

                {!user && (
                  <div className="space-y-2 mt-2">
                    <div className={`rounded-xl border p-2.5 text-[11px] flex flex-wrap items-center justify-between gap-2 ${subCardCls}`}>
                      <span className={mutedTextCls}>{t.popupBlockedHint}</span>
                      <a
                        href={typeof window !== 'undefined' ? window.location.href : '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-black text-white hover:bg-indigo-500"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {t.openNewTabBtn}
                      </a>
                    </div>

                    <div
                      data-testid="vercel-auth-helper"
                      className={`rounded-xl border p-3 text-[11px] space-y-2 ${
                        isLight ? 'border-amber-300 bg-amber-50/90' : 'border-amber-400/35 bg-amber-950/20'
                      }`}
                    >
                      <div className="font-black text-amber-400">{t.vercelSetupTitle}</div>
                      <p className={`leading-relaxed ${mutedTextCls}`}>{t.vercelSetupDesc}</p>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <code
                          data-testid="vercel-current-host"
                          className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-bold ${selectCls}`}
                        >
                          {deployInfo.hostname}
                        </code>
                        <button
                          type="button"
                          data-testid="copy-host-btn"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(deployInfo.hostname);
                            } catch {
                              // Clipboard optional
                            }
                            setCopiedHost(true);
                            window.setTimeout(() => setCopiedHost(false), 1800);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-400/15 px-2.5 py-1 font-bold text-amber-400 hover:bg-amber-400/25"
                        >
                          {copiedHost ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{t.copyHostBtn}</span>
                        </button>
                        <a
                          href={deployInfo.firebaseAuthorizedDomainsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-2.5 py-1 font-black text-slate-950 hover:bg-cyan-400"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{t.openFirebaseDomainsBtn}</span>
                        </a>
                      </div>

                      {deployInfo.isExternalDeploy && (
                        <div className="pt-1.5 border-t border-amber-400/20 flex flex-wrap items-center justify-between gap-2">
                          <span className={mutedTextCls}>{t.sameOriginRedirectHint}</span>
                          <button
                            type="button"
                            data-testid="toggle-same-origin-auth-btn"
                            onClick={() => setSameOriginAuthEnabled(!deployInfo.sameOriginAuthActive)}
                            className={`rounded-lg px-2.5 py-1 font-black transition ${
                              deployInfo.sameOriginAuthActive
                                ? 'bg-emerald-500 text-slate-950'
                                : 'border border-amber-400/50 bg-white/10 text-amber-300 hover:bg-white/20'
                            }`}
                          >
                            {t.sameOriginRedirectToggle}: {deployInfo.sameOriginAuthActive ? t.active : t.inactive}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className={`mt-2 text-[11px] ${mutedTextCls}`}>
                  {t.lastBackup}: <strong>{lastBackupStr}</strong>
                </div>
              </div>

              <div className={`rounded-2xl border p-4 space-y-4 ${cardCls}`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-extrabold">{t.autoSaveTitle}</div>
                    <p className={`text-xs ${mutedTextCls}`}>{t.autoSaveDesc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.autoSaveCloud}
                    onClick={() => onUpdateSettings({ autoSaveCloud: !settings.autoSaveCloud })}
                    className={`shrink-0 rounded-xl px-4 py-2 text-xs font-black transition ${
                      settings.autoSaveCloud
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-slate-500/40 bg-slate-800 text-slate-200'
                    }`}
                  >
                    {settings.autoSaveCloud ? t.active : t.inactive}
                  </button>
                </div>

                <div>
                  <label htmlFor="select-backup-freq" className="block text-xs font-extrabold text-amber-500 mb-1.5">
                    {t.backupFreqLabel}
                  </label>
                  <select
                    id="select-backup-freq"
                    disabled={settings.autoSaveCloud}
                    value={settings.backupFrequency}
                    onChange={(e) => onUpdateSettings({ backupFrequency: e.target.value as BackupFrequency })}
                    className={`w-full rounded-xl border px-3 py-2.5 text-xs font-bold disabled:opacity-50 ${selectCls}`}
                  >
                    {BACKUP_FREQUENCY_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} — {opt.hint}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Manual Cloud Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-500/20">
                  <button
                    type="button"
                    disabled={!user || cloudBusy}
                    onClick={onManualCloudSave}
                    className="flex items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 px-3 text-xs font-black text-slate-950 hover:bg-amber-300 transition disabled:opacity-40"
                  >
                    <CloudUpload className="w-4 h-4" />
                    {t.saveNow}
                  </button>

                  <button
                    type="button"
                    disabled={!user || cloudBusy}
                    onClick={onManualCloudLoad}
                    className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 py-2.5 px-3 text-xs font-bold text-cyan-500 hover:bg-cyan-500/25 transition disabled:opacity-40"
                  >
                    <CloudDownload className="w-4 h-4" />
                    {t.loadCloud}
                  </button>

                  <button
                    type="button"
                    disabled={!user || cloudBusy}
                    onClick={onDeleteCloudSave}
                    className="flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 py-2.5 px-3 text-xs font-bold text-rose-500 hover:bg-rose-500/25 transition disabled:opacity-40"
                  >
                    <Trash2 className="w-4 h-4" />
                    {t.deleteBackup}
                  </button>
                </div>

                {/* Local JSON Export / Import */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-500/20">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3 text-xs font-bold ${subCardCls}`}
                  >
                    <Download className="w-4 h-4 text-emerald-500" />
                    {t.exportSaveBtn}
                  </button>
                  <input
                    ref={backupInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) onImportBackup(file);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3 text-xs font-bold ${subCardCls}`}
                  >
                    <Upload className="w-4 h-4 text-amber-500" />
                    {t.importSaveBtn}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Copyright & Intellectual Property Notice Card */}
          <div
            data-testid="options-copyright-card"
            className={`rounded-2xl border p-4 ${cardCls}`}
          >
            <div className="flex items-center gap-2 text-xs font-black text-amber-500 mb-1">
              <Copyright className="w-4 h-4" />
              <span>{t.copyrightTitle}</span>
            </div>
            <p className={`text-[11px] leading-relaxed ${mutedTextCls}`}>{t.copyrightBody}</p>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-500/20 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl px-5 py-2.5 text-xs font-black transition ${
              isLight
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            {t.closeAndSave}
          </button>
        </div>
      </div>
    </div>
  );
};
