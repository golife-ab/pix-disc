/**
 * Local Firebase Emulator Suite wiring for development.
 *
 * Set NEXT_PUBLIC_FIREBASE_USE_EMULATORS=1 in .env.local to send Auth,
 * Firestore and Realtime Database traffic to the emulators started with
 * `npx firebase-tools emulators:start` (ports in firebase.json).
 *
 * The project id gets a `demo-` prefix so the emulators run in demo mode and
 * never reach the live Firebase project. Emulators are never used on Vercel
 * Production, even if the flag is set there by mistake.
 */

export const EMULATOR_HOST = "127.0.0.1";

/** Defaults from the Firebase Emulator Suite, mirrored in firebase.json. */
export const EMULATOR_PORTS = {
  auth: 9099,
  firestore: 8080,
  database: 9000,
} as const;

const DEMO_PREFIX = "demo-";

export function emulatorsEnabled(
  env: Record<string, string | undefined> = {
    NEXT_PUBLIC_FIREBASE_USE_EMULATORS: process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS,
    NEXT_PUBLIC_VERCEL_ENV: process.env.NEXT_PUBLIC_VERCEL_ENV,
  },
): boolean {
  if (env.NEXT_PUBLIC_VERCEL_ENV?.trim() === "production") return false;
  const value = env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS?.trim().toLowerCase();
  return value === "1" || value === "true";
}

/** Project id used by the emulators: `pixdisc-golife` becomes `demo-pixdisc-golife`. */
export function emulatorProjectId(projectId: string): string {
  return projectId.startsWith(DEMO_PREFIX) ? projectId : `${DEMO_PREFIX}${projectId}`;
}
