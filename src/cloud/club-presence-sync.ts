import type { RtdbClient } from "@/cloud/lobby-rtdb";
import { roomClubPresencePath, roomClubPresenceRootPath } from "@/cloud/rtdb-paths";
import {
  clubPresenceFingerprint,
  clubPresenceRecord,
  parseClubPresenceMap,
  type ClubPresence,
  type ClubPresenceDraft,
} from "@/cloud/club-presence";
import { wrapLook } from "@/profile/clothes";

export type ClubPresenceSync = {
  publishPresence(draft: ClubPresenceDraft): Promise<ClubPresence>;
  watchPresence(onPresence: (seats: ClubPresence[]) => void): () => void;
  clearPresence(uid: string): Promise<void>;
};

export function createClubPresenceSync(
  client: RtdbClient,
  code: string,
  options: { now: () => string },
): ClubPresenceSync {
  let lastFingerprint: string | null = null;
  const disconnectArmed = new Set<string>();
  return {
    async publishPresence(draft) {
      const fingerprint = clubPresenceFingerprint(draft);
      const at = options.now();
      const record = clubPresenceRecord(draft, at);
      const path = roomClubPresencePath(code, draft.uid);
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
        name: record.name,
        x: record.x,
        y: record.y,
        pose: record.pose,
        facingLeft: record.facingLeft,
        frame: record.frame,
        clothes: wrapLook(draft.clothes),
        bagSlots: record.bagSlots,
        ready: record.ready,
        at: record.at,
      };
    },
    watchPresence(onPresence) {
      return client.on(roomClubPresenceRootPath(code), (raw) => {
        onPresence(parseClubPresenceMap(raw));
      });
    },
    async clearPresence(uid) {
      lastFingerprint = null;
      disconnectArmed.delete(uid);
      await client.set(roomClubPresencePath(code, uid), null);
    },
  };
}
