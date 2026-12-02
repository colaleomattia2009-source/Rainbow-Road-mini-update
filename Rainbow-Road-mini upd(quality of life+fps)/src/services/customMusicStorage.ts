import { CustomMusicCategory, CustomTrackMeta } from '../game/types';

export const MAX_CUSTOM_TRACKS = 5;
export const MAX_CUSTOM_TRACK_BYTES = 25 * 1024 * 1024; // 25 MB per file

export const CUSTOM_MUSIC_CATEGORIES: CustomMusicCategory[] = [
  'boss',
  'phonk',
  'edm',
  'synthwave',
  'rock',
  'chill',
  'other',
];

export const CUSTOM_AUDIO_ACCEPT =
  'audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.webm,.opus,.aiff,.aif,.mp4';

const DB_NAME = 'rr3d_custom_music_db';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';
const META_LS_KEY = 'rr3d_custom_music_meta_v1';

interface StoredTrackRecord {
  id: string;
  name: string;
  category?: CustomMusicCategory;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  addedAt: number;
  data: ArrayBuffer;
}

const memoryFallback = new Map<string, StoredTrackRecord>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

function normalizeCategory(cat: unknown): CustomMusicCategory {
  return CUSTOM_MUSIC_CATEGORIES.includes(cat as CustomMusicCategory)
    ? (cat as CustomMusicCategory)
    : 'other';
}

function toMeta(rec: StoredTrackRecord): CustomTrackMeta {
  return {
    id: rec.id,
    name: rec.name,
    category: normalizeCategory(rec.category),
    mimeType: rec.mimeType,
    sizeBytes: rec.sizeBytes,
    durationSec: rec.durationSec,
    addedAt: rec.addedAt,
  };
}

function saveMetaMirror(list: CustomTrackMeta[]): void {
  try {
    localStorage.setItem(META_LS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export async function listCustomTracks(): Promise<CustomTrackMeta[]> {
  try {
    const db = await openDb();
    return await new Promise<CustomTrackMeta[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = (req.result as StoredTrackRecord[]) || [];
        const metas = records
          .map(toMeta)
          .sort((a, b) => a.addedAt - b.addedAt)
          .slice(0, MAX_CUSTOM_TRACKS);
        saveMetaMirror(metas);
        resolve(metas);
      };
      req.onerror = () => reject(req.error || new Error('Failed to list tracks'));
    });
  } catch {
    const metas = Array.from(memoryFallback.values())
      .map(toMeta)
      .sort((a, b) => a.addedAt - b.addedAt)
      .slice(0, MAX_CUSTOM_TRACKS);
    return metas;
  }
}

export async function getCustomTrackRecord(
  id: string
): Promise<{ data: ArrayBuffer; mimeType: string } | null> {
  if (memoryFallback.has(id)) {
    const rec = memoryFallback.get(id)!;
    return { data: rec.data.slice(0), mimeType: rec.mimeType || 'audio/mpeg' };
  }
  try {
    const db = await openDb();
    return await new Promise<{ data: ArrayBuffer; mimeType: string } | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        const rec = req.result as StoredTrackRecord | undefined;
        resolve(rec ? { data: rec.data.slice(0), mimeType: rec.mimeType || 'audio/mpeg' } : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function getCustomTrackData(id: string): Promise<ArrayBuffer | null> {
  const rec = await getCustomTrackRecord(id);
  return rec ? rec.data : null;
}

export function isSupportedAudioFile(file: Pick<File, 'name' | 'type'>): boolean {
  if (file.type && (file.type.startsWith('audio/') || file.type === 'video/mp4' || file.type === 'video/webm')) {
    return true;
  }
  return /\.(mp3|wav|ogg|m4a|aac|flac|webm|opus|aiff|aif|mp4)$/i.test(file.name);
}

async function probeDuration(arrayBuffer: ArrayBuffer, mimeType: string): Promise<number> {
  if (typeof window === 'undefined') return 0;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (AudioCtx) {
    let tempCtx: AudioContext | null = null;
    try {
      tempCtx = new AudioCtx();
      const decoded = await tempCtx.decodeAudioData(arrayBuffer.slice(0));
      return Math.round(decoded.duration || 0);
    } catch {
      // Fallback to HTMLAudioElement metadata probing below
    } finally {
      if (tempCtx) {
        tempCtx.close().catch(() => {});
      }
    }
  }

  try {
    const blob = new Blob([arrayBuffer], { type: mimeType || 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    const dur = await new Promise<number>((resolve) => {
      const el = document.createElement('audio');
      const timer = window.setTimeout(() => {
        el.src = '';
        resolve(0);
      }, 2000);
      el.onloadedmetadata = () => {
        window.clearTimeout(timer);
        const val = Number.isFinite(el.duration) ? Math.round(el.duration) : 0;
        el.src = '';
        resolve(val);
      };
      el.onerror = () => {
        window.clearTimeout(timer);
        resolve(0);
      };
      el.src = url;
    });
    URL.revokeObjectURL(url);
    return dur;
  } catch {
    return 0;
  }
}

function inferMimeType(file: File): string {
  if (file.type) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.ogg') || lower.endsWith('.opus')) return 'audio/ogg';
  if (lower.endsWith('.flac')) return 'audio/flac';
  if (lower.endsWith('.m4a') || lower.endsWith('.mp4')) return 'audio/mp4';
  if (lower.endsWith('.aac')) return 'audio/aac';
  if (lower.endsWith('.webm')) return 'audio/webm';
  if (lower.endsWith('.aiff') || lower.endsWith('.aif')) return 'audio/aiff';
  return 'audio/mpeg';
}

export async function addCustomTrack(
  file: File,
  category: CustomMusicCategory = 'other'
): Promise<{ ok: true; track: CustomTrackMeta } | { ok: false; errorCode: 'limit' | 'type' | 'size' | 'decode' }> {
  const existing = await listCustomTracks();
  if (existing.length >= MAX_CUSTOM_TRACKS) {
    return { ok: false, errorCode: 'limit' };
  }
  if (!isSupportedAudioFile(file)) {
    return { ok: false, errorCode: 'type' };
  }
  if (file.size <= 0 || file.size > MAX_CUSTOM_TRACK_BYTES) {
    return { ok: false, errorCode: 'size' };
  }

  const buffer = await file.arrayBuffer();
  const mimeType = inferMimeType(file);
  const durationSec = await probeDuration(buffer, mimeType);
  const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 48) || 'Custom Track';
  const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const record: StoredTrackRecord = {
    id,
    name: cleanName,
    category: normalizeCategory(category),
    mimeType,
    sizeBytes: file.size,
    durationSec,
    addedAt: Date.now(),
    data: buffer,
  };

  memoryFallback.set(id, record);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // memoryFallback already populated
  }

  const nextList = await listCustomTracks();
  saveMetaMirror(nextList);

  return {
    ok: true,
    track: toMeta(record),
  };
}

export async function updateCustomTrackCategory(
  id: string,
  category: CustomMusicCategory
): Promise<CustomTrackMeta[]> {
  const safeCategory = normalizeCategory(category);
  const mem = memoryFallback.get(id);
  if (mem) {
    mem.category = safeCategory;
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const rec = getReq.result as StoredTrackRecord | undefined;
        if (rec) {
          rec.category = safeCategory;
          store.put(rec);
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
  const next = await listCustomTracks();
  saveMetaMirror(next);
  return next;
}

export async function deleteCustomTrack(id: string): Promise<CustomTrackMeta[]> {
  memoryFallback.delete(id);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
  const next = await listCustomTracks();
  saveMetaMirror(next);
  return next;
}
