import type { RtdbClient } from "@/cloud/lobby-rtdb";
import { roomMetaPath, roomThrowsPath } from "@/cloud/rtdb-paths";
import {
  makeThrowId,
  parseRoomThrows,
  roomThrowRecord,
  type RoomThrow,
  type RoomThrowDraft,
} from "@/cloud/room-throw";

export type RoundSync = {
  /** Host marks the room as playing so joiners enter the same hole. */
  markPlaying(meta: Record<string, unknown>): Promise<void>;
  publishThrow(draft: RoomThrowDraft): Promise<RoomThrow>;
  watchThrows(onThrows: (throws: RoomThrow[]) => void): () => void;
};

export function createRoundSync(
  client: RtdbClient,
  code: string,
  options: {
    now: () => string;
    nowMs?: () => number;
    random?: () => number;
  },
): RoundSync {
  const nowMs = options.nowMs ?? (() => Date.now());
  const random = options.random ?? Math.random;
  return {
    async markPlaying(meta) {
      await client.set(roomMetaPath(code), { ...meta, status: "playing" });
    },
    async publishThrow(draft) {
      const id = makeThrowId(nowMs(), random);
      const at = options.now();
      const record = roomThrowRecord(draft, at);
      await client.set(`${roomThrowsPath(code)}/${id}`, record);
      return { id, ...record };
    },
    watchThrows(onThrows) {
      return client.on(roomThrowsPath(code), (raw) => {
        onThrows(parseRoomThrows(raw));
      });
    },
  };
}

/** Diff helper for PracticeScene: only new ids since last apply. */
export function newThrowsSince(seen: ReadonlySet<string>, throws: readonly RoomThrow[]): RoomThrow[] {
  return throws.filter((entry) => !seen.has(entry.id));
}
