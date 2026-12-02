import {
  ChallengeCadence,
  ChallengeDifficulty,
  CustomMusicCategory,
  LanguageCode,
  SkinId,
} from './types';

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  rtl?: boolean;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', nativeName: 'English', englishName: 'English (Primary)' },
  { code: 'zh', nativeName: '中文 (简体)', englishName: 'Chinese (Simplified)' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', rtl: true },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese' },
  { code: 'fr', nativeName: 'Français', englishName: 'French' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian' },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish' },
  { code: 'vi', nativeName: 'Tiếng Việt', englishName: 'Vietnamese' },
  { code: 'id', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian' },
];

export const VALID_LANGUAGE_CODES: LanguageCode[] = SUPPORTED_LANGUAGES.map((l) => l.code);

export interface UiDictionary {
  playNow: string;
  enterKey: string;
  levels: string;
  skins: string;
  challenges: string;
  customLevelsBtn: string;
  settings: string;
  local2p: string;
  tutorialBot: string;
  quitGame: string;
  help: string;
  equippedPower: string;
  levelLabel: string;
  skinAndPower: string;
  titleHint: string;
  signInCloud: string;
  connecting: string;
  cloudPilot: string;
  autoTag: string;
  manualTag: string;
  darkTone: string;
  lightTone: string;
  themeLabel: string;
  languageLabel: string;
  close: string;

  copyrightShort: string;
  copyrightTitle: string;
  copyrightBody: string;

  sessionEnded: string;
  sessionEndedDesc: string;
  reopenGame: string;
  quitConfirmTitle: string;
  quitConfirmDesc: string;
  saveBeforeExitBtn: string;
  confirmQuitExitBtn: string;
  permanentGameOverDesc: string;

  settingsTitle: string;
  settingsSubtitle: string;
  tabAudio: string;
  tabCustomMusic: string;
  tabGraphics: string;
  tabControls: string;
  tabCloud: string;
  closeAndSave: string;

  appearanceLanguageTitle: string;
  appearanceLanguageDesc: string;
  themeDarkBtn: string;
  themeLightBtn: string;

  proceduralSoundtrack: string;
  previewBtn: string;
  customMusicBannerTitle: string;
  customMusicBannerDesc: string;
  openCustomMusicBtn: string;
  audioOn: string;
  audioOff: string;
  reverbLabel: string;
  masterVol: string;
  musicVol: string;
  sfxVol: string;
  usingCustomTrackBadge: string;
  switchToProcedural: string;

  customMusicTitle: string;
  customMusicDesc: string;
  importTrackBtn: string;
  slotsUsed: string;
  noCustomTracks: string;
  activeTrackLabel: string;
  useTrackBtn: string;
  previewTrackBtn: string;
  stopPreviewBtn: string;
  removeTrackBtn: string;
  customCategoryLabel: string;
  customCategoryAll: string;
  customCategories: Record<CustomMusicCategory, string>;
  customMusicLimitErr: string;
  customMusicTypeErr: string;
  customMusicSizeErr: string;

  graphicsPreset: string;
  presetLow: string;
  presetMedium: string;
  presetHigh: string;
  presetUltra: string;
  shaderQuality: string;
  particleDensity: string;
  renderScale: string;
  starDensity: string;
  cameraFov: string;
  vsyncLabel: string;
  vsyncOn: string;
  vsyncOff: string;
  vsyncAdaptive: string;
  vsyncHint: string;
  showFps: string;
  cameraShake: string;
  brightnessLabel: string;
  brightnessHint: string;
  brightnessResetBtn: string;

  p1ControlsTitle: string;
  p1ControlsDesc: string;
  p2ControlsTitle: string;
  p2ControlsDesc: string;
  editorControlsTitle: string;
  editorControlsDesc: string;
  editorMoveForward: string;
  editorMoveBackward: string;
  editorRotateLeft: string;
  editorRotateRight: string;
  resetDefaults: string;
  steerLeft: string;
  steerRight: string;
  activatePower: string;
  pauseGame: string;
  pressKey: string;

  cloudAccountTitle: string;
  connectedAs: string;
  notConnected: string;
  disconnect: string;
  signInGoogle: string;
  signInRedirectBtn: string;
  openNewTabBtn: string;
  popupBlockedHint: string;
  exportSaveBtn: string;
  importSaveBtn: string;
  lastBackup: string;
  neverBackedUp: string;
  autoSaveTitle: string;
  autoSaveDesc: string;
  active: string;
  inactive: string;
  backupFreqLabel: string;
  saveNow: string;
  loadCloud: string;
  deleteBackup: string;
  portableSyncTitle: string;
  portableSyncDesc: string;
  copySyncCodeBtn: string;
  restoreSyncCodeBtn: string;
  syncCodePlaceholder: string;
  openLocalSaveBtn: string;
  vercelSetupTitle: string;
  vercelSetupDesc: string;
  copyHostBtn: string;
  openFirebaseDomainsBtn: string;
  sameOriginRedirectToggle: string;
  sameOriginRedirectHint: string;

  paused: string;
  resume: string;
  restartRun: string;
  mainMenu: string;
  simpleSettingsTitle: string;
  simpleSettingsSubtitle: string;
  simpleSettingsBtn: string;
  backToPauseBtn: string;
  tutorialPowersDisabledHint: string;
  confirmRestartTitle: string;
  confirmRestartDesc: string;
  yesRestart: string;
  cancel: string;
  victory: string;
  wipeout: string;
  tutorialCompleted: string;
  tutorialStopped: string;
  challengeCleared: string;
  nextLevel: string;
  retry: string;
  replay: string;
  rematch: string;
  progressLabel: string;
  distanceLabel: string;
  shardsLabel: string;

  // Modals: Levels, Skins, Challenges, Local 2P, Help
  levelsTitle: string;
  levelsSubtitle: string;
  selectBtn: string;
  selectedBtn: string;
  startBtn: string;
  completePrevLevel: string;
  lengthLabel: string;
  baseSpeedLabel: string;
  recordLabel: string;

  skinsTitle: string;
  skinsSubtitle: string;
  activeBadge: string;
  unlockedBadge: string;
  locked3dBadge: string;
  activePowerLabel: string;
  cooldownLabel: string;
  skinEquippedBtn: string;
  equipSkinBtn: string;
  unlockNowBtn: string;
  needShardsLabel: string;
  orCompleteLevel: string;

  challengesTitle: string;
  challengesSubtitle: string;
  filterAll: string;
  filterClassic: string;
  filterDaily: string;
  filterWeekly: string;
  cadenceClassic: string;
  cadenceDaily: string;
  cadenceWeekly: string;
  completedBadge: string;
  startChallengeBtn: string;
  replayChallengeBtn: string;
  retryInLabel: string;
  unlimitedRetriesHint: string;
  challengeCompletedLockedBadge: string;

  local2pTitle: string;
  local2pSubtitle: string;
  infiniteRecordLabel: string;
  p1LeftLabel: string;
  p2RightLabel: string;
  steerLabel: string;
  powerLabel: string;
  shardsSharedHint: string;
  startLocal2pBtn: string;

  helpTitle: string;
  helpSubtitle: string;
  helpGotIt: string;
  helpStartTutorial: string;
  helpQuickStartTitle: string;
  helpQuickStep1Title: string;
  helpQuickStep1Desc: string;
  helpQuickStep2Title: string;
  helpQuickStep2Desc: string;
  helpQuickStep3Title: string;
  helpQuickStep3Desc: string;
  helpCustomEditorTitle: string;
  helpCustomEditorBullets: string[];
  helpSaveSimpleTitle: string;
  helpSaveSimpleDesc: string;
  helpSaveDetailsTitle: string;
  helpSaveDetailsDesc: string;
  helpSaveSchemaCards: {
    id: 'local' | 'sync' | 'json' | 'cloud';
    badge: string;
    title: string;
    howLabel: string;
    how: string;
    whenLabel: string;
    when: string;
  }[];
  helpSaveFlowSummary: string;

  // HUD & Cutscene
  shieldReady: string;
  powerReady: string;
  activeState: string;
  expiringState: string;
  cutsceneLabel: string;
  sectorLabel: string;
  tutorialAutopilotActive: string;
  bridgeHudLabel: string;
  dodgeHudLabel: string;
  continueSpaceBtn: string;

  // Custom Levels & Editor
  customLevelsTitle: string;
  customLevelsSubtitle: string;
  customNewTrackBtn: string;
  customEditBtn: string;
  customDuplicateBtn: string;
  customDeleteBtn: string;
  customImportCodePlaceholder: string;
  customImportBtn: string;
  customCopyCodeBtn: string;
  customEditorTitle: string;
  customEditorHint3d: string;
  customSaveBtn: string;
  customSavePlayBtn: string;
  customBackToListBtn: string;
  customTrackNameLabel: string;
  customLengthLabel: string;
  customSpeedLabel: string;
  customThemeLabel: string;
  customRingCursorLabel: string;
  customToolSelectMove: string;
  customToolSolid: string;
  customToolHole: string;
  customToolBoost: string;
  customToolArch: string;
  customSelectedLabel: string;
  customClickMoveHint: string;
  customMoveSelectionBtn: string;
  customDeleteSelectionBtn: string;
  customCodeCopied: string;
  customTunnelRotationLabel: string;
  customPaletteBtn: string;
  customColorPickerLabel: string;
  customWindowTitle: string;
  customWindowResetSize: string;
  customWindowMaximize: string;
  customWindowRestore: string;
  customWindowResizeHint: string;

  skinCutsceneCallout: Record<SkinId, string>;
  difficultyLabels: Record<ChallengeDifficulty, string>;
  cadenceLabels: Record<ChallengeCadence, string>;
}

const EN: UiDictionary = {
  playNow: 'PLAY NOW',
  enterKey: 'ENTER',
  levels: 'Levels',
  skins: 'Skins',
  challenges: 'Challenges',
  customLevelsBtn: 'Custom Levels',
  settings: 'Settings',
  local2p: 'Local 2P · Infinite',
  tutorialBot: 'Tutorial Bot',
  quitGame: 'Quit Game',
  help: 'HELP',
  equippedPower: 'Equipped Power',
  levelLabel: 'Level',
  skinAndPower: 'Skin & Power',
  titleHint: 'A / D or Arrows Steer · Space / E Skin Power · Esc / P Pause · ? Help',
  signInCloud: 'Cloud Sign In',
  connecting: 'Connecting...',
  cloudPilot: 'Cloud Pilot',
  autoTag: 'AUTO',
  manualTag: 'MANUAL',
  darkTone: 'Dark Tone',
  lightTone: 'Light Tone',
  themeLabel: 'Interface Tone',
  languageLabel: 'Language',
  close: 'Close',

  copyrightShort: '© 2026 Mattia Colaleo & Rainbow Road 3D Studio · All Rights Reserved · Original IP',
  copyrightTitle: 'Copyright & Intellectual Property Rights',
  copyrightBody:
    '© 2026 Mattia Colaleo & Rainbow Road 3D Studio. All Rights Reserved. All original concepts, game mechanics, shader skin abilities, cutscene choreography, level palettes, and audio systems are protected intellectual property. Unauthorized copying, cloning, or redistribution is strictly prohibited.',

  sessionEnded: 'GAME OVER',
  sessionEndedDesc: 'Exit confirmed. To reset the game, close the application or reload the website.',
  reopenGame: 'REOPEN GAME',
  quitConfirmTitle: 'Quit permanently?',
  quitConfirmDesc: 'Do you want to save your progress before leaving? Once confirmed, you can only reset by closing the app or reloading the website.',
  saveBeforeExitBtn: 'Save Before Exiting',
  confirmQuitExitBtn: 'Quit Permanently',
  permanentGameOverDesc: 'Exit confirmed. To reset the game, close the application or reload the website.',

  settingsTitle: 'ADVANCED SETTINGS',
  settingsSubtitle: 'World languages, Light/Dark tone, procedural & custom music, WebGL graphics, controls, and Cloud Save',
  tabAudio: 'Audio',
  tabCustomMusic: 'Custom Music',
  tabGraphics: 'Graphics',
  tabControls: 'Controls',
  tabCloud: 'Cloud Save',
  closeAndSave: 'CLOSE & SAVE SETTINGS',

  appearanceLanguageTitle: 'Language & Interface Tone',
  appearanceLanguageDesc: 'Switch interface between Dark (Black) and Light (White) tone or choose a world language',
  themeDarkBtn: 'Dark Tone (Black)',
  themeLightBtn: 'Light Tone (White)',

  proceduralSoundtrack: 'Procedural Soundtrack Style',
  previewBtn: 'Preview Track',
  customMusicBannerTitle: 'Want your favorite music inside the game?',
  customMusicBannerDesc:
    'Import up to 5 custom audio tracks (MP3, WAV, OGG, FLAC, AAC, M4A, OPUS, WebM, AIFF, MP4) sorted by category.',
  openCustomMusicBtn: 'Open Custom Music (Max 5)',
  audioOn: 'AUDIO ON',
  audioOff: 'AUDIO MUTED',
  reverbLabel: 'Spatial Synth Reverb',
  masterVol: 'Master Volume',
  musicVol: 'Music Volume',
  sfxVol: 'Sound Effects (SFX)',
  usingCustomTrackBadge: 'CUSTOM TRACK ACTIVE',
  switchToProcedural: 'Use Built-in Synth',

  customMusicTitle: 'CUSTOM MUSIC STUDIO (MAX 5 TRACKS)',
  customMusicDesc:
    'Import up to 5 personal audio tracks (MP3, WAV, OGG, FLAC, AAC, M4A, OPUS, WebM, AIFF, MP4) with clean zero-echo playback. Organize by category and remove anytime.',
  importTrackBtn: 'Import Music File',
  slotsUsed: 'Slots Used',
  noCustomTracks: 'No custom tracks imported yet. Choose a category and add your favorite song (max 5).',
  activeTrackLabel: 'ACTIVE IN GAME',
  useTrackBtn: 'Use in Game',
  previewTrackBtn: 'Play',
  stopPreviewBtn: 'Stop',
  removeTrackBtn: 'Remove',
  customCategoryLabel: 'Music Category',
  customCategoryAll: 'All',
  customCategories: {
    boss: 'Boss / Chiptune',
    phonk: 'Phonk / Funk',
    edm: 'EDM / Hyper',
    synthwave: 'Synthwave',
    rock: 'Rock / Metal',
    chill: 'Chill / Ambient',
    other: 'Other',
  },
  customMusicLimitErr: 'Limit reached: maximum 5 custom tracks allowed. Remove one first.',
  customMusicTypeErr:
    'Unsupported file format. Select an audio file (MP3, WAV, OGG, FLAC, AAC, M4A, OPUS, WebM, AIFF, MP4).',
  customMusicSizeErr: 'File is too large (max 25 MB per track).',

  graphicsPreset: 'Graphics Quality Preset',
  presetLow: 'Low',
  presetMedium: 'Medium',
  presetHigh: 'High',
  presetUltra: 'Ultra',
  shaderQuality: 'Sphere Shader Quality',
  particleDensity: 'Particle Density',
  renderScale: 'Render Resolution Scale',
  starDensity: 'Background Star Density',
  cameraFov: 'Camera Field of View (FOV)',
  vsyncLabel: 'V-Sync (Frame Synchronization)',
  vsyncOn: 'ON',
  vsyncOff: 'OFF',
  vsyncAdaptive: 'ADAPTIVE',
  vsyncHint: 'ON smooths to monitor Hz · OFF low-latency raw pacing · ADAPTIVE auto-tunes Hz & stops stutter',
  showFps: 'Show FPS Counter In-Game',
  cameraShake: 'Camera Impact Shake',
  brightnessLabel: 'Screen Brightness',
  brightnessHint: 'Adjusts full-screen brightness (70% - 130%) across the 3D tunnel and menus.',
  brightnessResetBtn: 'Reset 100%',

  p1ControlsTitle: 'Player 1 (Singleplayer & Local 2P)',
  p1ControlsDesc: 'Click any action, then press a new key on your keyboard.',
  p2ControlsTitle: 'Player 2 (Local 2P · Infinite Mode)',
  p2ControlsDesc: 'Customize dedicated keys for Player 2 on the same keyboard.',
  editorControlsTitle: 'Custom Level Editor Navigation (3D Studio)',
  editorControlsDesc: 'Customize the keys used to move forward/backward inside the tunnel and rotate left/right.',
  editorMoveForward: 'Move Forward in Tunnel',
  editorMoveBackward: 'Move Backward in Tunnel',
  editorRotateLeft: 'Rotate Tunnel Left',
  editorRotateRight: 'Rotate Tunnel Right',
  resetDefaults: 'Reset Defaults',
  steerLeft: 'Steer Left',
  steerRight: 'Steer Right',
  activatePower: 'Activate Skin Power',
  pauseGame: 'Pause Game',
  pressKey: 'PRESS A KEY...',

  cloudAccountTitle: 'Cloud Account (Firebase)',
  connectedAs: 'Signed in as',
  notConnected: 'Not signed in: connect with Google to enable cloud saves.',
  disconnect: 'Sign Out',
  signInGoogle: 'Sign In with Google',
  signInRedirectBtn: 'Sign In via Redirect',
  openNewTabBtn: 'Open App in Full Tab',
  popupBlockedHint: 'If the Google tab closed right away inside an embedded preview frame, open the app in a full browser tab, try Redirect Sign-In, or export a local backup file.',
  exportSaveBtn: 'Export Backup (.json)',
  importSaveBtn: 'Import Backup',
  lastBackup: 'Last cloud backup',
  neverBackedUp: 'Never',
  autoSaveTitle: 'Automatic Cloud Save',
  autoSaveDesc: 'Off by default: choose whether to auto-save or confirm manually after runs.',
  active: 'ENABLED',
  inactive: 'DISABLED',
  backupFreqLabel: 'Manual Backup Prompt Frequency (when Auto-Save is OFF)',
  saveNow: 'Save to Cloud Now',
  loadCloud: 'Load from Cloud',
  deleteBackup: 'Delete Backup',
  portableSyncTitle: 'Portable Save & Sync (Ad-Blocker & Non-Google Safe)',
  portableSyncDesc:
    'Your progress auto-saves locally & syncs across open tabs on this site. Copy a Sync Code to move your shards, skins, levels, and settings to ANY other account, browser, or external website — works even with ad-blockers!',
  copySyncCodeBtn: 'Copy Sync Code',
  restoreSyncCodeBtn: 'Restore Code',
  syncCodePlaceholder: 'Paste RR3D1... sync code here',
  openLocalSaveBtn: 'Save Without Google',
  vercelSetupTitle: 'Vercel / GitHub Deploy · Google Login Setup',
  vercelSetupDesc:
    'vercel.json is already configured (/__/auth proxy + popup headers). On a new Vercel URL, add this host to Firebase Authorized Domains so Sign In with Google works:',
  copyHostBtn: 'Copy Host',
  openFirebaseDomainsBtn: 'Firebase Authorized Domains',
  sameOriginRedirectToggle: 'Vercel Same-Origin Redirect Proxy',
  sameOriginRedirectHint:
    'Uses https://<host>/__/auth/handler (requires adding this Redirect URI in Google Cloud OAuth Client too).',

  paused: 'PAUSED',
  resume: 'RESUME',
  restartRun: 'Restart Run',
  mainMenu: 'Main Menu',
  simpleSettingsTitle: 'SIMPLE SETTINGS',
  simpleSettingsSubtitle: 'Quick in-run audio, camera & tone controls',
  simpleSettingsBtn: 'Simple Settings',
  backToPauseBtn: 'Back to Pause',
  tutorialPowersDisabledHint: 'Disabled in Tutorial',
  confirmRestartTitle: 'RESTART RUN?',
  confirmRestartDesc: 'Current run progress will be lost.',
  yesRestart: 'YES, RESTART',
  cancel: 'CANCEL',
  victory: 'VICTORY!',
  wipeout: 'WIPEOUT!',
  tutorialCompleted: 'TUTORIAL COMPLETE!',
  tutorialStopped: 'TUTORIAL STOPPED',
  challengeCleared: 'CHALLENGE CLEARED!',
  nextLevel: 'Next Level',
  retry: 'Retry',
  replay: 'Replay',
  rematch: 'Rematch',
  progressLabel: 'Progress',
  distanceLabel: 'Distance',
  shardsLabel: 'Shards',

  levelsTitle: 'LEVEL SELECTION',
  levelsSubtitle: 'Each track highlights a dominant cosmic color: reach 100% to unlock the next sector',
  selectBtn: 'Select',
  selectedBtn: 'Selected',
  startBtn: 'Start',
  completePrevLevel: 'Complete Level',
  lengthLabel: 'Length',
  baseSpeedLabel: 'Base Speed',
  recordLabel: 'Best',

  skinsTitle: 'SKIN GARAGE & 3D PREVIEW',
  skinsSubtitle: 'Select any skin — even locked ones — to inspect its rotating 3D model and shader details before unlocking',
  activeBadge: 'ACTIVE',
  unlockedBadge: 'UNLOCKED',
  locked3dBadge: 'LOCKED 3D PREVIEW',
  activePowerLabel: 'Active Power',
  cooldownLabel: 'Cooldown',
  skinEquippedBtn: 'SKIN EQUIPPED',
  equipSkinBtn: 'EQUIP THIS SKIN',
  unlockNowBtn: 'UNLOCK NOW',
  needShardsLabel: 'Need',
  orCompleteLevel: 'or Complete Level',

  challengesTitle: 'COSMIC CHALLENGES',
  challengesSubtitle: 'Classic always open, Daily (1x/day) and Weekly (1x/week). Retry unlimited times on loss: the timer starts only upon victory!',
  filterAll: 'All',
  filterClassic: 'Classic (Always)',
  filterDaily: 'Daily (1x/day)',
  filterWeekly: 'Weekly (1x/wk)',
  cadenceClassic: 'CLASSIC · Always Active',
  cadenceDaily: 'DAILY · 1x/Day',
  cadenceWeekly: 'WEEKLY · 1x/Week',
  completedBadge: 'COMPLETED',
  startChallengeBtn: 'START CHALLENGE',
  replayChallengeBtn: 'REPLAY CHALLENGE',
  retryInLabel: 'NEXT IN',
  unlimitedRetriesHint: 'Unlimited retries on loss',
  challengeCompletedLockedBadge: 'COOLDOWN ACTIVE',

  local2pTitle: 'LOCAL 2P · INFINITE MODE',
  local2pSubtitle: 'Split-screen endless race on the same keyboard: survive farther than your rival!',
  infiniteRecordLabel: 'Infinite Record',
  p1LeftLabel: 'Player 1 (Left)',
  p2RightLabel: 'Player 2 (Right)',
  steerLabel: 'Steer',
  powerLabel: 'Power',
  shardsSharedHint: 'Shards collected by both players add to your profile!',
  startLocal2pBtn: 'START 2P INFINITE DUEL',

  helpTitle: 'BEGINNER GUIDE & HELP',
  helpSubtitle: 'Everything explained simply: how to play, powers, Custom Level Studio, Local 2P, and saving progress',
  helpGotIt: 'GOT IT',
  helpStartTutorial: 'START AUTOPILOT TUTORIAL',
  helpQuickStartTitle: 'Quick Start — How to Play in 3 Simple Steps',
  helpQuickStep1Title: '1. Press PLAY NOW (or try Tutorial Bot)',
  helpQuickStep1Desc: 'Pick a sector in Levels or start immediately. Your sphere rolls forward inside a 3D cosmic tunnel — your goal is to reach 100% without falling into holes!',
  helpQuickStep2Title: '2. Steer Around Holes & Trigger Your Power',
  helpQuickStep2Desc: 'Use A / D or Left / Right Arrows to spin the tunnel beneath you. Press SPACE or E to unleash your equipped Skin Power & anime cutscene.',
  helpQuickStep3Title: '3. Collect Shards & Explore Every Mode',
  helpQuickStep3Desc: 'Grab golden Shards & glowing power-ups to unlock 9 Skins, 12 Levels, Daily/Weekly Challenges, 2-Player Split-Screen, or build tracks in Custom Levels.',
  helpCustomEditorTitle: 'Custom Levels & 3D Tunnel Studio',
  helpCustomEditorBullets: [
    'Open Custom Levels from the main menu to edit an existing track or create a brand-new one.',
    'Choose any tunnel color with the Tunnel Color Palette & custom color picker in the top bar.',
    'Move forward/backward with the Mouse Wheel or your Editor keys (default W / S), and rotate the tunnel with Arrow Left / Arrow Right (rebindable in Settings → Controls).',
    'Select a tool (Hole, Turbo Pad, Shield, Nova, Shard...) and click directly on the 3D tunnel or the 16-lane grid. Drag the edges/corners of the Editor window to resize width & height freely!',
  ],
  helpSaveSimpleTitle: 'Saving Progress (With or Without Google)',
  helpSaveSimpleDesc: 'Your game saves automatically on this device. Here is a schematic overview of all 4 save methods available in Settings → Cloud Save:',
  helpSaveDetailsTitle: 'Detailed Guide to Game Save Types',
  helpSaveDetailsDesc:
    '1. Local Browser Auto-Save: Automatically stores your shards, skins, and levels in your browser local storage on every run.\n' +
    '2. Portable Sync Code: Generates an encrypted text code (RR3D1...) that you can copy and paste into any other browser, website, or ad-blocker environment to instantly restore your full progress.\n' +
    '3. Export/Import JSON Backup: Downloads a complete .json file of your profile that you can securely keep and re-upload anytime.\n' +
    '4. Firebase Cloud Save: Connects with Google Sign-In to back up your progress across devices via secure cloud Firestore sync.',
  helpSaveSchemaCards: [
    {
      id: 'local',
      badge: 'AUTOMATIC · OFFLINE',
      title: '1. Local Auto-Save & Tab Sync',
      howLabel: 'How it works',
      how: 'Saves Shards, Skins, Levels, Challenges & Settings inside this browser automatically after every run, and syncs live across open tabs on the same site.',
      whenLabel: 'Best for',
      when: 'Everyday play on this device — works 100% even with Ad-Blockers and without logging in (cleared only if you wipe site data or use Incognito).',
    },
    {
      id: 'sync',
      badge: 'PORTABLE · ANTI-ADBLOCK',
      title: '2. Portable Sync Code (RR3D1...)',
      howLabel: 'How it works',
      how: 'In Settings → Cloud Save, click "Copy Sync Code" to pack your whole profile into a checksum-verified text code, then paste it anywhere via "Restore Code".',
      whenLabel: 'Best for',
      when: 'Moving progress to another browser, another account, or a different URL/site without Google login or when Ad-Blockers block popups.',
    },
    {
      id: 'json',
      badge: 'FILE BACKUP · PERMANENT',
      title: '3. Export / Import Backup (.json)',
      howLabel: 'How it works',
      how: 'Downloads a standalone .json file with your full profile and settings. Click "Import Backup" anytime to reload that file back into the game.',
      whenLabel: 'Best for',
      when: 'Safe long-term offline storage on your PC/phone, USB backups, or before clearing browser cache/changing devices.',
    },
    {
      id: 'cloud',
      badge: 'ONLINE · GOOGLE ACCOUNT',
      title: '4. Firebase Cloud Save (Google)',
      howLabel: 'How it works',
      how: 'Sign in with Google (Popup or Redirect) to save to Firestore. Manual mode lets you save/load anytime; Auto-Save syncs after each run automatically.',
      whenLabel: 'Best for',
      when: 'Multi-device online sync with your Google account (on external Vercel hosts, add your domain in Firebase Authorized Domains).',
    },
  ],
  helpSaveFlowSummary: 'Quick Rule: Auto-Save keeps you safe locally → use Sync Code or .json to move anywhere without Google → add Google Cloud Save for automatic multi-device backup.',

  shieldReady: 'SHIELD READY',
  powerReady: 'READY',
  activeState: 'ACTIVE',
  expiringState: 'ENDING',
  cutsceneLabel: 'ULTIMATE SKILL CUTSCENE',
  sectorLabel: 'SECTOR',
  tutorialAutopilotActive: 'AUTOPILOT TUTORIAL ACTIVE',
  bridgeHudLabel: 'COSMIC BRIDGE (NO HOLES)',
  dodgeHudLabel: 'AUTO DODGE',
  continueSpaceBtn: 'CONTINUE (SPACE)',

  customLevelsTitle: 'CUSTOM TRACK STUDIO',
  customLevelsSubtitle: 'Create, edit, move tunnel pieces & power-ups, or share custom 3D levels via code',
  customNewTrackBtn: 'New Custom Track',
  customEditBtn: 'Edit',
  customDuplicateBtn: 'Duplicate',
  customDeleteBtn: 'Delete',
  customImportCodePlaceholder: 'Paste RR3DL1... level code',
  customImportBtn: 'Import Code',
  customCopyCodeBtn: 'Copy Level Code',
  customEditorTitle: 'CUSTOM 3D TUNNEL EDITOR',
  customEditorHint3d:
    'Wheel: Move Forward/Back · ← / →: Rotate Tunnel · Click 3D tunnel or grid to place & move',
  customSaveBtn: 'Save',
  customSavePlayBtn: 'Save & Play',
  customBackToListBtn: 'Back',
  customTrackNameLabel: 'Track Name',
  customLengthLabel: 'Rings',
  customSpeedLabel: 'Speed',
  customThemeLabel: 'Theme',
  customRingCursorLabel: 'Ring View',
  customToolSelectMove: 'Select / Move',
  customToolSolid: 'Solid Tile',
  customToolHole: 'Hole Gap',
  customToolBoost: 'Turbo Pad',
  customToolArch: 'Ring Arch',
  customSelectedLabel: 'Selected',
  customClickMoveHint: 'Click destination cell/3D tile or use arrows to move',
  customMoveSelectionBtn: 'Move',
  customDeleteSelectionBtn: 'Remove',
  customCodeCopied: 'Level code copied!',
  customTunnelRotationLabel: 'Tunnel Roll',
  customPaletteBtn: 'Color Palette',
  customColorPickerLabel: 'Custom Hex Color',
  customWindowTitle: 'EDITOR CONTROLS & GRID',
  customWindowResetSize: 'Reset Size',
  customWindowMaximize: 'Maximize',
  customWindowRestore: 'Restore',
  customWindowResizeHint: 'Drag edges or corners to resize',

  skinCutsceneCallout: {
    prism: 'PRISM BREAK · PHOTON LEAP!',
    sakura: 'SAKURA STORM · PETAL GUARD!',
    solar: 'SOLAR ERUPTION · FLAME SHIELD!',
    aurora: 'BOREALIS SURGE · MAGNETIC WAKE!',
    chronos: 'HYPER REFLEX · ZERO-HIT DODGE!',
    magnetar: 'QUANTUM PULL · MAGNETIC PULSE!',
    zenith: 'MACH OVERDRIVE · HYPERSPACE DASH!',
    omega: 'SINGULARITY TEAR · RIFT WARP!',
    celestial: 'SERAPH ASCENSION · DIVINE GRACE!',
  },
  difficultyLabels: {
    FACILE: 'EASY',
    MEDIA: 'MEDIUM',
    DIFFICILE: 'HARD',
    ESTREMA: 'EXTREME',
  },
  cadenceLabels: {
    classic: 'CLASSIC',
    daily: 'DAILY',
    weekly: 'WEEKLY',
  },
};

const TRANSLATIONS: Record<LanguageCode, Partial<UiDictionary>> = {
  en: EN,
  it: {
    playNow: 'GIOCA ORA',
    enterKey: 'INVIO',
    levels: 'Livelli',
    skins: 'Skin',
    challenges: 'Sfide',
    customLevelsBtn: 'Livelli Custom',
    settings: 'Impostazioni',
    local2p: 'Locale 2P · Infinite',
    tutorialBot: 'Tutorial Bot',
    quitGame: 'Esci dal Gioco',
    help: 'HELP',
    equippedPower: 'Potere Equipaggiato',
    levelLabel: 'Livello',
    skinAndPower: 'Skin & Potere',
    titleHint: 'A / D o Frecce Sterza · Spazio / E Potere Skin · Esc / P Pausa · ? Help',
    signInCloud: 'Accedi Cloud Save',
    connecting: 'Connessione...',
    cloudPilot: 'Pilota Cloud',
    manualTag: 'MANUALE',
    darkTone: 'Tono Scuro',
    lightTone: 'Tono Chiaro',
    themeLabel: 'Tono Interfaccia',
    languageLabel: 'Lingua',
    close: 'Chiudi',
    copyrightShort: '© 2026 Mattia Colaleo & Rainbow Road 3D Studio · Tutti i Diritti Riservati · IP Originale',
    copyrightTitle: 'Diritti d’Autore e Protezione Concetti Originali',
    copyrightBody:
      '© 2026 Mattia Colaleo & Rainbow Road 3D Studio. Tutti i diritti riservati. Idee originali, meccaniche di gioco, poteri shader delle skin, regia cutscene, livelli e audio procedurale sono proprietà intellettuale protetta. È vietata la copia, clonazione o ridistribuzione non autorizzata.',
    sessionEnded: 'GAME OVER',
    sessionEndedDesc: 'Uscita confermata. Puoi resettare soltanto chiudendo l’applicazione o riavviando il sito web.',
    reopenGame: 'RIAPRI GIOCO',
    quitConfirmTitle: 'Uscire definitivamente?',
    quitConfirmDesc: 'Vuoi salvare i progressi prima di uscire? Una volta confermata l’uscita, potrai resettare soltanto chiudendo l’applicazione o riavviando il sito web.',
    saveBeforeExitBtn: 'Salva prima di uscire',
    confirmQuitExitBtn: 'Esci definitivamente',
    permanentGameOverDesc: 'Uscita confermata. Puoi resettare il gioco soltanto chiudendo l’applicazione o riavviando il sito web.',
    settingsTitle: 'IMPOSTAZIONI AVANZATE',
    settingsSubtitle: 'Lingue mondiali, Tono Chiaro/Scuro, musica procedurale o importata, grafica WebGL e Cloud Save',
    tabAudio: 'Audio',
    tabCustomMusic: 'Musica Custom',
    tabGraphics: 'Grafica',
    tabControls: 'Controlli',
    tabCloud: 'Cloud Save',
    closeAndSave: 'CHIUDI E SALVA IMPOSTAZIONI',
    appearanceLanguageTitle: 'Lingua e Tono Interfaccia',
    appearanceLanguageDesc: 'Cambia il menù tra Tono Scuro (Nero) e Tono Chiaro (Bianco) o seleziona la tua lingua',
    themeDarkBtn: 'Tono Scuro (Nero)',
    themeLightBtn: 'Tono Chiaro (Bianco)',
    proceduralSoundtrack: 'Stile Colonna Sonora Procedurale',
    previewBtn: 'Ascolta Anteprima',
    customMusicBannerTitle: 'Vuoi importare la tua musica preferita nel gioco?',
    customMusicBannerDesc:
      'Carica fino a 5 brani (MP3, WAV, OGG, FLAC, AAC, M4A, OPUS, WebM, AIFF, MP4) divisi per categoria.',
    openCustomMusicBtn: 'Apri Musica Custom (Max 5)',
    audioOn: 'AUDIO ATTIVO',
    audioOff: 'AUDIO DISATTIVATO',
    reverbLabel: 'Riverbero Spaziale Synth',
    masterVol: 'Volume Generale (Master)',
    musicVol: 'Volume Musica',
    sfxVol: 'Volume Effetti (SFX)',
    usingCustomTrackBadge: 'BRANO CUSTOM ATTIVO',
    switchToProcedural: 'Usa Synth Integrato',
    customMusicTitle: 'SEZIONE MUSICA IMPORTATA (MAX 5 BRANI)',
    customMusicDesc:
      'Importa fino a 5 brani personali (MP3, WAV, OGG, FLAC, AAC, M4A, OPUS, WebM, AIFF, MP4) senza alcun eco in partita. Organizzali per categoria e rimuovili quando vuoi.',
    importTrackBtn: 'Importa Brano Audio',
    slotsUsed: 'Slot Usati',
    noCustomTracks: 'Nessun brano importato. Scegli una categoria e aggiungi la tua musica (max 5).',
    activeTrackLabel: 'ATTIVO IN PARTITA',
    useTrackBtn: 'Usa in Gioco',
    previewTrackBtn: 'Riproduci',
    stopPreviewBtn: 'Stop',
    removeTrackBtn: 'Rimuovi',
    customCategoryLabel: 'Categoria Musica',
    customCategoryAll: 'Tutte',
    customCategories: {
      boss: 'Boss / Chiptune',
      phonk: 'Phonk / Funk',
      edm: 'EDM / Hyper',
      synthwave: 'Synthwave',
      rock: 'Rock / Metal',
      chill: 'Chill / Ambient',
      other: 'Altro',
    },
    customMusicLimitErr: 'Limite raggiunto: puoi importare massimo 5 musiche. Rimuovine una prima.',
    customMusicTypeErr:
      'Formato non supportato. Seleziona un file audio (MP3, WAV, OGG, FLAC, AAC, M4A, OPUS, WebM, AIFF, MP4).',
    customMusicSizeErr: 'File troppo grande (massimo 25 MB per brano).',
    graphicsPreset: 'Preset Qualità Grafica',
    presetLow: 'Bassa',
    presetMedium: 'Media',
    presetHigh: 'Alta',
    presetUltra: 'Ultra',
    shaderQuality: 'Qualità Shader Sfera',
    particleDensity: 'Densità Particelle',
    renderScale: 'Scala Risoluzione Render',
    starDensity: 'Densità Stelle Sfondo',
    cameraFov: 'Campo Visivo Camera (FOV)',
    vsyncLabel: 'V-Sync (Sincronizzazione Fotogrammi)',
    vsyncOn: 'ON',
    vsyncOff: 'OFF',
    vsyncAdaptive: 'ADAPTIVE',
    vsyncHint: 'ON sincronizza agli Hz · OFF risposta diretta bassa latenza · ADAPTIVE adatta gli Hz ed evita scatti',
    showFps: 'Mostra Contatore FPS in Corsa',
    cameraShake: 'Vibrazione Camera su Impatti',
    brightnessLabel: 'Luminosità Schermo',
    brightnessHint: 'Regola la luminosità dell’intero schermo (70% - 130%) tra tunnel 3D e menù.',
    brightnessResetBtn: 'Ripristina 100%',
    p1ControlsTitle: 'Giocatore 1 (Singleplayer & Locale 2P)',
    p1ControlsDesc: 'Clicca un’azione e premi il nuovo tasto sulla tastiera.',
    p2ControlsTitle: 'Giocatore 2 (Modalità Locale 2P · Infinite)',
    p2ControlsDesc: 'Personalizza i tasti dedicati al secondo giocatore sullo stesso dispositivo.',
    editorControlsTitle: 'Comandi Editor Livelli Custom (Studio 3D)',
    editorControlsDesc: 'Cambia a piacimento i tasti per andare avanti/indietro nel tunnel e girarlo a destra o sinistra.',
    editorMoveForward: 'Avanti nel Tunnel',
    editorMoveBackward: 'Indietro nel Tunnel',
    editorRotateLeft: 'Gira Tunnel a Sinistra',
    editorRotateRight: 'Gira Tunnel a Destra',
    resetDefaults: 'Ripristina Predefiniti',
    steerLeft: 'Sterza a Sinistra',
    steerRight: 'Sterza a Destra',
    activatePower: 'Attiva Potere Skin',
    pauseGame: 'Pausa Partita',
    pressKey: 'PREMI UN TASTO...',
    cloudAccountTitle: 'Account Cloud (Firebase)',
    connectedAs: 'Connesso come',
    notConnected: 'Non connesso: accedi con Google per attivare i salvataggi su cloud.',
    disconnect: 'Disconnetti',
    signInGoogle: 'Accedi con Google',
    signInRedirectBtn: 'Accedi con Redirect',
    openNewTabBtn: 'Apri in Nuova Scheda',
    popupBlockedHint: 'Se la scheda Google si chiude subito nell’anteprima incorporata, apri il gioco in una nuova scheda intera, usa il login Redirect oppure esporta il file di backup.',
    exportSaveBtn: 'Esporta Backup (.json)',
    importSaveBtn: 'Importa Backup',
    lastBackup: 'Ultimo backup su cloud',
    neverBackedUp: 'Mai effettuato',
    autoSaveTitle: 'Salvataggio Automatico su Cloud',
    autoSaveDesc: 'Disattivato di default: scegli tu se salvare automaticamente o confermare manualmente.',
    active: 'ATTIVO',
    inactive: 'DISATTIVATO',
    backupFreqLabel: 'Frequenza Promemoria Backup Manuali',
    saveNow: 'Salva Ora su Cloud',
    loadCloud: 'Carica da Cloud',
    deleteBackup: 'Elimina Backup',
    portableSyncTitle: 'Salvataggio & Sync Portatile (Senza Google e Anti-AdBlocker)',
    portableSyncDesc:
      'I progressi si salvano in automatico sul dispositivo e si sincronizzano tra le schede aperte. Copia un Codice Sync per portare shard, skin, livelli e impostazioni su qualsiasi altro account, browser o sito web esterno anche con ad-blocker attivi!',
    copySyncCodeBtn: 'Copia Codice Sync',
    restoreSyncCodeBtn: 'Ripristina Codice',
    syncCodePlaceholder: 'Incolla qui il codice sync RR3D1...',
    openLocalSaveBtn: 'Salva Senza Google',
    vercelSetupTitle: 'Deploy Vercel / GitHub · Accesso Google',
    vercelSetupDesc:
      'vercel.json è già configurato (proxy /__/auth + popup COOP). Su un nuovo dominio Vercel aggiungi questo host nei Domini Autorizzati di Firebase per attivare il login Google:',
    copyHostBtn: 'Copia Host',
    openFirebaseDomainsBtn: 'Domini Autorizzati Firebase',
    sameOriginRedirectToggle: 'Proxy Same-Origin Redirect (Vercel)',
    sameOriginRedirectHint:
      'Usa https://<host>/__/auth/handler (richiede anche l’aggiunta di questo URI nel Client OAuth di Google Cloud).',
    paused: 'PAUSA',
    resume: 'RIPRENDI',
    restartRun: 'Ricomincia Corsa',
    mainMenu: 'Menù Principale',
    simpleSettingsTitle: 'IMPOSTAZIONI SEMPLICI',
    simpleSettingsSubtitle: 'Regolazioni rapide audio, visuale e tono durante la corsa',
    simpleSettingsBtn: 'Impostazioni Semplici',
    backToPauseBtn: 'Torna alla Pausa',
    tutorialPowersDisabledHint: 'Disattivato nel Tutorial',
    confirmRestartTitle: 'RIAVVIARE LA CORSA?',
    confirmRestartDesc: 'I progressi della corsa attuale andranno persi.',
    yesRestart: 'SÌ, RIAVVIA',
    cancel: 'ANNULLA',
    victory: 'VITTORIA!',
    wipeout: 'WIPEOUT!',
    tutorialCompleted: 'TUTORIAL COMPLETATO!',
    tutorialStopped: 'TUTORIAL INTERROTTO',
    challengeCleared: 'SFIDA SUPERATA!',
    nextLevel: 'Livello Successivo',
    retry: 'Riprova',
    replay: 'Rigioca',
    rematch: 'Rigioca Duello',
    progressLabel: 'Progresso',
    distanceLabel: 'Distanza',
    shardsLabel: 'Shards',
    levelsTitle: 'SELEZIONE LIVELLI',
    levelsSubtitle: 'Ogni tracciato evidenzia un colore dominante: completa al 100% per sbloccare il settore successivo',
    selectBtn: 'Seleziona',
    selectedBtn: 'Selezionato',
    startBtn: 'Avvia',
    completePrevLevel: 'Completa Livello',
    lengthLabel: 'Lunghezza',
    baseSpeedLabel: 'Velocità Base',
    recordLabel: 'Record',
    skinsTitle: 'GARAGE SKIN & ANTEPRIMA 3D',
    skinsSubtitle: 'Seleziona qualsiasi skin — anche bloccata — per ruotarne il modello 3D e i dettagli shader prima dello sblocco',
    activeBadge: 'ATTIVA',
    unlockedBadge: 'SBLOCCATA',
    locked3dBadge: 'ANTEPRIMA 3D BLOCCATA',
    activePowerLabel: 'Potere Attivo',
    cooldownLabel: 'Ricarica',
    skinEquippedBtn: 'SKIN EQUIPAGGIATA',
    equipSkinBtn: 'EQUIPAGGIA QUESTA SKIN',
    unlockNowBtn: 'SBLOCCA ORA',
    needShardsLabel: 'Servono',
    orCompleteLevel: 'o Completa Liv.',
    challengesTitle: 'SFIDE CHALLENGE',
    challengesSubtitle: 'Classiche sempre disponibili, Giornaliere (1x/g) e Settimanali (1x/sett). Se fallisci puoi riprovare subito: il timer parte solo al completamento!',
    filterAll: 'Tutte',
    filterClassic: 'Classiche (Sempre)',
    filterDaily: 'Giornaliere (1x/g)',
    filterWeekly: 'Settimanali (1x/sett)',
    cadenceClassic: 'CLASSICA · Sempre Attiva',
    cadenceDaily: 'GIORNALIERA · 1x/Giorno',
    cadenceWeekly: 'SETTIMANALE · 1x/Settimana',
    completedBadge: 'COMPLETATA',
    startChallengeBtn: 'AVVIA SFIDA',
    replayChallengeBtn: 'RIGIOCA SFIDA',
    retryInLabel: 'TRA',
    unlimitedRetriesHint: 'Riprova illimitata se perdi',
    challengeCompletedLockedBadge: 'TIMER ATTIVO',
    local2pTitle: 'MODALITÀ LOCALE 2P · INFINITE',
    local2pSubtitle: 'Sfida infinita a schermo diviso sullo stesso computer: sopravvivi più metri del tuo avversario!',
    infiniteRecordLabel: 'Record Infinite',
    p1LeftLabel: 'Giocatore 1 (Sinistra)',
    p2RightLabel: 'Giocatore 2 (Destra)',
    steerLabel: 'Sterza',
    powerLabel: 'Potere',
    shardsSharedHint: 'Gli Shards raccolti da entrambi i giocatori si sommano al tuo profilo!',
    startLocal2pBtn: 'AVVIA DUELLO INFINITE 2P',
    helpTitle: 'GUIDA SEMPLICE & HELP',
    helpSubtitle: 'Tutto spiegato in modo chiaro: come giocare, poteri, Editor Livelli Custom, Locale 2P e salvataggi',
    helpGotIt: 'HO CAPITO',
    helpStartTutorial: 'AVVIA TUTORIAL AUTOPILOT',
    helpQuickStartTitle: 'Guida Rapida — Come Giocare in 3 Semplici Passi',
    helpQuickStep1Title: '1. Premi GIOCA ORA (oppure prova Tutorial Bot)',
    helpQuickStep1Desc: 'Scegli un tracciato o parti subito. La tua sfera corre dentro un tunnel cosmico 3D: raggiungi il 100% senza cadere nei buchi!',
    helpQuickStep2Title: '2. Schiva i Buchi e Usa il Potere Skin',
    helpQuickStep2Desc: 'Usa A / D o le Frecce per ruotare il tunnel sotto di te. Premi SPAZIO o E per attivare il Potere Skin con animazione cutscene!',
    helpQuickStep3Title: '3. Raccogli Shards e Sblocca Tutte le Modalità',
    helpQuickStep3Desc: 'Prendi gli Shards dorati e i power-up luminosi per sbloccare 9 Skin, 12 Livelli, Sfide, Duello Locale 2P o creare tracciati in Livelli Custom.',
    helpCustomEditorTitle: 'Livelli Custom & Editor 3D',
    helpCustomEditorBullets: [
      'Apri Livelli Custom dal menù principale per modificare un tracciato o crearne uno tuo da zero.',
      'Scegli qualsiasi colore del tunnel dalla Palette Colori in alto (con 16 colori + selettore colore libero).',
      'Spostati avanti e indietro con la rotellina del mouse o i tasti Editor (predefiniti W / S), e gira il tunnel con Frecce ← / → (modificabili in Impostazioni → Controlli).',
      'Seleziona uno strumento (Buco, Turbo, Scudo, Nova, Shard...) e clicca direttamente sul tunnel 3D o sulla griglia. Trascina i bordi o gli angoli della finestra Editor per ridimensionarla in larghezza e altezza!',
    ],
    helpSaveSimpleTitle: 'Come Funzionano i Salvataggi (Schema Semplice)',
    helpSaveSimpleDesc: 'Il gioco salva sempre in automatico sul dispositivo, ma puoi scegliere fra 4 metodi diversi in Impostazioni → Cloud Save:',
    helpSaveDetailsTitle: 'Guida Schematica ai 4 Tipi di Salvataggio',
    helpSaveDetailsDesc:
      '1. Salvataggio Locale Automatico: Salva in automatico shard, skin e livelli nella memoria del browser a ogni partita.\n' +
      '2. Codice Sync Portatile: Genera un codice crittografato (RR3D1...) da copiare e incollare su qualsiasi altro browser, sito web o in presenza di ad-blocker per ripristinare all’istante i progressi.\n' +
      '3. Backup JSON Esportabile: Scarica un file .json completo del tuo profilo da conservare e ricaricare quando vuoi.\n' +
      '4. Salvataggio Cloud Firebase: Si collega con il login Google per sincronizzare e proteggere i tuoi progressi su cloud.',
    helpSaveSchemaCards: [
      {
        id: 'local',
        badge: 'AUTOMATICO · OFFLINE',
        title: '1. Salvataggio Locale + Sync Schede',
        howLabel: 'Come funziona',
        how: 'Salva in automatico Shards, Skin, Livelli, Sfide e Impostazioni nella memoria del browser dopo ogni partita e aggiorna live le altre schede aperte sullo stesso sito.',
        whenLabel: 'Quando usarlo',
        when: 'Sempre attivo di default: funziona anche senza internet, senza Google e con Ad-Blocker attivi (si perde solo se svuoti i dati del browser o usi Incognito).',
      },
      {
        id: 'sync',
        badge: 'PORTATILE · ANTI-ADBLOCK',
        title: '2. Codice Sync Portatile (RR3D1...)',
        howLabel: 'Come funziona',
        how: 'In Impostazioni → Cloud Save premi "Copia Codice Sync" per trasformare tutti i progressi in un testo sicuro con verifica anti-errore, poi incollalo altrove con "Ripristina Codice".',
        whenLabel: 'Quando usarlo',
        when: 'Perfetto per spostare i dati su un altro browser, un altro account o un sito diverso (es. Vercel) anche con Ad-Blocker che bloccano Google.',
      },
      {
        id: 'json',
        badge: 'FILE SICURO · PERMANENTE',
        title: '3. Backup File (.json)',
        howLabel: 'Come funziona',
        how: 'Con "Esporta Backup (.json)" scarichi un file reale sul tuo PC o telefono. Con "Importa Backup" selezioni quel file per ripristinare subito il profilo completo.',
        whenLabel: 'Quando usarlo',
        when: 'Ideale come copia di sicurezza offline a lungo termine (PC, chiavetta USB o prima di cambiare dispositivo / cancellare la cache).',
      },
      {
        id: 'cloud',
        badge: 'ONLINE · ACCOUNT GOOGLE',
        title: '4. Cloud Save Firebase (Google)',
        howLabel: 'Come funziona',
        how: 'Accedi con Google (Popup o Redirect) per salvare su Firestore online. Puoi salvare a mano con "Salva Ora su Cloud" oppure attivare l’Auto-Save dopo ogni partita.',
        whenLabel: 'Quando usarlo',
        when: 'Comodo per sincronizzare via internet su più dispositivi con lo stesso account Google (su Vercel ricorda di autorizzare l’host in Firebase).',
      },
    ],
    helpSaveFlowSummary: 'In sintesi: Locale = automatico qui · Codice Sync / .json = sposti tutto ovunque senza Google · Cloud Google = backup online multi-dispositivo.',
    shieldReady: 'SCUDO PRONTO',
    powerReady: 'PRONTO',
    activeState: 'ATTIVO',
    expiringState: 'SCADE',
    cutsceneLabel: 'CUTSCENE ABILITÀ SKIN',
    sectorLabel: 'SETTORE',
    tutorialAutopilotActive: 'TUTORIAL AUTOPILOT ATTIVO',
    bridgeHudLabel: 'PONTE COSMICO (NO BUCHI)',
    dodgeHudLabel: 'DODGE AUTOMATICO',
    continueSpaceBtn: 'CONTINUA (SPAZIO)',
    customLevelsTitle: 'STUDIO LIVELLI CUSTOM',
    customLevelsSubtitle: 'Diventa level editor: posiziona power-up, sposta e crea pezzi di tunnel e condividili con codice',
    customNewTrackBtn: 'Nuovo Livello Custom',
    customEditBtn: 'Modifica',
    customDuplicateBtn: 'Duplica',
    customDeleteBtn: 'Elimina',
    customImportCodePlaceholder: 'Incolla codice livello RR3DL1...',
    customImportBtn: 'Importa Codice',
    customCopyCodeBtn: 'Copia Codice Livello',
    customEditorTitle: 'EDITOR TUNNEL 3D CUSTOM',
    customEditorHint3d:
      'Rotellina Mouse: Avanti/Indietro nel Tunnel · Frecce ← / →: Gira Tunnel · Clicca sul tunnel o griglia per piazzare',
    customSaveBtn: 'Salva',
    customSavePlayBtn: 'Salva e Gioca',
    customBackToListBtn: 'Indietro',
    customTrackNameLabel: 'Nome Livello',
    customLengthLabel: 'Anelli',
    customSpeedLabel: 'Velocità',
    customThemeLabel: 'Tema',
    customRingCursorLabel: 'Vista Anello',
    customToolSelectMove: 'Seleziona / Sposta',
    customToolSolid: 'Pezzo Solido',
    customToolHole: 'Buco / Varco',
    customToolBoost: 'Pedana Turbo',
    customToolArch: 'Arco',
    customSelectedLabel: 'Selezionato',
    customClickMoveHint: 'Clicca la cella o il tunnel 3D di destinazione o usa le frecce per spostare',
    customMoveSelectionBtn: 'Sposta',
    customDeleteSelectionBtn: 'Rimuovi',
    customCodeCopied: 'Codice livello copiato!',
    customTunnelRotationLabel: 'Rotazione Tunnel',
    customPaletteBtn: 'Palette Colori',
    customColorPickerLabel: 'Colore Libero (Hex)',
    customWindowTitle: 'IMPOSTAZIONI & GRIGLIA EDITOR',
    customWindowResetSize: 'Ripristina Dim.',
    customWindowMaximize: 'Espandi',
    customWindowRestore: 'Riduci',
    customWindowResizeHint: 'Trascina bordi o angoli per ridimensionare',
    skinCutsceneCallout: {
      prism: 'PRISM BREAK · SALTO FOTONICO!',
      sakura: 'TEMPESTA SAKURA · PETALI SCUDO!',
      solar: 'ERUZIONE SOLARE · SCUDO IGNEO!',
      aurora: 'ONDA BOREALE · SCIA MAGNETICA!',
      chronos: 'RIFLESSO IPER · DODGE ASSOLUTO!',
      magnetar: 'IMPULSO QUANTICO · CAMPO MAGNETICO!',
      zenith: 'TURBINA NOVA · SCATTO IPERSPAZIO!',
      omega: 'FRATTURA SINGOLARITÀ · RIFT WARP!',
      celestial: 'ASCESA SERAFICA · GRAZIA DIVINA!',
    },
    difficultyLabels: {
      FACILE: 'FACILE',
      MEDIA: 'MEDIA',
      DIFFICILE: 'DIFFICILE',
      ESTREMA: 'ESTREMA',
    },
    cadenceLabels: {
      classic: 'CLASSICA',
      daily: 'GIORNALIERA',
      weekly: 'SETTIMANALE',
    },
  },
  es: {
    playNow: 'JUGAR AHORA',
    enterKey: 'ENTRAR',
    levels: 'Niveles',
    skins: 'Aspectos',
    challenges: 'Desafíos',
    settings: 'Ajustes',
    local2p: 'Local 2J · Infinito',
    tutorialBot: 'Bot Tutorial',
    quitGame: 'Salir',
    help: 'AYUDA',
    equippedPower: 'Poder Equipado',
    levelLabel: 'Nivel',
    skinAndPower: 'Aspecto y Poder',
    darkTone: 'Tono Oscuro',
    lightTone: 'Tono Claro',
    themeLabel: 'Tono de Interfaz',
    languageLabel: 'Idioma',
    settingsTitle: 'AJUSTES AVANZADOS',
    tabAudio: 'Audio',
    tabCustomMusic: 'Música Propia',
    tabGraphics: 'Gráficos',
    tabControls: 'Controles',
    tabCloud: 'Nube',
    closeAndSave: 'CERRAR Y GUARDAR',
    appearanceLanguageTitle: 'Idioma y Tono de Interfaz',
    themeDarkBtn: 'Tono Oscuro (Negro)',
    themeLightBtn: 'Tono Claro (Blanco)',
    importTrackBtn: 'Importar Música',
    removeTrackBtn: 'Eliminar',
    useTrackBtn: 'Usar en Juego',
    paused: 'PAUSA',
    resume: 'REANUDAR',
    mainMenu: 'Menú Principal',
    victory: '¡VICTORIA!',
    nextLevel: 'Siguiente Nivel',
    retry: 'Reintentar',
    levelsTitle: 'SELECCIÓN DE NIVELES',
    skinsTitle: 'GARAJE DE ASPECTOS 3D',
    challengesTitle: 'DESAFÍOS CÓSMICOS',
    local2pTitle: 'MODO LOCAL 2J · INFINITO',
    helpTitle: 'GUÍA COMPLETA Y AYUDA',
    cutsceneLabel: 'CINEMÁTICA DE HABILIDAD',
    copyrightShort: '© 2026 Mattia Colaleo & Rainbow Road 3D Studio · Todos los Derechos Reservados',
  },
  fr: {
    playNow: 'JOUER',
    enterKey: 'ENTRÉE',
    levels: 'Niveaux',
    skins: 'Skins',
    challenges: 'Défis',
    settings: 'Paramètres',
    local2p: 'Local 2J · Infini',
    tutorialBot: 'Bot Tutoriel',
    quitGame: 'Quitter',
    help: 'AIDE',
    equippedPower: 'Pouvoir Équipé',
    darkTone: 'Thème Sombre',
    lightTone: 'Thème Clair',
    themeLabel: 'Thème Visuel',
    languageLabel: 'Langue',
    settingsTitle: 'PARAMÈTRES AVANCÉS',
    tabAudio: 'Audio',
    tabCustomMusic: 'Musique Perso',
    tabGraphics: 'Graphismes',
    tabControls: 'Contrôles',
    tabCloud: 'Cloud',
    closeAndSave: 'FERMER ET ENREGISTRER',
    appearanceLanguageTitle: 'Langue et Thème Visuel',
    themeDarkBtn: 'Thème Sombre (Noir)',
    themeLightBtn: 'Thème Clair (Blanc)',
    importTrackBtn: 'Importer une Musique',
    removeTrackBtn: 'Supprimer',
    useTrackBtn: 'Utiliser',
    paused: 'PAUSE',
    resume: 'REPRENDRE',
    mainMenu: 'Menu Principal',
    victory: 'VICTOIRE !',
    nextLevel: 'Niveau Suivant',
    retry: 'Réessayer',
    levelsTitle: 'SÉLECTION DES NIVEAUX',
    skinsTitle: 'GARAGE DES SKINS 3D',
    challengesTitle: 'DÉFIS COSMIQUES',
    local2pTitle: 'MODE LOCAL 2J · INFINI',
    helpTitle: 'GUIDE COMPLET & AIDE',
    cutsceneLabel: 'CINÉMATIQUE DE COMPÉTENCE',
    copyrightShort: '© 2026 Mattia Colaleo & Rainbow Road 3D Studio · Tous Droits Réservés',
  },
  de: {
    playNow: 'JETZT SPIELEN',
    levels: 'Level',
    skins: 'Skins',
    challenges: 'Aufgaben',
    settings: 'Einstellungen',
    local2p: 'Lokal 2P · Endlos',
    tutorialBot: 'Tutorial-Bot',
    quitGame: 'Beenden',
    help: 'HILFE',
    darkTone: 'Dunkler Ton',
    lightTone: 'Heller Ton',
    themeLabel: 'Oberflächenton',
    languageLabel: 'Sprache',
    settingsTitle: 'ERWEITERTE EINSTELLUNGEN',
    tabAudio: 'Audio',
    tabCustomMusic: 'Eigene Musik',
    tabGraphics: 'Grafik',
    tabControls: 'Steuerung',
    tabCloud: 'Cloud',
    closeAndSave: 'SPEICHERN & SCHLIESSEN',
    appearanceLanguageTitle: 'Sprache & Oberflächenton',
    themeDarkBtn: 'Dunkler Ton (Schwarz)',
    themeLightBtn: 'Heller Ton (Weiß)',
    importTrackBtn: 'Musik importieren',
    removeTrackBtn: 'Entfernen',
    useTrackBtn: 'Im Spiel nutzen',
    paused: 'PAUSE',
    resume: 'FORTSETZEN',
    mainMenu: 'Hauptmenü',
    victory: 'SIEG!',
    nextLevel: 'Nächstes Level',
    retry: 'Nochmal',
    levelsTitle: 'LEVEL-AUSWAHL',
    skinsTitle: 'SKIN-GARAGE & 3D-VORSCHAU',
    challengesTitle: 'KOSMISCHE HERAUSFORDERUNGEN',
    local2pTitle: 'LOKAL 2P · ENDLOSMODUS',
    helpTitle: 'SPIELANLEITUNG & HILFE',
    cutsceneLabel: 'SKILL-ZWISCHENSEQUENZ',
    copyrightShort: '© 2026 Mattia Colaleo & Rainbow Road 3D Studio · Alle Rechte vorbehalten',
  },
  pt: {
    playNow: 'JOGAR AGORA',
    levels: 'Níveis',
    skins: 'Skins',
    challenges: 'Desafios',
    settings: 'Configurações',
    local2p: 'Local 2J · Infinito',
    tutorialBot: 'Bot Tutorial',
    quitGame: 'Sair',
    help: 'AJUDA',
    darkTone: 'Tom Escuro',
    lightTone: 'Tom Claro',
    themeLabel: 'Tom da Interface',
    languageLabel: 'Idioma',
    settingsTitle: 'CONFIGURAÇÕES AVANÇADAS',
    tabAudio: 'Áudio',
    tabCustomMusic: 'Música Própria',
    tabGraphics: 'Gráficos',
    tabControls: 'Controles',
    tabCloud: 'Nuvem',
    closeAndSave: 'FECHAR E SALVAR',
    appearanceLanguageTitle: 'Idioma e Tom da Interface',
    themeDarkBtn: 'Tom Escuro (Preto)',
    themeLightBtn: 'Tom Claro (Branco)',
    importTrackBtn: 'Importar Música',
    removeTrackBtn: 'Remover',
    useTrackBtn: 'Usar no Jogo',
    paused: 'PAUSADO',
    resume: 'CONTINUAR',
    mainMenu: 'Menu Principal',
    victory: 'VITÓRIA!',
    nextLevel: 'Próximo Nível',
    retry: 'Tentar Novamente',
    cutsceneLabel: 'CENA DE HABILIDADE',
  },
  zh: {
    playNow: '立即开始',
    enterKey: '回车',
    levels: '关卡',
    skins: '皮肤',
    challenges: '挑战',
    settings: '设置',
    local2p: '本地双人·无限',
    tutorialBot: '教程机器人',
    quitGame: '退出游戏',
    help: '帮助',
    equippedPower: '已装备技能',
    darkTone: '深色模式',
    lightTone: '浅色模式',
    themeLabel: '界面色调',
    languageLabel: '语言',
    settingsTitle: '高级设置',
    tabAudio: '音频',
    tabCustomMusic: '自定义音乐',
    tabGraphics: '画面',
    tabControls: '控制',
    tabCloud: '云存档',
    closeAndSave: '关闭并保存',
    appearanceLanguageTitle: '语言与界面色调',
    themeDarkBtn: '深色模式 (黑色)',
    themeLightBtn: '浅色模式 (白色)',
    importTrackBtn: '导入音乐文件',
    removeTrackBtn: '移除',
    useTrackBtn: '在游戏中使用',
    paused: '已暂停',
    resume: '继续游戏',
    mainMenu: '主菜单',
    victory: '胜利！',
    nextLevel: '下一关',
    retry: '重试',
    levelsTitle: '选择关卡',
    skinsTitle: '皮肤库与3D预览',
    challengesTitle: '宇宙挑战',
    local2pTitle: '本地双人 · 无尽模式',
    helpTitle: '完整指南与帮助',
    cutsceneLabel: '专属技能过场动画',
    copyrightShort: '© 2026 Mattia Colaleo & Rainbow Road 3D Studio · 保留所有权利',
  },
  ja: {
    playNow: '今すぐプレイ',
    levels: 'レベル',
    skins: 'スキン',
    challenges: 'チャレンジ',
    settings: '設定',
    local2p: 'ローカル2P・無限',
    tutorialBot: 'チュートリアル',
    quitGame: '終了',
    help: 'ヘルプ',
    equippedPower: '装備スキル',
    darkTone: 'ダークトーン',
    lightTone: 'ライトトーン',
    themeLabel: '画面トーン',
    languageLabel: '言語',
    settingsTitle: '詳細設定',
    tabAudio: 'オーディオ',
    tabCustomMusic: 'カスタム音楽',
    tabGraphics: 'グラフィック',
    tabControls: '操作',
    tabCloud: 'クラウド',
    closeAndSave: '保存して閉じる',
    appearanceLanguageTitle: '言語と画面トーン',
    themeDarkBtn: 'ダークトーン (黒)',
    themeLightBtn: 'ライトトーン (白)',
    importTrackBtn: '音楽をインポート',
    removeTrackBtn: '削除',
    useTrackBtn: '使用する',
    paused: '一時停止',
    resume: '再開',
    mainMenu: 'メインメニュー',
    victory: 'クリア！',
    nextLevel: '次のレベル',
    retry: 'リトライ',
    cutsceneLabel: 'スキルカットイン演出',
    copyrightShort: '© 2026 Mattia Colaleo & Rainbow Road 3D Studio · All Rights Reserved',
  },
  ko: {
    playNow: '지금 플레이',
    levels: '레벨',
    skins: '스킨',
    challenges: '도전',
    settings: '설정',
    local2p: '로컬 2인 · 무한',
    tutorialBot: '튜토리얼 봇',
    quitGame: '종료',
    help: '도움말',
    darkTone: '다크 톤',
    lightTone: '라이트 톤',
    themeLabel: '테마 톤',
    languageLabel: '언어',
    settingsTitle: '고급 설정',
    tabAudio: '오디오',
    tabCustomMusic: '내 음악',
    tabGraphics: '그래픽',
    tabControls: '조작',
    tabCloud: '클라우드',
    closeAndSave: '저장 후 닫기',
    appearanceLanguageTitle: '언어 및 테마 톤',
    themeDarkBtn: '다크 톤 (블랙)',
    themeLightBtn: '라이트 톤 (화이트)',
    importTrackBtn: '음악 가져오기',
    removeTrackBtn: '삭제',
    useTrackBtn: '게임에 사용',
    paused: '일시정지',
    resume: '계속하기',
    mainMenu: '메인 메뉴',
    victory: '승리!',
    nextLevel: '다음 레벨',
    retry: '다시 시도',
    cutsceneLabel: '스킬 컷신 연출',
  },
  hi: {
    playNow: 'अभी खेलें',
    levels: 'लेवल',
    skins: 'स्किन',
    challenges: 'चुनौतियाँ',
    settings: 'सेटिंग्स',
    local2p: 'लोकल 2P · अनंत',
    tutorialBot: 'ट्यूटोरियल बॉट',
    quitGame: 'बाहर निकलें',
    help: 'मदद',
    darkTone: 'डार्क टोन',
    lightTone: 'लाइट टोन',
    themeLabel: 'इंटरफ़ेस टोन',
    languageLabel: 'भाषा',
    settingsTitle: 'एडवांस सेटिंग्स',
    tabAudio: 'ऑडियो',
    tabCustomMusic: 'कस्टम संगीत',
    tabGraphics: 'ग्राफिक्स',
    tabControls: 'नियंत्रण',
    tabCloud: 'क्लाउड',
    closeAndSave: 'सहेजें और बंद करें',
    appearanceLanguageTitle: 'भाषा और इंटरफ़ेस टोन',
    themeDarkBtn: 'डार्क टोन (काला)',
    themeLightBtn: 'लाइट टोन (सफ़ेद)',
    importTrackBtn: 'संगीत आयात करें',
    removeTrackBtn: 'हटाएँ',
    useTrackBtn: 'गेम में उपयोग करें',
    paused: 'रुका हुआ',
    resume: 'जारी रखें',
    mainMenu: 'मुख्य मेनू',
    victory: 'जीत!',
    nextLevel: 'अगला लेवल',
    retry: 'पुनः प्रयास',
    cutsceneLabel: 'विशेष कौशल कटसीन',
  },
  ar: {
    playNow: 'العب الآن',
    levels: 'المستويات',
    skins: 'المظاهر',
    challenges: 'التحديات',
    settings: 'الإعدادات',
    local2p: 'محلي لاعبين · لا نهائي',
    tutorialBot: 'تدريب آلي',
    quitGame: 'خروج',
    help: 'مساعدة',
    darkTone: 'الوضع الداكن',
    lightTone: 'الوضع الفاتح',
    themeLabel: 'مظهر الواجهة',
    languageLabel: 'اللغة',
    settingsTitle: 'الإعدادات المتقدمة',
    tabAudio: 'الصوت',
    tabCustomMusic: 'موسيقى مخصصة',
    tabGraphics: 'الرسومات',
    tabControls: 'التحكم',
    tabCloud: 'السحابة',
    closeAndSave: 'حفظ وإغلاق',
    appearanceLanguageTitle: 'اللغة ومظهر الواجهة',
    themeDarkBtn: 'الوضع الداكن (أسود)',
    themeLightBtn: 'الوضع الفاتح (أبيض)',
    importTrackBtn: 'استيراد موسيقى',
    removeTrackBtn: 'حذف',
    useTrackBtn: 'استخدام في اللعبة',
    paused: 'إيقاف مؤقت',
    resume: 'استئناف',
    mainMenu: 'القائمة الرئيسية',
    victory: 'فوز!',
    nextLevel: 'المستوى التالي',
    retry: 'إعادة المحاولة',
    cutsceneLabel: 'مشهد المهارة السينمائي',
  },
  bn: {
    playNow: 'এখনই খেলুন',
    levels: 'লেভেল',
    skins: 'স্কিন',
    challenges: 'চ্যালেঞ্জ',
    settings: 'সেটিংস',
    local2p: 'লোকাল ২-জন · অনন্ত',
    tutorialBot: 'টিউটোরিয়াল বট',
    quitGame: 'খেলা ছাড়ুন',
    help: 'সাহায্য',
    darkTone: 'ডার্ক টোন',
    lightTone: 'লাইট টোন',
    themeLabel: 'ইন্টারফেস টোন',
    languageLabel: 'ভাষা',
    settingsTitle: 'অ্যাডভান্সড সেটিংস',
    tabAudio: 'অডিও',
    tabCustomMusic: 'কাস্টম মিউজিক',
    tabGraphics: 'গ্রাফিক্স',
    tabControls: 'কন্ট্রোল',
    tabCloud: 'ক্লাউড',
    closeAndSave: 'সংরক্ষণ ও বন্ধ করুন',
    appearanceLanguageTitle: 'ভাষা ও ইন্টারফেস টোন',
    themeDarkBtn: 'ডার্ক টোন (কালো)',
    themeLightBtn: 'লাইট টোন (সাদা)',
    importTrackBtn: 'গান আমদানি করুন',
    removeTrackBtn: 'মুছুন',
    paused: 'বিরতি',
    resume: 'চালিয়ে যান',
    mainMenu: 'মূল মেনু',
    victory: 'জয়!',
    nextLevel: 'পরবর্তী লেভেল',
    retry: 'আবার চেষ্টা করুন',
    cutsceneLabel: 'স্কিল কাটসিন',
  },
  ru: {
    playNow: 'ИГРАТЬ',
    levels: 'Уровни',
    skins: 'Скины',
    challenges: 'Испытания',
    settings: 'Настройки',
    local2p: 'Локально 2И · Бесконечно',
    tutorialBot: 'Обучение (Бот)',
    quitGame: 'Выход',
    help: 'ПОМОЩЬ',
    darkTone: 'Тёмная тема',
    lightTone: 'Светлая тема',
    themeLabel: 'Тон интерфейса',
    languageLabel: 'Язык',
    settingsTitle: 'РАСШИРЕННЫЕ НАСТРОЙКИ',
    tabAudio: 'Аудио',
    tabCustomMusic: 'Своя музыка',
    tabGraphics: 'Графика',
    tabControls: 'Управление',
    tabCloud: 'Облако',
    closeAndSave: 'СОХРАНИТЬ И ЗАКРЫТЬ',
    appearanceLanguageTitle: 'Язык и тон интерфейса',
    themeDarkBtn: 'Тёмный тон (Чёрный)',
    themeLightBtn: 'Светлый тон (Белый)',
    importTrackBtn: 'Импорт музыки',
    removeTrackBtn: 'Удалить',
    useTrackBtn: 'Использовать',
    paused: 'ПАУЗА',
    resume: 'ПРОДОЛЖИТЬ',
    mainMenu: 'Главное меню',
    victory: 'ПОБЕДА!',
    nextLevel: 'Следующий уровень',
    retry: 'Повторить',
    cutsceneLabel: 'КАТСЦЕНА СПОСОБНОСТИ',
  },
  tr: {
    playNow: 'OYNA',
    levels: 'Seviyeler',
    skins: 'Görünümler',
    challenges: 'Meydan Okuma',
    settings: 'Ayarlar',
    local2p: 'Yerel 2K · Sonsuz',
    tutorialBot: 'Eğitim Botu',
    quitGame: 'Çıkış',
    help: 'YARDIM',
    darkTone: 'Koyu Ton',
    lightTone: 'Açık Ton',
    themeLabel: 'Arayüz Tonu',
    languageLabel: 'Dil',
    settingsTitle: 'GELİŞMİŞ AYARLAR',
    tabAudio: 'Ses',
    tabCustomMusic: 'Özel Müzik',
    tabGraphics: 'Grafik',
    tabControls: 'Kontroller',
    tabCloud: 'Bulut',
    closeAndSave: 'KAYDET VE KAPAT',
    appearanceLanguageTitle: 'Dil ve Arayüz Tonu',
    themeDarkBtn: 'Koyu Ton (Siyah)',
    themeLightBtn: 'Açık Ton (Beyaz)',
    importTrackBtn: 'Müzik İçe Aktar',
    removeTrackBtn: 'Kaldır',
    paused: 'DURAKLATILDI',
    resume: 'DEVAM ET',
    mainMenu: 'Ana Menü',
    victory: 'ZAFER!',
    nextLevel: 'Sonraki Seviye',
    retry: 'Tekrar Dene',
    cutsceneLabel: 'YETENEK ARA SAHNESİ',
  },
  vi: {
    playNow: 'CHƠI NGAY',
    levels: 'Màn chơi',
    skins: 'Trang phục',
    challenges: 'Thử thách',
    settings: 'Cài đặt',
    local2p: '2 Người · Vô tận',
    tutorialBot: 'Bot Hướng dẫn',
    quitGame: 'Thoát Game',
    help: 'TRỢ GIÚP',
    darkTone: 'Tông Tối',
    lightTone: 'Tông Sáng',
    themeLabel: 'Tông Giao Diện',
    languageLabel: 'Ngôn ngữ',
    settingsTitle: 'CÀI ĐẶT NÂNG CAO',
    tabAudio: 'Âm thanh',
    tabCustomMusic: 'Nhạc Riêng',
    tabGraphics: 'Đồ họa',
    tabControls: 'Điều khiển',
    tabCloud: 'Đám mây',
    closeAndSave: 'LƯU & ĐÓNG',
    appearanceLanguageTitle: 'Ngôn ngữ & Tông Giao Diện',
    themeDarkBtn: 'Tông Tối (Đen)',
    themeLightBtn: 'Tông Sáng (Trắng)',
    importTrackBtn: 'Nhập Nhạc',
    removeTrackBtn: 'Xóa',
    paused: 'TẠM DỪNG',
    resume: 'TIẾP TỤC',
    mainMenu: 'Menu Chính',
    victory: 'CHIẾN THẮNG!',
    nextLevel: 'Màn Tiếp Theo',
    retry: 'Thử lại',
    cutsceneLabel: 'HOẠT CẢNH KỸ NĂNG',
  },
  id: {
    playNow: 'MAIN SEKARANG',
    levels: 'Level',
    skins: 'Skin',
    challenges: 'Tantangan',
    settings: 'Pengaturan',
    local2p: 'Lokal 2P · Tanpa Batas',
    tutorialBot: 'Bot Tutorial',
    quitGame: 'Keluar Game',
    help: 'BANTUAN',
    darkTone: 'Nada Gelap',
    lightTone: 'Nada Terang',
    themeLabel: 'Nada Antarmuka',
    languageLabel: 'Bahasa',
    settingsTitle: 'PENGATURAN LANJUTAN',
    tabAudio: 'Audio',
    tabCustomMusic: 'Musik Kustom',
    tabGraphics: 'Grafis',
    tabControls: 'Kontrol',
    tabCloud: 'Cloud',
    closeAndSave: 'TUTUP & SIMPAN',
    appearanceLanguageTitle: 'Bahasa & Nada Antarmuka',
    themeDarkBtn: 'Nada Gelap (Hitam)',
    themeLightBtn: 'Nada Terang (Putih)',
    importTrackBtn: 'Impor Musik',
    removeTrackBtn: 'Hapus',
    paused: 'JEDA',
    resume: 'LANJUTKAN',
    mainMenu: 'Menu Utama',
    victory: 'MENANG!',
    nextLevel: 'Level Berikutnya',
    retry: 'Coba Lagi',
    cutsceneLabel: 'CUTSCENE KEMAMPUAN',
  },
};

export function getTranslations(lang: LanguageCode | undefined): UiDictionary {
  if (!lang || lang === 'en' || !TRANSLATIONS[lang]) return EN;
  const override = TRANSLATIONS[lang];
  return {
    ...EN,
    ...override,
    skinCutsceneCallout: {
      ...EN.skinCutsceneCallout,
      ...(override.skinCutsceneCallout || {}),
    },
    difficultyLabels: {
      ...EN.difficultyLabels,
      ...(override.difficultyLabels || {}),
    },
    cadenceLabels: {
      ...EN.cadenceLabels,
      ...(override.cadenceLabels || {}),
    },
    customCategories: {
      ...EN.customCategories,
      ...(override.customCategories || {}),
    },
  };
}
