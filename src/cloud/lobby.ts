import {
  isFirebaseConfigured,
  isVercelProduction,
  publicDeployEnv,
  publicFirebaseEnv,
} from "@/cloud/config";
import { rtdbClient } from "@/cloud/firebase-client";
import { createLocalLobbyBackend } from "@/cloud/lobby-local";
import { createRtdbLobbyBackend } from "@/cloud/lobby-rtdb";
import { createUnavailableLobbyBackend } from "@/cloud/lobby-unavailable";
import type { LobbyBackend } from "@/game/sim/lobby";

/** One local Map so hydrate/account refresh does not drop rooms mid-lobby. */
let localBackend: LobbyBackend | null = null;

/**
 * Friends-only lobby backend.
 * RTDB when Auth+RTDB is configured (NEXT_PUBLIC_FIREBASE_*).
 * Local Map only for offline/dev tabs — never on Vercel Production.
 * Profile/clothes stay in Firestore `profiles/{uid}`; rooms stay in RTDB.
 */
export function getLobbyBackend(): LobbyBackend {
  const client = rtdbClient();
  if (client) return createRtdbLobbyBackend(client, () => new Date().toISOString());
  if (isVercelProduction()) return createUnavailableLobbyBackend();
  localBackend ??= createLocalLobbyBackend();
  return localBackend;
}

/** Test helper — drop the singleton between cases. */
export function resetLocalLobbyBackend(): void {
  localBackend = null;
}

/**
 * Network chip in the lobby footer.
 * Prod without Firebase shows INGET MOLN — never LOKALT RUM (friends would think they share a room).
 */
export function lobbyNetworkLabel(
  env: Record<string, string | undefined> = publicFirebaseEnv(),
  deployEnv: Record<string, string | undefined> = {
    ...publicDeployEnv(),
    VERCEL_ENV: process.env.VERCEL_ENV,
  },
): string {
  if (isFirebaseConfigured(env)) return "FIREBASE RUM";
  if (isVercelProduction(deployEnv)) return "INGET MOLN";
  return "LOKALT RUM";
}
