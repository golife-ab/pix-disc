import { isFirebaseConfigured, publicFirebaseEnv } from "@/cloud/config";
import { rtdbClient } from "@/cloud/firebase-client";
import { createLocalLobbyBackend } from "@/cloud/lobby-local";
import { createRtdbLobbyBackend } from "@/cloud/lobby-rtdb";
import type { LobbyBackend } from "@/game/sim/lobby";

/** One local Map so hydrate/account refresh does not drop rooms mid-lobby. */
let localBackend: LobbyBackend | null = null;

/**
 * Friends-only lobby backend.
 * Uses in-memory rooms until Auth+RTDB is configured (NEXT_PUBLIC_FIREBASE_*).
 * Profile/clothes stay in Firestore `profiles/{uid}`; rooms stay in RTDB.
 */
export function getLobbyBackend(): LobbyBackend {
  const client = rtdbClient();
  if (client) return createRtdbLobbyBackend(client, () => new Date().toISOString());
  localBackend ??= createLocalLobbyBackend();
  return localBackend;
}

/** Test helper — drop the singleton between cases. */
export function resetLocalLobbyBackend(): void {
  localBackend = null;
}

export function lobbyNetworkLabel(
  env: Record<string, string | undefined> = publicFirebaseEnv(),
): string {
  return isFirebaseConfigured(env) ? "FIREBASE RUM" : "LOKALT RUM";
}
