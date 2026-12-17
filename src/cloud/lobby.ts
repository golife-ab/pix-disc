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
import {
  LOBBY_LABEL_LOCAL,
  LOBBY_LABEL_NO_CLOUD,
  LOBBY_LABEL_ONLINE,
} from "@/game/sim/lobby-status";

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
 * Network chip in the lobby footer — clear Swedish copy for players.
 * Prod without Firebase shows ONLINE SAKNAS — never BARA DENNA FLIK
 * (friends would think they share a room).
 */
export function lobbyNetworkLabel(
  env: Record<string, string | undefined> = publicFirebaseEnv(),
  deployEnv: Record<string, string | undefined> = {
    ...publicDeployEnv(),
    VERCEL_ENV: process.env.VERCEL_ENV,
  },
): string {
  if (isFirebaseConfigured(env)) return LOBBY_LABEL_ONLINE;
  if (isVercelProduction(deployEnv)) return LOBBY_LABEL_NO_CLOUD;
  return LOBBY_LABEL_LOCAL;
}
