export interface RawFirebaseConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
  oAuthClientId?: string;
  recaptchaSiteKey?: string;
}

export interface FirebaseEnvOverrides {
  VITE_FIREBASE_API_KEY?: string;
  VITE_FIREBASE_AUTH_DOMAIN?: string;
  VITE_FIREBASE_PROJECT_ID?: string;
  VITE_FIREBASE_APP_ID?: string;
  VITE_FIREBASE_DATABASE_ID?: string;
  VITE_FIREBASE_SAME_ORIGIN_AUTH?: string;
}

export interface EffectiveFirebaseOptions {
  baseConfig: RawFirebaseConfig;
  env?: FirebaseEnvOverrides;
  host?: string;
  hostname?: string;
  protocol?: string;
  localSameOriginFlag?: boolean;
}

export function isLocalOrFirebaseManagedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (!lower) return true;
  return (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower.endsWith('.firebaseapp.com') ||
    lower.endsWith('.web.app') ||
    lower.endsWith('.run.app')
  );
}

/**
 * Resolves the active Firebase config, supporting Vercel environment variable overrides
 * and optional same-origin auth proxy mode (via vercel.json /__/auth/* rewrite).
 */
export function resolveEffectiveFirebaseConfig(opts: EffectiveFirebaseOptions): {
  config: RawFirebaseConfig;
  sameOriginAuthActive: boolean;
} {
  const {
    baseConfig,
    env = {},
    host = '',
    hostname = '',
    protocol = 'https:',
    localSameOriginFlag = false,
  } = opts;

  const projectId = env.VITE_FIREBASE_PROJECT_ID?.trim() || baseConfig.projectId;
  const apiKey = env.VITE_FIREBASE_API_KEY?.trim() || baseConfig.apiKey;
  const appId = env.VITE_FIREBASE_APP_ID?.trim() || baseConfig.appId;
  const firestoreDatabaseId =
    env.VITE_FIREBASE_DATABASE_ID?.trim() || baseConfig.firestoreDatabaseId;
  const explicitAuthDomain = env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '';

  const envRequestsSameOrigin = env.VITE_FIREBASE_SAME_ORIGIN_AUTH?.trim() === 'true';
  const canUseSameOrigin =
    Boolean(host) &&
    protocol === 'https:' &&
    !isLocalOrFirebaseManagedHost(hostname) &&
    (envRequestsSameOrigin || localSameOriginFlag);

  const authDomain = explicitAuthDomain
    ? explicitAuthDomain
    : canUseSameOrigin
      ? host
      : baseConfig.authDomain;

  return {
    config: {
      ...baseConfig,
      projectId,
      apiKey,
      appId,
      firestoreDatabaseId,
      authDomain,
    },
    sameOriginAuthActive: canUseSameOrigin && !explicitAuthDomain,
  };
}

export interface FirebaseDeployDiagnostics {
  hostname: string;
  isExternalDeploy: boolean;
  projectId: string;
  authDomain: string;
  sameOriginAuthActive: boolean;
  firebaseAuthorizedDomainsUrl: string;
  expectedSameOriginRedirectUri: string;
}

export function buildFirebaseDeployDiagnostics(
  origin: string,
  hostname: string,
  projectId: string,
  authDomain: string,
  sameOriginAuthActive: boolean
): FirebaseDeployDiagnostics {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return {
    hostname: hostname || 'localhost',
    isExternalDeploy: !isLocalOrFirebaseManagedHost(hostname),
    projectId,
    authDomain,
    sameOriginAuthActive,
    firebaseAuthorizedDomainsUrl: `https://console.firebase.google.com/project/${projectId}/authentication/settings`,
    expectedSameOriginRedirectUri: cleanOrigin ? `${cleanOrigin}/__/auth/handler` : '/__/auth/handler',
  };
}
