import { initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  getRedirectResult,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import rawFirebaseConfig from '../../firebase-applet-config.json';
import { VALID_LANGUAGE_CODES } from '../game/i18n';
import { sanitizeCloudSavePayload } from '../game/rules';
import {
  BackupFrequency,
  DensityLevel,
  GameSettings,
  GraphicsQuality,
  LanguageCode,
  MusicStyleId,
  PlayerProgress,
  ShaderQuality,
  ThemeMode,
  VSyncMode,
} from '../game/types';
import {
  buildFirebaseDeployDiagnostics,
  FirebaseDeployDiagnostics,
  FirebaseEnvOverrides,
  resolveEffectiveFirebaseConfig,
} from './firebaseConfigHelper';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const SAME_ORIGIN_AUTH_STORAGE_KEY = 'rr3d_same_origin_auth';

function readLocalSameOriginFlag(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('same_origin_auth') === '1') {
      window.localStorage.setItem(SAME_ORIGIN_AUTH_STORAGE_KEY, '1');
      return true;
    }
    if (params.get('same_origin_auth') === '0') {
      window.localStorage.removeItem(SAME_ORIGIN_AUTH_STORAGE_KEY);
      return false;
    }
    return window.localStorage.getItem(SAME_ORIGIN_AUTH_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

const viteEnv: FirebaseEnvOverrides =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env as unknown as FirebaseEnvOverrides)
    : {};

const resolvedFirebase = resolveEffectiveFirebaseConfig({
  baseConfig: rawFirebaseConfig,
  env: viteEnv,
  host: typeof window !== 'undefined' ? window.location.host : '',
  hostname: typeof window !== 'undefined' ? window.location.hostname : '',
  protocol: typeof window !== 'undefined' ? window.location.protocol : 'https:',
  localSameOriginFlag: readLocalSameOriginFlag(),
});

const firebaseConfig = resolvedFirebase.config;

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

let authInstance: Auth;
try {
  authInstance = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
    popupRedirectResolver: browserPopupRedirectResolver,
  });
} catch {
  // Fallback when module is hot-reloaded and Auth is already initialized on the app
  authInstance = getAuth(app);
}
export const auth: Auth = authInstance;

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let signInInFlight: Promise<User> | null = null;
let redirectCheckPromise: Promise<RedirectCheckResult> | null = null;

export function getFirebaseDeployInfo(): FirebaseDeployDiagnostics {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  return buildFirebaseDeployDiagnostics(
    origin,
    hostname,
    firebaseConfig.projectId,
    firebaseConfig.authDomain,
    resolvedFirebase.sameOriginAuthActive
  );
}

export function setSameOriginAuthEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.localStorage.setItem(SAME_ORIGIN_AUTH_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(SAME_ORIGIN_AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  window.location.reload();
}

export class AuthSignInError extends Error {
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'AuthSignInError';
  }
}

const REDIRECT_PENDING_KEY = 'rr3d_auth_redirect_pending';
const REDIRECT_CHECK_TIMEOUT_MS = 10000;

function getHostLabel(): string {
  return typeof window !== 'undefined' && window.location?.hostname
    ? window.location.hostname
    : 'this domain';
}

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function setPendingRedirectFlag(): void {
  const ts = String(Date.now());
  try {
    sessionStorage.setItem(REDIRECT_PENDING_KEY, ts);
  } catch {
    // Ignore sessionStorage restrictions
  }
  try {
    localStorage.setItem(REDIRECT_PENDING_KEY, ts);
  } catch {
    // Ignore localStorage restrictions
  }
}

function consumePendingRedirectFlag(): boolean {
  let found = false;
  const checkKey = (storage: Storage | undefined) => {
    if (!storage) return;
    try {
      const rawTs = storage.getItem(REDIRECT_PENDING_KEY);
      if (rawTs) {
        const ts = Number(rawTs);
        if (Number.isFinite(ts) && Date.now() - ts < 5 * 60_000) {
          found = true;
        }
        storage.removeItem(REDIRECT_PENDING_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  };
  if (typeof window !== 'undefined') {
    checkKey(window.sessionStorage);
    checkKey(window.localStorage);
  }
  return found;
}

function withTimeout<T>(promise: Promise<T>, ms: number, code: string, msg: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new AuthSignInError(code, msg));
    }, ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function mapAuthError(err: unknown): AuthSignInError {
  if (err instanceof AuthSignInError) {
    return err;
  }
  const rawCode =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : 'auth/unknown';
  const host = getHostLabel();
  switch (rawCode) {
    case 'auth/popup-closed-by-user':
      return new AuthSignInError(
        rawCode,
        'Google Sign-In popup closed before completion. Try again, enable Vercel Same-Origin Redirect in Settings -> Cloud Save, or use Save Without Google (Sync Code).'
      );
    case 'auth/popup-blocked':
      return new AuthSignInError(
        rawCode,
        'Browser blocked the Google popup. Allow popups for this site, try Redirect Sign-In, or use Save Without Google!'
      );
    case 'auth/cancelled-popup-request':
      return new AuthSignInError(
        rawCode,
        'Previous sign-in popup was cancelled because another request was opened.'
      );
    case 'auth/unauthorized-domain':
      return new AuthSignInError(
        rawCode,
        `Domain "${host}" is not listed in Firebase Authorized Domains. Add "${host}" in Firebase Console -> Authentication -> Settings -> Authorized domains (link in Settings -> Cloud Save), or use Portable Sync Code!`
      );
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return new AuthSignInError(
        rawCode,
        'Google Auth storage is blocked in this browser/frame. Use Save Without Google (Portable Sync Code / JSON Backup) instead.'
      );
    case 'auth/internal-error':
      return new AuthSignInError(
        rawCode,
        `Google Auth could not load (ad-blocker, third-party cookie block, or unauthorized domain "${host}"). See Settings -> Cloud Save for Vercel setup or Save Without Google!`
      );
    case 'auth/network-request-failed':
      return new AuthSignInError(
        rawCode,
        'Google Auth was blocked by an ad-blocker, firewall, or offline network. Use Save Without Google (Portable Sync Code / JSON Backup) offline!'
      );
    default:
      return new AuthSignInError(
        rawCode,
        err instanceof Error ? err.message : 'Google Sign-In failed. Use Save Without Google in Settings!'
      );
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firebase connection failed: the client is offline.');
      return false;
    }
    return true;
  }
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export interface RedirectCheckResult {
  user: User | null;
  blockedOrLost: boolean;
  reason?: string;
}

export function checkRedirectSignIn(): Promise<RedirectCheckResult> {
  if (redirectCheckPromise) {
    return redirectCheckPromise;
  }
  const hadPendingRedirect = consumePendingRedirectFlag();
  redirectCheckPromise = (async (): Promise<RedirectCheckResult> => {
    try {
      const result = await withTimeout(
        getRedirectResult(auth, browserPopupRedirectResolver),
        REDIRECT_CHECK_TIMEOUT_MS,
        'auth/network-request-failed',
        `Google Redirect check timed out on ${getHostLabel()}. Try "Sign In with Google" or "Save Without Google".`
      );
      const activeUser = result?.user ?? auth.currentUser;
      if (activeUser) {
        return { user: activeUser, blockedOrLost: false };
      }
      if (hadPendingRedirect) {
        return {
          user: null,
          blockedOrLost: true,
          reason: `Google Redirect returned without signing in (third-party cookie blocking on ${getHostLabel()}). Enable Same-Origin Redirect in Settings -> Cloud Save, use "Sign In with Google", or use Portable Sync Code!`,
        };
      }
      return { user: null, blockedOrLost: false };
    } catch (err) {
      if (auth.currentUser) {
        return { user: auth.currentUser, blockedOrLost: false };
      }
      throw mapAuthError(err);
    }
  })();
  return redirectCheckPromise;
}

export function signInWithGoogle(): Promise<User> {
  if (signInInFlight) {
    return signInInFlight;
  }
  // CRITICAL: Invoke signInWithPopup SYNCHRONOUSLY before any `await` so the browser preserves user activation!
  const popupPromise = signInWithPopup(auth, googleProvider, browserPopupRedirectResolver)
    .then((res) => res.user)
    .catch((err) => {
      throw mapAuthError(err);
    })
    .finally(() => {
      signInInFlight = null;
    });

  signInInFlight = popupPromise;
  return popupPromise;
}

export function signInWithGoogleRedirect(): Promise<User | null> {
  // Google blocks accounts.google.com inside iframes via X-Frame-Options: DENY.
  // When embedded in a preview iframe, execute synchronous popup auth (opens a top-level window) so the click works immediately.
  if (isEmbeddedIframe()) {
    return signInWithGoogle();
  }
  setPendingRedirectFlag();
  // CRITICAL: Call signInWithRedirect SYNCHRONOUSLY on click without awaiting anything beforehand!
  return signInWithRedirect(auth, googleProvider, browserPopupRedirectResolver)
    .then(() => null)
    .catch((err) => {
      consumePendingRedirectFlag();
      throw mapAuthError(err);
    });
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export interface LoadedCloudSave {
  progress: Partial<PlayerProgress>;
  settings: Partial<GameSettings>;
  updatedAtMs: number;
}

export async function saveProgressToCloud(
  user: User,
  progress: PlayerProgress,
  settings: GameSettings
): Promise<number> {
  const docPath = `playerSaves/${user.uid}`;
  const docRef = doc(db, 'playerSaves', user.uid);
  const sanitized = sanitizeCloudSavePayload(user.uid, user.displayName, progress, settings);

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(docRef, {
        ...sanitized,
        createdAt: existingData.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return Date.now();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function loadProgressFromCloud(user: User): Promise<LoadedCloudSave | null> {
  const docPath = `playerSaves/${user.uid}`;
  const docRef = doc(db, 'playerSaves', user.uid);

  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    const data = snap.data();

    const rawSettings = (data.settings || {}) as Record<string, unknown>;
    const parsedLang =
      typeof rawSettings.language === 'string' &&
      VALID_LANGUAGE_CODES.includes(rawSettings.language as LanguageCode)
        ? (rawSettings.language as LanguageCode)
        : undefined;
    const parsedTheme: ThemeMode | undefined =
      rawSettings.theme === 'light' || rawSettings.theme === 'dark'
        ? rawSettings.theme
        : undefined;

    const parsedVsync: VSyncMode | undefined =
      rawSettings.vsyncMode === 'on' ||
      rawSettings.vsyncMode === 'off' ||
      rawSettings.vsyncMode === 'adaptive'
        ? rawSettings.vsyncMode
        : undefined;

    const parsedSettings: Partial<GameSettings> = {
      autoSaveCloud: typeof rawSettings.autoSaveCloud === 'boolean' ? rawSettings.autoSaveCloud : undefined,
      backupFrequency:
        typeof rawSettings.backupFrequency === 'string'
          ? (rawSettings.backupFrequency as BackupFrequency)
          : undefined,
      musicStyle:
        typeof rawSettings.musicStyle === 'string'
          ? (rawSettings.musicStyle as MusicStyleId)
          : undefined,
      musicVolume: typeof rawSettings.musicVolume === 'number' ? rawSettings.musicVolume : undefined,
      sfxVolume: typeof rawSettings.sfxVolume === 'number' ? rawSettings.sfxVolume : undefined,
      masterVolume: typeof rawSettings.masterVolume === 'number' ? rawSettings.masterVolume : undefined,
      isMuted: typeof rawSettings.isMuted === 'boolean' ? rawSettings.isMuted : undefined,
      reverbEnabled:
        typeof rawSettings.reverbEnabled === 'boolean' ? rawSettings.reverbEnabled : undefined,
      graphicsQuality:
        typeof rawSettings.graphicsQuality === 'string'
          ? (rawSettings.graphicsQuality as GraphicsQuality)
          : undefined,
      fov: typeof rawSettings.fov === 'number' ? rawSettings.fov : undefined,
      showFps: typeof rawSettings.showFps === 'boolean' ? rawSettings.showFps : undefined,
      particleDensity:
        typeof rawSettings.particleDensity === 'string'
          ? (rawSettings.particleDensity as DensityLevel)
          : undefined,
      starDensity: typeof rawSettings.starDensity === 'number' ? rawSettings.starDensity : undefined,
      shaderQuality:
        typeof rawSettings.shaderQuality === 'string'
          ? (rawSettings.shaderQuality as ShaderQuality)
          : undefined,
      vsyncMode: parsedVsync,
      cameraShake: typeof rawSettings.cameraShake === 'boolean' ? rawSettings.cameraShake : undefined,
      pixelRatioScale:
        typeof rawSettings.pixelRatioScale === 'number' ? rawSettings.pixelRatioScale : undefined,
      language: parsedLang,
      theme: parsedTheme,
    };

    const updatedAt =
      data.updatedAt && typeof data.updatedAt.toMillis === 'function'
        ? data.updatedAt.toMillis()
        : Date.now();

    return {
      progress: {
        shards: typeof data.shards === 'number' ? data.shards : 0,
        unlockedSkins: Array.isArray(data.unlockedSkins) ? (data.unlockedSkins as PlayerProgress['unlockedSkins']) : ['prism'],
        selectedSkin: typeof data.selectedSkin === 'string' ? (data.selectedSkin as PlayerProgress['selectedSkin']) : 'prism',
        unlockedLevel: typeof data.unlockedLevel === 'number' ? data.unlockedLevel : 1,
        bestByLevel: (data.bestByLevel as PlayerProgress['bestByLevel']) || {},
        completedChallenges: Array.isArray(data.completedChallenges)
          ? (data.completedChallenges as string[])
          : [],
        challengeLastCompletedAt:
          data.challengeLastCompletedAt && typeof data.challengeLastCompletedAt === 'object'
            ? (data.challengeLastCompletedAt as Record<string, number>)
            : {},
        bestInfiniteDistance:
          typeof data.bestInfiniteDistance === 'number' ? data.bestInfiniteDistance : 0,
        totalRuns: typeof data.totalRuns === 'number' ? data.totalRuns : 0,
        lastBackupTimestamp: updatedAt,
        runsSinceBackup: 0,
      },
      settings: parsedSettings,
      updatedAtMs: updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function deleteCloudSave(user: User): Promise<void> {
  const docPath = `playerSaves/${user.uid}`;
  try {
    await deleteDoc(doc(db, 'playerSaves', user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
