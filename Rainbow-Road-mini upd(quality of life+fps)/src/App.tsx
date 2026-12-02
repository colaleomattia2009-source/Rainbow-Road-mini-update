import { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { ChallengeModal } from './components/ChallengeModal';
import { CustomLevelEditor } from './components/CustomLevelEditor';
import { CustomLevelsModal } from './components/CustomLevelsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { HelpModal } from './components/HelpModal';
import { LevelTransitionOverlay } from './components/LevelTransitionOverlay';
import { LevelsModal } from './components/LevelsModal';
import { LocalMultiplayerModal } from './components/LocalMultiplayerModal';
import { MenuClickSparks } from './components/MenuClickSparks';
import { OptionsModal } from './components/OptionsModal';
import { SimpleSettingsModal } from './components/SimpleSettingsModal';
import { SkinsModal } from './components/SkinsModal';
import { TitleMenu } from './components/TitleMenu';
import { CosmicAudioEngine } from './game/audio';
import { DEFAULT_PROGRESS, DEFAULT_SETTINGS, getLevelById } from './game/catalog';
import { toPlayableLevelConfig } from './game/custom/customLevelRules';
import {
  deleteCustomLevelById,
  loadCustomLevels,
  subscribeCustomLevelsSync,
  upsertCustomLevel,
} from './game/custom/customLevelStorage';
import { CustomLevelDefinition } from './game/custom/customLevelTypes';
import { EditorPickResult, RainbowRoadEngine } from './game/engine';
import { getTranslations, SUPPORTED_LANGUAGES } from './game/i18n';
import {
  applyRunOutcomeToProgress,
  canStartChallenge,
  clampBrightness,
  decodePortableSaveCode,
  encodePortableSaveCode,
  shouldPromptManualBackup,
  unlockSkinWithShards,
} from './game/rules';
import {
  ActiveModal,
  ChallengeConfig,
  CustomMusicCategory,
  CustomTrackMeta,
  GamePhase,
  GameSettings,
  HudSnapshot,
  LevelConfig,
  MusicStyleId,
  OptionsTab,
  PlayerProgress,
  RunOutcome,
  SkinId,
} from './game/types';
import {
  addCustomTrack,
  deleteCustomTrack,
  listCustomTracks,
  updateCustomTrackCategory,
} from './services/customMusicStorage';
import {
  checkRedirectSignIn,
  deleteCloudSave,
  loadProgressFromCloud,
  saveProgressToCloud,
  signInWithGoogle,
  signInWithGoogleRedirect,
  signOutUser,
  subscribeAuth,
  testFirestoreConnection,
} from './services/firebase';

const LOCAL_SETTINGS_KEY = 'rr3d_settings_v2';
const LOCAL_PROGRESS_KEY = 'rr3d_local_progress_v2';
const TAB_SYNC_CHANNEL_NAME = 'rr3d_tab_sync_v1';

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const validVsync =
      parsed.vsyncMode === 'on' || parsed.vsyncMode === 'off' || parsed.vsyncMode === 'adaptive'
        ? parsed.vsyncMode
        : DEFAULT_SETTINGS.vsyncMode;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      vsyncMode: validVsync,
      brightness: clampBrightness(parsed.brightness),
      keyBindings: {
        ...DEFAULT_SETTINGS.keyBindings,
        ...(parsed.keyBindings || {}),
      },
      p2KeyBindings: {
        ...DEFAULT_SETTINGS.p2KeyBindings,
        ...(parsed.p2KeyBindings || {}),
      },
      editorKeyBindings: {
        ...DEFAULT_SETTINGS.editorKeyBindings,
        ...(parsed.editorKeyBindings || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadInitialProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(LOCAL_PROGRESS_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      unlockedSkins:
        Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0
          ? parsed.unlockedSkins
          : ['prism'],
      bestByLevel: parsed.bestByLevel || {},
      completedChallenges: Array.isArray(parsed.completedChallenges)
        ? parsed.completedChallenges
        : [],
      challengeLastCompletedAt:
        parsed.challengeLastCompletedAt && typeof parsed.challengeLastCompletedAt === 'object'
          ? parsed.challengeLastCompletedAt
          : {},
      bestInfiniteDistance:
        typeof parsed.bestInfiniteDistance === 'number' ? parsed.bestInfiniteDistance : 0,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

const INITIAL_HUD: HudSnapshot = {
  mode: 'campaign',
  distance: 0,
  percent: 0,
  speed: 102,
  shardsRun: 0,
  shieldCharges: 0,
  shieldInvulnActive: false,
  shieldInvulnRemaining: 0,
  activePowerUp: null,
  activePowerUpRemaining: 0,
  magnetRemaining: 0,
  skinPowerReady: true,
  skinPowerCooldownRatio: 1,
  skinPowerActiveRemaining: 0,
  fps: 60,
  tutorialTitle: null,
  tutorialDesc: null,
  impactTitle: null,
  impactColor: null,
  cutscene: null,
  activeChallengeId: null,
  activeChallengeName: null,
};

type LastRunConfig =
  | { kind: 'standard'; tutorial: boolean; levelId?: number }
  | { kind: 'challenge'; challenge: ChallengeConfig }
  | { kind: 'infinite2p'; p1Skin: SkinId; p2Skin: SkinId }
  | { kind: 'custom'; level: CustomLevelDefinition };

function RainbowRoadApp() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RainbowRoadEngine | null>(null);
  const audioRef = useRef<CosmicAudioEngine | null>(null);
  const lastRunRef = useRef<LastRunConfig>({ kind: 'standard', tutorial: false });

  const [settings, setSettings] = useState<GameSettings>(loadInitialSettings);
  const [progress, setProgress] = useState<PlayerProgress>(loadInitialProgress);
  const [phase, setPhase] = useState<GamePhase>('title');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [optionsInitialTab, setOptionsInitialTab] = useState<OptionsTab>('audio');
  const [isTutorial, setIsTutorial] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [transitionState, setTransitionState] = useState<{
    level: LevelConfig;
    key: number;
  } | null>(null);
  const transitionTimersRef = useRef<number[]>([]);
  const transitionSeqRef = useRef(1);
  const tabIdRef = useRef<string>(
    `tab_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`
  );
  const syncChannelRef = useRef<BroadcastChannel | null>(null);
  const suppressNextBroadcastRef = useRef(false);

  // Firebase Auth & Cloud Save State
  const [user, setUser] = useState<User | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudStatusMsg, setCloudStatusMsg] = useState<string | null>(null);
  const [shouldShowBackupPrompt, setShouldShowBackupPrompt] = useState(false);
  const [cloudSaveDoneForRun, setCloudSaveDoneForRun] = useState(false);

  // Custom Music Studio (max 5 tracks, stored locally in IndexedDB)
  const [customTracks, setCustomTracks] = useState<CustomTrackMeta[]>([]);
  const [customMusicError, setCustomMusicError] = useState<string | null>(null);

  // Custom Levels & Interactive 3D Tunnel Editor State
  const [customLevels, setCustomLevels] = useState<CustomLevelDefinition[]>(loadCustomLevels);
  const [editingCustomLevel, setEditingCustomLevel] = useState<CustomLevelDefinition | null>(null);
  const [customEditorCursorRing, setCustomEditorCursorRing] = useState<number>(12);
  const [customEditorRotDeg, setCustomEditorRotDeg] = useState<number>(0);

  // Keep latest state in refs for stable engine callbacks
  const customEditorCursorRingRef = useRef(customEditorCursorRing);
  customEditorCursorRingRef.current = customEditorCursorRing;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const activeModalRef = useRef(activeModal);
  activeModalRef.current = activeModal;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const userRef = useRef(user);
  userRef.current = user;

  // Persist local settings & sync theme, language, audio, and 3D engine
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
    const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === settings.language);
    document.body.dataset.theme = settings.theme;
    document.documentElement.lang = settings.language;
    document.documentElement.dir = langMeta?.rtl ? 'rtl' : 'ltr';

    audioRef.current?.updateConfig({
      style: settings.musicStyle,
      masterVolume: settings.masterVolume,
      musicVolume: settings.musicVolume,
      sfxVolume: settings.sfxVolume,
      isMuted: settings.isMuted,
      reverbEnabled: settings.reverbEnabled,
      activeCustomTrackId: settings.activeCustomTrackId,
    });
    engineRef.current?.updateSettings(settings);
    engineRef.current?.setThemeMode(settings.theme);

    if (!suppressNextBroadcastRef.current && syncChannelRef.current) {
      try {
        syncChannelRef.current.postMessage({
          type: 'sync',
          senderId: tabIdRef.current,
          settings,
        });
      } catch {
        // Ignore channel errors
      }
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
    if (!suppressNextBroadcastRef.current && syncChannelRef.current) {
      try {
        syncChannelRef.current.postMessage({
          type: 'sync',
          senderId: tabIdRef.current,
          progress,
        });
      } catch {
        // Ignore channel errors
      }
    }
  }, [progress]);

  // Cross-Tab Live Sync (BroadcastChannel + storage event listener, ad-blocker proof!)
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(TAB_SYNC_CHANNEL_NAME);
        syncChannelRef.current = channel;
        channel.onmessage = (ev: MessageEvent) => {
          const msg = ev.data as {
            type?: string;
            senderId?: string;
            progress?: PlayerProgress;
            settings?: GameSettings;
          } | null;
          if (!msg || msg.type !== 'sync' || msg.senderId === tabIdRef.current) return;
          suppressNextBroadcastRef.current = true;
          if (msg.progress) {
            setProgress(msg.progress);
            if (phaseRef.current === 'title') {
              engineRef.current?.setPreviewSkin(msg.progress.selectedSkin);
            }
          }
          if (msg.settings) {
            setSettings(msg.settings);
          }
          window.setTimeout(() => {
            suppressNextBroadcastRef.current = false;
          }, 0);
        };
      } catch {
        syncChannelRef.current = null;
      }
    }

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === LOCAL_PROGRESS_KEY && ev.newValue) {
        const nextProg = loadInitialProgress();
        suppressNextBroadcastRef.current = true;
        setProgress(nextProg);
        if (phaseRef.current === 'title') {
          engineRef.current?.setPreviewSkin(nextProg.selectedSkin);
        }
        window.setTimeout(() => {
          suppressNextBroadcastRef.current = false;
        }, 0);
      } else if (ev.key === LOCAL_SETTINGS_KEY && ev.newValue) {
        const nextSettings = loadInitialSettings();
        suppressNextBroadcastRef.current = true;
        setSettings(nextSettings);
        window.setTimeout(() => {
          suppressNextBroadcastRef.current = false;
        }, 0);
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      window.removeEventListener('storage', onStorage);
      if (channel) {
        channel.onmessage = null;
        channel.close();
      }
      syncChannelRef.current = null;
    };
  }, []);

  // Cross-Tab Live Sync for Custom Levels
  useEffect(() => {
    return subscribeCustomLevelsSync((nextLevels) => {
      setCustomLevels(nextLevels);
    });
  }, []);

  // Load saved Custom Music track list from IndexedDB on startup
  useEffect(() => {
    let active = true;
    listCustomTracks().then((tracks) => {
      if (!active) return;
      setCustomTracks(tracks);
      const currId = settingsRef.current.activeCustomTrackId;
      if (currId && !tracks.some((tr) => tr.id === currId)) {
        setSettings((prev) => ({ ...prev, activeCustomTrackId: null }));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Mirror GamePhase to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  const performCloudSave = useCallback(
    async (targetUser: User, nextProg: PlayerProgress, currSettings: GameSettings) => {
      setCloudBusy(true);
      try {
        const ts = await saveProgressToCloud(targetUser, nextProg, currSettings);
        setProgress((prev) => ({
          ...prev,
          lastBackupTimestamp: ts,
          runsSinceBackup: 0,
        }));
        setCloudStatusMsg('Salvataggio su Cloud completato con successo!');
        setCloudSaveDoneForRun(true);
        setShouldShowBackupPrompt(false);
      } catch (err) {
        setCloudStatusMsg(
          err instanceof Error ? `Errore salvataggio Cloud: ${err.message}` : 'Errore Cloud Save'
        );
      } finally {
        setCloudBusy(false);
      }
    },
    []
  );

  const handleRunFinished = useCallback(
    (rawOutcome: RunOutcome) => {
      const currentProg = progressRef.current;
      const currentSettings = settingsRef.current;
      const applied = applyRunOutcomeToProgress(currentProg, {
        levelId: rawOutcome.levelId,
        percent: rawOutcome.percent,
        shardsEarned: rawOutcome.shardsEarned,
        victory: rawOutcome.victory,
        isTutorial: rawOutcome.isTutorial,
        challengeId: rawOutcome.challengeId,
        isInfinite2P: rawOutcome.isInfinite2P,
        isCustom: rawOutcome.mode === 'custom',
        distance: rawOutcome.distance,
      });

      progressRef.current = applied.nextProgress;
      setProgress(applied.nextProgress);
      setOutcome({
        ...rawOutcome,
        newlyUnlockedLevel: applied.newlyUnlockedLevel,
        newlyUnlockedSkin: applied.newlyUnlockedSkin,
        challengeRewardShards: applied.challengeRewardShards,
        isNewInfiniteRecord: applied.isNewInfiniteRecord,
      });
      setCloudSaveDoneForRun(false);
      audioRef.current?.setPaused(false);
      setPhase('gameover');
      document.body.dataset.state = 'gameover';

      // Check player's cloud save preference: auto-save ONLY if enabled!
      const currentUser = userRef.current;
      if (currentSettings.autoSaveCloud && currentUser) {
        performCloudSave(currentUser, applied.nextProgress, currentSettings);
        setShouldShowBackupPrompt(false);
      } else {
        const promptNow = shouldPromptManualBackup(
          currentSettings.autoSaveCloud,
          currentSettings.backupFrequency,
          applied.nextProgress.runsSinceBackup,
          applied.nextProgress.lastBackupTimestamp,
          Date.now()
        );
        setShouldShowBackupPrompt(promptNow);
      }
    },
    [performCloudSave]
  );

  const clearTransitionTimers = useCallback(() => {
    transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    transitionTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearTransitionTimers();
    };
  }, [clearTransitionTimers]);

  const launchWithTransition = useCallback(
    (level: LevelConfig, action: () => void, skipTransition = false) => {
      clearTransitionTimers();
      if (skipTransition) {
        setTransitionState(null);
        action();
        return;
      }
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      audioRef.current?.playSfx('click');
      setTransitionState({ level, key: transitionSeqRef.current++ });
      const swapTimer = window.setTimeout(() => {
        action();
      }, 260);
      const endTimer = window.setTimeout(() => {
        setTransitionState(null);
      }, 850);
      transitionTimersRef.current = [swapTimer, endTimer];
    },
    [clearTransitionTimers]
  );

  const prepareRunStart = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setActiveModal('none');
    setConfirmResetOpen(false);
    setOutcome(null);
    setShouldShowBackupPrompt(false);
    setCloudSaveDoneForRun(false);
    setPhase('playing');
    document.body.dataset.state = 'playing';
    audioRef.current?.playSfx('click');
  }, []);

  const startPlay = useCallback(
    (tutorialMode: boolean, overrideLevelId?: number, skipTransition = false) => {
      const prog = progressRef.current;
      const lvlId = overrideLevelId ?? prog.selectedLevel;
      const targetLevel = getLevelById(tutorialMode ? 1 : lvlId);
      const execute = () => {
        if (overrideLevelId !== undefined) {
          setProgress((prev) => ({ ...prev, selectedLevel: overrideLevelId }));
        }
        lastRunRef.current = { kind: 'standard', tutorial: tutorialMode, levelId: lvlId };
        prepareRunStart();
        setIsTutorial(tutorialMode);
        engineRef.current?.startRun(lvlId, prog.selectedSkin, tutorialMode, null);
      };
      launchWithTransition(targetLevel, execute, skipTransition);
    },
    [launchWithTransition, prepareRunStart]
  );

  const startChallenge = useCallback(
    (challenge: ChallengeConfig, skipTransition = false) => {
      const prog = progressRef.current;
      if (!canStartChallenge(challenge, prog.challengeLastCompletedAt, Date.now())) {
        return;
      }
      const targetLevel = getLevelById(challenge.levelId);
      const execute = () => {
        lastRunRef.current = { kind: 'challenge', challenge };
        prepareRunStart();
        setIsTutorial(false);
        engineRef.current?.startRun(challenge.levelId, prog.selectedSkin, false, challenge);
      };
      launchWithTransition(targetLevel, execute, skipTransition);
    },
    [launchWithTransition, prepareRunStart]
  );

  const startLocal2P = useCallback(
    (p1Skin: SkinId, p2Skin: SkinId) => {
      clearTransitionTimers();
      setTransitionState(null);
      lastRunRef.current = { kind: 'infinite2p', p1Skin, p2Skin };
      prepareRunStart();
      setIsTutorial(false);
      engineRef.current?.startInfinite2P(p1Skin, p2Skin);
    },
    [clearTransitionTimers, prepareRunStart]
  );

  const startCustomRun = useCallback(
    (customLevel: CustomLevelDefinition, skipTransition = false) => {
      const prog = progressRef.current;
      const playableCfg = toPlayableLevelConfig(customLevel);
      const execute = () => {
        lastRunRef.current = { kind: 'custom', level: customLevel };
        prepareRunStart();
        setIsTutorial(false);
        engineRef.current?.startCustomLevel(customLevel, prog.selectedSkin);
      };
      launchWithTransition(playableCfg, execute, skipTransition);
    },
    [launchWithTransition, prepareRunStart]
  );

  const handleRetryCurrent = useCallback(() => {
    const last = lastRunRef.current;
    if (last.kind === 'challenge') {
      if (!canStartChallenge(last.challenge, progressRef.current.challengeLastCompletedAt, Date.now())) {
        return;
      }
      startChallenge(last.challenge, true);
    } else if (last.kind === 'infinite2p') {
      startLocal2P(last.p1Skin, last.p2Skin);
    } else if (last.kind === 'custom') {
      startCustomRun(last.level, true);
    } else {
      startPlay(last.tutorial, last.levelId, true);
    }
  }, [startChallenge, startCustomRun, startLocal2P, startPlay]);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'playing') {
      setPhase('paused');
      document.body.dataset.state = 'paused';
      setConfirmResetOpen(false);
      engineRef.current?.setPaused(true);
      audioRef.current?.playSfx('click');
    } else if (phaseRef.current === 'paused') {
      setPhase('playing');
      document.body.dataset.state = 'playing';
      setConfirmResetOpen(false);
      setActiveModal('none');
      engineRef.current?.setPaused(false);
      audioRef.current?.playSfx('click');
    }
  }, []);

  // Mount Three.js Engine + Audio Engine ONCE
  useEffect(() => {
    const audio = new CosmicAudioEngine();
    audio.updateConfig({
      style: settingsRef.current.musicStyle,
      masterVolume: settingsRef.current.masterVolume,
      musicVolume: settingsRef.current.musicVolume,
      sfxVolume: settingsRef.current.sfxVolume,
      isMuted: settingsRef.current.isMuted,
      reverbEnabled: settingsRef.current.reverbEnabled,
      activeCustomTrackId: settingsRef.current.activeCustomTrackId,
    });
    audioRef.current = audio;

    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new RainbowRoadEngine(
      mount,
      settingsRef.current,
      progressRef.current.selectedSkin,
      audio,
      {
        onHudUpdate: (snap) => setHud(snap),
        onRunFinished: handleRunFinished,
        onRequestPauseToggle: togglePause,
        onEditorRotationChange: (deg) => setCustomEditorRotDeg(deg),
        onEditorCursorChange: (ring) => {
          customEditorCursorRingRef.current = ring;
          setCustomEditorCursorRing(ring);
        },
      }
    );
    engine.setThemeMode(settingsRef.current.theme);
    engineRef.current = engine;

    // Support ?autostart=1
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startPlay(false, undefined, true);
    }

    return () => {
      audio.stopMusic();
      engine.dispose();
    };
  }, [handleRunFinished, startPlay, togglePause]);

  // Firebase Connection Check, Redirect Recovery & Auth Subscription
  useEffect(() => {
    testFirestoreConnection();
    checkRedirectSignIn()
      .then((res) => {
        if (res.user) {
          setUser(res.user);
          setCloudStatusMsg(`Signed in as ${res.user.displayName || res.user.email || 'Cloud Pilot'}.`);
        } else if (res.blockedOrLost && res.reason) {
          setCloudStatusMsg(res.reason);
        }
      })
      .catch((err) => {
        setCloudStatusMsg(err instanceof Error ? err.message : 'Google Redirect Sign-In failed');
      });

    const unsub = subscribeAuth(async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const loaded = await loadProgressFromCloud(firebaseUser);
          if (loaded) {
            setCloudStatusMsg('Cloud profile detected. Load or overwrite anytime in Settings.');
          } else {
            setCloudStatusMsg('Signed in. No cloud save yet — save anytime in Settings!');
          }
        } catch {
          // Handled inside loadProgressFromCloud
        }
      }
    });
    return () => unsub();
  }, []);

  // Global Title & Modal Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current === 'quit') {
        return;
      }

      if (e.code === 'KeyM' && phaseRef.current !== 'title') {
        setSettings((prev) => ({ ...prev, isMuted: !prev.isMuted }));
        return;
      }

      if (e.code === 'Escape') {
        if (activeModalRef.current !== 'none') {
          if (activeModalRef.current === 'skins') {
            engineRef.current?.setPreviewSkin(progressRef.current.selectedSkin);
          } else if (activeModalRef.current === 'custom_editor') {
            engineRef.current?.returnToTitle(progressRef.current.selectedSkin);
            setEditingCustomLevel(null);
            setActiveModal('custom_levels');
            return;
          }
          setActiveModal('none');
          return;
        }
      }

      if (phaseRef.current === 'title' && activeModalRef.current === 'none') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startPlay(false);
        } else if (e.key === '?' || e.code === 'F1') {
          e.preventDefault();
          setActiveModal('help');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startPlay]);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReturnToTitle = useCallback(() => {
    clearTransitionTimers();
    setTransitionState(null);
    audioRef.current?.setPaused(false);
    audioRef.current?.playSfx('click');
    setIsTutorial(false);
    setHud(INITIAL_HUD);
    document.body.dataset.impact = '0';
    setActiveModal('none');
    setConfirmResetOpen(false);
    setOutcome(null);
    setPhase('title');
    document.body.dataset.state = 'title';
    engineRef.current?.returnToTitle(progressRef.current.selectedSkin);
  }, [clearTransitionTimers]);

  const handleRequestQuitGame = useCallback(() => {
    audioRef.current?.playSfx('click');
    setActiveModal('confirm_quit');
  }, []);

  const confirmQuitExit = useCallback(
    async (saveBeforeExit: boolean) => {
      audioRef.current?.playSfx('click');
      if (saveBeforeExit) {
        try {
          localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settingsRef.current));
          localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(progressRef.current));
        } catch {
          // Ignore storage quota errors
        }
        if (userRef.current) {
          try {
            await performCloudSave(userRef.current, progressRef.current, settingsRef.current);
          } catch {
            // Local save already persisted; continue exit cleanly
          }
        }
      }

      clearTransitionTimers();
      setTransitionState(null);
      audioRef.current?.setPaused(false);
      audioRef.current?.stopMusic();
      engineRef.current?.enterPermanentQuit();
      setActiveModal('none');
      setConfirmResetOpen(false);
      setOutcome(null);
      setPhase('quit');
      document.body.dataset.state = 'quit';
    },
    [clearTransitionTimers, performCloudSave]
  );

  const handleSelectSkin = useCallback((skinId: SkinId) => {
    audioRef.current?.playSfx('click');
    setProgress((prev) => ({ ...prev, selectedSkin: skinId }));
    engineRef.current?.setPreviewSkin(skinId);
  }, []);

  const handleInspectSkin = useCallback((skinId: SkinId) => {
    audioRef.current?.playSfx('hover');
    engineRef.current?.setPreviewSkin(skinId);
  }, []);

  const handleUnlockSkin = useCallback((skinId: SkinId) => {
    audioRef.current?.playSfx('powerup');
    setProgress((prev) => {
      const next = unlockSkinWithShards(prev, skinId);
      engineRef.current?.setPreviewSkin(next.selectedSkin);
      return next;
    });
  }, []);

  const handleSignIn = useCallback(async () => {
    setCloudBusy(true);
    try {
      const signedUser = await signInWithGoogle();
      setUser(signedUser);
      setCloudStatusMsg(`Signed in as ${signedUser.displayName || signedUser.email || 'Cloud Pilot'}.`);
    } catch (err) {
      setCloudStatusMsg(
        err instanceof Error ? err.message : 'Google Sign-In failed'
      );
    } finally {
      setCloudBusy(false);
    }
  }, []);

  const handleSignInRedirect = useCallback(async () => {
    setCloudBusy(true);
    const safetyTimer = window.setTimeout(() => {
      setCloudBusy(false);
    }, 5000);
    try {
      const signedUser = await signInWithGoogleRedirect();
      if (signedUser) {
        setUser(signedUser);
        setCloudStatusMsg(
          `Signed in as ${signedUser.displayName || signedUser.email || 'Cloud Pilot'}.`
        );
      }
      setCloudBusy(false);
    } catch (err) {
      setCloudStatusMsg(
        err instanceof Error
          ? err.message
          : 'Google Redirect Sign-In failed. Use Portable Sync Code in Settings!'
      );
      setCloudBusy(false);
    } finally {
      window.clearTimeout(safetyTimer);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setCloudBusy(true);
    try {
      await signOutUser();
      setUser(null);
      setCloudStatusMsg('Signed out from Firebase Cloud.');
    } finally {
      setCloudBusy(false);
    }
  }, []);

  const handleManualCloudLoad = useCallback(async () => {
    if (!user) return;
    setCloudBusy(true);
    try {
      const loaded = await loadProgressFromCloud(user);
      if (!loaded) {
        setCloudStatusMsg('No cloud save found for this account yet.');
      } else {
        setProgress((prev) => {
          const merged: PlayerProgress = {
            ...prev,
            ...loaded.progress,
            selectedLevel: Math.min(
              loaded.progress.unlockedLevel ?? prev.unlockedLevel,
              prev.selectedLevel
            ),
          };
          engineRef.current?.setPreviewSkin(merged.selectedSkin);
          return merged;
        });
        setSettings((prev) => ({ ...prev, ...loaded.settings }));
        setCloudStatusMsg('Progress & settings restored from Cloud!');
      }
    } catch (err) {
      setCloudStatusMsg(err instanceof Error ? err.message : 'Cloud load failed');
    } finally {
      setCloudBusy(false);
    }
  }, [user]);

  const handleDeleteCloudSave = useCallback(async () => {
    if (!user) return;
    setCloudBusy(true);
    try {
      await deleteCloudSave(user);
      setProgress((prev) => ({ ...prev, lastBackupTimestamp: 0 }));
      setCloudStatusMsg('Cloud backup deleted.');
    } catch (err) {
      setCloudStatusMsg(err instanceof Error ? err.message : 'Cloud delete failed');
    } finally {
      setCloudBusy(false);
    }
  }, [user]);

  const handleSignInAndSave = useCallback(async () => {
    setCloudBusy(true);
    try {
      const signedUser = await signInWithGoogle();
      setUser(signedUser);
      await performCloudSave(signedUser, progressRef.current, settingsRef.current);
    } catch (err) {
      setCloudStatusMsg(err instanceof Error ? err.message : 'Sign-in & save failed');
      setCloudBusy(false);
    }
  }, [performCloudSave]);

  const handleUploadCustomTrack = useCallback(
    async (file: File, category: CustomMusicCategory) => {
      const dict = getTranslations(settingsRef.current.language);
      setCustomMusicError(null);
      const result = await addCustomTrack(file, category);
      if (!result.ok) {
        if (result.errorCode === 'limit') setCustomMusicError(dict.customMusicLimitErr);
        else if (result.errorCode === 'size') setCustomMusicError(dict.customMusicSizeErr);
        else setCustomMusicError(dict.customMusicTypeErr);
        return;
      }
      const updated = await listCustomTracks();
      setCustomTracks(updated);
      setSettings((prev) => ({ ...prev, activeCustomTrackId: result.track.id }));
      if (phaseRef.current === 'title') {
        audioRef.current?.startCustomPreview(result.track.id);
      }
    },
    []
  );

  const handleUpdateCustomTrackCategory = useCallback(
    async (trackId: string, category: CustomMusicCategory) => {
      const updated = await updateCustomTrackCategory(trackId, category);
      setCustomTracks(updated);
    },
    []
  );

  const handleDeleteCustomTrack = useCallback(async (trackId: string) => {
    setCustomMusicError(null);
    audioRef.current?.evictCustomTrack(trackId);
    const updated = await deleteCustomTrack(trackId);
    setCustomTracks(updated);
    setSettings((prev) =>
      prev.activeCustomTrackId === trackId ? { ...prev, activeCustomTrackId: null } : prev
    );
  }, []);

  const handlePreviewCustomTrack = useCallback((trackId: string) => {
    audioRef.current?.startCustomPreview(trackId);
  }, []);

  const handleStopCustomPreview = useCallback(() => {
    audioRef.current?.stopPreview();
  }, []);

  const handleExportBackup = useCallback(() => {
    try {
      const payload = {
        app: 'RainbowRoad3D',
        exportedAt: new Date().toISOString(),
        progress: progressRef.current,
        settings: settingsRef.current,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rainbow_road_3d_backup_${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setCloudStatusMsg('Backup exported (.json).');
    } catch {
      setCloudStatusMsg('Could not export backup.');
    }
  }, []);

  const handleImportBackup = useCallback(async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        progress?: Partial<PlayerProgress>;
        settings?: Partial<GameSettings>;
      };
      if (!parsed || !parsed.progress) {
        setCloudStatusMsg('Invalid backup JSON file.');
        return;
      }
      setProgress((prev) => {
        const next: PlayerProgress = {
          ...prev,
          ...parsed.progress,
          unlockedSkins:
            Array.isArray(parsed.progress?.unlockedSkins) && parsed.progress.unlockedSkins.length > 0
              ? parsed.progress.unlockedSkins
              : prev.unlockedSkins,
        };
        engineRef.current?.setPreviewSkin(next.selectedSkin);
        return next;
      });
      if (parsed.settings) {
        setSettings((prev) => ({
          ...prev,
          ...parsed.settings,
          keyBindings: {
            ...prev.keyBindings,
            ...(parsed.settings?.keyBindings || {}),
          },
          p2KeyBindings: {
            ...prev.p2KeyBindings,
            ...(parsed.settings?.p2KeyBindings || {}),
          },
          editorKeyBindings: {
            ...prev.editorKeyBindings,
            ...(parsed.settings?.editorKeyBindings || {}),
          },
        }));
      }
      setCloudStatusMsg('Local JSON backup imported!');
    } catch {
      setCloudStatusMsg('Could not parse backup file.');
    }
  }, []);

  const handleGenerateSyncCode = useCallback((): string => {
    return encodePortableSaveCode(progressRef.current, settingsRef.current);
  }, []);

  const handleRestoreSyncCode = useCallback(
    (rawCode: string): { ok: boolean; message: string } => {
      const decoded = decodePortableSaveCode(rawCode);
      const isIt = settingsRef.current.language === 'it';
      if (!decoded.ok) {
        if (decoded.reason === 'empty') {
          return {
            ok: false,
            message: isIt ? 'Incolla prima un Codice Sync RR3D1...' : 'Paste an RR3D1... Sync Code first.',
          };
        }
        return {
          ok: false,
          message:
            decoded.reason === 'checksum'
              ? isIt
                ? 'Codice Sync corrotto o incompleto (checksum non valido).'
                : 'Corrupted or incomplete Sync Code (checksum mismatch).'
              : isIt
                ? 'Formato Codice Sync non valido.'
                : 'Invalid Sync Code format.',
        };
      }

      setProgress((prev) => {
        const next: PlayerProgress = {
          ...prev,
          ...decoded.progress,
          unlockedSkins:
            Array.isArray(decoded.progress.unlockedSkins) && decoded.progress.unlockedSkins.length > 0
              ? decoded.progress.unlockedSkins
              : prev.unlockedSkins,
        };
        engineRef.current?.setPreviewSkin(next.selectedSkin);
        return next;
      });
      setSettings((prev) => ({
        ...prev,
        ...decoded.settings,
      }));
      const msg = isIt
        ? 'Progressi e impostazioni ripristinati dal Codice Sync!'
        : 'Progress & settings restored from Sync Code!';
      setCloudStatusMsg(msg);
      return { ok: true, message: msg };
    },
    []
  );

  const hoverSfx = useCallback(() => {
    audioRef.current?.playSfx('hover');
  }, []);

  const handleOpenCustomEditor = useCallback((lvl: CustomLevelDefinition) => {
    audioRef.current?.playSfx('click');
    const initialRing = Math.min(Math.max(4, Math.floor(lvl.lengthRings * 0.12)), lvl.lengthRings - 8);
    customEditorCursorRingRef.current = initialRing;
    setEditingCustomLevel(lvl);
    setCustomEditorCursorRing(initialRing);
    setCustomEditorRotDeg(0);
    setPhase('title');
    setOutcome(null);
    setActiveModal('custom_editor');
    engineRef.current?.enterCustomEditorPreview(lvl, initialRing);
  }, []);

  const handleUpdateEditorDraft = useCallback((nextLevel: CustomLevelDefinition) => {
    setEditingCustomLevel(nextLevel);
    engineRef.current?.enterCustomEditorPreview(nextLevel, customEditorCursorRingRef.current);
  }, []);

  const handleChangeEditorCursorRing = useCallback(
    (ring: number) => {
      if (!editingCustomLevel) return;
      const maxRing = Math.max(4, editingCustomLevel.lengthRings - 6);
      const clamped = Math.max(4, Math.min(maxRing, Math.round(ring)));
      customEditorCursorRingRef.current = clamped;
      setCustomEditorCursorRing(clamped);
      engineRef.current?.setCustomEditorCursorRing(clamped);
    },
    [editingCustomLevel]
  );

  const handleRotateEditorTunnel = useCallback((deltaRad: number) => {
    const deg = engineRef.current?.rotateCustomEditorBy(deltaRad);
    if (typeof deg === 'number') setCustomEditorRotDeg(deg);
  }, []);

  const handleResetEditorRotation = useCallback(() => {
    const deg = engineRef.current?.resetCustomEditorRotation();
    if (typeof deg === 'number') setCustomEditorRotDeg(deg);
  }, []);

  const handlePickEditor3D = useCallback((clientX: number, clientY: number): EditorPickResult | null => {
    return engineRef.current?.pickCustomEditorTarget(clientX, clientY) ?? null;
  }, []);

  const handleSaveCustomLevel = useCallback((lvl: CustomLevelDefinition) => {
    audioRef.current?.playSfx('powerup');
    setCustomLevels((prev) => upsertCustomLevel(prev, lvl));
  }, []);

  const handleSaveAndPlayCustomLevel = useCallback(
    (lvl: CustomLevelDefinition) => {
      setCustomLevels((prev) => upsertCustomLevel(prev, lvl));
      setEditingCustomLevel(null);
      startCustomRun(lvl, false);
    },
    [startCustomRun]
  );

  const handleBackFromEditor = useCallback(() => {
    audioRef.current?.playSfx('click');
    engineRef.current?.returnToTitle(progressRef.current.selectedSkin);
    setEditingCustomLevel(null);
    setActiveModal('custom_levels');
  }, []);

  const currentLevel = getLevelById(progress.selectedLevel);
  const t = getTranslations(settings.language);
  const isLight = settings.theme === 'light';
  const brightnessPct = clampBrightness(settings.brightness);

  return (
    <div
      data-testid="app-root"
      className={`relative w-full h-full overflow-hidden ${isLight ? 'bg-[#f1f5f9]' : 'bg-[#04040e]'}`}
      style={brightnessPct !== 100 ? { filter: `brightness(${brightnessPct}%)` } : undefined}
    >
      {/* Isolated 3D WebGL Viewport Container */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        aria-label={`Campo di gioco 3D Rainbow Road - ${currentLevel.name}`}
        className="fixed inset-0 z-0"
      />

      {/* Title Screen */}
      {phase === 'title' && activeModal !== 'custom_editor' && (
        <TitleMenu
          progress={progress}
          settings={settings}
          user={user}
          cloudBusy={cloudBusy}
          cloudStatusMsg={cloudStatusMsg}
          onDismissCloudMsg={() => setCloudStatusMsg(null)}
          onStartPlay={(tut) => startPlay(tut)}
          onOpenModal={(m) => {
            audioRef.current?.playSfx('click');
            if (m === 'options') setOptionsInitialTab('audio');
            setActiveModal(m);
          }}
          onHoverSfx={hoverSfx}
          onSignIn={handleSignIn}
          onSignInRedirect={handleSignInRedirect}
          onOpenCloudSyncTab={() => {
            audioRef.current?.playSfx('click');
            setOptionsInitialTab('cloud');
            setActiveModal('options');
          }}
          onToggleTheme={() =>
            handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
          }
          onQuitGame={handleRequestQuitGame}
        />
      )}

      {/* Quit Confirmation Modal ("Uscire definitivamente?") */}
      {phase === 'title' && activeModal === 'confirm_quit' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.quitConfirmTitle}
          data-testid="quit-confirm-dialog"
        >
          <div
            className={`rr-modal-pop w-full max-w-md rounded-3xl border-2 p-7 text-center shadow-2xl ${
              isLight
                ? 'border-slate-300 bg-white text-slate-900'
                : 'border-white/15 bg-[#0a0d22] text-white'
            }`}
          >
            <h2 className="text-2xl font-black tracking-wide mb-2">
              {t.quitConfirmTitle}
            </h2>
            <p className={`text-xs leading-relaxed mb-6 ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              {t.quitConfirmDesc}
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                data-testid="quit-save-exit-btn"
                disabled={cloudBusy}
                onClick={() => confirmQuitExit(true)}
                className="rr-btn-micro w-full rounded-2xl bg-emerald-500 py-3 text-sm font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {t.saveBeforeExitBtn}
              </button>
              <button
                type="button"
                data-testid="quit-confirm-btn"
                disabled={cloudBusy}
                onClick={() => confirmQuitExit(false)}
                className="rr-btn-micro w-full rounded-2xl bg-rose-600 py-3 text-sm font-black text-white hover:bg-rose-500 disabled:opacity-60"
              >
                {t.confirmQuitExitBtn}
              </button>
              <button
                type="button"
                data-testid="quit-cancel-btn"
                disabled={cloudBusy}
                onClick={() => {
                  audioRef.current?.playSfx('click');
                  setActiveModal('none');
                }}
                className={`rr-btn-micro w-full rounded-2xl border py-3 text-sm font-black ${
                  isLight
                    ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
                    : 'border-white/15 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Rainbow GAME OVER Screen (resettable only by closing app or reloading browser) */}
      {phase === 'quit' && (
        <div
          data-testid="permanent-game-over-screen"
          role="dialog"
          aria-modal="true"
          aria-label={t.sessionEnded}
          className={`fixed inset-0 z-40 flex flex-col items-center justify-center p-6 text-center select-none ${
            isLight ? 'bg-slate-100 text-slate-900' : 'bg-[#03040c] text-white'
          }`}
        >
          <div className="relative flex flex-col items-center justify-center max-w-3xl w-full">
            <svg
              viewBox="0 0 600 295"
              aria-hidden="true"
              className="w-full max-w-[560px] h-auto -mb-14 sm:-mb-20 pointer-events-none drop-shadow-[0_0_28px_rgba(244,114,182,0.45)]"
            >
              <path d="M 35 280 A 265 265 0 0 1 565 280" fill="none" stroke="#ef4444" strokeWidth="14" strokeLinecap="round" />
              <path d="M 55 280 A 245 245 0 0 1 545 280" fill="none" stroke="#f97316" strokeWidth="14" strokeLinecap="round" />
              <path d="M 75 280 A 225 225 0 0 1 525 280" fill="none" stroke="#facc15" strokeWidth="14" strokeLinecap="round" />
              <path d="M 95 280 A 205 205 0 0 1 505 280" fill="none" stroke="#22c55e" strokeWidth="14" strokeLinecap="round" />
              <path d="M 115 280 A 185 185 0 0 1 485 280" fill="none" stroke="#06b6d4" strokeWidth="14" strokeLinecap="round" />
              <path d="M 135 280 A 165 165 0 0 1 465 280" fill="none" stroke="#8b5cf6" strokeWidth="14" strokeLinecap="round" />
            </svg>

            <h1
              data-testid="rainbow-game-over-title"
              className="relative z-10 whitespace-nowrap text-5xl sm:text-7xl md:text-8xl font-black tracking-[0.12em] uppercase drop-shadow-[0_6px_26px_rgba(0,0,0,0.5)]"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, #ef4444 0%, #f97316 18%, #facc15 36%, #22c55e 54%, #06b6d4 74%, #a855f7 100%)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
              }}
            >
              {t.sessionEnded}
            </h1>

            <p className={`mt-5 max-w-md text-sm font-semibold leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              {t.permanentGameOverDesc}
            </p>
            <p className={`mt-3 text-xs font-bold tracking-wide ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {t.copyrightShort}
            </p>
          </div>
        </div>
      )}

      {/* Playing HUD */}
      {phase === 'playing' && (
        <GameHud
          hud={hud}
          progress={progress}
          settings={settings}
          isTutorial={isTutorial}
          onToggleMute={() => handleUpdateSettings({ isMuted: !settings.isMuted })}
          onTogglePause={togglePause}
          onOpenHelp={() => {
            togglePause();
            setActiveModal('help');
          }}
          onTriggerPower={() => engineRef.current?.triggerSkinPower()}
          onTouchSteer={(dir) => engineRef.current?.setTouchSteer(dir)}
          onResumeTutorial={() => engineRef.current?.resumeTutorialStep()}
        />
      )}

      {/* Pause / Game Over / Victory Modals */}
      {(phase === 'paused' || phase === 'gameover') && activeModal === 'none' && (
        <GameModals
          phase={phase}
          outcome={outcome}
          confirmResetOpen={confirmResetOpen}
          shouldShowBackupPrompt={shouldShowBackupPrompt}
          cloudSaveDoneForRun={cloudSaveDoneForRun}
          challengeLastCompletedAt={progress.challengeLastCompletedAt}
          user={user}
          cloudBusy={cloudBusy}
          language={settings.language}
          theme={settings.theme}
          onResume={togglePause}
          onRequestReset={() => setConfirmResetOpen(true)}
          onConfirmReset={handleRetryCurrent}
          onCancelReset={() => setConfirmResetOpen(false)}
          onOpenOptions={() => setActiveModal('simple_options')}
          onReturnToTitle={handleReturnToTitle}
          onRetry={handleRetryCurrent}
          onNextLevel={(lvlId) => startPlay(false, lvlId)}
          onEditCustomLevel={(customId) => {
            const target = customLevels.find((c) => c.id === customId);
            if (target) handleOpenCustomEditor(target);
          }}
          onSaveToCloudNow={() => {
            if (user) performCloudSave(user, progress, settings);
          }}
          onSkipCloudSave={() => setShouldShowBackupPrompt(false)}
          onSignInAndSave={handleSignInAndSave}
        />
      )}

      {/* Sub-Modals (Levels, Custom Levels, Custom 3D Editor, Skins, Challenges, Local 2P, Options, Help) */}
      {activeModal === 'levels' && (
        <LevelsModal
          progress={progress}
          language={settings.language}
          theme={settings.theme}
          onSelectLevel={(lvlId) => {
            audioRef.current?.playSfx('click');
            setProgress((prev) => ({ ...prev, selectedLevel: lvlId }));
          }}
          onPlayLevel={(lvlId) => startPlay(false, lvlId)}
          onOpenCustomLevels={() => {
            audioRef.current?.playSfx('click');
            setActiveModal('custom_levels');
          }}
          onClose={() => setActiveModal('none')}
          onHoverSfx={hoverSfx}
        />
      )}

      {activeModal === 'custom_levels' && (
        <CustomLevelsModal
          levels={customLevels}
          language={settings.language}
          theme={settings.theme}
          onPlayCustomLevel={(lvl) => startCustomRun(lvl, false)}
          onEditCustomLevel={handleOpenCustomEditor}
          onCreateCustomLevel={(fresh) => {
            setCustomLevels((prev) => upsertCustomLevel(prev, fresh));
            handleOpenCustomEditor(fresh);
          }}
          onDuplicateCustomLevel={(copy) => {
            audioRef.current?.playSfx('click');
            setCustomLevels((prev) => upsertCustomLevel(prev, copy));
          }}
          onDeleteCustomLevel={(id) => {
            audioRef.current?.playSfx('click');
            setCustomLevels((prev) => deleteCustomLevelById(prev, id));
          }}
          onClose={() => setActiveModal('none')}
          onHoverSfx={hoverSfx}
        />
      )}

      {activeModal === 'custom_editor' && editingCustomLevel && (
        <CustomLevelEditor
          level={editingCustomLevel}
          cursorRing={customEditorCursorRing}
          rotationDeg={customEditorRotDeg}
          editorKeyBindings={settings.editorKeyBindings || DEFAULT_SETTINGS.editorKeyBindings}
          language={settings.language}
          theme={settings.theme}
          onChangeLevel={handleUpdateEditorDraft}
          onChangeCursorRing={handleChangeEditorCursorRing}
          onRotateTunnel={handleRotateEditorTunnel}
          onResetRotation={handleResetEditorRotation}
          onPick3D={handlePickEditor3D}
          onSave={handleSaveCustomLevel}
          onSaveAndPlay={handleSaveAndPlayCustomLevel}
          onBackToList={handleBackFromEditor}
        />
      )}

      {activeModal === 'skins' && (
        <SkinsModal
          progress={progress}
          shaderQuality={settings.shaderQuality}
          language={settings.language}
          theme={settings.theme}
          onSelectSkin={handleSelectSkin}
          onInspectSkin={handleInspectSkin}
          onUnlockSkin={handleUnlockSkin}
          onClose={() => {
            engineRef.current?.setPreviewSkin(progressRef.current.selectedSkin);
            setActiveModal('none');
          }}
          onHoverSfx={hoverSfx}
        />
      )}

      {activeModal === 'challenges' && (
        <ChallengeModal
          progress={progress}
          language={settings.language}
          theme={settings.theme}
          onStartChallenge={startChallenge}
          onClose={() => setActiveModal('none')}
          onHoverSfx={hoverSfx}
        />
      )}

      {activeModal === 'local2p' && (
        <LocalMultiplayerModal
          progress={progress}
          settings={settings}
          onStartInfinite2P={startLocal2P}
          onClose={() => setActiveModal('none')}
          onHoverSfx={hoverSfx}
        />
      )}

      {activeModal === 'simple_options' && (
        <SimpleSettingsModal
          settings={settings}
          customTracks={customTracks}
          onUpdateSettings={handleUpdateSettings}
          onBackToPause={() => setActiveModal('none')}
          onResume={togglePause}
          onHoverSfx={hoverSfx}
        />
      )}

      {activeModal === 'options' && (
        <OptionsModal
          settings={settings}
          progress={progress}
          user={user}
          cloudBusy={cloudBusy}
          cloudStatusMsg={cloudStatusMsg}
          customTracks={customTracks}
          customMusicError={customMusicError}
          initialTab={optionsInitialTab}
          onUpdateSettings={handleUpdateSettings}
          onPreviewMusic={(style: MusicStyleId) => audioRef.current?.startPreview(style)}
          onUploadCustomTrack={handleUploadCustomTrack}
          onUpdateCustomTrackCategory={handleUpdateCustomTrackCategory}
          onDeleteCustomTrack={handleDeleteCustomTrack}
          onPreviewCustomTrack={handlePreviewCustomTrack}
          onStopCustomPreview={handleStopCustomPreview}
          onSignIn={handleSignIn}
          onSignInRedirect={handleSignInRedirect}
          onSignOut={handleSignOut}
          onManualCloudSave={() => {
            if (user) performCloudSave(user, progress, settings);
          }}
          onManualCloudLoad={handleManualCloudLoad}
          onDeleteCloudSave={handleDeleteCloudSave}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onGenerateSyncCode={handleGenerateSyncCode}
          onRestoreSyncCode={handleRestoreSyncCode}
          onClose={() => {
            audioRef.current?.stopPreview();
            setActiveModal('none');
          }}
          onHoverSfx={hoverSfx}
        />
      )}

      {activeModal === 'help' && (
        <HelpModal
          language={settings.language}
          theme={settings.theme}
          onClose={() => setActiveModal('none')}
          onStartTutorial={() => startPlay(true)}
          onHoverSfx={hoverSfx}
        />
      )}

      {/* Seamless Theme-Colored Level Transition Overlay */}
      <LevelTransitionOverlay
        level={transitionState?.level ?? null}
        transitionKey={transitionState?.key ?? 0}
        language={settings.language}
        theme={settings.theme}
      />

      {/* Starburst Click Sparkles across Menus & Modals */}
      <MenuClickSparks enabled={phase !== 'playing' || activeModal !== 'none'} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RainbowRoadApp />
    </ErrorBoundary>
  );
}
