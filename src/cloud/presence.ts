import { rtdbClient } from "@/cloud/firebase-client";
import type { RtdbClient } from "@/cloud/lobby-rtdb";
import { createPresenceSync, type PresenceSync } from "@/cloud/presence-sync";

/** Online presence when RTDB is configured. Null for local / offline. */
export function getPresenceSync(roomCode: string): PresenceSync | null {
  const client = rtdbClient();
  if (!client) return null;
  return createPresenceSync(client, roomCode, {
    now: () => new Date().toISOString(),
  });
}

/** Test helper — wire a memory client without Firebase. */
export function presenceSyncForClient(
  client: RtdbClient,
  roomCode: string,
  now = () => "t",
): PresenceSync {
  return createPresenceSync(client, roomCode, { now });
}
