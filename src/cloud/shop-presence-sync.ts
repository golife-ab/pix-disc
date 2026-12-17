import type { RtdbClient } from "@/cloud/lobby-rtdb";
import { roomShopPresencePath, roomShopPresenceRootPath } from "@/cloud/rtdb-paths";
import {
  parseShopPresenceMap,
  shopPresenceFingerprint,
  shopPresenceRecord,
  type ShopPresence,
  type ShopPresenceDraft,
} from "@/cloud/shop-presence";
import { wrapLook } from "@/profile/clothes";

export type ShopPresenceSync = {
  publishPresence(draft: ShopPresenceDraft): Promise<ShopPresence>;
  watchPresence(onPresence: (seats: ShopPresence[]) => void): () => void;
  clearPresence(uid: string): Promise<void>;
};

export function createShopPresenceSync(
  client: RtdbClient,
  code: string,
  options: { now: () => string },
): ShopPresenceSync {
  let lastFingerprint: string | null = null;
  const disconnectArmed = new Set<string>();
  return {
    async publishPresence(draft) {
      const fingerprint = shopPresenceFingerprint(draft);
      const at = options.now();
      const record = shopPresenceRecord(draft, at);
      const path = roomShopPresencePath(code, draft.uid);
      if (fingerprint !== lastFingerprint) {
        lastFingerprint = fingerprint;
        await client.set(path, record);
      }
      if (!disconnectArmed.has(draft.uid) && client.onDisconnectClear) {
        disconnectArmed.add(draft.uid);
        await client.onDisconnectClear(path);
      }
      return {
        uid: draft.uid,
        x: record.x,
        y: record.y,
        pose: record.pose,
        facingLeft: record.facingLeft,
        frame: record.frame,
        clothes: wrapLook(draft.clothes),
        at: record.at,
      };
    },
    watchPresence(onPresence) {
      return client.on(roomShopPresenceRootPath(code), (raw) => {
        onPresence(parseShopPresenceMap(raw));
      });
    },
    async clearPresence(uid) {
      lastFingerprint = null;
      disconnectArmed.delete(uid);
      await client.set(roomShopPresencePath(code, uid), null);
    },
  };
}
