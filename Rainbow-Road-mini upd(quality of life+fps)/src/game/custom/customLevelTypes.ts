import { PowerUpType } from '../types';

export const CUSTOM_LEVEL_MIN_RINGS = 60;
export const CUSTOM_LEVEL_MAX_RINGS = 320;
export const CUSTOM_LEVEL_DEFAULT_RINGS = 110;
export const CUSTOM_EDIT_SAFE_START_RINGS = 4;
export const CUSTOM_EDIT_SAFE_END_RINGS = 5;

export type CustomTunnelPieceKind = 'hole' | 'boost';

export interface CustomTunnelPiece {
  id: string;
  ring: number;
  segment: number;
  kind: CustomTunnelPieceKind;
}

export interface CustomPickupPlacement {
  id: string;
  ring: number;
  segment: number;
  type: PowerUpType;
}

export interface CustomLevelDefinition {
  id: string;
  name: string;
  subtitle: string;
  lengthRings: number;
  baseSpeed: number;
  maxSpeedBonus: number;
  dominantHue: number;
  dominantColorName: string;
  accentColor: string;
  archColor: number;
  fogColor: number;
  pieces: CustomTunnelPiece[];
  pickups: CustomPickupPlacement[];
  arches: number[];
  updatedAt: number;
}

export type CustomEditorTool =
  | 'select'
  | 'solid'
  | 'hole'
  | 'boost'
  | 'arch'
  | PowerUpType;

export type CustomEditorSelection =
  | { kind: 'piece'; id: string }
  | { kind: 'pickup'; id: string }
  | { kind: 'arch'; ring: number }
  | null;
