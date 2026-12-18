import type { RtdbClient } from "@/cloud/lobby-rtdb";
import { roomPresencePath, roomPresenceRootPath } from "@/cloud/rtdb-paths";
import {
  parseRoomPresenceMap,
  presenceFingerprint,
  roomPresenceRecord,
  type RoomPresence,
  type RoomPresenceDraft,
} from "@/cloud/room-presence";
import { wrapLook } from "@/profile/clothes";

export type PresenceSync = {
  publishPresence(draft: RoomPresenceDraft): Promise<RoomPresence>;
  watchPresence(onPresence: (seats: RoomPresence[]) => void): () => void;
  /** Remove self so remotes do not keep a ghost after leave / shop. */
  clearPresence(uid: string): Promise<void>;
};

export function createPresenceSync(
  client: RtdbClient,
  code: string,
  options: { now: () => string },
): PresenceSync {
  let lastFingerprint: string | null = null;
  const disconnectArmed = new Set<string>();
  return {
    async publishPresence(draft) {
      const fingerprint = presenceFingerprint(draft);
      const at = options.now();
      const record = roomPresenceRecord(draft, at);
      const path = roomPresencePath(code, draft.uid);
      if (fingerprint !== lastFingerprint) {
        lastFingerprint = fingerprint;
        try {
          await client.set(path, record);
        } catch (error) {
          if (lastFingerprint === fingerprint) lastFingerprint = null;
          throw error;
        }
      }
      if (!disconnectArmed.has(draft.uid) && client.onDisconnectClear) {
        disconnectArmed.add(draft.uid);
        await client.onDisconnectClear(path);
      }
      return {
        uid: draft.uid,
        bagState: record.bagState,
        bagSlots: record.bagSlots,
        discId: record.discId,
        x: record.x,
        y: record.y,
        pose: record.pose,
        facingLeft: record.facingLeft,
        frame: record.frame,
        clothes: wrapLook(draft.clothes),
        holding: record.holding,
        lieX: record.lieX,
        lieY: record.lieY,
        discInBasket: record.discInBasket,
        at: record.at,
      };
    },
    watchPresence(onPresence) {
      return client.on(roomPresenceRootPath(code), (raw) => {
        onPresence(parseRoomPresenceMap(raw));
      });
    },
    async clearPresence(uid) {
      lastFingerprint = null;
      disconnectArmed.delete(uid);
      await client.set(roomPresencePath(code, uid), null);
    },
  };
}
