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

function envString(
  env: Record<string, string | undefined>,
  key: string,
): string | undefined {
  const value = env[key]?.trim();
  return value ? value : undefined;
}

export function readFirebaseProfileConfig(
  env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {},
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
  env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {},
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
  env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {},
): boolean {
  return readFirebaseWebConfig(env) !== null;
}

export function isFirebaseProfileConfigured(
  env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {},
): boolean {
  return readFirebaseProfileConfig(env) !== null;
}
