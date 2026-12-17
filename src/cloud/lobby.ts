import { isFirebaseConfigured } from "@/cloud/config";
import { rtdbClient } from "@/cloud/firebase-client";
import { createLocalLobbyBackend } from "@/cloud/lobby-local";
import { createRtdbLobbyBackend } from "@/cloud/lobby-rtdb";
import type { LobbyBackend } from "@/game/sim/lobby";

/**
 * Friends-only lobby backend.
 * Uses in-memory rooms until Auth+RTDB is configured (NEXT_PUBLIC_FIREBASE_*).
 * Profile/clothes stay in Firestore `profiles/{uid}`; rooms stay in RTDB.
 */
export function getLobbyBackend(): LobbyBackend {
  const client = rtdbClient();
  if (client) return createRtdbLobbyBackend(client, () => new Date().toISOString());
  return createLocalLobbyBackend();
}

export function lobbyNetworkLabel(
  env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {},
): string {
  return isFirebaseConfigured(env) ? "FIREBASE RUM" : "LOKALT RUM";
}
