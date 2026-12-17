import { rtdbClient } from "@/cloud/firebase-client";
import type { RtdbClient } from "@/cloud/lobby-rtdb";
import { createShopPresenceSync, type ShopPresenceSync } from "@/cloud/shop-presence-sync";

/** Online shop presence when RTDB + room code. Null for solo / offline. */
export function getShopPresenceSync(roomCode: string | null): ShopPresenceSync | null {
  if (!roomCode) return null;
  const client = rtdbClient();
  if (!client) return null;
  return createShopPresenceSync(client, roomCode, {
    now: () => new Date().toISOString(),
  });
}

export function shopPresenceSyncForClient(
  client: RtdbClient,
  roomCode: string,
  now = () => "t",
): ShopPresenceSync {
  return createShopPresenceSync(client, roomCode, { now });
}
