import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

export type AdminHandles = {
  app: App;
  auth: Auth;
  firestore: Firestore;
};

export type AdminCredentials = {
  projectId: string;
  clientEmail: string;
  privateKey: string;
};

type EnvMap = Record<string, string | undefined>;

/** Read Admin service-account env. Missing → routes soft-fail (client stub remains). */
export function readAdminCredentials(env: EnvMap = process.env): AdminCredentials | null {
  const projectId = env.FIREBASE_ADMIN_PROJECT_ID?.trim() || env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const clientEmail = env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim();
  const privateKeyRaw = env.FIREBASE_ADMIN_PRIVATE_KEY?.trim();
  if (!projectId || !clientEmail || !privateKeyRaw) return null;
  const privateKey = privateKeyRaw.replace(/\\n/g, "\n");
  if (!privateKey.includes("BEGIN")) return null;
  return { projectId, clientEmail, privateKey };
}

export function isAdminConfigured(env: EnvMap = process.env): boolean {
  return readAdminCredentials(env) !== null;
}

let cached: AdminHandles | null = null;

/** Lazy Firebase Admin. Returns null when credentials are absent (local/dev without secrets). */
export function getAdminHandles(env: EnvMap = process.env): AdminHandles | null {
  if (cached) return cached;
  const credentials = readAdminCredentials(env);
  if (!credentials) return null;

  const existing = getApps()[0];
  const app =
    existing ??
    initializeApp({
      credential: cert({
        projectId: credentials.projectId,
        clientEmail: credentials.clientEmail,
        privateKey: credentials.privateKey,
      }),
      projectId: credentials.projectId,
    });

  cached = {
    app,
    auth: getAuth(app),
    firestore: getFirestore(app),
  };
  return cached;
}

/** Test helper — clear singleton between suites. */
export function resetAdminHandlesForTests(): void {
  cached = null;
}
