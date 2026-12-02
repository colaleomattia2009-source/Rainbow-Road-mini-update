import { RING_SPACING, SEGMENTS } from '../rules';
import { LevelConfig, PowerUpType } from '../types';
import {
  CUSTOM_EDIT_SAFE_END_RINGS,
  CUSTOM_EDIT_SAFE_START_RINGS,
  CUSTOM_LEVEL_DEFAULT_RINGS,
  CUSTOM_LEVEL_MAX_RINGS,
  CUSTOM_LEVEL_MIN_RINGS,
  CustomEditorSelection,
  CustomLevelDefinition,
  CustomPickupPlacement,
  CustomTunnelPiece,
  CustomTunnelPieceKind,
} from './customLevelTypes';

export interface CustomThemePreset {
  id: string;
  label: string;
  dominantColorName: string;
  dominantHue: number;
  accentColor: string;
  archColor: number;
  fogColor: number;
}

export interface CustomColorSwatch {
  id: string;
  name: string;
  hex: string;
}

export const CUSTOM_COLOR_PALETTE: CustomColorSwatch[] = [
  { id: 'ruby', name: 'Ruby Red', hex: '#ef4444' },
  { id: 'coral', name: 'Coral Flame', hex: '#f97316' },
  { id: 'solar', name: 'Solar Gold', hex: '#facc15' },
  { id: 'lime', name: 'Neon Lime', hex: '#84cc16' },
  { id: 'emerald', name: 'Emerald Pulse', hex: '#10b981' },
  { id: 'teal', name: 'Cyber Teal', hex: '#14b8a6' },
  { id: 'cyan', name: 'Electric Cyan', hex: '#22d3ee' },
  { id: 'azure', name: 'Sky Azure', hex: '#38bdf8' },
  { id: 'cobalt', name: 'Cobalt Blue', hex: '#3b82f6' },
  { id: 'indigo', name: 'Deep Indigo', hex: '#6366f1' },
  { id: 'violet', name: 'Cosmic Violet', hex: '#8b5cf6' },
  { id: 'purple', name: 'Hyper Purple', hex: '#a855f7' },
  { id: 'magenta', name: 'Nova Magenta', hex: '#ec4899' },
  { id: 'rose', name: 'Sakura Rose', hex: '#f43f5e' },
  { id: 'mint', name: 'Ice Mint', hex: '#34d399' },
  { id: 'amber', name: 'Amber Plasma', hex: '#fb923c' },
];

export const CUSTOM_THEME_PRESETS: CustomThemePreset[] = [
  {
    id: 'cyan',
    label: 'Hyper Cyan',
    dominantColorName: 'Electric Cyan',
    dominantHue: 0.53,
    accentColor: '#22d3ee',
    archColor: 0x06b6d4,
    fogColor: 0x031124,
  },
  {
    id: 'crimson',
    label: 'Crimson Nova',
    dominantColorName: 'Nova Magenta',
    dominantHue: 0.93,
    accentColor: '#f472b6',
    archColor: 0xec4899,
    fogColor: 0x1b0518,
  },
  {
    id: 'emerald',
    label: 'Emerald Pulse',
    dominantColorName: 'Emerald Matrix',
    dominantHue: 0.39,
    accentColor: '#10b981',
    archColor: 0x10b981,
    fogColor: 0x031912,
  },
  {
    id: 'solar',
    label: 'Solar Flare',
    dominantColorName: 'Solar Gold',
    dominantHue: 0.11,
    accentColor: '#facc15',
    archColor: 0xf59e0b,
    fogColor: 0x1e0e04,
  },
  {
    id: 'violet',
    label: 'Ultraviolet Rift',
    dominantColorName: 'Cosmic Violet',
    dominantHue: 0.76,
    accentColor: '#a855f7',
    archColor: 0x9333ea,
    fogColor: 0x110524,
  },
];

let uidCounter = 1;
export function nextCustomEntityId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}`;
}

export function clampCustomRings(rings: number): number {
  if (!Number.isFinite(rings)) return CUSTOM_LEVEL_DEFAULT_RINGS;
  return Math.max(CUSTOM_LEVEL_MIN_RINGS, Math.min(CUSTOM_LEVEL_MAX_RINGS, Math.round(rings)));
}

export function clampSegment(segment: number): number {
  const m = Math.round(segment) % SEGMENTS;
  return m < 0 ? m + SEGMENTS : m;
}

export function getEditableRingBounds(lengthRings: number): { minRing: number; maxRing: number } {
  const safeLen = clampCustomRings(lengthRings);
  return {
    minRing: CUSTOM_EDIT_SAFE_START_RINGS,
    maxRing: Math.max(CUSTOM_EDIT_SAFE_START_RINGS, safeLen - CUSTOM_EDIT_SAFE_END_RINGS - 1),
  };
}

export function clampEditableRing(ring: number, lengthRings: number): number {
  const { minRing, maxRing } = getEditableRingBounds(lengthRings);
  if (!Number.isFinite(ring)) return minRing;
  return Math.max(minRing, Math.min(maxRing, Math.round(ring)));
}

/**
 * Steps the Custom Level Editor cursor ring smoothly forward or backward on mouse wheel scroll.
 * Scrolling up/forward (deltaY < 0) advances deeper into the tunnel; scrolling down (deltaY > 0) pulls back.
 */
export function stepCustomEditorWheelRing(
  currentRing: number,
  deltaY: number,
  lengthRings: number
): number {
  if (!Number.isFinite(deltaY) || deltaY === 0) {
    return clampEditableRing(currentRing, lengthRings);
  }
  const absDelta = Math.abs(deltaY);
  const step = absDelta >= 180 ? 3 : absDelta >= 80 ? 2 : 1;
  const dir = deltaY < 0 ? 1 : -1;
  return clampEditableRing(currentRing + dir * step, lengthRings);
}

const TWO_PI = Math.PI * 2;

export function stepCustomEditorRotation(currentRotZ: number, deltaRad: number): number {
  const raw = (Number.isFinite(currentRotZ) ? currentRotZ : 0) + (Number.isFinite(deltaRad) ? deltaRad : 0);
  const wrapped = raw % TWO_PI;
  return wrapped < 0 ? wrapped + TWO_PI : wrapped;
}

export function formatRotationDegrees(rotZ: number): number {
  const wrapped = stepCustomEditorRotation(rotZ, 0);
  return Math.round((wrapped * 180) / Math.PI) % 360;
}

export function createBlankCustomLevel(name = 'My Custom Track'): CustomLevelDefinition {
  const preset = CUSTOM_THEME_PRESETS[0];
  const lengthRings = CUSTOM_LEVEL_DEFAULT_RINGS;
  const arches: number[] = [];
  for (let r = 12; r < lengthRings - 8; r += 24) {
    arches.push(r);
  }
  return {
    id: nextCustomEntityId('lvl'),
    name: name.trim() || 'My Custom Track',
    subtitle: 'Custom 3D Track · Tunnel Editor',
    lengthRings,
    baseSpeed: 0.9,
    maxSpeedBonus: 0.35,
    dominantHue: preset.dominantHue,
    dominantColorName: preset.dominantColorName,
    accentColor: preset.accentColor,
    archColor: preset.archColor,
    fogColor: preset.fogColor,
    pieces: [],
    pickups: [],
    arches,
    updatedAt: Date.now(),
  };
}

export function createStarterCustomLevels(): CustomLevelDefinition[] {
  const neonBase = createBlankCustomLevel('Neon Slalom Studio');
  neonBase.id = 'starter_neon_slalom';
  neonBase.subtitle = 'Boost pads, zig-zag gaps & Nova Surge · Editable';
  neonBase.lengthRings = 100;
  neonBase.arches = [10, 32, 56, 80];
  neonBase.pieces = [
    { id: 'sp_1', ring: 14, segment: 0, kind: 'boost' },
    { id: 'sp_2', ring: 15, segment: 0, kind: 'boost' },
    { id: 'sp_3', ring: 22, segment: 1, kind: 'hole' },
    { id: 'sp_4', ring: 22, segment: 15, kind: 'hole' },
    { id: 'sp_5', ring: 36, segment: 0, kind: 'hole' },
    { id: 'sp_6', ring: 46, segment: 14, kind: 'boost' },
    { id: 'sp_7', ring: 54, segment: 0, kind: 'hole' },
    { id: 'sp_8', ring: 54, segment: 2, kind: 'hole' },
    { id: 'sp_9', ring: 68, segment: 12, kind: 'boost' },
    { id: 'sp_10', ring: 76, segment: 0, kind: 'hole' },
  ];
  neonBase.pickups = [
    { id: 'pk_1', ring: 10, segment: 0, type: 'shard' },
    { id: 'pk_2', ring: 18, segment: 0, type: 'turbo' },
    { id: 'pk_3', ring: 28, segment: 1, type: 'shield' },
    { id: 'pk_4', ring: 40, segment: 0, type: 'magnet' },
    { id: 'pk_5', ring: 48, segment: 14, type: 'shard' },
    { id: 'pk_6', ring: 60, segment: 0, type: 'nova' },
    { id: 'pk_7', ring: 72, segment: 12, type: 'bridge' },
    { id: 'pk_8', ring: 84, segment: 0, type: 'shard' },
  ];

  const crimsonBase = createBlankCustomLevel('Nova Rush Circuit');
  const crimsonPreset = CUSTOM_THEME_PRESETS[1];
  crimsonBase.id = 'starter_nova_rush';
  crimsonBase.subtitle = 'High-speed magenta boost circuit · Editable';
  crimsonBase.lengthRings = 120;
  crimsonBase.baseSpeed = 1.02;
  crimsonBase.dominantHue = crimsonPreset.dominantHue;
  crimsonBase.dominantColorName = crimsonPreset.dominantColorName;
  crimsonBase.accentColor = crimsonPreset.accentColor;
  crimsonBase.archColor = crimsonPreset.archColor;
  crimsonBase.fogColor = crimsonPreset.fogColor;
  crimsonBase.arches = [14, 38, 64, 92];
  crimsonBase.pieces = [
    { id: 'cp_1', ring: 12, segment: 0, kind: 'boost' },
    { id: 'cp_2', ring: 26, segment: 0, kind: 'hole' },
    { id: 'cp_3', ring: 42, segment: 4, kind: 'boost' },
    { id: 'cp_4', ring: 58, segment: 0, kind: 'hole' },
    { id: 'cp_5', ring: 58, segment: 1, kind: 'hole' },
    { id: 'cp_6', ring: 80, segment: 12, kind: 'boost' },
  ];
  crimsonBase.pickups = [
    { id: 'ck_1', ring: 16, segment: 0, type: 'shield' },
    { id: 'ck_2', ring: 32, segment: 2, type: 'nova' },
    { id: 'ck_3', ring: 50, segment: 0, type: 'bridge' },
    { id: 'ck_4', ring: 70, segment: 12, type: 'turbo' },
  ];

  return [neonBase, crimsonBase];
}

export function setCustomTilePiece(
  level: CustomLevelDefinition,
  ringInput: number,
  segmentInput: number,
  kind: CustomTunnelPieceKind | 'solid'
): CustomLevelDefinition {
  const ring = clampEditableRing(ringInput, level.lengthRings);
  const segment = clampSegment(segmentInput);
  const filtered = level.pieces.filter((p) => !(p.ring === ring && p.segment === segment));

  if (kind === 'solid') {
    return { ...level, pieces: filtered, updatedAt: Date.now() };
  }

  const nextPiece: CustomTunnelPiece = {
    id: nextCustomEntityId('piece'),
    ring,
    segment,
    kind,
  };
  return {
    ...level,
    pieces: [...filtered, nextPiece],
    updatedAt: Date.now(),
  };
}

export function moveCustomTilePiece(
  level: CustomLevelDefinition,
  pieceId: string,
  targetRingInput: number,
  targetSegmentInput: number
): CustomLevelDefinition {
  const piece = level.pieces.find((p) => p.id === pieceId);
  if (!piece) return level;
  const targetRing = clampEditableRing(targetRingInput, level.lengthRings);
  const targetSegment = clampSegment(targetSegmentInput);

  if (piece.ring === targetRing && piece.segment === targetSegment) {
    return level;
  }

  const nextPieces = level.pieces
    .filter((p) => p.id === pieceId || !(p.ring === targetRing && p.segment === targetSegment))
    .map((p) => (p.id === pieceId ? { ...p, ring: targetRing, segment: targetSegment } : p));

  return { ...level, pieces: nextPieces, updatedAt: Date.now() };
}

export function placeCustomPickup(
  level: CustomLevelDefinition,
  ringInput: number,
  segmentInput: number,
  type: PowerUpType | 'none'
): CustomLevelDefinition {
  const ring = clampEditableRing(ringInput, level.lengthRings);
  const segment = clampSegment(segmentInput);
  const filtered = level.pickups.filter((pk) => !(pk.ring === ring && pk.segment === segment));

  if (type === 'none') {
    return { ...level, pickups: filtered, updatedAt: Date.now() };
  }

  const nextPickup: CustomPickupPlacement = {
    id: nextCustomEntityId('pu'),
    ring,
    segment,
    type,
  };
  return {
    ...level,
    pickups: [...filtered, nextPickup],
    updatedAt: Date.now(),
  };
}

export function moveCustomPickup(
  level: CustomLevelDefinition,
  pickupId: string,
  targetRingInput: number,
  targetSegmentInput: number
): CustomLevelDefinition {
  const pickup = level.pickups.find((pk) => pk.id === pickupId);
  if (!pickup) return level;
  const targetRing = clampEditableRing(targetRingInput, level.lengthRings);
  const targetSegment = clampSegment(targetSegmentInput);

  if (pickup.ring === targetRing && pickup.segment === targetSegment) {
    return level;
  }

  const nextPickups = level.pickups
    .filter((pk) => pk.id === pickupId || !(pk.ring === targetRing && pk.segment === targetSegment))
    .map((pk) => (pk.id === pickupId ? { ...pk, ring: targetRing, segment: targetSegment } : pk));

  return { ...level, pickups: nextPickups, updatedAt: Date.now() };
}

export function toggleCustomArch(
  level: CustomLevelDefinition,
  ringInput: number
): CustomLevelDefinition {
  const ring = clampEditableRing(ringInput, level.lengthRings);
  const exists = level.arches.includes(ring);
  const nextArches = exists
    ? level.arches.filter((r) => r !== ring)
    : [...level.arches, ring].sort((a, b) => a - b);
  return { ...level, arches: nextArches, updatedAt: Date.now() };
}

export function moveCustomArch(
  level: CustomLevelDefinition,
  fromRing: number,
  toRingInput: number
): { level: CustomLevelDefinition; newRing: number } {
  const newRing = clampEditableRing(toRingInput, level.lengthRings);
  if (!level.arches.includes(fromRing) || fromRing === newRing) {
    return { level, newRing: fromRing };
  }
  const nextSet = new Set(level.arches.filter((r) => r !== fromRing));
  nextSet.add(newRing);
  return {
    level: { ...level, arches: Array.from(nextSet).sort((a, b) => a - b), updatedAt: Date.now() },
    newRing,
  };
}

export function deleteEditorSelection(
  level: CustomLevelDefinition,
  selection: CustomEditorSelection
): CustomLevelDefinition {
  if (!selection) return level;
  if (selection.kind === 'piece') {
    return {
      ...level,
      pieces: level.pieces.filter((p) => p.id !== selection.id),
      updatedAt: Date.now(),
    };
  }
  if (selection.kind === 'pickup') {
    return {
      ...level,
      pickups: level.pickups.filter((pk) => pk.id !== selection.id),
      updatedAt: Date.now(),
    };
  }
  return {
    ...level,
    arches: level.arches.filter((r) => r !== selection.ring),
    updatedAt: Date.now(),
  };
}

export function resizeCustomLevel(
  level: CustomLevelDefinition,
  nextLengthRingsInput: number
): CustomLevelDefinition {
  const lengthRings = clampCustomRings(nextLengthRingsInput);
  const { minRing, maxRing } = getEditableRingBounds(lengthRings);
  return {
    ...level,
    lengthRings,
    pieces: level.pieces.filter((p) => p.ring >= minRing && p.ring <= maxRing),
    pickups: level.pickups.filter((pk) => pk.ring >= minRing && pk.ring <= maxRing),
    arches: level.arches.filter((r) => r >= minRing && r <= maxRing),
    updatedAt: Date.now(),
  };
}

export function applyCustomThemePreset(
  level: CustomLevelDefinition,
  presetId: string
): CustomLevelDefinition {
  const preset = CUSTOM_THEME_PRESETS.find((p) => p.id === presetId) ?? CUSTOM_THEME_PRESETS[0];
  return {
    ...level,
    dominantHue: preset.dominantHue,
    dominantColorName: preset.dominantColorName,
    accentColor: preset.accentColor,
    archColor: preset.archColor,
    fogColor: preset.fogColor,
    updatedAt: Date.now(),
  };
}

export function normalizeHexColor(input: string): string {
  const trimmed = input.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) return `#${trimmed.toLowerCase()}`;
  return '#22d3ee';
}

export function hexToHsl(hexInput: string): { h: number; s: number; l: number } {
  const hex = normalizeHexColor(hexInput);
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h, s, l };
}

export function hslToHexNum(hInput: number, sInput: number, lInput: number): number {
  const h = ((hInput % 1) + 1) % 1;
  const s = Math.max(0, Math.min(1, sInput));
  const l = Math.max(0, Math.min(1, lInput));

  if (s === 0) {
    const v = Math.round(l * 255);
    return (v << 16) | (v << 8) | v;
  }

  const hue2rgb = (p: number, q: number, tInput: number) => {
    let t = tInput;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const r = Math.round(hue2rgb(p, q, h + 1 / 3) * 255);
  const g = Math.round(hue2rgb(p, q, h) * 255);
  const b = Math.round(hue2rgb(p, q, h - 1 / 3) * 255);
  return (r << 16) | (g << 8) | b;
}

export function applyCustomTunnelColor(
  level: CustomLevelDefinition,
  hexColor: string,
  colorName?: string
): CustomLevelDefinition {
  const normalizedHex = normalizeHexColor(hexColor);
  const swatch = CUSTOM_COLOR_PALETTE.find((c) => c.hex.toLowerCase() === normalizedHex);
  const { h, s } = hexToHsl(normalizedHex);
  const archColor = parseInt(normalizedHex.slice(1), 16);
  const fogColor = hslToHexNum(h, Math.min(0.85, Math.max(0.25, s)), 0.06);

  return {
    ...level,
    dominantHue: Number(h.toFixed(4)),
    dominantColorName: colorName?.trim() || swatch?.name || normalizedHex.toUpperCase(),
    accentColor: normalizedHex,
    archColor,
    fogColor,
    updatedAt: Date.now(),
  };
}

export function clampEditorWindowSize(
  width: number,
  height: number,
  viewportW: number,
  viewportH: number
): { width: number; height: number } {
  const safeVw = Math.max(360, Number.isFinite(viewportW) ? viewportW : 1280);
  const safeVh = Math.max(360, Number.isFinite(viewportH) ? viewportH : 800);
  const maxW = Math.max(340, safeVw - 24);
  const maxH = Math.max(220, safeVh - 110);
  const minW = Math.min(460, maxW);
  const minH = Math.min(220, maxH);

  return {
    width: Math.round(Math.max(minW, Math.min(maxW, Number.isFinite(width) ? width : maxW))),
    height: Math.round(Math.max(minH, Math.min(maxH, Number.isFinite(height) ? height : 295))),
  };
}

const VALID_POWERUPS: Set<PowerUpType> = new Set([
  'shield',
  'turbo',
  'magnet',
  'bridge',
  'shard',
  'nova',
]);

export function sanitizeCustomLevel(raw: Partial<CustomLevelDefinition>): CustomLevelDefinition {
  const lengthRings = clampCustomRings(
    typeof raw.lengthRings === 'number' ? raw.lengthRings : CUSTOM_LEVEL_DEFAULT_RINGS
  );
  const { minRing, maxRing } = getEditableRingBounds(lengthRings);
  const preset = CUSTOM_THEME_PRESETS[0];

  const pieceMap = new Map<string, CustomTunnelPiece>();
  if (Array.isArray(raw.pieces)) {
    for (const item of raw.pieces) {
      if (!item || (item.kind !== 'hole' && item.kind !== 'boost')) continue;
      const ring = Math.max(minRing, Math.min(maxRing, Math.round(Number(item.ring) || minRing)));
      const segment = clampSegment(Number(item.segment) || 0);
      pieceMap.set(`${ring}:${segment}`, {
        id: typeof item.id === 'string' && item.id ? item.id : nextCustomEntityId('piece'),
        ring,
        segment,
        kind: item.kind,
      });
    }
  }

  const pickupMap = new Map<string, CustomPickupPlacement>();
  if (Array.isArray(raw.pickups)) {
    for (const item of raw.pickups) {
      if (!item || !VALID_POWERUPS.has(item.type)) continue;
      const ring = Math.max(minRing, Math.min(maxRing, Math.round(Number(item.ring) || minRing)));
      const segment = clampSegment(Number(item.segment) || 0);
      pickupMap.set(`${ring}:${segment}`, {
        id: typeof item.id === 'string' && item.id ? item.id : nextCustomEntityId('pu'),
        ring,
        segment,
        type: item.type,
      });
    }
  }

  const archSet = new Set<number>();
  if (Array.isArray(raw.arches)) {
    for (const r of raw.arches) {
      if (typeof r === 'number' && Number.isFinite(r)) {
        const clamped = Math.max(minRing, Math.min(maxRing, Math.round(r)));
        archSet.add(clamped);
      }
    }
  }

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : nextCustomEntityId('lvl'),
    name:
      typeof raw.name === 'string' && raw.name.trim()
        ? raw.name.trim().slice(0, 38)
        : 'Custom Track',
    subtitle:
      typeof raw.subtitle === 'string' && raw.subtitle.trim()
        ? raw.subtitle.trim().slice(0, 72)
        : 'Custom 3D Track · Tunnel Editor',
    lengthRings,
    baseSpeed:
      typeof raw.baseSpeed === 'number' && Number.isFinite(raw.baseSpeed)
        ? Math.max(0.68, Math.min(1.45, Number(raw.baseSpeed.toFixed(2))))
        : 0.9,
    maxSpeedBonus:
      typeof raw.maxSpeedBonus === 'number' && Number.isFinite(raw.maxSpeedBonus)
        ? Math.max(0.1, Math.min(0.6, Number(raw.maxSpeedBonus.toFixed(2))))
        : 0.35,
    dominantHue:
      typeof raw.dominantHue === 'number' && Number.isFinite(raw.dominantHue)
        ? Math.max(0, Math.min(1, raw.dominantHue))
        : preset.dominantHue,
    dominantColorName:
      typeof raw.dominantColorName === 'string' && raw.dominantColorName
        ? raw.dominantColorName
        : preset.dominantColorName,
    accentColor:
      typeof raw.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.accentColor)
        ? raw.accentColor
        : preset.accentColor,
    archColor: typeof raw.archColor === 'number' ? raw.archColor : preset.archColor,
    fogColor: typeof raw.fogColor === 'number' ? raw.fogColor : preset.fogColor,
    pieces: Array.from(pieceMap.values()),
    pickups: Array.from(pickupMap.values()),
    arches: Array.from(archSet).sort((a, b) => a - b),
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
  };
}

export function toPlayableLevelConfig(custom: CustomLevelDefinition): LevelConfig {
  const safe = sanitizeCustomLevel(custom);
  return {
    id: 99,
    name: safe.name,
    subtitle: safe.subtitle,
    length: safe.lengthRings * RING_SPACING,
    baseSpeed: safe.baseSpeed,
    maxSpeedBonus: safe.maxSpeedBonus,
    holeProbability: 0,
    maxHolesPerRing: 0,
    powerUpDensity: 0,
    shardDensity: 0,
    hueStart: safe.dominantHue,
    hueSpeed: 0.008,
    dominantHue: safe.dominantHue,
    dominantColorName: safe.dominantColorName,
    archColor: safe.archColor,
    fogColor: safe.fogColor,
    difficultyLabel: 'CUSTOM',
    accentColor: safe.accentColor,
    tunnelWaveAmp: 0,
  };
}

function fnv1aHex(str: string): string {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function utf8ToBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToUtf8(b64Url: string): string {
  const padded = b64Url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64Url.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeCustomLevelCode(level: CustomLevelDefinition): string {
  const safe = sanitizeCustomLevel(level);
  const json = JSON.stringify(safe);
  const encoded = utf8ToBase64Url(json);
  return `RR3DL1.${encoded}.${fnv1aHex(encoded)}`;
}

export function decodeCustomLevelCode(
  rawCode: string
): { ok: true; level: CustomLevelDefinition } | { ok: false; reason: 'empty' | 'format' | 'checksum' } {
  const trimmed = rawCode.trim();
  if (!trimmed) return { ok: false, reason: 'empty' };
  const parts = trimmed.split('.');
  if (parts.length !== 3 || parts[0] !== 'RR3DL1') {
    return { ok: false, reason: 'format' };
  }
  const [, payload, sig] = parts;
  if (fnv1aHex(payload) !== sig) {
    return { ok: false, reason: 'checksum' };
  }
  try {
    const parsed = JSON.parse(base64UrlToUtf8(payload)) as Partial<CustomLevelDefinition>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, reason: 'format' };
    }
    const sanitized = sanitizeCustomLevel({
      ...parsed,
      id: nextCustomEntityId('custom'),
      updatedAt: Date.now(),
    });
    return { ok: true, level: sanitized };
  } catch {
    return { ok: false, reason: 'format' };
  }
}
