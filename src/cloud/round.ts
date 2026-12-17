import { rtdbClient } from "@/cloud/firebase-client";
import type { RtdbClient } from "@/cloud/lobby-rtdb";
import { createRoundSync, type RoundSync } from "@/cloud/round-sync";

/** Online round sync when RTDB is configured. Null for local / offline. */
export function getRoundSync(roomCode: string): RoundSync | null {
  const client = rtdbClient();
  if (!client) return null;
  return createRoundSync(client, roomCode, {
    now: () => new Date().toISOString(),
  });
}

/** Test helper — wire a memory client without Firebase. */
export function roundSyncForClient(client: RtdbClient, roomCode: string, now = () => "t"): RoundSync {
  return createRoundSync(client, roomCode, { now });
}
