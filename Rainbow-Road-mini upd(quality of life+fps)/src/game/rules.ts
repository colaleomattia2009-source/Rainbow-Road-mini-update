import {
  getChallengeById,
  getLevelById,
  getSkinById,
  LEVELS,
  POWERUP_META,
  SKINS,
  TIMED_CHALLENGE_IDS,
  VALID_CHALLENGE_IDS,
} from './catalog';
import { VALID_LANGUAGE_CODES } from './i18n';
import {
  BackupFrequency,
  BestByLevel,
  ChallengeConfig,
  GameSettings,
  LanguageCode,
  PlayerProgress,
  PowerUpType,
  SkinId,
} from './types';

export const DAILY_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const WEEKLY_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

export function getChallengeCooldownRemainingMs(
  challenge: Pick<ChallengeConfig, 'id' | 'cadence'>,
  challengeLastCompletedAt: Record<string, number> | undefined,
  nowMs = Date.now()
): number {
  if (challenge.cadence === 'classic') return 0;
  const lastCompleted = challengeLastCompletedAt?.[challenge.id];
  if (!lastCompleted || !Number.isFinite(lastCompleted) || lastCompleted <= 0) return 0;
  const duration = challenge.cadence === 'daily' ? DAILY_COOLDOWN_MS : WEEKLY_COOLDOWN_MS;
  const expiresAt = lastCompleted + duration;
  return Math.max(0, expiresAt - nowMs);
}

export function canStartChallenge(
  challenge: Pick<ChallengeConfig, 'id' | 'cadence'>,
  challengeLastCompletedAt: Record<string, number> | undefined,
  nowMs = Date.now()
): boolean {
  return getChallengeCooldownRemainingMs(challenge, challengeLastCompletedAt, nowMs) <= 0;
}

export interface PowerUpStateSnapshot {
  activePowerUp: PowerUpType | null;
  activePowerUpTimer: number;
  magnetTimer: number;
  shieldCharges: number;
  shieldInvulnTimer: number;
}

export function shouldMagnetAttractPickup(type: PowerUpType, unrestricted = false): boolean {
  if (unrestricted) return true;
  return type === 'shard' || type === 'shield';
}

export const OMEGA_WARP_DISTANCE = 100;
export const OMEGA_POST_ABILITY_IFRAME = 1.5;

export function stepSkinPowerTimers(
  activeTimer: number,
  cooldownTimer: number,
  dt: number
): { activeTimer: number; cooldownTimer: number } {
  if (activeTimer > 0) {
    return {
      activeTimer: Math.max(0, activeTimer - dt),
      cooldownTimer,
    };
  }
  if (cooldownTimer > 0) {
    return {
      activeTimer: 0,
      cooldownTimer: Math.max(0, cooldownTimer - dt),
    };
  }
  return { activeTimer: 0, cooldownTimer: 0 };
}

export function computeSkinPowerSpeedMultiplier(skinId: SkinId, skinPowerActive: boolean): number {
  if (!skinPowerActive) return 1.0;
  if (skinId === 'solar') return 1.15;
  if (skinId === 'zenith') return 1.35;
  return 1.0;
}

export const PLANET_LOCAL_OFFSET = { x: 104, y: 44, z: -440 } as const;
export const PLANET_OUTER_RADIUS = 59.5;

export function compute2PBackdropPlacement(
  runnerOffsetX: number,
  runnerZPos: number
): {
  groupX: number;
  groupY: number;
  groupZ: number;
  planetWorldX: number;
  planetWorldY: number;
  planetWorldZ: number;
  xyDistanceFromTunnel: number;
  clearsTunnel: boolean;
} {
  const groupX = runnerOffsetX;
  const groupY = 0;
  const groupZ = -runnerZPos;
  const planetWorldX = groupX + PLANET_LOCAL_OFFSET.x;
  const planetWorldY = groupY + PLANET_LOCAL_OFFSET.y;
  const planetWorldZ = groupZ + PLANET_LOCAL_OFFSET.z;
  const dx = planetWorldX - runnerOffsetX;
  const dy = planetWorldY;
  const xyDistanceFromTunnel = Math.hypot(dx, dy);
  return {
    groupX,
    groupY,
    groupZ,
    planetWorldX,
    planetWorldY,
    planetWorldZ,
    xyDistanceFromTunnel,
    clearsTunnel: xyDistanceFromTunnel > TUNNEL_RADIUS + PLANET_OUTER_RADIUS + 10,
  };
}

export interface PlayerAbilitySlotState {
  activeTimer: number;
  cooldownTimer: number;
  cutsceneTimer: number;
  cutsceneDuration: number;
  cutsceneSeq: number;
  cutscenePhase: 'impact' | 'climax' | 'burst';
}

export function createIdleAbilitySlotState(): PlayerAbilitySlotState {
  return {
    activeTimer: 0,
    cooldownTimer: 0,
    cutsceneTimer: 0,
    cutsceneDuration: 0.78,
    cutsceneSeq: 0,
    cutscenePhase: 'impact',
  };
}

export function triggerPlayerAbilitySlot(
  slot: PlayerAbilitySlotState,
  skinId: SkinId,
  cutsceneDuration = 0.78
): PlayerAbilitySlotState {
  if (slot.activeTimer > 0 || slot.cooldownTimer > 0) return slot;
  const skinCfg = getSkinById(skinId);
  return {
    activeTimer: skinCfg.powerDuration,
    cooldownTimer: skinCfg.powerCooldown,
    cutsceneTimer: cutsceneDuration,
    cutsceneDuration,
    cutsceneSeq: slot.cutsceneSeq + 1,
    cutscenePhase: 'impact',
  };
}

export function stepPlayerAbilitySlot(
  slot: PlayerAbilitySlotState,
  dt: number
): PlayerAbilitySlotState {
  const nextTimers = stepSkinPowerTimers(slot.activeTimer, slot.cooldownTimer, dt);
  const nextCutsceneTimer = Math.max(0, slot.cutsceneTimer - dt);
  let nextPhase = slot.cutscenePhase;
  if (nextCutsceneTimer > 0) {
    const elapsed = slot.cutsceneDuration - nextCutsceneTimer;
    nextPhase = elapsed < 0.16 ? 'impact' : elapsed < 0.52 ? 'climax' : 'burst';
  }
  return {
    ...slot,
    activeTimer: nextTimers.activeTimer,
    cooldownTimer: nextTimers.cooldownTimer,
    cutsceneTimer: nextCutsceneTimer,
    cutscenePhase: nextPhase,
  };
}

/**
 * Magnet runs on an independent magnetTimer so collecting Magnet NEVER cancels
 * active Turbo / Bridge / Nova / Shield, and collecting other power-ups never cancels Magnet.
 * During Magnet, shields accumulate up to a maximum of x1 shield.
 */
export function applyNonShardPowerUpPickup(
  state: PowerUpStateSnapshot,
  type: PowerUpType,
  options?: { magnetActive?: boolean; maxShields?: number }
): PowerUpStateSnapshot {
  if (type === 'shield') {
    const magnetOn = Boolean(
      options?.magnetActive || state.magnetTimer > 0 || state.activePowerUp === 'magnet'
    );
    const cap = magnetOn ? 1 : (options?.maxShields ?? 2);
    const nextCharges = state.shieldCharges < cap ? state.shieldCharges + 1 : state.shieldCharges;
    return {
      ...state,
      shieldCharges: nextCharges,
    };
  }
  if (type === 'magnet') {
    return {
      ...state,
      magnetTimer: Math.max(state.magnetTimer, POWERUP_META.magnet.duration),
    };
  }
  if (type === 'turbo') {
    return {
      ...state,
      activePowerUp: 'turbo',
      activePowerUpTimer: POWERUP_META.turbo.duration,
    };
  }
  if (type === 'bridge') {
    return {
      ...state,
      activePowerUp: 'bridge',
      activePowerUpTimer: POWERUP_META.bridge.duration,
    };
  }
  if (type === 'nova') {
    return {
      ...state,
      activePowerUp: 'nova',
      activePowerUpTimer: POWERUP_META.nova.duration,
      shieldInvulnTimer: Math.max(state.shieldInvulnTimer, 2.0),
    };
  }
  return state;
}

export function formatChallengeRemainingTime(remainingMs: number): string {
  const totalSec = Math.max(1, Math.ceil(remainingMs / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (days > 0) return `${days}g ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export const TUNNEL_RADIUS = 14;
export const SEGMENTS = 16;
export const RING_SPACING = 4;
export const BALL_RADIUS = 0.85;
export const START_EXTRA_RINGS = 8;
export const APOTHEM = TUNNEL_RADIUS * Math.cos(Math.PI / SEGMENTS);
export const BALL_Y_OFFSET = -(APOTHEM - BALL_RADIUS);

export function normalizeAngle(angle: number): number {
  const twoPi = Math.PI * 2;
  let a = angle % twoPi;
  if (a < 0) a += twoPi;
  return a;
}

export function wrapRotationNear(targetRotZ: number, currentRotZ: number): number {
  const twoPi = Math.PI * 2;
  let diff = (targetRotZ - currentRotZ) % twoPi;
  if (diff > Math.PI) diff -= twoPi;
  if (diff < -Math.PI) diff += twoPi;
  return currentRotZ + diff;
}

export function rotationZToSegment(rotationZ: number, segments = SEGMENTS): number {
  const segmentAngle = (Math.PI * 2) / segments;
  const angle = normalizeAngle(1.5 * Math.PI + rotationZ);
  return Math.floor((angle + segmentAngle / 2) / segmentAngle) % segments;
}

export function checkTunnelCollision(
  zPosAbs: number,
  rotationZ: number,
  holeGrid: boolean[][],
  numRings: number,
  ringSpacing = RING_SPACING,
  segments = SEGMENTS,
  endless = false
): { isWin: boolean; isHole: boolean; ringIndex: number; segmentIndex: number } {
  const ringIndex = Math.floor(zPosAbs / ringSpacing);
  const segmentIndex = rotationZToSegment(rotationZ, segments);

  if (!endless && ringIndex >= numRings - 5) {
    return { isWin: true, isHole: false, ringIndex, segmentIndex };
  }

  const isHole =
    ringIndex >= 0 &&
    ringIndex < holeGrid.length &&
    Boolean(holeGrid[ringIndex]?.[segmentIndex]);

  return { isWin: false, isHole, ringIndex, segmentIndex };
}

function computeAutopilotFromRowLookup(
  zPosAbs: number,
  rotationZ: number,
  hasHoleAt: (ring: number, seg: number) => boolean,
  ringSpacing = RING_SPACING,
  segments = SEGMENTS
): number {
  const currentRing = Math.floor(zPosAbs / ringSpacing);
  const segmentAngle = (Math.PI * 2) / segments;
  const currentAngle = normalizeAngle(1.5 * Math.PI + rotationZ);
  const currentSeg = Math.floor((currentAngle + segmentAngle / 2) / segmentAngle) % segments;

  const MAX_LOOKAHEAD = 22;

  let currentSafeDist = 0;
  for (let i = 1; i <= MAX_LOOKAHEAD; i++) {
    const checkRing = currentRing + i;
    if (hasHoleAt(checkRing, currentSeg)) {
      break;
    }
    currentSafeDist++;
  }

  if (currentSafeDist > 8) {
    const targetAngle = currentSeg * segmentAngle;
    let diff = targetAngle - currentAngle;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    return diff * 0.08;
  }

  let bestSeg = currentSeg;
  let bestScore = -99999;

  for (let seg = 0; seg < segments; seg++) {
    let score = 0;
    const cwDist = (seg - currentSeg + segments) % segments;
    const ccwDist = (currentSeg - seg + segments) % segments;
    const dist = Math.min(cwDist, ccwDist);
    const dir = cwDist <= ccwDist ? 1 : -1;

    score -= dist * 2;

    let clearAhead = 0;
    for (let i = 1; i <= MAX_LOOKAHEAD; i++) {
      const checkRing = currentRing + i;
      if (hasHoleAt(checkRing, seg)) {
        break;
      }
      clearAhead++;
    }

    score += clearAhead * 15;

    let transitionSafe = true;
    if (dist > 0) {
      let stepSeg = currentSeg;
      for (let step = 1; step <= dist; step++) {
        stepSeg = (stepSeg + dir + segments) % segments;
        const checkRadius = Math.min(4, step + 1);
        for (let r = 1; r <= checkRadius; r++) {
          if (hasHoleAt(currentRing + r, stepSeg)) {
            transitionSafe = false;
          }
        }
      }
    }

    if (!transitionSafe) {
      score -= 1000;
    }

    if (score > bestScore) {
      bestScore = score;
      bestSeg = seg;
    }
  }

  const targetAngle = bestSeg * segmentAngle;
  let diff = targetAngle - currentAngle;
  while (diff < -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;
  return diff * 0.22;
}

export function computeAutopilotTargetDelta(
  zPosAbs: number,
  rotationZ: number,
  holeGrid: boolean[][],
  numRings: number,
  ringSpacing = RING_SPACING,
  segments = SEGMENTS
): number {
  return computeAutopilotFromRowLookup(
    zPosAbs,
    rotationZ,
    (ring, seg) => ring >= 0 && ring < numRings && holeGrid[ring]?.[seg] === true,
    ringSpacing,
    segments
  );
}

export function computeInfiniteAutopilotDelta(
  zPosAbs: number,
  rotationZ: number,
  holeGrid: Map<number, boolean[]>,
  ringSpacing = RING_SPACING,
  segments = SEGMENTS
): number {
  return computeAutopilotFromRowLookup(
    zPosAbs,
    rotationZ,
    (ring, seg) => ring >= 0 && Boolean(holeGrid.get(ring)?.[seg]),
    ringSpacing,
    segments
  );
}

/**
 * Shield Safe Landing: verifies a multi-ring clear corridor (ringIndex..ringIndex+6)
 * so using a shield NEVER teleports the player directly onto a nearby hole/trap!
 */
export function findSafeAdjacentRotation(
  ringIndex: number,
  currentSeg: number,
  holeGrid: boolean[][],
  segments = SEGMENTS,
  currentRotZ = 0
): number {
  const segmentAngle = (Math.PI * 2) / segments;
  const LOOKAHEAD_RINGS = 6;

  let bestCand = -1;
  let bestScore = -99999;

  for (let offset = 1; offset <= Math.floor(segments / 2); offset++) {
    for (const dir of [1, -1]) {
      const cand = (currentSeg + offset * dir + segments) % segments;
      const immediateSafe = !holeGrid[ringIndex]?.[cand] && !holeGrid[ringIndex + 1]?.[cand];
      if (!immediateSafe) continue;

      let clearRunway = 0;
      for (let r = 0; r <= LOOKAHEAD_RINGS; r++) {
        if (holeGrid[ringIndex + r]?.[cand]) break;
        clearRunway++;
      }

      if (clearRunway > LOOKAHEAD_RINGS) {
        const rawTarget = cand * segmentAngle - 1.5 * Math.PI;
        return wrapRotationNear(rawTarget, currentRotZ);
      }

      const score = clearRunway * 25 - offset * 4;
      if (score > bestScore) {
        bestScore = score;
        bestCand = cand;
      }
    }
  }

  if (bestCand >= 0) {
    return wrapRotationNear(bestCand * segmentAngle - 1.5 * Math.PI, currentRotZ);
  }

  return wrapRotationNear(currentSeg * segmentAngle - 1.5 * Math.PI, currentRotZ);
}

export function canUnlockSkin(progress: PlayerProgress, skinId: SkinId): { ok: boolean; reason?: string } {
  if (progress.unlockedSkins.includes(skinId)) {
    return { ok: false, reason: 'Skin già sbloccata' };
  }
  const skin = getSkinById(skinId);
  if (progress.shards < skin.costShards) {
    return {
      ok: false,
      reason: `Servono ${skin.costShards} Cosmic Shards (hai ${progress.shards})`,
    };
  }
  return { ok: true };
}

export function unlockSkinWithShards(progress: PlayerProgress, skinId: SkinId): PlayerProgress {
  const check = canUnlockSkin(progress, skinId);
  if (!check.ok) return progress;
  const skin = getSkinById(skinId);
  return {
    ...progress,
    shards: Math.max(0, progress.shards - skin.costShards),
    unlockedSkins: [...progress.unlockedSkins, skinId],
    selectedSkin: skinId,
  };
}

export function applyRunOutcomeToProgress(
  progress: PlayerProgress,
  params: {
    levelId: number;
    percent: number;
    shardsEarned: number;
    victory: boolean;
    isTutorial: boolean;
    challengeId?: string | null;
    isInfinite2P?: boolean;
    isCustom?: boolean;
    distance?: number;
    nowMs?: number;
  }
): {
  nextProgress: PlayerProgress;
  newlyUnlockedLevel: number | null;
  newlyUnlockedSkin: SkinId | null;
  challengeRewardShards: number;
  isNewInfiniteRecord: boolean;
} {
  const nowMs = params.nowMs ?? Date.now();
  if (params.isTutorial) {
    return {
      nextProgress: {
        ...progress,
        totalRuns: progress.totalRuns + 1,
        runsSinceBackup: progress.runsSinceBackup + 1,
      },
      newlyUnlockedLevel: null,
      newlyUnlockedSkin: null,
      challengeRewardShards: 0,
      isNewInfiniteRecord: false,
    };
  }

  if (params.isCustom) {
    return {
      nextProgress: {
        ...progress,
        shards: progress.shards + Math.max(0, Math.round(params.shardsEarned)),
        totalRuns: progress.totalRuns + 1,
        runsSinceBackup: progress.runsSinceBackup + 1,
      },
      newlyUnlockedLevel: null,
      newlyUnlockedSkin: null,
      challengeRewardShards: 0,
      isNewInfiniteRecord: false,
    };
  }

  if (params.isInfinite2P) {
    const dist = Math.max(0, Math.round(params.distance ?? 0));
    const isNewRecord = dist > progress.bestInfiniteDistance;
    return {
      nextProgress: {
        ...progress,
        shards: progress.shards + Math.max(0, Math.round(params.shardsEarned)),
        bestInfiniteDistance: Math.max(progress.bestInfiniteDistance, dist),
        totalRuns: progress.totalRuns + 1,
        runsSinceBackup: progress.runsSinceBackup + 1,
      },
      newlyUnlockedLevel: null,
      newlyUnlockedSkin: null,
      challengeRewardShards: 0,
      isNewInfiniteRecord: isNewRecord,
    };
  }

  if (params.challengeId) {
    const challenge = getChallengeById(params.challengeId);
    const alreadyDone = progress.completedChallenges.includes(params.challengeId);
    let challengeReward = 0;
    const nextCompleted = [...progress.completedChallenges];
    const nextTimestamps: Record<string, number> = {
      ...(progress.challengeLastCompletedAt || {}),
    };

    // Timer for daily/weekly ONLY starts when completed (victory === true). Failure allows unlimited retries!
    if (params.victory && challenge) {
      if (challenge.cadence === 'classic') {
        challengeReward = alreadyDone
          ? Math.round(challenge.rewardShards * 0.35)
          : challenge.rewardShards;
      } else {
        challengeReward = challenge.rewardShards;
        nextTimestamps[challenge.id] = nowMs;
      }
      if (!alreadyDone) {
        nextCompleted.push(challenge.id);
      }
    }

    return {
      nextProgress: {
        ...progress,
        shards: progress.shards + Math.max(0, Math.round(params.shardsEarned + challengeReward)),
        completedChallenges: nextCompleted,
        challengeLastCompletedAt: nextTimestamps,
        totalRuns: progress.totalRuns + 1,
        runsSinceBackup: progress.runsSinceBackup + 1,
      },
      newlyUnlockedLevel: null,
      newlyUnlockedSkin: null,
      challengeRewardShards: challengeReward,
      isNewInfiniteRecord: false,
    };
  }

  const key = `l${params.levelId}` as keyof BestByLevel;
  const prevBest = progress.bestByLevel[key] ?? 0;
  const clampedPct = Math.max(0, Math.min(100, Math.round(params.percent)));
  const nextBestByLevel: BestByLevel = {
    ...progress.bestByLevel,
    [key]: Math.max(prevBest, clampedPct),
  };

  let nextUnlockedLevel = progress.unlockedLevel;
  let newlyUnlockedLevel: number | null = null;
  if (params.victory && params.levelId >= progress.unlockedLevel && params.levelId < LEVELS.length) {
    nextUnlockedLevel = params.levelId + 1;
    newlyUnlockedLevel = nextUnlockedLevel;
  }

  let nextUnlockedSkins = [...progress.unlockedSkins];
  let newlyUnlockedSkin: SkinId | null = null;
  if (params.victory) {
    const rewardSkin = SKINS.find((s) => s.unlockLevelRequired === params.levelId + 1);
    if (rewardSkin && !nextUnlockedSkins.includes(rewardSkin.id)) {
      nextUnlockedSkins.push(rewardSkin.id);
      newlyUnlockedSkin = rewardSkin.id;
    }
  }

  const levelCfg = getLevelById(params.levelId);
  const winBonus = params.victory ? 30 + levelCfg.id * 15 : 0;

  return {
    nextProgress: {
      ...progress,
      shards: progress.shards + Math.max(0, Math.round(params.shardsEarned + winBonus)),
      unlockedSkins: nextUnlockedSkins,
      unlockedLevel: nextUnlockedLevel,
      bestByLevel: nextBestByLevel,
      totalRuns: progress.totalRuns + 1,
      runsSinceBackup: progress.runsSinceBackup + 1,
    },
    newlyUnlockedLevel,
    newlyUnlockedSkin,
    challengeRewardShards: 0,
    isNewInfiniteRecord: false,
  };
}

export function shouldPromptManualBackup(
  autoSaveCloud: boolean,
  frequency: BackupFrequency,
  runsSinceBackup: number,
  lastBackupTimestamp: number,
  nowMs: number
): boolean {
  if (autoSaveCloud) return false;
  switch (frequency) {
    case 'every_run':
      return runsSinceBackup >= 1;
    case 'every_3_runs':
      return runsSinceBackup >= 3;
    case 'every_5_runs':
      return runsSinceBackup >= 5;
    case 'every_10_min':
      if (lastBackupTimestamp <= 0) return runsSinceBackup >= 1;
      return nowMs - lastBackupTimestamp >= 10 * 60 * 1000;
    case 'manual_only':
    default:
      return false;
  }
}

const VALID_SKIN_IDS: SkinId[] = [
  'prism',
  'sakura',
  'solar',
  'aurora',
  'chronos',
  'magnetar',
  'zenith',
  'omega',
  'celestial',
];

export function sanitizeCloudSavePayload(
  uid: string,
  displayName: string | null | undefined,
  progress: PlayerProgress,
  settings: GameSettings
) {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || 'player';
  const safeName = (displayName || 'Cosmic Pilot').slice(0, 64);

  const filteredSkins = progress.unlockedSkins
    .filter((s): s is SkinId => VALID_SKIN_IDS.includes(s))
    .slice(0, 12);
  if (filteredSkins.length === 0) filteredSkins.push('prism');

  const selectedSkin: SkinId = VALID_SKIN_IDS.includes(progress.selectedSkin)
    ? progress.selectedSkin
    : 'prism';

  const filteredChallenges = Array.from(
    new Set(
      (progress.completedChallenges || []).filter((id) => VALID_CHALLENGE_IDS.includes(id))
    )
  ).slice(0, 20);

  const challengeLastCompletedAt: Record<string, number> = {};
  for (const id of TIMED_CHALLENGE_IDS) {
    const rawTs = progress.challengeLastCompletedAt?.[id];
    if (typeof rawTs === 'number' && Number.isFinite(rawTs) && rawTs > 0) {
      challengeLastCompletedAt[id] = Math.min(9_999_999_999_999, Math.round(rawTs));
    }
  }

  const clampPct = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : undefined;

  const bestByLevel: Record<string, number> = {};
  for (const k of ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9', 'l10', 'l11', 'l12'] as const) {
    const val = clampPct(progress.bestByLevel[k]);
    if (val !== undefined) bestByLevel[k] = val;
  }

  return {
    uid: safeUid,
    displayName: safeName,
    shards: Math.max(0, Math.min(10_000_000, Math.round(progress.shards))),
    unlockedSkins: Array.from(new Set(filteredSkins)),
    selectedSkin,
    unlockedLevel: Math.max(1, Math.min(LEVELS.length, Math.round(progress.unlockedLevel))),
    bestByLevel,
    completedChallenges: filteredChallenges,
    challengeLastCompletedAt,
    bestInfiniteDistance: Math.max(
      0,
      Math.min(1_000_000, Math.round(progress.bestInfiniteDistance || 0))
    ),
    settings: {
      language: VALID_LANGUAGE_CODES.includes(settings.language as LanguageCode)
        ? settings.language
        : 'en',
      theme: settings.theme === 'light' ? 'light' : 'dark',
      autoSaveCloud: Boolean(settings.autoSaveCloud),
      backupFrequency: String(settings.backupFrequency).slice(0, 32),
      musicStyle: String(settings.musicStyle).slice(0, 32),
      musicVolume: Math.max(0, Math.min(1, Number(settings.musicVolume) || 0)),
      sfxVolume: Math.max(0, Math.min(1, Number(settings.sfxVolume) || 0)),
      masterVolume: Math.max(0, Math.min(1, Number(settings.masterVolume) || 0)),
      isMuted: Boolean(settings.isMuted),
      reverbEnabled: Boolean(settings.reverbEnabled),
      graphicsQuality: String(settings.graphicsQuality).slice(0, 16),
      fov: Math.max(60, Math.min(105, Math.round(settings.fov))),
      showFps: Boolean(settings.showFps),
      particleDensity: String(settings.particleDensity).slice(0, 16),
      starDensity: Math.max(200, Math.min(5000, Math.round(settings.starDensity))),
      shaderQuality: String(settings.shaderQuality).slice(0, 16),
      vsyncMode:
        settings.vsyncMode === 'on' || settings.vsyncMode === 'off'
          ? settings.vsyncMode
          : 'adaptive',
      cameraShake: Boolean(settings.cameraShake),
      pixelRatioScale: Math.max(0.5, Math.min(2.0, Number(settings.pixelRatioScale) || 1)),
    },
    totalRuns: Math.max(0, Math.min(1_000_000, Math.round(progress.totalRuns))),
  };
}

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64: string): Uint8Array {
  const normalized = b64.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const bin = atob(normalized + '='.repeat(padLen));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export function clampBrightness(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 100;
  return Math.max(70, Math.min(130, Math.round(value)));
}

export function encodePortableSaveCode(
  progress: PlayerProgress,
  settings: GameSettings
): string {
  const sanitized = sanitizeCloudSavePayload('portable', 'Pilot', progress, settings);
  const compact = {
    v: 1,
    p: {
      shards: sanitized.shards,
      unlockedSkins: sanitized.unlockedSkins,
      selectedSkin: sanitized.selectedSkin,
      unlockedLevel: sanitized.unlockedLevel,
      selectedLevel: Math.max(1, Math.min(sanitized.unlockedLevel, progress.selectedLevel || 1)),
      bestByLevel: sanitized.bestByLevel,
      completedChallenges: sanitized.completedChallenges,
      challengeLastCompletedAt: sanitized.challengeLastCompletedAt,
      bestInfiniteDistance: sanitized.bestInfiniteDistance,
      totalRuns: sanitized.totalRuns,
    },
    s: {
      ...sanitized.settings,
      brightness: clampBrightness(settings.brightness),
    },
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  const encoded = bytesToBase64Url(bytes);
  const sig = fnv1aHex(`RR3D1:${encoded}`);
  return `RR3D1.${encoded}.${sig}`;
}

export function decodePortableSaveCode(rawCode: string): {
  ok: true;
  progress: Partial<PlayerProgress>;
  settings: Partial<GameSettings>;
} | {
  ok: false;
  reason: 'empty' | 'format' | 'checksum';
} {
  const trimmed = rawCode.trim();
  if (!trimmed) return { ok: false, reason: 'empty' };
  const parts = trimmed.split('.');
  if (parts.length !== 3 || parts[0] !== 'RR3D1' || !parts[1] || !parts[2]) {
    return { ok: false, reason: 'format' };
  }
  const expectedSig = fnv1aHex(`RR3D1:${parts[1]}`);
  if (parts[2].toLowerCase() !== expectedSig) {
    return { ok: false, reason: 'checksum' };
  }
  try {
    const bytes = base64UrlToBytes(parts[1]);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as {
      v?: number;
      p?: Partial<PlayerProgress>;
      s?: Partial<GameSettings>;
    };
    if (!parsed || parsed.v !== 1 || !parsed.p) {
      return { ok: false, reason: 'format' };
    }
    const unlockedLevel =
      typeof parsed.p.unlockedLevel === 'number'
        ? Math.max(1, Math.min(LEVELS.length, Math.round(parsed.p.unlockedLevel)))
        : 1;
    const selectedLevel =
      typeof parsed.p.selectedLevel === 'number'
        ? Math.max(1, Math.min(unlockedLevel, Math.round(parsed.p.selectedLevel)))
        : 1;
    const sanitized = sanitizeCloudSavePayload(
      'portable',
      'Pilot',
      {
        shards: typeof parsed.p.shards === 'number' ? parsed.p.shards : 0,
        unlockedSkins: Array.isArray(parsed.p.unlockedSkins) ? parsed.p.unlockedSkins : ['prism'],
        selectedSkin: parsed.p.selectedSkin || 'prism',
        unlockedLevel,
        selectedLevel,
        bestByLevel: parsed.p.bestByLevel || {},
        completedChallenges: Array.isArray(parsed.p.completedChallenges)
          ? parsed.p.completedChallenges
          : [],
        challengeLastCompletedAt: parsed.p.challengeLastCompletedAt || {},
        bestInfiniteDistance:
          typeof parsed.p.bestInfiniteDistance === 'number' ? parsed.p.bestInfiniteDistance : 0,
        totalRuns: typeof parsed.p.totalRuns === 'number' ? parsed.p.totalRuns : 0,
        lastBackupTimestamp: Date.now(),
        runsSinceBackup: 0,
      },
      {
        language: (parsed.s?.language as LanguageCode) || 'en',
        theme: parsed.s?.theme === 'light' ? 'light' : 'dark',
        musicStyle: (parsed.s?.musicStyle as GameSettings['musicStyle']) || 'undertale',
        activeCustomTrackId: null,
        masterVolume: typeof parsed.s?.masterVolume === 'number' ? parsed.s.masterVolume : 0.85,
        musicVolume: typeof parsed.s?.musicVolume === 'number' ? parsed.s.musicVolume : 0.72,
        sfxVolume: typeof parsed.s?.sfxVolume === 'number' ? parsed.s.sfxVolume : 0.82,
        isMuted: Boolean(parsed.s?.isMuted),
        reverbEnabled: parsed.s?.reverbEnabled !== false,
        graphicsQuality: (parsed.s?.graphicsQuality as GameSettings['graphicsQuality']) || 'high',
        pixelRatioScale:
          typeof parsed.s?.pixelRatioScale === 'number' ? parsed.s.pixelRatioScale : 1.5,
        fov: typeof parsed.s?.fov === 'number' ? parsed.s.fov : 76,
        particleDensity: (parsed.s?.particleDensity as GameSettings['particleDensity']) || 'high',
        starDensity: typeof parsed.s?.starDensity === 'number' ? parsed.s.starDensity : 2400,
        shaderQuality: (parsed.s?.shaderQuality as GameSettings['shaderQuality']) || 'maximum',
        vsyncMode:
          parsed.s?.vsyncMode === 'on' || parsed.s?.vsyncMode === 'off'
            ? parsed.s.vsyncMode
            : 'adaptive',
        showFps: Boolean(parsed.s?.showFps),
        cameraShake: parsed.s?.cameraShake !== false,
        keyBindings: { left: 'KeyA', right: 'KeyD', power: 'Space', pause: 'Escape' },
        p2KeyBindings: { left: 'ArrowLeft', right: 'ArrowRight', power: 'Enter' },
        editorKeyBindings: {
          forward: 'KeyW',
          backward: 'KeyS',
          rotateLeft: 'ArrowLeft',
          rotateRight: 'ArrowRight',
        },
        autoSaveCloud: Boolean(parsed.s?.autoSaveCloud),
        backupFrequency:
          (parsed.s?.backupFrequency as GameSettings['backupFrequency']) || 'every_run',
        brightness: clampBrightness(parsed.s?.brightness),
      }
    );

    return {
      ok: true,
      progress: {
        shards: sanitized.shards,
        unlockedSkins: sanitized.unlockedSkins,
        selectedSkin: sanitized.selectedSkin,
        unlockedLevel: sanitized.unlockedLevel,
        selectedLevel,
        bestByLevel: sanitized.bestByLevel,
        completedChallenges: sanitized.completedChallenges,
        challengeLastCompletedAt: sanitized.challengeLastCompletedAt,
        bestInfiniteDistance: sanitized.bestInfiniteDistance,
        totalRuns: sanitized.totalRuns,
        lastBackupTimestamp: Date.now(),
        runsSinceBackup: 0,
      },
      settings: {
        ...(sanitized.settings as Partial<GameSettings>),
        brightness: clampBrightness(parsed.s?.brightness),
      },
    };
  } catch {
    return { ok: false, reason: 'format' };
  }
}
