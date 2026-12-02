import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Maximize2,
  Minimize2,
  MousePointer,
  MoveDiagonal2,
  Palette,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  applyCustomTunnelColor,
  clampEditableRing,
  clampEditorWindowSize,
  CUSTOM_COLOR_PALETTE,
  deleteEditorSelection,
  encodeCustomLevelCode,
  getEditableRingBounds,
  moveCustomArch,
  moveCustomPickup,
  moveCustomTilePiece,
  placeCustomPickup,
  resizeCustomLevel,
  setCustomTilePiece,
  stepCustomEditorWheelRing,
  toggleCustomArch,
} from '../game/custom/customLevelRules';
import {
  CUSTOM_LEVEL_MAX_RINGS,
  CUSTOM_LEVEL_MIN_RINGS,
  CustomEditorSelection,
  CustomEditorTool,
  CustomLevelDefinition,
} from '../game/custom/customLevelTypes';
import { getTranslations } from '../game/i18n';
import { EditorPickResult } from '../game/engine';
import { SEGMENTS } from '../game/rules';
import { EditorKeyBindings, LanguageCode, PowerUpType, ThemeMode } from '../game/types';

interface CustomLevelEditorProps {
  level: CustomLevelDefinition;
  cursorRing: number;
  rotationDeg: number;
  editorKeyBindings: EditorKeyBindings;
  language: LanguageCode;
  theme: ThemeMode;
  onChangeLevel: (next: CustomLevelDefinition) => void;
  onChangeCursorRing: (ring: number) => void;
  onRotateTunnel: (deltaRad: number) => void;
  onResetRotation: () => void;
  onPick3D: (clientX: number, clientY: number) => EditorPickResult | null;
  onSave: (level: CustomLevelDefinition) => void;
  onSaveAndPlay: (level: CustomLevelDefinition) => void;
  onBackToList: () => void;
}

const GRID_RING_WINDOW = 10;

const POWERUP_PALETTE: { type: PowerUpType; label: string; short: string; color: string }[] = [
  { type: 'shard', label: 'Shard', short: '✦', color: '#facc15' },
  { type: 'shield', label: 'Shield', short: 'S', color: '#22d3ee' },
  { type: 'turbo', label: 'Turbo', short: 'T', color: '#fb923c' },
  { type: 'magnet', label: 'Magnet', short: 'M', color: '#34d399' },
  { type: 'bridge', label: 'Bridge', short: 'B', color: '#c084fc' },
  { type: 'nova', label: 'Nova', short: 'N', color: '#f472b6' },
];

function isPowerUpTool(tool: CustomEditorTool): tool is PowerUpType {
  return (
    tool === 'shard' ||
    tool === 'shield' ||
    tool === 'turbo' ||
    tool === 'magnet' ||
    tool === 'bridge' ||
    tool === 'nova'
  );
}

function isInsideVerticallyScrollable(
  target: EventTarget | null,
  boundary: HTMLElement | null
): boolean {
  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== boundary) {
    if (el.scrollHeight > el.clientHeight + 2) {
      const overflowY = window.getComputedStyle(el).overflowY;
      if (overflowY === 'auto' || overflowY === 'scroll') {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

function formatKeyShort(code: string): string {
  return code
    .replace('Key', '')
    .replace('ArrowLeft', '←')
    .replace('ArrowRight', '→')
    .replace('ArrowUp', '↑')
    .replace('ArrowDown', '↓')
    .replace('Space', 'SPACE');
}

const ROTATE_STEP_RAD = (Math.PI * 2) / SEGMENTS;

type ResizeEdge = 'top' | 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-right';

export const CustomLevelEditor: React.FC<CustomLevelEditorProps> = ({
  level,
  cursorRing,
  rotationDeg,
  editorKeyBindings,
  language,
  theme,
  onChangeLevel,
  onChangeCursorRing,
  onRotateTunnel,
  onResetRotation,
  onPick3D,
  onSave,
  onSaveAndPlay,
  onBackToList,
}) => {
  const t = getTranslations(language);
  const isLight = theme === 'light';
  const [tool, setTool] = useState<CustomEditorTool>('hole');
  const [selection, setSelection] = useState<CustomEditorSelection>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const getDefaultWinSize = useCallback(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    return clampEditorWindowSize(Math.min(1160, vw - 28), 310, vw, vh);
  }, []);

  const [winSize, setWinSize] = useState<{ width: number; height: number }>(getDefaultWinSize);
  const [isMaximized, setIsMaximized] = useState(false);
  const preMaxSizeRef = useRef<{ width: number; height: number } | null>(null);
  const resizeDragRef = useRef<{
    edge: ResizeEdge;
    startX: number;
    startY: number;
    startW: number;
    startH: number;
  } | null>(null);

  useEffect(() => {
    const handleWindowResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setWinSize((prev) => clampEditorWindowSize(prev.width, prev.height, vw, vh));
    };
    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const drag = resizeDragRef.current;
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      let nextW = drag.startW;
      let nextH = drag.startH;

      // Centered horizontal window: right edge moves width by 2*dx, left edge by -2*dx so edges track cursor 1:1
      if (drag.edge === 'right' || drag.edge === 'top-right' || drag.edge === 'bottom-right') {
        nextW = drag.startW + dx * 2;
      } else if (drag.edge === 'left' || drag.edge === 'top-left') {
        nextW = drag.startW - dx * 2;
      }

      // Bottom-anchored window: top edges expand upward (negative dy), bottom-right allows downward/inward drag
      if (drag.edge === 'top' || drag.edge === 'top-left' || drag.edge === 'top-right') {
        nextH = drag.startH - dy;
      } else if (drag.edge === 'bottom-right') {
        nextH = drag.startH + dy;
      }

      setIsMaximized(false);
      setWinSize(clampEditorWindowSize(nextW, nextH, window.innerWidth, window.innerHeight));
    };

    const onPointerUp = () => {
      resizeDragRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  const beginResizeDrag = (edge: ResizeEdge, e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    resizeDragRef.current = {
      edge,
      startX: e.clientX,
      startY: e.clientY,
      startW: winSize.width,
      startH: winSize.height,
    };
  };

  const handleToggleMaximize = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!isMaximized) {
      preMaxSizeRef.current = winSize;
      setWinSize(clampEditorWindowSize(vw - 24, vh - 110, vw, vh));
      setIsMaximized(true);
    } else {
      const prev = preMaxSizeRef.current || getDefaultWinSize();
      setWinSize(clampEditorWindowSize(prev.width, prev.height, vw, vh));
      setIsMaximized(false);
    }
  };

  const handleResetWindowSize = () => {
    setIsMaximized(false);
    setWinSize(getDefaultWinSize());
  };

  const bounds = useMemo(() => getEditableRingBounds(level.lengthRings), [level.lengthRings]);
  const safeCursor = clampEditableRing(cursorRing, level.lengthRings);

  const gridStartRing = useMemo(() => {
    const maxStart = Math.max(bounds.minRing, bounds.maxRing - GRID_RING_WINDOW + 1);
    return Math.max(bounds.minRing, Math.min(maxStart, safeCursor - 2));
  }, [bounds.minRing, bounds.maxRing, safeCursor]);

  const visibleRings = useMemo(() => {
    const arr: number[] = [];
    for (let r = gridStartRing; r <= Math.min(bounds.maxRing, gridStartRing + GRID_RING_WINDOW - 1); r++) {
      arr.push(r);
    }
    return arr;
  }, [bounds.maxRing, gridStartRing]);

  const pieceByCell = useMemo(() => {
    const map = new Map<string, (typeof level.pieces)[number]>();
    for (const p of level.pieces) {
      map.set(`${p.ring}:${p.segment}`, p);
    }
    return map;
  }, [level.pieces]);

  const pickupByCell = useMemo(() => {
    const map = new Map<string, (typeof level.pickups)[number]>();
    for (const pk of level.pickups) {
      map.set(`${pk.ring}:${pk.segment}`, pk);
    }
    return map;
  }, [level.pickups]);

  const selectedEntityInfo = useMemo(() => {
    if (!selection) return null;
    if (selection.kind === 'piece') {
      const pc = level.pieces.find((p) => p.id === selection.id);
      if (!pc) return null;
      return {
        kind: 'piece' as const,
        label: pc.kind === 'hole' ? t.customToolHole : t.customToolBoost,
        ring: pc.ring,
        segment: pc.segment,
      };
    }
    if (selection.kind === 'pickup') {
      const pk = level.pickups.find((p) => p.id === selection.id);
      if (!pk) return null;
      const meta = POWERUP_PALETTE.find((m) => m.type === pk.type);
      return {
        kind: 'pickup' as const,
        label: meta ? meta.label : pk.type,
        ring: pk.ring,
        segment: pk.segment,
      };
    }
    if (level.arches.includes(selection.ring)) {
      return {
        kind: 'arch' as const,
        label: t.customToolArch,
        ring: selection.ring,
        segment: null,
      };
    }
    return null;
  }, [level.arches, level.pickups, level.pieces, selection, t]);

  const applyAtCell = (ring: number, segment: number) => {
    if (tool === 'select') {
      const existingPickup = pickupByCell.get(`${ring}:${segment}`);
      const existingPiece = pieceByCell.get(`${ring}:${segment}`);

      if (existingPickup && !(selection?.kind === 'pickup' && selection.id === existingPickup.id)) {
        setSelection({ kind: 'pickup', id: existingPickup.id });
        return;
      }
      if (existingPiece && !(selection?.kind === 'piece' && selection.id === existingPiece.id)) {
        setSelection({ kind: 'piece', id: existingPiece.id });
        return;
      }

      if (selection?.kind === 'pickup') {
        onChangeLevel(moveCustomPickup(level, selection.id, ring, segment));
        return;
      }
      if (selection?.kind === 'piece') {
        onChangeLevel(moveCustomTilePiece(level, selection.id, ring, segment));
        return;
      }
      if (selection?.kind === 'arch') {
        const res = moveCustomArch(level, selection.ring, ring);
        onChangeLevel(res.level);
        setSelection({ kind: 'arch', ring: res.newRing });
        return;
      }
      return;
    }

    if (tool === 'solid' || tool === 'hole' || tool === 'boost') {
      const updated = setCustomTilePiece(level, ring, segment, tool);
      onChangeLevel(updated);
      const placed = updated.pieces.find((p) => p.ring === ring && p.segment === segment);
      setSelection(placed ? { kind: 'piece', id: placed.id } : null);
      return;
    }

    if (tool === 'arch') {
      const updated = toggleCustomArch(level, ring);
      onChangeLevel(updated);
      setSelection(updated.arches.includes(ring) ? { kind: 'arch', ring } : null);
      return;
    }

    if (isPowerUpTool(tool)) {
      const existing = pickupByCell.get(`${ring}:${segment}`);
      if (existing && existing.type === tool) {
        onChangeLevel(placeCustomPickup(level, ring, segment, 'none'));
        setSelection(null);
      } else {
        const updated = placeCustomPickup(level, ring, segment, tool);
        onChangeLevel(updated);
        const placed = updated.pickups.find((pk) => pk.ring === ring && pk.segment === segment);
        setSelection(placed ? { kind: 'pickup', id: placed.id } : null);
      }
    }
  };

  const handleMoveSelection = (dRing: number, dSeg: number) => {
    if (!selection) return;
    if (selection.kind === 'pickup') {
      const pk = level.pickups.find((p) => p.id === selection.id);
      if (!pk) return;
      onChangeLevel(moveCustomPickup(level, pk.id, pk.ring + dRing, pk.segment + dSeg));
    } else if (selection.kind === 'piece') {
      const pc = level.pieces.find((p) => p.id === selection.id);
      if (!pc) return;
      onChangeLevel(moveCustomTilePiece(level, pc.id, pc.ring + dRing, pc.segment + dSeg));
    } else if (selection.kind === 'arch') {
      const res = moveCustomArch(level, selection.ring, selection.ring + dRing);
      onChangeLevel(res.level);
      setSelection({ kind: 'arch', ring: res.newRing });
    }
  };

  const handleDeleteSelection = () => {
    if (!selection) return;
    onChangeLevel(deleteEditorSelection(level, selection));
    setSelection(null);
  };

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (paletteOpen) setPaletteOpen(false);
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (!start) return;
    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (dist > 8) return;

    const hit = onPick3D(e.clientX, e.clientY);
    if (!hit) return;

    if (hit.kind === 'pickup' && hit.pickupId) {
      if (tool === 'select') {
        setSelection({ kind: 'pickup', id: hit.pickupId });
        onChangeCursorRing(hit.ring);
        return;
      }
    }
    applyAtCell(hit.ring, hit.segment);
  };

  const handleCopyCode = async () => {
    const code = encodeCustomLevelCode(level);
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard optional in sandboxed preview
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleQuickSave = () => {
    onSave(level);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1400);
  };

  const panelCls = isLight
    ? 'border-slate-300 bg-white/96 text-slate-900 shadow-2xl'
    : 'border-white/15 bg-[#090c1f]/96 text-white shadow-2xl';

  const mutedCls = isLight ? 'text-slate-600' : 'text-slate-300';

  const handleEditorWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 0.01) return;
    if (isInsideVerticallyScrollable(e.target, e.currentTarget)) return;
    onChangeCursorRing(stepCustomEditorWheelRing(safeCursor, e.deltaY, level.lengthRings));
  };

  const isCompactWidth = winSize.width < 780;
  const fwdKey = formatKeyShort(editorKeyBindings.forward);
  const backKey = formatKeyShort(editorKeyBindings.backward);
  const rotLKey = formatKeyShort(editorKeyBindings.rotateLeft);
  const rotRKey = formatKeyShort(editorKeyBindings.rotateRight);

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4 select-none pointer-events-none"
      data-testid="custom-level-editor"
      onWheel={handleEditorWheel}
    >
      {/* Interactive 3D Raycast Hit Layer Behind Floating Panels */}
      <div
        data-testid="editor-3d-click-surface"
        onPointerDown={handleViewportPointerDown}
        onPointerUp={handleViewportPointerUp}
        className="fixed inset-0 z-0 pointer-events-auto cursor-crosshair"
        aria-label={t.customEditorHint3d}
      />

      {/* Top Studio Bar */}
      <div className="relative z-20 flex flex-col gap-2 pointer-events-none">
        <div
          className={`pointer-events-auto rounded-2xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 ${panelCls}`}
        >
          <div className="flex flex-wrap items-center gap-2 relative">
            <button
              type="button"
              data-testid="editor-back-btn"
              onClick={onBackToList}
              className={`rr-btn-micro flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                isLight
                  ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
                  : 'border-white/15 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.customBackToListBtn}</span>
            </button>

            <input
              type="text"
              data-testid="editor-name-input"
              aria-label={t.customTrackNameLabel}
              value={level.name}
              maxLength={38}
              onChange={(e) => onChangeLevel({ ...level, name: e.target.value, updatedAt: Date.now() })}
              className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold w-40 sm:w-48 ${
                isLight
                  ? 'border-slate-300 bg-slate-50 text-slate-900'
                  : 'border-white/15 bg-black/40 text-white'
              }`}
            />

            {/* Full Interactive Tunnel Color Palette Trigger + Popover */}
            <div className="relative">
              <button
                type="button"
                data-testid="editor-palette-toggle"
                onClick={() => setPaletteOpen((o) => !o)}
                className={`rr-btn-micro flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                  paletteOpen
                    ? 'border-amber-400 ring-2 ring-amber-400/50'
                    : isLight
                      ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
                      : 'border-white/15 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/60 shrink-0 shadow"
                  style={{ backgroundColor: level.accentColor }}
                />
                <Palette className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="max-w-[110px] truncate">{t.customPaletteBtn}</span>
              </button>

              {paletteOpen && (
                <div
                  data-testid="editor-color-palette-popover"
                  className={`absolute left-0 top-full mt-2 z-50 w-72 rounded-2xl border p-3.5 shadow-2xl ${
                    isLight
                      ? 'border-slate-300 bg-white text-slate-900'
                      : 'border-white/20 bg-[#0b0f26] text-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black tracking-wide uppercase">
                      {t.customPaletteBtn}
                    </span>
                    <span
                      data-testid="editor-active-color-name"
                      className="text-[11px] font-bold truncate max-w-[140px]"
                      style={{ color: level.accentColor }}
                    >
                      {level.dominantColorName}
                    </span>
                  </div>

                  <div className="grid grid-cols-8 gap-1.5 mb-3">
                    {CUSTOM_COLOR_PALETTE.map((swatch) => {
                      const active = level.accentColor.toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          data-testid={`palette-swatch-${swatch.id}`}
                          aria-label={swatch.name}
                          title={`${swatch.name} (${swatch.hex})`}
                          onClick={() =>
                            onChangeLevel(applyCustomTunnelColor(level, swatch.hex, swatch.name))
                          }
                          className={`w-7 h-7 rounded-lg border-2 transition ${
                            active
                              ? 'scale-110 border-white ring-2 ring-amber-400'
                              : 'border-black/40 opacity-85 hover:opacity-100 hover:scale-105'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      );
                    })}
                  </div>

                  <div
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2 ${
                      isLight ? 'border-slate-200 bg-slate-50' : 'border-white/10 bg-black/35'
                    }`}
                  >
                    <label
                      htmlFor="editor-custom-color-input"
                      className="text-[11px] font-bold cursor-pointer"
                    >
                      {t.customColorPickerLabel}
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold uppercase opacity-80">
                        {level.accentColor}
                      </span>
                      <input
                        id="editor-custom-color-input"
                        data-testid="editor-color-picker"
                        type="color"
                        value={level.accentColor}
                        onChange={(e) =>
                          onChangeLevel(applyCustomTunnelColor(level, e.target.value))
                        }
                        className="w-8 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-[11px] font-bold">
              <span className={mutedCls}>{t.customLengthLabel}:</span>
              <input
                type="range"
                data-testid="editor-length-slider"
                min={CUSTOM_LEVEL_MIN_RINGS}
                max={CUSTOM_LEVEL_MAX_RINGS}
                step={10}
                value={level.lengthRings}
                onChange={(e) => onChangeLevel(resizeCustomLevel(level, Number(e.target.value)))}
                onPointerUp={(e) => e.currentTarget.blur()}
                className="w-20 accent-cyan-400"
              />
              <span className="tabular-nums font-black">{level.lengthRings}r</span>
            </label>

            <label className="flex items-center gap-2 text-[11px] font-bold">
              <span className={mutedCls}>{t.customSpeedLabel}:</span>
              <input
                type="range"
                min={0.68}
                max={1.45}
                step={0.04}
                value={level.baseSpeed}
                onChange={(e) =>
                  onChangeLevel({ ...level, baseSpeed: Number(e.target.value), updatedAt: Date.now() })
                }
                onPointerUp={(e) => e.currentTarget.blur()}
                className="w-20 accent-amber-400"
              />
              <span className="tabular-nums font-black">{Math.round(level.baseSpeed * 120)}</span>
            </label>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyCode}
                className={`rr-btn-micro flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold ${
                  isLight
                    ? 'border-slate-300 bg-slate-100 text-slate-800'
                    : 'border-white/15 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? t.customCodeCopied : t.customCopyCodeBtn}</span>
              </button>

              <button
                type="button"
                data-testid="editor-save-btn"
                onClick={handleQuickSave}
                className="rr-btn-micro flex items-center gap-1 rounded-xl bg-cyan-500 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-cyan-400"
              >
                {savedFlash ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                <span>{t.customSaveBtn}</span>
              </button>

              <button
                type="button"
                data-testid="editor-save-play-btn"
                onClick={() => onSaveAndPlay(level)}
                className="rr-btn-micro flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-black text-slate-950 hover:bg-emerald-400"
              >
                <Play className="w-3.5 h-3.5 fill-slate-950" />
                <span>{t.customSavePlayBtn}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mx-auto pointer-events-none">
          <div
            className={`rounded-full border px-3.5 py-1 text-[11px] font-bold tracking-wide shadow-md ${
              isLight
                ? 'border-slate-300 bg-white/92 text-slate-800'
                : 'border-cyan-400/35 bg-[#090c1f]/90 text-cyan-200'
            }`}
          >
            {fwdKey} / {backKey} &amp; Wheel: Tunnel · {rotLKey} / {rotRKey}: Rotate · Click 3D or Grid
          </div>
        </div>
      </div>

      {/* Windows-Style Freely Resizable Editor Control / Settings Window */}
      <div
        data-testid="custom-editor-window"
        style={{ width: `${winSize.width}px`, height: `${winSize.height}px` }}
        className={`pointer-events-auto fixed left-1/2 bottom-3 -translate-x-1/2 z-20 rounded-2xl border flex flex-col overflow-hidden ${panelCls}`}
      >
        {/* Top Resize Edge Handle (Height) */}
        <div
          data-testid="editor-resize-top"
          onPointerDown={(e) => beginResizeDrag('top', e)}
          title={t.customWindowResizeHint}
          className="h-2 w-full cursor-ns-resize shrink-0 hover:bg-cyan-400/35 transition"
        />

        {/* Left & Right Resize Edge Handles (Width) */}
        <div
          data-testid="editor-resize-left"
          onPointerDown={(e) => beginResizeDrag('left', e)}
          title={t.customWindowResizeHint}
          className="absolute left-0 top-2 bottom-2 w-2 cursor-ew-resize z-30 hover:bg-cyan-400/35 transition"
        />
        <div
          data-testid="editor-resize-right"
          onPointerDown={(e) => beginResizeDrag('right', e)}
          title={t.customWindowResizeHint}
          className="absolute right-0 top-2 bottom-3 w-2 cursor-ew-resize z-30 hover:bg-cyan-400/35 transition"
        />

        {/* Top-Left & Top-Right Corner Handles (Width + Height) */}
        <div
          data-testid="editor-resize-top-left"
          onPointerDown={(e) => beginResizeDrag('top-left', e)}
          title={t.customWindowResizeHint}
          className="absolute left-0 top-0 w-4 h-4 cursor-nwse-resize z-40"
        />
        <div
          data-testid="editor-resize-top-right"
          onPointerDown={(e) => beginResizeDrag('top-right', e)}
          title={t.customWindowResizeHint}
          className="absolute right-0 top-0 w-4 h-4 cursor-nesw-resize z-40"
        />

        {/* Windows-Style Window Titlebar */}
        <div
          className={`flex items-center justify-between gap-2 px-3 py-1.5 border-b shrink-0 ${
            isLight ? 'border-slate-200 bg-slate-100/90' : 'border-white/10 bg-white/[0.04]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: level.accentColor }}
            />
            <span className="text-[11px] font-black tracking-wider uppercase truncate">
              {t.customWindowTitle}
            </span>
            <span
              data-testid="editor-window-size-badge"
              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                isLight ? 'bg-slate-200 text-slate-700' : 'bg-black/40 text-cyan-300'
              }`}
            >
              {winSize.width} × {winSize.height}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className={`hidden sm:inline text-[10px] font-semibold ${mutedCls}`}>
              {t.customWindowResizeHint}
            </span>
            <button
              type="button"
              data-testid="editor-window-reset-size"
              onClick={handleResetWindowSize}
              title={t.customWindowResetSize}
              className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold flex items-center gap-1 ${
                isLight
                  ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-200'
                  : 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">{t.customWindowResetSize}</span>
            </button>
            <button
              type="button"
              data-testid="editor-window-maximize"
              onClick={handleToggleMaximize}
              title={isMaximized ? t.customWindowRestore : t.customWindowMaximize}
              className={`rounded-lg border p-1 ${
                isLight
                  ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-200'
                  : 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Scrollable / Flexing Window Content */}
        <div
          className={`flex-1 min-h-0 overflow-auto p-3 ${
            isCompactWidth ? 'flex flex-col gap-3' : 'grid grid-cols-12 gap-3 items-stretch'
          }`}
        >
          {/* Left: Tools & Power-Ups */}
          <div className={isCompactWidth ? 'space-y-2' : 'col-span-3 space-y-2 min-w-0'}>
            <div className="grid grid-cols-3 gap-1.5">
              <ToolButton
                active={tool === 'select'}
                testId="editor-tool-select"
                onClick={() => setTool('select')}
                label={t.customToolSelectMove}
                icon={<MousePointer className="w-3.5 h-3.5" />}
                isLight={isLight}
              />
              <ToolButton
                active={tool === 'solid'}
                testId="editor-tool-solid"
                onClick={() => setTool('solid')}
                label={t.customToolSolid}
                icon={<Square className="w-3.5 h-3.5" />}
                isLight={isLight}
              />
              <ToolButton
                active={tool === 'hole'}
                testId="editor-tool-hole"
                onClick={() => setTool('hole')}
                label={t.customToolHole}
                icon={<Trash2 className="w-3.5 h-3.5 text-rose-400" />}
                isLight={isLight}
              />
              <ToolButton
                active={tool === 'boost'}
                testId="editor-tool-boost"
                onClick={() => setTool('boost')}
                label={t.customToolBoost}
                icon={<Zap className="w-3.5 h-3.5 text-cyan-400" />}
                isLight={isLight}
              />
              <ToolButton
                active={tool === 'arch'}
                testId="editor-tool-arch"
                onClick={() => setTool('arch')}
                label={t.customToolArch}
                icon={<Sparkles className="w-3.5 h-3.5 text-amber-400" />}
                isLight={isLight}
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {POWERUP_PALETTE.map((pu) => {
                const active = tool === pu.type;
                return (
                  <button
                    key={pu.type}
                    type="button"
                    data-testid={`editor-tool-${pu.type}`}
                    onClick={() => setTool(pu.type)}
                    className={`rr-btn-micro flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-extrabold transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/20 text-amber-300 ring-1 ring-amber-400'
                        : isLight
                          ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
                          : 'border-white/12 bg-white/5 text-slate-200 hover:bg-white/15'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: pu.color }}
                    />
                    <span className="truncate">{pu.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center: Unwrapped Tunnel Grid (16 Lanes x 10 Rings around Cursor) */}
          <div
            className={
              isCompactWidth
                ? 'overflow-x-auto flex flex-col min-h-[160px]'
                : 'col-span-6 overflow-x-auto flex flex-col min-h-0 h-full'
            }
          >
            <div className="min-w-[420px] flex flex-col h-full">
              {/* Ring Column Headers + Arch Toggle */}
              <div className="grid grid-cols-11 gap-1 mb-1 items-center text-center shrink-0">
                <div className={`text-[10px] font-bold uppercase ${mutedCls}`}>Lane</div>
                {visibleRings.map((ring) => {
                  const hasArch = level.arches.includes(ring);
                  const isCursor = ring === safeCursor;
                  return (
                    <button
                      key={ring}
                      type="button"
                      onClick={() => {
                        onChangeCursorRing(ring);
                        if (tool === 'arch') {
                          const updated = toggleCustomArch(level, ring);
                          onChangeLevel(updated);
                          setSelection(updated.arches.includes(ring) ? { kind: 'arch', ring } : null);
                        } else if (hasArch && tool === 'select') {
                          setSelection({ kind: 'arch', ring });
                        }
                      }}
                      title={`Ring ${ring}${hasArch ? ' (Arch)' : ''}`}
                      className={`rounded px-1 py-0.5 text-[10px] font-black tabular-nums transition ${
                        isCursor
                          ? 'bg-amber-400 text-slate-950'
                          : hasArch
                            ? 'bg-indigo-500/40 text-indigo-200 border border-indigo-400/50'
                            : isLight
                              ? 'bg-slate-200 text-slate-700'
                              : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      R{ring}
                      {hasArch ? '●' : ''}
                    </button>
                  );
                })}
              </div>

              {/* 16 Segment Rows — expands smoothly as window grows */}
              <div className="space-y-0.5 flex-1 min-h-0 overflow-y-auto pr-1">
                {Array.from({ length: SEGMENTS }, (_, seg) => (
                  <div key={seg} className="grid grid-cols-11 gap-1 items-center">
                    <div
                      className={`text-[9px] font-bold text-center tabular-nums ${
                        seg === 12 ? 'text-amber-400' : mutedCls
                      }`}
                    >
                      L{seg}
                      {seg === 12 ? '★' : ''}
                    </div>
                    {visibleRings.map((ring) => {
                      const pc = pieceByCell.get(`${ring}:${seg}`);
                      const pk = pickupByCell.get(`${ring}:${seg}`);
                      const isSelected =
                        (selection?.kind === 'piece' && selection.id === pc?.id) ||
                        (selection?.kind === 'pickup' && selection.id === pk?.id);
                      const puMeta = pk ? POWERUP_PALETTE.find((m) => m.type === pk.type) : null;

                      return (
                        <button
                          key={`${ring}:${seg}`}
                          type="button"
                          data-testid={`editor-cell-${ring}-${seg}`}
                          onClick={() => applyAtCell(ring, seg)}
                          className={`h-4 rounded-[4px] border text-[9px] font-black flex items-center justify-center transition ${
                            isSelected
                              ? 'ring-2 ring-amber-400 border-white scale-105 z-10'
                              : isLight
                                ? 'border-slate-300'
                                : 'border-white/10'
                          } ${
                            pc?.kind === 'hole'
                              ? 'bg-rose-950/90 text-rose-300 border-rose-500/60'
                              : pc?.kind === 'boost'
                                ? 'bg-cyan-400/85 text-slate-950 border-cyan-200'
                                : isLight
                                  ? 'bg-slate-200/80 hover:bg-slate-300'
                                  : 'bg-white/10 hover:bg-white/25'
                          }`}
                        >
                          {puMeta ? (
                            <span
                              className="inline-flex items-center justify-center w-3 h-3 rounded-full text-[8px] text-slate-950 font-black"
                              style={{ backgroundColor: puMeta.color }}
                            >
                              {puMeta.short}
                            </span>
                          ) : pc?.kind === 'boost' ? (
                            '»'
                          ) : pc?.kind === 'hole' ? (
                            '×'
                          ) : (
                            ''
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Ring Scrubber + Rotation + Selected Item Move/Delete Controls */}
          <div className={isCompactWidth ? 'space-y-2.5' : 'col-span-3 space-y-2.5 min-w-0'}>
            <div
              className={`rounded-xl border p-2.5 ${
                isLight ? 'border-slate-200 bg-slate-50' : 'border-white/10 bg-black/25'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
                <span className={mutedCls}>{t.customRingCursorLabel}</span>
                <span data-testid="editor-cursor-ring-badge" className="font-black tabular-nums text-amber-400">
                  Ring {safeCursor} / {bounds.maxRing}
                </span>
              </div>
              <div className="flex items-center gap-1 min-w-0">
                <button
                  type="button"
                  onClick={() => onChangeCursorRing(safeCursor - 5)}
                  className="shrink-0 rounded-lg border border-white/15 bg-white/10 px-1.5 py-1 text-[10px] font-black hover:bg-white/20"
                >
                  -5
                </button>
                <button
                  type="button"
                  aria-label="Prev ring"
                  onClick={() => onChangeCursorRing(safeCursor - 1)}
                  className="shrink-0 rounded-lg border border-white/15 bg-white/10 p-1 hover:bg-white/20"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  data-testid="editor-cursor-slider"
                  min={bounds.minRing}
                  max={bounds.maxRing}
                  value={safeCursor}
                  onChange={(e) => onChangeCursorRing(Number(e.target.value))}
                  onPointerUp={(e) => e.currentTarget.blur()}
                  className="flex-1 min-w-0 w-full accent-amber-400"
                />
                <button
                  type="button"
                  aria-label="Next ring"
                  onClick={() => onChangeCursorRing(safeCursor + 1)}
                  className="shrink-0 rounded-lg border border-white/15 bg-white/10 p-1 hover:bg-white/20"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCursorRing(safeCursor + 5)}
                  className="shrink-0 rounded-lg border border-white/15 bg-white/10 px-1.5 py-1 text-[10px] font-black hover:bg-white/20"
                >
                  +5
                </button>
              </div>

              <div className="mt-2 pt-2 border-t border-slate-500/20 flex items-center justify-between gap-2">
                <span className={`text-[10px] font-bold ${mutedCls}`}>
                  {t.customTunnelRotationLabel}:{' '}
                  <strong data-testid="editor-rotation-deg" className="text-cyan-400 tabular-nums">
                    {rotationDeg}°
                  </strong>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="editor-rotate-left-btn"
                    onClick={() => onRotateTunnel(ROTATE_STEP_RAD)}
                    title={rotLKey}
                    className="rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-[10px] font-black hover:bg-white/20 inline-flex items-center gap-0.5"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    data-testid="editor-rotate-reset-btn"
                    onClick={onResetRotation}
                    title="0°"
                    className="rounded-lg border border-white/15 bg-white/10 px-1.5 py-1 text-[10px] font-black hover:bg-white/20 inline-flex items-center"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    data-testid="editor-rotate-right-btn"
                    onClick={() => onRotateTunnel(-ROTATE_STEP_RAD)}
                    title={rotRKey}
                    className="rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-[10px] font-black hover:bg-white/20 inline-flex items-center gap-0.5"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>

            {selectedEntityInfo ? (
              <div
                data-testid="editor-selection-inspector"
                className={`rounded-xl border p-2.5 ${
                  isLight ? 'border-amber-400 bg-amber-50' : 'border-amber-400/45 bg-amber-950/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="text-[11px] font-black text-amber-400 truncate">
                    {t.customSelectedLabel}: {selectedEntityInfo.label} · R{selectedEntityInfo.ring}
                    {selectedEntityInfo.segment !== null ? ` L${selectedEntityInfo.segment}` : ''}
                  </div>
                  <button
                    type="button"
                    data-testid="editor-delete-selection-btn"
                    onClick={handleDeleteSelection}
                    className="rounded-lg bg-rose-600 p-1 text-white hover:bg-rose-500"
                    title={t.customDeleteSelectionBtn}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    data-testid="editor-move-ring-back"
                    onClick={() => handleMoveSelection(-1, 0)}
                    className="flex items-center justify-center gap-0.5 rounded-lg border border-white/15 bg-white/10 py-1 text-[10px] font-bold hover:bg-white/20"
                  >
                    <ArrowLeft className="w-3 h-3" /> R-1
                  </button>
                  <button
                    type="button"
                    data-testid="editor-move-ring-fwd"
                    onClick={() => handleMoveSelection(1, 0)}
                    className="flex items-center justify-center gap-0.5 rounded-lg border border-white/15 bg-white/10 py-1 text-[10px] font-bold hover:bg-white/20"
                  >
                    R+1 <ArrowRight className="w-3 h-3" />
                  </button>
                  {selectedEntityInfo.segment !== null && (
                    <>
                      <button
                        type="button"
                        data-testid="editor-move-lane-up"
                        onClick={() => handleMoveSelection(0, -1)}
                        className="flex items-center justify-center gap-0.5 rounded-lg border border-white/15 bg-white/10 py-1 text-[10px] font-bold hover:bg-white/20"
                      >
                        <ArrowUp className="w-3 h-3" /> L-1
                      </button>
                      <button
                        type="button"
                        data-testid="editor-move-lane-down"
                        onClick={() => handleMoveSelection(0, 1)}
                        className="flex items-center justify-center gap-0.5 rounded-lg border border-white/15 bg-white/10 py-1 text-[10px] font-bold hover:bg-white/20"
                      >
                        <ArrowDown className="w-3 h-3" /> L+1
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div
                className={`rounded-xl border p-2.5 text-[11px] leading-snug ${
                  isLight ? 'border-slate-200 bg-slate-50 text-slate-600' : 'border-white/10 bg-black/20 text-slate-300'
                }`}
              >
                {t.customClickMoveHint}
              </div>
            )}
          </div>
        </div>

        {/* Bottom-Right Diagonal Resize Corner Grip */}
        <div
          data-testid="editor-resize-corner"
          onPointerDown={(e) => beginResizeDrag('bottom-right', e)}
          title={t.customWindowResizeHint}
          className={`absolute right-0 bottom-0 w-5 h-5 cursor-nwse-resize z-40 flex items-end justify-end p-0.5 ${
            isLight ? 'text-slate-500 hover:text-slate-900' : 'text-slate-400 hover:text-cyan-300'
          }`}
        >
          <MoveDiagonal2 className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
};

interface ToolButtonProps {
  active: boolean;
  testId: string;
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
  isLight: boolean;
}

const ToolButton: React.FC<ToolButtonProps> = ({
  active,
  testId,
  onClick,
  label,
  icon,
  isLight,
}) => (
  <button
    type="button"
    data-testid={testId}
    onClick={onClick}
    className={`rr-btn-micro flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-extrabold transition ${
      active
        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400'
        : isLight
          ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
          : 'border-white/12 bg-white/5 text-slate-200 hover:bg-white/15'
    }`}
  >
    {icon}
    <span className="truncate">{label}</span>
  </button>
);
