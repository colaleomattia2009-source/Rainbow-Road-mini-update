import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Edit3,
  Layers,
  Play,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  createBlankCustomLevel,
  decodeCustomLevelCode,
  encodeCustomLevelCode,
  nextCustomEntityId,
} from '../game/custom/customLevelRules';
import { CustomLevelDefinition } from '../game/custom/customLevelTypes';
import { getTranslations } from '../game/i18n';
import { LanguageCode, ThemeMode } from '../game/types';

interface CustomLevelsModalProps {
  levels: CustomLevelDefinition[];
  language: LanguageCode;
  theme: ThemeMode;
  onPlayCustomLevel: (level: CustomLevelDefinition) => void;
  onEditCustomLevel: (level: CustomLevelDefinition) => void;
  onCreateCustomLevel: (level: CustomLevelDefinition) => void;
  onDuplicateCustomLevel: (level: CustomLevelDefinition) => void;
  onDeleteCustomLevel: (id: string) => void;
  onClose: () => void;
  onHoverSfx: () => void;
}

export const CustomLevelsModal: React.FC<CustomLevelsModalProps> = ({
  levels,
  language,
  theme,
  onPlayCustomLevel,
  onEditCustomLevel,
  onCreateCustomLevel,
  onDuplicateCustomLevel,
  onDeleteCustomLevel,
  onClose,
  onHoverSfx,
}) => {
  const t = getTranslations(language);
  const isLight = theme === 'light';
  const [importCode, setImportCode] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const dialogCls = isLight
    ? 'border-slate-300 bg-white text-slate-900'
    : 'border-white/15 bg-[#0a0d22] text-white';

  const cardCls = isLight
    ? 'border-slate-200 bg-slate-50 text-slate-900'
    : 'border-white/12 bg-white/5 text-white';

  const mutedCls = isLight ? 'text-slate-600' : 'text-slate-300';

  const handleNewTrack = () => {
    const idx = levels.length + 1;
    const fresh = createBlankCustomLevel(`Custom Track #${idx}`);
    onCreateCustomLevel(fresh);
  };

  const handleDuplicate = (lvl: CustomLevelDefinition) => {
    const copy: CustomLevelDefinition = {
      ...lvl,
      id: nextCustomEntityId('lvl'),
      name: `${lvl.name.slice(0, 30)} Copy`,
      pieces: lvl.pieces.map((p) => ({ ...p, id: nextCustomEntityId('piece') })),
      pickups: lvl.pickups.map((pk) => ({ ...pk, id: nextCustomEntityId('pu') })),
      arches: [...lvl.arches],
      updatedAt: Date.now(),
    };
    onDuplicateCustomLevel(copy);
  };

  const handleCopyCode = async (lvl: CustomLevelDefinition) => {
    const code = encodeCustomLevelCode(lvl);
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback: show in status box if clipboard permission denied
    }
    setCopiedId(lvl.id);
    setStatusMsg(`${t.customCodeCopied}: ${code.slice(0, 36)}...`);
    window.setTimeout(() => setCopiedId((prev) => (prev === lvl.id ? null : prev)), 2200);
  };

  const handleImport = () => {
    const res = decodeCustomLevelCode(importCode);
    if (!res.ok) {
      setStatusMsg(
        language === 'it'
          ? 'Codice livello non valido o incompleto (deve iniziare con RR3DL1.).'
          : 'Invalid or corrupted level code (must start with RR3DL1.).'
      );
      return;
    }
    setImportCode('');
    setStatusMsg(
      language === 'it'
        ? `Livello "${res.level.name}" importato!`
        : `Imported custom track "${res.level.name}"!`
    );
    onDuplicateCustomLevel(res.level);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.customLevelsTitle}
      data-testid="custom-levels-modal"
    >
      <div
        className={`rr-modal-pop w-full max-w-3xl rounded-3xl border p-6 shadow-2xl max-h-[90vh] flex flex-col ${dialogCls}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-2xl font-black tracking-wide text-cyan-500 flex items-center gap-2">
              <Layers className="w-6 h-6" />
              {t.customLevelsTitle}
            </h2>
            <p className={`text-xs ${mutedCls}`}>{t.customLevelsSubtitle}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="custom-new-track-btn"
              onClick={handleNewTrack}
              onMouseEnter={onHoverSfx}
              className="rr-btn-micro flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-cyan-400"
            >
              <Plus className="w-4 h-4" />
              <span>{t.customNewTrackBtn}</span>
            </button>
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
        </div>

        <div className="space-y-3 overflow-y-auto pr-1 flex-1">
          {levels.map((lvl) => {
            const holesCount = lvl.pieces.filter((p) => p.kind === 'hole').length;
            const boostsCount = lvl.pieces.filter((p) => p.kind === 'boost').length;

            return (
              <div
                key={lvl.id}
                data-testid={`custom-track-card-${lvl.id}`}
                className={`rounded-2xl border p-4 transition ${cardCls}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span
                        className="rounded-md px-2 py-0.5 text-[11px] font-black text-slate-950"
                        style={{ backgroundColor: lvl.accentColor }}
                      >
                        CUSTOM · {lvl.dominantColorName}
                      </span>
                      <h3 className="text-base font-extrabold truncate">{lvl.name}</h3>
                    </div>
                    <p className={`text-xs mb-2 ${mutedCls}`}>{lvl.subtitle}</p>
                    <div
                      className={`flex flex-wrap items-center gap-3 text-[11px] font-semibold tabular-nums ${mutedCls}`}
                    >
                      <span>{lvl.lengthRings * 4}m ({lvl.lengthRings} rings)</span>
                      <span>{Math.round(lvl.baseSpeed * 120)} km/h</span>
                      <span className="text-rose-400">{holesCount} holes</span>
                      <span className="text-cyan-400">{boostsCount} boosts</span>
                      <span className="text-amber-400 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> {lvl.pickups.length} pickups
                      </span>
                      <span>{lvl.arches.length} arches</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid={`custom-play-${lvl.id}`}
                      onClick={() => onPlayCustomLevel(lvl)}
                      onMouseEnter={onHoverSfx}
                      className="rr-btn-micro flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      <span>{t.startBtn}</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`custom-edit-${lvl.id}`}
                      onClick={() => onEditCustomLevel(lvl)}
                      onMouseEnter={onHoverSfx}
                      className="rr-btn-micro flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-2 text-xs font-black text-slate-950 hover:bg-amber-300"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{t.customEditBtn}</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`custom-duplicate-${lvl.id}`}
                      onClick={() => handleDuplicate(lvl)}
                      onMouseEnter={onHoverSfx}
                      title={t.customDuplicateBtn}
                      className={`rr-btn-micro rounded-xl border p-2 text-xs font-bold ${
                        isLight
                          ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          : 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyCode(lvl)}
                      onMouseEnter={onHoverSfx}
                      title={t.customCopyCodeBtn}
                      className={`rr-btn-micro flex items-center gap-1 rounded-xl border px-2.5 py-2 text-[11px] font-bold ${
                        isLight
                          ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          : 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      {copiedId === lvl.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <ShareBadge />
                      )}
                      <span>{copiedId === lvl.id ? t.customCodeCopied : t.customCopyCodeBtn}</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`custom-delete-${lvl.id}`}
                      onClick={() => onDeleteCustomLevel(lvl.id)}
                      onMouseEnter={onHoverSfx}
                      title={t.customDeleteBtn}
                      className="rr-btn-micro rounded-xl border border-rose-500/40 bg-rose-500/15 p-2 text-rose-400 hover:bg-rose-500/30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Share Code Import Footer */}
        <div
          className={`mt-4 pt-4 border-t ${
            isLight ? 'border-slate-200' : 'border-white/10'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={importCode}
              onChange={(e) => setImportCode(e.target.value)}
              placeholder={t.customImportCodePlaceholder}
              className={`flex-1 min-w-[200px] rounded-xl border px-3 py-2 text-xs font-mono ${
                isLight
                  ? 'border-slate-300 bg-slate-50 text-slate-900'
                  : 'border-white/15 bg-black/40 text-white'
              }`}
            />
            <button
              type="button"
              onClick={handleImport}
              className="rr-btn-micro flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-black text-white hover:bg-indigo-400"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.customImportBtn}</span>
            </button>
          </div>
          {statusMsg && (
            <div className="mt-2 text-xs font-semibold text-cyan-400 break-all">
              {statusMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ShareBadge: React.FC = () => (
  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M5 10 L11 6 M5 6 L11 10" strokeLinecap="round" />
    <circle cx="4" cy="6" r="1.6" />
    <circle cx="4" cy="10" r="1.6" />
    <circle cx="12" cy="6" r="1.6" />
    <circle cx="12" cy="10" r="1.6" />
  </svg>
);
