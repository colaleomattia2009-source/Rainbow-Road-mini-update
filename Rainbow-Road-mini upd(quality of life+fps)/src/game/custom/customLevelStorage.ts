import {
  createStarterCustomLevels,
  sanitizeCustomLevel,
} from './customLevelRules';
import { CustomLevelDefinition } from './customLevelTypes';

const CUSTOM_LEVELS_STORAGE_KEY = 'rr3d_custom_levels_v1';
const CUSTOM_LEVELS_SYNC_CHANNEL = 'rr3d_custom_levels_sync_v1';

export function loadCustomLevels(): CustomLevelDefinition[] {
  try {
    const raw = localStorage.getItem(CUSTOM_LEVELS_STORAGE_KEY);
    if (!raw) {
      const starters = createStarterCustomLevels();
      saveCustomLevels(starters);
      return starters;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const starters = createStarterCustomLevels();
      saveCustomLevels(starters);
      return starters;
    }
    return parsed.map((item) => sanitizeCustomLevel(item));
  } catch {
    return createStarterCustomLevels();
  }
}

export function saveCustomLevels(levels: CustomLevelDefinition[]): CustomLevelDefinition[] {
  const sanitized = levels.map((lvl) => sanitizeCustomLevel(lvl));
  try {
    localStorage.setItem(CUSTOM_LEVELS_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore quota errors
  }
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const ch = new BroadcastChannel(CUSTOM_LEVELS_SYNC_CHANNEL);
      ch.postMessage({ type: 'custom-levels-updated', levels: sanitized });
      ch.close();
    } catch {
      // Ignore BroadcastChannel unavailability
    }
  }
  return sanitized;
}

export function upsertCustomLevel(
  current: CustomLevelDefinition[],
  nextLevel: CustomLevelDefinition
): CustomLevelDefinition[] {
  const safe = sanitizeCustomLevel(nextLevel);
  const exists = current.some((l) => l.id === safe.id);
  const updated = exists
    ? current.map((l) => (l.id === safe.id ? safe : l))
    : [safe, ...current];
  return saveCustomLevels(updated);
}

export function deleteCustomLevelById(
  current: CustomLevelDefinition[],
  id: string
): CustomLevelDefinition[] {
  const next = current.filter((l) => l.id !== id);
  return saveCustomLevels(next);
}

export function subscribeCustomLevelsSync(
  onSync: (levels: CustomLevelDefinition[]) => void
): () => void {
  let ch: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      ch = new BroadcastChannel(CUSTOM_LEVELS_SYNC_CHANNEL);
      ch.onmessage = (ev: MessageEvent) => {
        const msg = ev.data as { type?: string; levels?: CustomLevelDefinition[] } | null;
        if (msg?.type === 'custom-levels-updated' && Array.isArray(msg.levels)) {
          onSync(msg.levels.map((l) => sanitizeCustomLevel(l)));
        }
      };
    } catch {
      ch = null;
    }
  }

  const onStorage = (ev: StorageEvent) => {
    if (ev.key === CUSTOM_LEVELS_STORAGE_KEY && ev.newValue) {
      onSync(loadCustomLevels());
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener('storage', onStorage);
    if (ch) {
      ch.onmessage = null;
      ch.close();
    }
  };
}
