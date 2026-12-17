/**
 * Client Firebase web config. Spark (free) is enough for friends-only rooms.
 * Dedicated PixDisc project only — do not reuse other apps.
 *
 * NEXT_PUBLIC_FIREBASE_API_KEY
 * NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
 * NEXT_PUBLIC_FIREBASE_DATABASE_URL
 * NEXT_PUBLIC_FIREBASE_PROJECT_ID
 * NEXT_PUBLIC_FIREBASE_APP_ID
 *
 * Profile persist needs Auth + Firestore (apiKey, authDomain, projectId, appId).
 * Lobby rooms also need DATABASE_URL (Realtime Database).
 */
export type FirebaseWebConfig = {
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
  appId: string;
};

/** Auth + Firestore. Realtime Database URL is optional until lobby is wired. */
export type FirebaseProfileConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  databaseURL?: string;
};

export const FIREBASE_PUBLIC_ENV_KEYS = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
  "NEXT_PUBLIC_FIREBASE_DATABASE_URL",
] as const;

export type FirebasePublicEnvKey = (typeof FIREBASE_PUBLIC_ENV_KEYS)[number];

/**
 * Next only inlines `process.env.NEXT_PUBLIC_*` when the identifier is static.
 * Passing `process.env` into a dynamic `env[key]` lookup leaves the browser empty.
 */
export function publicFirebaseEnv(): Record<FirebasePublicEnvKey, string | undefined> {
  return {
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    NEXT_PUBLIC_FIREBASE_DATABASE_URL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  };
}

function envString(
  env: Record<string, string | undefined>,
  key: string,
): string | undefined {
  const value = env[key]?.trim();
  return value ? value : undefined;
}

export function readFirebaseProfileConfig(
  env: Record<string, string | undefined> = publicFirebaseEnv(),
): FirebaseProfileConfig | null {
  const apiKey = envString(env, "NEXT_PUBLIC_FIREBASE_API_KEY");
  const authDomain = envString(env, "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN");
  const projectId = envString(env, "NEXT_PUBLIC_FIREBASE_PROJECT_ID");
  const appId = envString(env, "NEXT_PUBLIC_FIREBASE_APP_ID");
  const databaseURL = envString(env, "NEXT_PUBLIC_FIREBASE_DATABASE_URL");
  if (!apiKey || !authDomain || !projectId || !appId) return null;
  return databaseURL
    ? { apiKey, authDomain, projectId, appId, databaseURL }
    : { apiKey, authDomain, projectId, appId };
}

export function readFirebaseWebConfig(
  env: Record<string, string | undefined> = publicFirebaseEnv(),
): FirebaseWebConfig | null {
  const profile = readFirebaseProfileConfig(env);
  if (!profile?.databaseURL) return null;
  return {
    apiKey: profile.apiKey,
    authDomain: profile.authDomain,
    databaseURL: profile.databaseURL,
    projectId: profile.projectId,
    appId: profile.appId,
  };
}

export function isFirebaseConfigured(
  env: Record<string, string | undefined> = publicFirebaseEnv(),
): boolean {
  return readFirebaseWebConfig(env) !== null;
}

export function isFirebaseProfileConfigured(
  env: Record<string, string | undefined> = publicFirebaseEnv(),
): boolean {
  return readFirebaseProfileConfig(env) !== null;
}

/**
 * Vercel sets both; only NEXT_PUBLIC_* is safe to read in the browser bundle.
 * Static identifiers so Next inlines the value at build time.
 */
export function publicDeployEnv(): Record<"NEXT_PUBLIC_VERCEL_ENV", string | undefined> {
  return {
    NEXT_PUBLIC_VERCEL_ENV: process.env.NEXT_PUBLIC_VERCEL_ENV,
  };
}

/** True on Vercel Production builds/runtime (friends must get RTDB, never LOKALT RUM). */
export function isVercelProduction(
  env: Record<string, string | undefined> = {
    ...publicDeployEnv(),
    VERCEL_ENV: process.env.VERCEL_ENV,
  },
): boolean {
  return (
    envString(env, "NEXT_PUBLIC_VERCEL_ENV") === "production" ||
    envString(env, "VERCEL_ENV") === "production"
  );
}

/**
 * Fail Vercel production builds that would ship without Firebase public keys.
 * Call from next.config so a missing env cannot deploy LOKALT RUM to friends.
 */
export function assertProductionFirebaseConfigured(
  env: Record<string, string | undefined> = process.env as Record<string, string | undefined>,
): void {
  if (!isVercelProduction(env)) return;
  if (isFirebaseConfigured(env)) return;
  throw new Error(
    "Production build requires NEXT_PUBLIC_FIREBASE_* (pixdisc-golife). Prod must never ship LOKALT RUM.",
  );
}
