export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover' | 'quit';

export type GameMode = 'campaign' | 'tutorial' | 'challenge' | 'infinite2p' | 'custom';

export type ImpactMode = 'invert' | 'flash' | 'chroma' | 'nova' | null;

export type SkinId =
  | 'prism'
  | 'sakura'
  | 'solar'
  | 'aurora'
  | 'chronos'
  | 'magnetar'
  | 'zenith'
  | 'omega'
  | 'celestial';

export type PowerUpType = 'shield' | 'turbo' | 'magnet' | 'bridge' | 'shard' | 'nova';

export type MusicStyleId =
  | 'undertale'
  | 'batidao'
  | 'fenomenal'
  | 'phunk'
  | 'trance'
  | 'metal'
  | 'classic'
  | 'relax';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type DensityLevel = 'low' | 'medium' | 'high';

export type ShaderQuality = 'minimal' | 'balanced' | 'maximum';

export type VSyncMode = 'on' | 'off' | 'adaptive';

export type BackupFrequency =
  | 'every_run'
  | 'every_3_runs'
  | 'every_5_runs'
  | 'every_10_min'
  | 'manual_only';

export type ActiveModal =
  | 'none'
  | 'levels'
  | 'skins'
  | 'challenges'
  | 'custom_levels'
  | 'custom_editor'
  | 'local2p'
  | 'options'
  | 'simple_options'
  | 'help'
  | 'confirm_reset'
  | 'confirm_quit';

export type OptionsTab = 'audio' | 'custom_music' | 'graphics' | 'controls' | 'cloud';

export type LanguageCode =
  | 'en'
  | 'zh'
  | 'es'
  | 'hi'
  | 'ar'
  | 'pt'
  | 'bn'
  | 'ru'
  | 'ja'
  | 'fr'
  | 'de'
  | 'ko'
  | 'it'
  | 'tr'
  | 'vi'
  | 'id';

export type ThemeMode = 'dark' | 'light';

export type CustomMusicCategory =
  | 'boss'
  | 'phonk'
  | 'edm'
  | 'synthwave'
  | 'rock'
  | 'chill'
  | 'other';

export interface CustomTrackMeta {
  id: string;
  name: string;
  category: CustomMusicCategory;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  addedAt: number;
}

export type ChallengeDifficulty = 'FACILE' | 'MEDIA' | 'DIFFICILE' | 'ESTREMA';

export type ChallengeCadence = 'classic' | 'daily' | 'weekly';

export interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  length: number;
  baseSpeed: number;
  maxSpeedBonus: number;
  holeProbability: number;
  maxHolesPerRing: number;
  powerUpDensity: number;
  shardDensity: number;
  hueStart: number;
  hueSpeed: number;
  dominantHue: number;
  dominantColorName: string;
  archColor: number;
  fogColor: number;
  difficultyLabel: string;
  accentColor: string;
  tunnelWaveAmp: number;
}

export interface ChallengeConfig {
  id: string;
  name: string;
  description: string;
  difficulty: ChallengeDifficulty;
  cadence: ChallengeCadence;
  rewardShards: number;
  levelId: number;
  speedMultiplier: number;
  holeMultiplier: number;
  noShields: boolean;
  denseFog: boolean;
  accentColor: string;
}

export interface SkinConfig {
  id: SkinId;
  name: string;
  tagline: string;
  costShards: number;
  unlockLevelRequired?: number;
  primaryColor: string;
  secondaryColor: string;
  accentHex: number;
  powerName: string;
  powerDescription: string;
  powerDuration: number;
  powerCooldown: number;
  shaderDescription: string;
}

export interface KeyBindings {
  left: string;
  right: string;
  power: string;
  pause: string;
}

export interface P2KeyBindings {
  left: string;
  right: string;
  power: string;
}

export interface EditorKeyBindings {
  forward: string;
  backward: string;
  rotateLeft: string;
  rotateRight: string;
}

export interface GameSettings {
  // Language & Appearance
  language: LanguageCode;
  theme: ThemeMode;
  // Audio
  musicStyle: MusicStyleId;
  activeCustomTrackId: string | null;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  isMuted: boolean;
  reverbEnabled: boolean;
  // Graphics
  graphicsQuality: GraphicsQuality;
  pixelRatioScale: number;
  fov: number;
  particleDensity: DensityLevel;
  starDensity: number;
  shaderQuality: ShaderQuality;
  vsyncMode: VSyncMode;
  brightness: number;
  showFps: boolean;
  cameraShake: boolean;
  // Controls
  keyBindings: KeyBindings;
  p2KeyBindings: P2KeyBindings;
  editorKeyBindings: EditorKeyBindings;
  // Cloud Save Preferences
  autoSaveCloud: boolean;
  backupFrequency: BackupFrequency;
}

export interface BestByLevel {
  l1?: number;
  l2?: number;
  l3?: number;
  l4?: number;
  l5?: number;
  l6?: number;
  l7?: number;
  l8?: number;
  l9?: number;
  l10?: number;
  l11?: number;
  l12?: number;
}

export interface PlayerProgress {
  shards: number;
  unlockedSkins: SkinId[];
  selectedSkin: SkinId;
  unlockedLevel: number;
  selectedLevel: number;
  bestByLevel: BestByLevel;
  completedChallenges: string[];
  challengeLastCompletedAt: Record<string, number>;
  bestInfiniteDistance: number;
  totalRuns: number;
  lastBackupTimestamp: number;
  runsSinceBackup: number;
}

export interface Local2PPlayerHud {
  distance: number;
  speed: number;
  shards: number;
  alive: boolean;
  shieldCharges: number;
  shieldInvulnRemaining: number;
  activePowerUp: PowerUpType | null;
  activePowerUpRemaining: number;
  magnetRemaining: number;
  skinPowerReady: boolean;
  skinPowerCooldownRatio: number;
  skinPowerActiveRemaining: number;
  cutscene: SkinCutsceneSnapshot | null;
  impactMode: ImpactMode;
  impactTitle: string | null;
  impactColor: string | null;
}

export interface SkinCutsceneSnapshot {
  seq: number;
  skinId: SkinId;
  playerNum: 1 | 2;
  phase: 'impact' | 'climax' | 'burst';
}

export interface HudSnapshot {
  mode: GameMode;
  distance: number;
  percent: number;
  speed: number;
  shardsRun: number;
  shieldCharges: number;
  shieldInvulnActive: boolean;
  shieldInvulnRemaining: number;
  activePowerUp: PowerUpType | null;
  activePowerUpRemaining: number;
  magnetRemaining: number;
  skinPowerReady: boolean;
  skinPowerCooldownRatio: number;
  skinPowerActiveRemaining: number;
  fps: number;
  tutorialTitle: string | null;
  tutorialDesc: string | null;
  impactTitle: string | null;
  impactColor: string | null;
  cutscene: SkinCutsceneSnapshot | null;
  activeChallengeId: string | null;
  activeChallengeName: string | null;
  customLevelName?: string | null;
  local2p?: {
    p1: Local2PPlayerHud;
    p2: Local2PPlayerHud;
    p1Skin: SkinId;
    p2Skin: SkinId;
  };
}

export interface RunOutcome {
  victory: boolean;
  mode: GameMode;
  levelId: number;
  levelName: string;
  customLevelId?: string | null;
  distance: number;
  percent: number;
  shardsEarned: number;
  isTutorial: boolean;
  newlyUnlockedLevel: number | null;
  newlyUnlockedSkin: SkinId | null;
  challengeId: string | null;
  challengeName: string | null;
  challengeRewardShards: number;
  isInfinite2P: boolean;
  winnerPlayer: 1 | 2 | 0 | null;
  p1Distance: number;
  p2Distance: number;
  p1Skin: SkinId;
  p2Skin: SkinId;
  isNewInfiniteRecord: boolean;
}
