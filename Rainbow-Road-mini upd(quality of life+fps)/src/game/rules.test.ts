import test from 'node:test';
import assert from 'node:assert/strict';
import { CUSTOM_MUSIC_CATEGORIES, isSupportedAudioFile, MAX_CUSTOM_TRACKS } from '../services/customMusicStorage';
import {
  buildFirebaseDeployDiagnostics,
  isLocalOrFirebaseManagedHost,
  RawFirebaseConfig,
  resolveEffectiveFirebaseConfig,
} from '../services/firebaseConfigHelper';
import { CHALLENGES, DEFAULT_PROGRESS, DEFAULT_SETTINGS, getSkinById, LEVELS, POWERUP_META, SKINS } from './catalog';
import {
  computeEffectiveDelta,
  computeNextAdaptiveRecoveryFrames,
  detectTargetFrameMs,
} from './core/framePacer';
import {
  applyCustomThemePreset,
  applyCustomTunnelColor,
  clampEditorWindowSize,
  createBlankCustomLevel,
  createStarterCustomLevels,
  CUSTOM_COLOR_PALETTE,
  decodeCustomLevelCode,
  deleteEditorSelection,
  encodeCustomLevelCode,
  formatRotationDegrees,
  hexToHsl,
  moveCustomArch,
  moveCustomPickup,
  moveCustomTilePiece,
  placeCustomPickup,
  resizeCustomLevel,
  setCustomTilePiece,
  stepCustomEditorRotation,
  stepCustomEditorWheelRing,
  toggleCustomArch,
} from './custom/customLevelRules';
import { getTranslations, SUPPORTED_LANGUAGES } from './i18n';
import { SpatialPickupIndex } from './perf/spatialPickupIndex';
import {
  applyNonShardPowerUpPickup,
  applyRunOutcomeToProgress,
  canStartChallenge,
  canUnlockSkin,
  checkTunnelCollision,
  clampBrightness,
  compute2PBackdropPlacement,
  computeAutopilotTargetDelta,
  computeInfiniteAutopilotDelta,
  computeSkinPowerSpeedMultiplier,
  createIdleAbilitySlotState,
  DAILY_COOLDOWN_MS,
  decodePortableSaveCode,
  encodePortableSaveCode,
  findSafeAdjacentRotation,
  formatChallengeRemainingTime,
  getChallengeCooldownRemainingMs,
  OMEGA_POST_ABILITY_IFRAME,
  OMEGA_WARP_DISTANCE,
  PLANET_OUTER_RADIUS,
  rotationZToSegment,
  sanitizeCloudSavePayload,
  SEGMENTS,
  shouldMagnetAttractPickup,
  shouldPromptManualBackup,
  stepPlayerAbilitySlot,
  stepSkinPowerTimers,
  triggerPlayerAbilitySlot,
  TUNNEL_RADIUS,
  unlockSkinWithShards,
  WEEKLY_COOLDOWN_MS,
} from './rules';

test('rotationZToSegment maps 0 rotation to bottom segment 12', () => {
  assert.equal(rotationZToSegment(0, 16), 12);
});

test('checkTunnelCollision detects holes, safe tiles, victory rings, and endless mode', () => {
  const grid: boolean[][] = Array.from({ length: 100 }, () => new Array(SEGMENTS).fill(false));
  grid[10][12] = true;

  const safeHit = checkTunnelCollision(20, 0, grid, 100, 4, SEGMENTS);
  assert.equal(safeHit.ringIndex, 5);
  assert.equal(safeHit.isHole, false);
  assert.equal(safeHit.isWin, false);

  const holeHit = checkTunnelCollision(40, 0, grid, 100, 4, SEGMENTS);
  assert.equal(holeHit.ringIndex, 10);
  assert.equal(holeHit.segmentIndex, 12);
  assert.equal(holeHit.isHole, true);

  const winHit = checkTunnelCollision(384, 0, grid, 100, 4, SEGMENTS, false);
  assert.equal(winHit.isWin, true);

  const endlessHit = checkTunnelCollision(384, 0, grid, 100, 4, SEGMENTS, true);
  assert.equal(endlessHit.isWin, false);
});

test('autopilot steers away from an imminent hole on current lane', () => {
  const grid: boolean[][] = Array.from({ length: 50 }, () => new Array(SEGMENTS).fill(false));
  grid[5][12] = true;
  grid[6][12] = true;

  const delta = computeAutopilotTargetDelta(8, 0, grid, 50, 4, SEGMENTS);
  assert.notEqual(delta, 0);
});

test('findSafeAdjacentRotation skips nearby trap corridors and picks a multi-ring safe lane', () => {
  const grid: boolean[][] = Array.from({ length: 30 }, () => new Array(SEGMENTS).fill(false));
  // Current lane 12 has hole at ring 5; adjacent lane 13 has a trap at ring 7; lane 11 has a trap at ring 6.
  grid[5][12] = true;
  grid[7][13] = true;
  grid[6][11] = true;

  const safeRotZ = findSafeAdjacentRotation(5, 12, grid, SEGMENTS, 0);
  const seg = rotationZToSegment(safeRotZ, SEGMENTS);
  // Must NOT land on current hole (12) or lanes with immediate ahead traps (11, 13)
  assert.notEqual(seg, 12);
  assert.notEqual(seg, 13);
  assert.notEqual(seg, 11);
  for (let r = 5; r <= 11; r++) {
    assert.equal(grid[r][seg], false);
  }
});

test('skin unlocking validates shard cost and updates equipped skin', () => {
  const poor = { ...DEFAULT_PROGRESS, shards: 200 };
  assert.equal(canUnlockSkin(poor, 'solar').ok, false);

  const rich = { ...DEFAULT_PROGRESS, shards: 500 };
  assert.equal(canUnlockSkin(rich, 'solar').ok, true);
  const unlocked = unlockSkinWithShards(rich, 'solar');
  assert.equal(unlocked.shards, 50);
  assert.equal(unlocked.selectedSkin, 'solar');
  assert.ok(unlocked.unlockedSkins.includes('solar'));
});

test('applyRunOutcomeToProgress never unlocks next level on tutorial victory', () => {
  const tutRes = applyRunOutcomeToProgress(DEFAULT_PROGRESS, {
    levelId: 1,
    percent: 100,
    shardsEarned: 20,
    victory: true,
    isTutorial: true,
  });

  assert.equal(tutRes.newlyUnlockedLevel, null);
  assert.equal(tutRes.newlyUnlockedSkin, null);
  assert.equal(tutRes.nextProgress.unlockedLevel, 1);
  assert.equal(tutRes.nextProgress.totalRuns, 1);
});

test('applyRunOutcomeToProgress unlocks next level, reward skin, and challenge shard rewards', () => {
  const res = applyRunOutcomeToProgress(DEFAULT_PROGRESS, {
    levelId: 1,
    percent: 100,
    shardsEarned: 25,
    victory: true,
    isTutorial: false,
  });

  assert.equal(res.newlyUnlockedLevel, 2);
  assert.equal(res.newlyUnlockedSkin, 'sakura');
  assert.equal(res.nextProgress.unlockedLevel, 2);
  assert.ok(res.nextProgress.unlockedSkins.includes('sakura'));
  assert.equal(res.nextProgress.bestByLevel.l1, 100);
  assert.ok(res.nextProgress.shards > 25);

  const chRes = applyRunOutcomeToProgress(DEFAULT_PROGRESS, {
    levelId: 4,
    percent: 100,
    shardsEarned: 10,
    victory: true,
    isTutorial: false,
    challengeId: 'no_shield_cyan',
  });
  assert.equal(chRes.challengeRewardShards, 140);
  assert.equal(chRes.nextProgress.shards, 150);
  assert.ok(chRes.nextProgress.completedChallenges.includes('no_shield_cyan'));
});

test('applyRunOutcomeToProgress records best infinite 2P distance', () => {
  const infRes = applyRunOutcomeToProgress(DEFAULT_PROGRESS, {
    levelId: 1,
    percent: 100,
    shardsEarned: 45,
    victory: true,
    isTutorial: false,
    isInfinite2P: true,
    distance: 2450,
  });

  assert.equal(infRes.isNewInfiniteRecord, true);
  assert.equal(infRes.nextProgress.bestInfiniteDistance, 2450);
  assert.equal(infRes.nextProgress.shards, 45);
});

test('shouldPromptManualBackup respects autoSaveCloud and frequency rules', () => {
  const now = 1_000_000;
  assert.equal(shouldPromptManualBackup(true, 'every_run', 5, 0, now), false);
  assert.equal(shouldPromptManualBackup(false, 'every_run', 1, 0, now), true);
  assert.equal(shouldPromptManualBackup(false, 'every_run', 0, 0, now), false);
  assert.equal(shouldPromptManualBackup(false, 'every_3_runs', 2, 0, now), false);
  assert.equal(shouldPromptManualBackup(false, 'every_3_runs', 3, 0, now), true);
  assert.equal(shouldPromptManualBackup(false, 'every_10_min', 1, now - 5 * 60_000, now), false);
  assert.equal(shouldPromptManualBackup(false, 'every_10_min', 1, now - 11 * 60_000, now), true);
  assert.equal(shouldPromptManualBackup(false, 'manual_only', 99, 0, now), false);
});

test('sanitizeCloudSavePayload enforces schema limits and strips unsafe characters', () => {
  const payload = sanitizeCloudSavePayload(
    'user$bad/id',
    'A'.repeat(120),
    {
      ...DEFAULT_PROGRESS,
      shards: 99_999_999,
      unlockedLevel: 99,
      unlockedSkins: ['prism', 'invalid' as never],
      selectedSkin: 'invalid' as never,
      completedChallenges: ['sprint_gold', 'fake_challenge'],
      bestInfiniteDistance: 4200,
    },
    { ...DEFAULT_SETTINGS, fov: 200, starDensity: 99999 }
  );

  assert.equal(payload.uid, 'userbadid');
  assert.equal(payload.displayName.length, 64);
  assert.equal(payload.shards, 10_000_000);
  assert.equal(payload.unlockedLevel, 12);
  assert.deepEqual(payload.unlockedSkins, ['prism']);
  assert.equal(payload.selectedSkin, 'prism');
  assert.deepEqual(payload.completedChallenges, ['sprint_gold']);
  assert.equal(payload.bestInfiniteDistance, 4200);
  assert.equal(payload.settings.fov, 105);
  assert.equal(payload.settings.starDensity, 5000);
});

test('DEFAULT_SETTINGS provides distinct configurable Player 1, Player 2, and Custom Editor key bindings', () => {
  assert.equal(DEFAULT_SETTINGS.keyBindings.left, 'KeyA');
  assert.equal(DEFAULT_SETTINGS.keyBindings.right, 'KeyD');
  assert.equal(DEFAULT_SETTINGS.keyBindings.power, 'Space');
  assert.equal(DEFAULT_SETTINGS.p2KeyBindings.left, 'ArrowLeft');
  assert.equal(DEFAULT_SETTINGS.p2KeyBindings.right, 'ArrowRight');
  assert.equal(DEFAULT_SETTINGS.p2KeyBindings.power, 'Enter');
  assert.equal(DEFAULT_SETTINGS.editorKeyBindings.forward, 'KeyW');
  assert.equal(DEFAULT_SETTINGS.editorKeyBindings.backward, 'KeyS');
  assert.equal(DEFAULT_SETTINGS.editorKeyBindings.rotateLeft, 'ArrowLeft');
  assert.equal(DEFAULT_SETTINGS.editorKeyBindings.rotateRight, 'ArrowRight');
});

test('catalog has 12 color-diverse progressive levels, 15 challenges (8 classic, 4 daily, 3 weekly), 9 skins, and 3.5s bridge', () => {
  assert.equal(LEVELS.length, 12);
  assert.equal(SKINS.length, 9);
  assert.equal(SKINS[SKINS.length - 1].id, 'celestial');
  assert.equal(SKINS[SKINS.length - 2].id, 'omega');
  const uniqueColors = new Set(LEVELS.map((l) => l.dominantColorName));
  assert.equal(uniqueColors.size, 12);
  assert.ok(LEVELS.some((l) => l.difficultyLabel === 'MEDIO-FACILE'));
  assert.ok(LEVELS.some((l) => l.difficultyLabel === 'MEDIO-DIFFICILE'));
  assert.ok(LEVELS.some((l) => l.difficultyLabel === 'DIFFICILE'));
  assert.equal(CHALLENGES.length, 15);
  assert.equal(CHALLENGES.filter((c) => c.cadence === 'classic').length, 8);
  assert.equal(CHALLENGES.filter((c) => c.cadence === 'daily').length, 4);
  assert.equal(CHALLENGES.filter((c) => c.cadence === 'weekly').length, 3);
  assert.equal(getSkinById('chronos').powerName, 'Dodge');
  assert.equal(POWERUP_META.bridge.duration, 3.5);
});

test('classic, daily, and weekly challenges only start cooldown timer on victory (failures allow unlimited retries)', () => {
  assert.ok(CHALLENGES.some((c) => c.cadence === 'classic'));
  assert.ok(CHALLENGES.some((c) => c.cadence === 'daily'));
  assert.ok(CHALLENGES.some((c) => c.cadence === 'weekly'));

  const now = 5_000_000;
  // Failure on daily does NOT set timestamp or lock out retries
  const lossDaily = applyRunOutcomeToProgress(DEFAULT_PROGRESS, {
    levelId: 2,
    percent: 42,
    shardsEarned: 6,
    victory: false,
    isTutorial: false,
    challengeId: 'daily_sakura_rush',
    nowMs: now,
  });
  assert.equal(lossDaily.challengeRewardShards, 0);
  assert.equal(
    getChallengeCooldownRemainingMs({ id: 'daily_sakura_rush', cadence: 'daily' }, lossDaily.nextProgress.challengeLastCompletedAt, now + 1000),
    0
  );

  // Victory on daily starts 24h cooldown
  const winDaily = applyRunOutcomeToProgress(lossDaily.nextProgress, {
    levelId: 2,
    percent: 100,
    shardsEarned: 10,
    victory: true,
    isTutorial: false,
    challengeId: 'daily_sakura_rush',
    nowMs: now + 5000,
  });
  assert.equal(winDaily.challengeRewardShards, 260);
  const remDaily = getChallengeCooldownRemainingMs(
    { id: 'daily_sakura_rush', cadence: 'daily' },
    winDaily.nextProgress.challengeLastCompletedAt,
    now + 5000 + 1000
  );
  assert.equal(remDaily, DAILY_COOLDOWN_MS - 1000);
  assert.equal(
    getChallengeCooldownRemainingMs(
      { id: 'daily_sakura_rush', cadence: 'daily' },
      winDaily.nextProgress.challengeLastCompletedAt,
      now + 5000 + DAILY_COOLDOWN_MS
    ),
    0
  );

  // Victory on weekly starts 7d cooldown
  const winWeekly = applyRunOutcomeToProgress(DEFAULT_PROGRESS, {
    levelId: 5,
    percent: 100,
    shardsEarned: 20,
    victory: true,
    isTutorial: false,
    challengeId: 'weekly_sunset_gauntlet',
    nowMs: now,
  });
  const remWeekly = getChallengeCooldownRemainingMs(
    { id: 'weekly_sunset_gauntlet', cadence: 'weekly' },
    winWeekly.nextProgress.challengeLastCompletedAt,
    now + 3600_000
  );
  assert.equal(remWeekly, WEEKLY_COOLDOWN_MS - 3600_000);
  assert.ok(formatChallengeRemainingTime(remWeekly).includes('g'));

  // Classic challenge never locks out
  const winClassic = applyRunOutcomeToProgress(DEFAULT_PROGRESS, {
    levelId: 1,
    percent: 100,
    shardsEarned: 5,
    victory: true,
    isTutorial: false,
    challengeId: 'sprint_gold',
    nowMs: now,
  });
  assert.equal(
    getChallengeCooldownRemainingMs({ id: 'sprint_gold', cadence: 'classic' }, winClassic.nextProgress.challengeLastCompletedAt, now + 100),
    0
  );
});

test('computeInfiniteAutopilotDelta steers around Map holes for Dodge in Infinite 2P', () => {
  const holeMap = new Map<number, boolean[]>();
  const row5 = new Array(SEGMENTS).fill(false);
  row5[12] = true;
  const row6 = new Array(SEGMENTS).fill(false);
  row6[12] = true;
  holeMap.set(5, row5);
  holeMap.set(6, row6);

  const delta = computeInfiniteAutopilotDelta(8, 0, holeMap, 4, SEGMENTS);
  assert.notEqual(delta, 0);
});

test('i18n defaults to English, provides 16+ world languages, Dark/Light theme, and 9 per-skin cutscene callouts', () => {
  assert.equal(DEFAULT_SETTINGS.language, 'en');
  assert.equal(DEFAULT_SETTINGS.theme, 'dark');
  assert.ok(SUPPORTED_LANGUAGES.length >= 16);
  assert.equal(SUPPORTED_LANGUAGES[0].code, 'en');
  assert.equal(MAX_CUSTOM_TRACKS, 5);

  for (const lang of SUPPORTED_LANGUAGES) {
    const dict = getTranslations(lang.code);
    assert.ok(dict.playNow.length > 0);
    assert.ok(dict.copyrightShort.includes('Mattia Colaleo'));
    for (const skin of SKINS) {
      assert.ok(dict.skinCutsceneCallout[skin.id].length > 0);
    }
  }

  const sanitized = sanitizeCloudSavePayload(
    'uid_1',
    'Tester',
    DEFAULT_PROGRESS,
    {
      ...DEFAULT_SETTINGS,
      language: 'xx' as never,
      theme: 'light',
      reverbEnabled: false,
    }
  );
  assert.equal(sanitized.settings.language, 'en');
  assert.equal(sanitized.settings.theme, 'light');
  assert.equal(sanitized.settings.reverbEnabled, false);
});

test('canStartChallenge immediately locks daily and weekly challenges on victory while keeping classic unlocked and failures retryable', () => {
  const now = 10_000_000;
  const daily = { id: 'daily_sakura_rush', cadence: 'daily' as const };
  const weekly = { id: 'weekly_sunset_gauntlet', cadence: 'weekly' as const };
  const classic = { id: 'sprint_gold', cadence: 'classic' as const };

  assert.equal(canStartChallenge(daily, DEFAULT_PROGRESS.challengeLastCompletedAt, now), true);
  assert.equal(canStartChallenge(weekly, DEFAULT_PROGRESS.challengeLastCompletedAt, now), true);

  // Failure never locks out daily or weekly
  const afterDailyFail = applyRunOutcomeToProgress(DEFAULT_PROGRESS, {
    levelId: 2,
    percent: 55,
    shardsEarned: 4,
    victory: false,
    isTutorial: false,
    challengeId: daily.id,
    nowMs: now,
  });
  assert.equal(canStartChallenge(daily, afterDailyFail.nextProgress.challengeLastCompletedAt, now + 50), true);

  // Victory immediately locks out daily & weekly even 1ms later
  const afterDailyWin = applyRunOutcomeToProgress(afterDailyFail.nextProgress, {
    levelId: 2,
    percent: 100,
    shardsEarned: 10,
    victory: true,
    isTutorial: false,
    challengeId: daily.id,
    nowMs: now + 1000,
  });
  assert.equal(canStartChallenge(daily, afterDailyWin.nextProgress.challengeLastCompletedAt, now + 1001), false);
  assert.equal(
    canStartChallenge(daily, afterDailyWin.nextProgress.challengeLastCompletedAt, now + 1000 + DAILY_COOLDOWN_MS),
    true
  );

  const afterWeeklyWin = applyRunOutcomeToProgress(DEFAULT_PROGRESS, {
    levelId: 5,
    percent: 100,
    shardsEarned: 15,
    victory: true,
    isTutorial: false,
    challengeId: weekly.id,
    nowMs: now + 2000,
  });
  assert.equal(canStartChallenge(weekly, afterWeeklyWin.nextProgress.challengeLastCompletedAt, now + 2001), false);
  assert.equal(
    canStartChallenge(weekly, afterWeeklyWin.nextProgress.challengeLastCompletedAt, now + 2000 + WEEKLY_COOLDOWN_MS),
    true
  );

  // Classic stays playable right after victory
  const afterClassicWin = applyRunOutcomeToProgress(DEFAULT_PROGRESS, {
    levelId: 1,
    percent: 100,
    shardsEarned: 5,
    victory: true,
    isTutorial: false,
    challengeId: classic.id,
    nowMs: now,
  });
  assert.equal(canStartChallenge(classic, afterClassicWin.nextProgress.challengeLastCompletedAt, now + 1), true);
});

test('applyNonShardPowerUpPickup keeps Magnet concurrent with Turbo, Bridge, Nova, and Shield', () => {
  const withTurbo = {
    activePowerUp: 'turbo' as const,
    activePowerUpTimer: 3.8,
    magnetTimer: 0,
    shieldCharges: 1,
    shieldInvulnTimer: 0,
  };
  const turboPlusMagnet = applyNonShardPowerUpPickup(withTurbo, 'magnet');
  assert.equal(turboPlusMagnet.activePowerUp, 'turbo');
  assert.equal(turboPlusMagnet.activePowerUpTimer, 3.8);
  assert.equal(turboPlusMagnet.magnetTimer, POWERUP_META.magnet.duration);
  assert.equal(turboPlusMagnet.shieldCharges, 1);

  const withBridge = {
    activePowerUp: 'bridge' as const,
    activePowerUpTimer: 2.9,
    magnetTimer: 0,
    shieldCharges: 0,
    shieldInvulnTimer: 0,
  };
  const bridgePlusMagnet = applyNonShardPowerUpPickup(withBridge, 'magnet');
  assert.equal(bridgePlusMagnet.activePowerUp, 'bridge');
  assert.equal(bridgePlusMagnet.activePowerUpTimer, 2.9);
  assert.equal(bridgePlusMagnet.magnetTimer, POWERUP_META.magnet.duration);

  // Picking up other power-ups while Magnet is active preserves magnetTimer
  const magnetThenBridge = applyNonShardPowerUpPickup(
    { activePowerUp: null, activePowerUpTimer: 0, magnetTimer: 4.5, shieldCharges: 0, shieldInvulnTimer: 0 },
    'bridge'
  );
  assert.equal(magnetThenBridge.magnetTimer, 4.5);
  assert.equal(magnetThenBridge.activePowerUp, 'bridge');
  assert.equal(magnetThenBridge.activePowerUpTimer, POWERUP_META.bridge.duration);

  const magnetThenNova = applyNonShardPowerUpPickup(magnetThenBridge, 'nova');
  assert.equal(magnetThenNova.magnetTimer, 4.5);
  assert.equal(magnetThenNova.activePowerUp, 'nova');
  assert.equal(magnetThenNova.shieldInvulnTimer, 2.0);

  const magnetThenShield = applyNonShardPowerUpPickup(magnetThenNova, 'shield');
  assert.equal(magnetThenShield.magnetTimer, 4.5);
  assert.equal(magnetThenShield.activePowerUp, 'nova');
  assert.equal(magnetThenShield.shieldCharges, 1);
});

test('custom music supports multiple categories and expanded audio file formats', () => {
  assert.deepEqual(CUSTOM_MUSIC_CATEGORIES, ['boss', 'phonk', 'edm', 'synthwave', 'rock', 'chill', 'other']);
  for (const name of ['track.mp3', 'beat.wav', 'hi_res.flac', 'mix.m4a', 'loop.opus', 'song.aac', 'bgm.ogg']) {
    assert.equal(isSupportedAudioFile({ name, type: '' }), true, `Expected ${name} to be supported`);
  }
  assert.equal(isSupportedAudioFile({ name: 'notes.txt', type: 'text/plain' }), false);
});

test('map magnet attracts only shards & shields while Emerald Magnetar attracts all pickups and both cap shields at x1', () => {
  // Restricted (map Magnet & Aurora Borealis)
  assert.equal(shouldMagnetAttractPickup('shard'), true);
  assert.equal(shouldMagnetAttractPickup('shield'), true);
  assert.equal(shouldMagnetAttractPickup('magnet'), false);
  assert.equal(shouldMagnetAttractPickup('turbo'), false);
  assert.equal(shouldMagnetAttractPickup('bridge'), false);
  assert.equal(shouldMagnetAttractPickup('nova'), false);

  // Unrestricted (Emerald Magnetar 7s ability)
  assert.equal(getSkinById('magnetar').powerDuration, 7.0);
  for (const pickup of ['shard', 'shield', 'magnet', 'turbo', 'bridge', 'nova'] as const) {
    assert.equal(shouldMagnetAttractPickup(pickup, true), true);
  }

  // Without Magnet active, shield stacks up to x2
  const base = {
    activePowerUp: null,
    activePowerUpTimer: 0,
    magnetTimer: 0,
    shieldCharges: 0,
    shieldInvulnTimer: 0,
  };
  const s1 = applyNonShardPowerUpPickup(base, 'shield', { magnetActive: false });
  assert.equal(s1.shieldCharges, 1);
  const s2 = applyNonShardPowerUpPickup(s1, 'shield', { magnetActive: false });
  assert.equal(s2.shieldCharges, 2);

  // With Magnet active (via map Magnet timer or Emerald Magnetar / Aurora ability), shields cap strictly at x1
  const m1 = applyNonShardPowerUpPickup({ ...base, magnetTimer: 4.0 }, 'shield', { magnetActive: true });
  assert.equal(m1.shieldCharges, 1);
  const m2 = applyNonShardPowerUpPickup(m1, 'shield', { magnetActive: true });
  assert.equal(m2.shieldCharges, 1);

  const auraMag = applyNonShardPowerUpPickup(base, 'shield', { magnetActive: true });
  assert.equal(auraMag.shieldCharges, 1);
  const auraMag2 = applyNonShardPowerUpPickup(auraMag, 'shield', { magnetActive: true });
  assert.equal(auraMag2.shieldCharges, 1);
});

test('Solar Inferno gains +15% speed buff strictly while its ability is active', () => {
  assert.equal(computeSkinPowerSpeedMultiplier('solar', false), 1.0);
  assert.equal(computeSkinPowerSpeedMultiplier('solar', true), 1.15);
  assert.equal(computeSkinPowerSpeedMultiplier('zenith', false), 1.0);
  assert.equal(computeSkinPowerSpeedMultiplier('zenith', true), 1.35);
  assert.equal(computeSkinPowerSpeedMultiplier('prism', true), 1.0);
});

test('Emerald Magnetar takes a full 10s recharge after its 7s active window, and Omega Void buffs warp to +100m and +1.5s i-frames', () => {
  const magnetar = getSkinById('magnetar');
  assert.equal(magnetar.powerDuration, 7.0);
  assert.equal(magnetar.powerCooldown, 10.0);

  // During the 7s active phase, cooldown timer stays at 10.0s and does not drain early
  let timers = { activeTimer: magnetar.powerDuration, cooldownTimer: magnetar.powerCooldown };
  for (let i = 0; i < 7; i++) {
    timers = stepSkinPowerTimers(timers.activeTimer, timers.cooldownTimer, 1.0);
  }
  assert.equal(timers.activeTimer, 0);
  assert.equal(timers.cooldownTimer, 10.0);

  // Full 10.0s recharge required after active phase finishes
  for (let i = 0; i < 9; i++) {
    timers = stepSkinPowerTimers(timers.activeTimer, timers.cooldownTimer, 1.0);
  }
  assert.equal(timers.cooldownTimer, 1.0);
  timers = stepSkinPowerTimers(timers.activeTimer, timers.cooldownTimer, 1.0);
  assert.equal(timers.cooldownTimer, 0);

  const omega = getSkinById('omega');
  assert.equal(OMEGA_WARP_DISTANCE, 100);
  assert.equal(OMEGA_POST_ABILITY_IFRAME, 1.5);
  assert.equal(omega.powerDuration + OMEGA_POST_ABILITY_IFRAME, 2.5);
});

test('Prism Core cooldown is 6.5s and skin unlock prices increase strictly from top to bottom', () => {
  assert.equal(getSkinById('prism').powerCooldown, 6.5);
  assert.equal(SKINS[0].costShards, 0);
  for (let i = 1; i < SKINS.length; i++) {
    assert.ok(
      SKINS[i].costShards > SKINS[i - 1].costShards,
      `Expected ${SKINS[i].id} (${SKINS[i].costShards}) > ${SKINS[i - 1].id} (${SKINS[i - 1].costShards})`
    );
  }
  assert.ok(SKINS[SKINS.length - 1].costShards >= 3000);
});

test('2P backdrop placement keeps Venus cleanly outside both Player 1 and Player 2 tunnels at all distances', () => {
  for (const offsetX of [-150, 150]) {
    for (const zPos of [0, 440, 1250, 4800]) {
      const placement = compute2PBackdropPlacement(offsetX, zPos);
      assert.equal(placement.clearsTunnel, true);
      assert.ok(
        placement.xyDistanceFromTunnel > TUNNEL_RADIUS + PLANET_OUTER_RADIUS,
        `Planet at ${placement.xyDistanceFromTunnel} overlaps tunnel for offsetX=${offsetX}, z=${zPos}`
      );
      // Planet always stays 440m ahead of the runner's world Z (-zPos)
      assert.equal(placement.planetWorldZ, -zPos - 440);
    }
  }
});

test('2P skin abilities and cutscenes run independently without canceling or resetting each other', () => {
  let p1 = createIdleAbilitySlotState();
  let p2 = createIdleAbilitySlotState();

  // P1 triggers Prism Core ability + cutscene
  p1 = triggerPlayerAbilitySlot(p1, 'prism', 0.78);
  assert.equal(p1.cutsceneSeq, 1);
  assert.equal(p1.cutsceneTimer, 0.78);
  assert.equal(p1.activeTimer, getSkinById('prism').powerDuration);
  assert.equal(p1.cooldownTimer, getSkinById('prism').powerCooldown);

  // Advance 0.3s into P1's cutscene -> P2 triggers Solar Inferno ability
  p1 = stepPlayerAbilitySlot(p1, 0.3);
  p2 = stepPlayerAbilitySlot(p2, 0.3);
  p2 = triggerPlayerAbilitySlot(p2, 'solar', 0.78);

  // P1's active timer, cooldown, cutscene timer, and seq must NOT be reset or canceled
  assert.equal(p1.cutsceneSeq, 1);
  assert.ok(Math.abs(p1.cutsceneTimer - 0.48) < 1e-6);
  assert.equal(p1.cutscenePhase, 'climax');
  assert.ok(p1.activeTimer > 0);
  assert.equal(p1.cooldownTimer, getSkinById('prism').powerCooldown);

  // P2 runs its own independent cutscene and ability timers simultaneously
  assert.equal(p2.cutsceneSeq, 1);
  assert.equal(p2.cutsceneTimer, 0.78);
  assert.equal(p2.cutscenePhase, 'impact');
  assert.equal(p2.activeTimer, getSkinById('solar').powerDuration);
  assert.equal(p2.cooldownTimer, getSkinById('solar').powerCooldown);

  // Attempting to re-trigger P1 while active/on cooldown is ignored cleanly
  const p1Retrigger = triggerPlayerAbilitySlot(p1, 'prism', 0.78);
  assert.deepEqual(p1Retrigger, p1);
});

test('vsyncMode defaults to adaptive, sanitizes invalid values, and Portable Sync Code roundtrips safely with checksum verification', () => {
  assert.equal(DEFAULT_SETTINGS.vsyncMode, 'adaptive');

  const sanitizedBad = sanitizeCloudSavePayload('uid_v', 'Pilot', DEFAULT_PROGRESS, {
    ...DEFAULT_SETTINGS,
    vsyncMode: 'turbo_bogus' as never,
  });
  assert.equal(sanitizedBad.settings.vsyncMode, 'adaptive');

  const sampleProg = {
    ...DEFAULT_PROGRESS,
    shards: 1337,
    unlockedLevel: 6,
    selectedLevel: 4,
    unlockedSkins: ['prism', 'sakura', 'solar'] as const,
    selectedSkin: 'solar' as const,
    bestInfiniteDistance: 3250,
    totalRuns: 42,
    bestByLevel: { l1: 100, l2: 100, l4: 77 },
  };
  const sampleSettings = {
    ...DEFAULT_SETTINGS,
    language: 'it' as const,
    theme: 'light' as const,
    vsyncMode: 'off' as const,
    fov: 84,
  };

  const code = encodePortableSaveCode(
    { ...sampleProg, unlockedSkins: [...sampleProg.unlockedSkins] },
    sampleSettings
  );
  assert.ok(code.startsWith('RR3D1.'));

  const decoded = decodePortableSaveCode(code);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.equal(decoded.progress.shards, 1337);
    assert.equal(decoded.progress.unlockedLevel, 6);
    assert.equal(decoded.progress.selectedLevel, 4);
    assert.equal(decoded.progress.selectedSkin, 'solar');
    assert.deepEqual(decoded.progress.unlockedSkins, ['prism', 'sakura', 'solar']);
    assert.equal(decoded.progress.bestInfiniteDistance, 3250);
    assert.equal(decoded.settings.vsyncMode, 'off');
    assert.equal(decoded.settings.language, 'it');
    assert.equal(decoded.settings.theme, 'light');
    assert.equal(decoded.settings.fov, 84);
  }

  // Tampered payload or checksum must be rejected
  const parts = code.split('.');
  const tampered = `${parts[0]}.${parts[1].slice(0, -1)}X.${parts[2]}`;
  const badCheck = decodePortableSaveCode(tampered);
  assert.equal(badCheck.ok, false);
  if (!badCheck.ok) {
    assert.equal(badCheck.reason, 'checksum');
  }

  const emptyCheck = decodePortableSaveCode('   ');
  assert.equal(emptyCheck.ok, false);
  if (!emptyCheck.ok) {
    assert.equal(emptyCheck.reason, 'empty');
  }

  const fmtCheck = decodePortableSaveCode('NOT_A_CODE');
  assert.equal(fmtCheck.ok, false);
  if (!fmtCheck.ok) {
    assert.equal(fmtCheck.reason, 'format');
  }
});

test('FramePacer snaps monitor refresh rates, smooths jitter in ON/ADAPTIVE, keeps OFF raw low-latency, and recovers cleanly', () => {
  assert.ok(Math.abs(detectTargetFrameMs(16.6) - 1000 / 60) < 0.01);
  assert.ok(Math.abs(detectTargetFrameMs(8.4) - 1000 / 120) < 0.01);
  assert.ok(Math.abs(detectTargetFrameMs(6.9) - 1000 / 144) < 0.01);

  const target60 = 1000 / 60;
  // Frame hitch (> 20% over 16.67ms) triggers a lightweight recovery window
  const recovering = computeNextAdaptiveRecoveryFrames(0, 0.024, 16.67, target60);
  assert.equal(recovering, 6);

  // Smooth recovery decrements back cleanly to locked V-Sync
  let frames = recovering;
  for (let i = 0; i < 6; i++) {
    frames = computeNextAdaptiveRecoveryFrames(frames, 0.0165, 16.6, target60);
  }
  assert.equal(frames, 0);

  // V-Sync ON and locked ADAPTIVE snap minor rAF jitter (±18%) to exact display step
  const dtOn = computeEffectiveDelta(0.0176, 'on', target60, 0);
  assert.ok(Math.abs(dtOn - target60 / 1000) < 1e-6);
  const dtAdaptiveLocked = computeEffectiveDelta(0.0154, 'adaptive', target60, 0);
  assert.ok(Math.abs(dtAdaptiveLocked - target60 / 1000) < 1e-6);

  // V-Sync OFF and recovering ADAPTIVE pass raw clamped delta directly (zero smoothing lag)
  const dtOff = computeEffectiveDelta(0.0176, 'off', target60, 0);
  assert.ok(Math.abs(dtOff - 0.0176) < 1e-6);
  const dtAdaptiveRecovering = computeEffectiveDelta(0.022, 'adaptive', target60, recovering);
  assert.ok(Math.abs(dtAdaptiveRecovering - 0.022) < 1e-6);
});

test('SpatialPickupIndex only returns active uncollected items within queried ring window', () => {
  const index = new SpatialPickupIndex<{ id: string; ring: number; collected: boolean }>(8);
  const items = [
    { id: 'a', ring: 3, collected: false },
    { id: 'b', ring: 18, collected: false },
    { id: 'c', ring: 22, collected: true },
    { id: 'd', ring: 95, collected: false },
  ];
  index.rebuild(items);

  const hits: string[] = [];
  index.queryRange(12, 30, (item) => hits.push(item.id));
  assert.deepEqual(hits, ['b']);
});

test('customLevelRules supports adding, moving, deleting pieces/pickups/arches, resizing, RR3DL1 codec, and custom runs do not unlock campaign', () => {
  const starters = createStarterCustomLevels();
  assert.ok(starters.length >= 2);

  let track = createBlankCustomLevel('Test Studio Track');
  track = applyCustomThemePreset(track, 'violet');
  assert.equal(track.accentColor, '#a855f7');

  // Place and move tunnel piece (hole & boost)
  track = setCustomTilePiece(track, 20, 12, 'hole');
  track = setCustomTilePiece(track, 22, 0, 'boost');
  assert.equal(track.pieces.length, 2);
  const holeId = track.pieces[0].id;
  track = moveCustomTilePiece(track, holeId, 24, 14);
  const movedHole = track.pieces.find((p) => p.id === holeId)!;
  assert.equal(movedHole.ring, 24);
  assert.equal(movedHole.segment, 14);

  // Place and move power-up (nova)
  track = placeCustomPickup(track, 18, 12, 'nova');
  assert.equal(track.pickups.length, 1);
  const puId = track.pickups[0].id;
  track = moveCustomPickup(track, puId, 19, 3);
  assert.equal(track.pickups[0].ring, 19);
  assert.equal(track.pickups[0].segment, 3);

  // Toggle and move arch
  track = toggleCustomArch(track, 30);
  assert.ok(track.arches.includes(30));
  const movedArch = moveCustomArch(track, 30, 34);
  track = movedArch.level;
  assert.equal(movedArch.newRing, 34);
  assert.ok(track.arches.includes(34));

  // Delete selection & verify resize prunes out-of-bounds pieces
  track = deleteEditorSelection(track, { kind: 'piece', id: holeId });
  assert.equal(track.pieces.length, 1);

  track = setCustomTilePiece(track, 90, 5, 'hole');
  const resized = resizeCustomLevel(track, 60);
  assert.equal(resized.lengthRings, 60);
  assert.ok(resized.pieces.every((p) => p.ring <= 54));

  // Encode / Decode share code roundtrip
  const code = encodeCustomLevelCode(track);
  assert.ok(code.startsWith('RR3DL1.'));
  const decoded = decodeCustomLevelCode(code);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.equal(decoded.level.name, 'Test Studio Track');
    assert.equal(decoded.level.pickups[0]?.type, 'nova');
  }

  // Winning a custom track rewards shards but does not unlock campaign level 2
  const outcomeRes = applyRunOutcomeToProgress(DEFAULT_PROGRESS, {
    levelId: 99,
    percent: 100,
    shardsEarned: 32,
    victory: true,
    isTutorial: false,
    isCustom: true,
  });
  assert.equal(outcomeRes.newlyUnlockedLevel, null);
  assert.equal(outcomeRes.nextProgress.unlockedLevel, 1);
  assert.equal(outcomeRes.nextProgress.shards, 32);
});

test('custom editor wheel ring stepping & tunnel rotation wrap cleanly within bounds', () => {
  // Wheel up (deltaY < 0) advances forward deeper into the tunnel; wheel down pulls back
  assert.equal(stepCustomEditorWheelRing(12, -50, 120), 13);
  assert.equal(stepCustomEditorWheelRing(12, -120, 120), 14);
  assert.equal(stepCustomEditorWheelRing(12, -240, 120), 15);
  assert.equal(stepCustomEditorWheelRing(15, 50, 120), 14);
  assert.equal(stepCustomEditorWheelRing(4, 150, 120), 4); // clamped at start safe ring
  assert.equal(stepCustomEditorWheelRing(113, -200, 120), 114); // clamped at end safe ring

  // Tunnel rotation wraps cleanly between 0 and 2*PI and formats 0..359 degrees
  const quarterTurn = Math.PI / 2;
  const leftTurn = stepCustomEditorRotation(0, quarterTurn);
  assert.equal(formatRotationDegrees(leftTurn), 90);
  const rightTurn = stepCustomEditorRotation(0, -quarterTurn);
  assert.equal(formatRotationDegrees(rightTurn), 270);
  const fullLoop = stepCustomEditorRotation(Math.PI * 1.75, Math.PI * 0.25);
  assert.equal(formatRotationDegrees(fullLoop), 0);
});

test('resolveEffectiveFirebaseConfig supports Vercel hosts, same-origin auth proxy flag, and VITE overrides', () => {
  const baseConfig: RawFirebaseConfig = {
    projectId: 'gen-lang-client-0685956091',
    appId: 'app-id-1',
    apiKey: 'api-key-1',
    authDomain: 'gen-lang-client-0685956091.firebaseapp.com',
    firestoreDatabaseId: 'ai-studio-db',
  };

  assert.equal(isLocalOrFirebaseManagedHost('localhost'), true);
  assert.equal(isLocalOrFirebaseManagedHost('rainbow-road.firebaseapp.com'), true);
  assert.equal(isLocalOrFirebaseManagedHost('rainbow-road-3d.vercel.app'), false);

  // External Vercel deploy without same-origin flag preserves firebaseapp.com authDomain (so popups work with only Firebase Authorized Domains setup)
  const vercelDefault = resolveEffectiveFirebaseConfig({
    baseConfig,
    host: 'rainbow-road-3d.vercel.app',
    hostname: 'rainbow-road-3d.vercel.app',
    protocol: 'https:',
    localSameOriginFlag: false,
  });
  assert.equal(vercelDefault.config.authDomain, 'gen-lang-client-0685956091.firebaseapp.com');
  assert.equal(vercelDefault.sameOriginAuthActive, false);

  // Enabling Vercel Same-Origin Auth Proxy switches authDomain to the Vercel host (backed by vercel.json /__/auth/* rewrite)
  const vercelProxy = resolveEffectiveFirebaseConfig({
    baseConfig,
    host: 'rainbow-road-3d.vercel.app',
    hostname: 'rainbow-road-3d.vercel.app',
    protocol: 'https:',
    localSameOriginFlag: true,
  });
  assert.equal(vercelProxy.config.authDomain, 'rainbow-road-3d.vercel.app');
  assert.equal(vercelProxy.sameOriginAuthActive, true);

  // Env overrides take precedence
  const envOverride = resolveEffectiveFirebaseConfig({
    baseConfig,
    env: { VITE_FIREBASE_AUTH_DOMAIN: 'custom.example.com', VITE_FIREBASE_PROJECT_ID: 'proj-2' },
    host: 'rainbow-road-3d.vercel.app',
    hostname: 'rainbow-road-3d.vercel.app',
    protocol: 'https:',
    localSameOriginFlag: true,
  });
  assert.equal(envOverride.config.authDomain, 'custom.example.com');
  assert.equal(envOverride.config.projectId, 'proj-2');
  assert.equal(envOverride.sameOriginAuthActive, false);

  const diag = buildFirebaseDeployDiagnostics(
    'https://rainbow-road-3d.vercel.app',
    'rainbow-road-3d.vercel.app',
    vercelProxy.config.projectId,
    vercelProxy.config.authDomain,
    vercelProxy.sameOriginAuthActive
  );
  assert.equal(diag.isExternalDeploy, true);
  assert.equal(diag.expectedSameOriginRedirectUri, 'https://rainbow-road-3d.vercel.app/__/auth/handler');
  assert.ok(diag.firebaseAuthorizedDomainsUrl.includes('gen-lang-client-0685956091'));
});

test('CUSTOM_COLOR_PALETTE, applyCustomTunnelColor, and clampEditorWindowSize handle arbitrary colors and bounds cleanly', () => {
  assert.ok(CUSTOM_COLOR_PALETTE.length >= 16);

  const blank = createBlankCustomLevel('Color Palette Track');
  const ruby = applyCustomTunnelColor(blank, '#ef4444', 'Ruby Red');
  assert.equal(ruby.accentColor, '#ef4444');
  assert.equal(ruby.dominantColorName, 'Ruby Red');
  assert.equal(ruby.archColor, 0xef4444);
  assert.ok(ruby.dominantHue >= 0 && ruby.dominantHue <= 1);
  assert.ok(Number.isFinite(ruby.fogColor));

  // Neutral white/gray hex must not produce NaN dominantHue
  const hslWhite = hexToHsl('#ffffff');
  assert.equal(Number.isFinite(hslWhite.h), true);
  const whiteTrack = applyCustomTunnelColor(blank, '#ffffff');
  assert.equal(whiteTrack.accentColor, '#ffffff');
  assert.equal(Number.isFinite(whiteTrack.dominantHue), true);

  // Resizable editor window clamps cleanly for both desktop and narrow mobile viewports
  const expanded = clampEditorWindowSize(1020, 460, 1440, 900);
  assert.deepEqual(expanded, { width: 1020, height: 460 });

  const tooSmall = clampEditorWindowSize(120, 80, 1440, 900);
  assert.deepEqual(tooSmall, { width: 460, height: 220 });

  const tooBig = clampEditorWindowSize(4000, 3000, 1280, 720);
  assert.deepEqual(tooBig, { width: 1256, height: 610 });

  const mobile = clampEditorWindowSize(900, 500, 390, 844);
  assert.deepEqual(mobile, { width: 366, height: 500 });
});

test('clampBrightness clamps safely within 70-130, roundtrips via Sync Code, and Help defines 4 schematic save types', () => {
  assert.equal(DEFAULT_SETTINGS.brightness, 100);
  assert.equal(clampBrightness(undefined), 100);
  assert.equal(clampBrightness(Number.NaN), 100);
  assert.equal(clampBrightness(15), 70);
  assert.equal(clampBrightness(250), 130);
  assert.equal(clampBrightness(118.4), 118);

  const code = encodePortableSaveCode(DEFAULT_PROGRESS, {
    ...DEFAULT_SETTINGS,
    brightness: 125,
  });
  const decoded = decodePortableSaveCode(code);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.equal(decoded.settings.brightness, 125);
  }

  for (const lang of ['en', 'it'] as const) {
    const dict = getTranslations(lang);
    assert.equal(dict.helpSaveSchemaCards.length, 4);
    assert.deepEqual(
      dict.helpSaveSchemaCards.map((c) => c.id),
      ['local', 'sync', 'json', 'cloud']
    );
    assert.ok(dict.helpSaveFlowSummary.length > 10);
  }
});


