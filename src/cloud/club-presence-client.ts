import { rtdbClient } from "@/cloud/firebase-client";
import type { RtdbClient } from "@/cloud/lobby-rtdb";
import { createClubPresenceSync, type ClubPresenceSync } from "@/cloud/club-presence-sync";

/** Online klubbhus presence when RTDB + room code. Null for solo / offline. */
export function getClubPresenceSync(roomCode: string | null): ClubPresenceSync | null {
  if (!roomCode) return null;
  const client = rtdbClient();
  if (!client) return null;
  return createClubPresenceSync(client, roomCode, {
    now: () => new Date().toISOString(),
  });
}

export function clubPresenceSyncForClient(
  client: RtdbClient,
  roomCode: string,
  now = () => "t",
): ClubPresenceSync {
  return createClubPresenceSync(client, roomCode, { now });
}
