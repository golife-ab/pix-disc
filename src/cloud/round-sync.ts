import type { RtdbClient } from "@/cloud/lobby-rtdb";
import { roomMetaPath, roomRoundPath, roomThrowsPath } from "@/cloud/rtdb-paths";
import {
  makeThrowId,
  parseRoomThrows,
  roomThrowRecord,
  type RoomThrow,
  type RoomThrowDraft,
} from "@/cloud/room-throw";

/** Shared hole pointer under `pixdisc/rooms/{code}/round`. */
export type RoomRound = {
  holeIndex: number;
  updatedAt: string;
  updatedBy: string;
};

export type RoundSync = {
  /** Host marks the room as playing so joiners enter the same hole. */
  markPlaying(meta: Record<string, unknown>): Promise<void>;
  /** Bump shared hole index when this client advances (gate already checked locally). */
  publishHoleIndex(holeIndex: number, updatedBy: string): Promise<RoomRound>;
  watchRound(onRound: (round: RoomRound | null) => void): () => void;
  publishThrow(draft: RoomThrowDraft, at?: string): Promise<RoomThrow>;
  watchThrows(onThrows: (throws: RoomThrow[]) => void): () => void;
};

export function parseRoomRound(raw: unknown): RoomRound | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  if (typeof value.holeIndex !== "number" || !Number.isFinite(value.holeIndex)) return null;
  if (typeof value.updatedBy !== "string" || !value.updatedBy) return null;
  const updatedAt = typeof value.updatedAt === "string" ? value.updatedAt : "";
  return {
    holeIndex: Math.max(0, Math.trunc(value.holeIndex)),
    updatedAt,
    updatedBy: value.updatedBy,
  };
}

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
    async publishHoleIndex(holeIndex, updatedBy) {
      const record: RoomRound = {
        holeIndex: Math.max(0, Math.trunc(holeIndex)),
        updatedAt: options.now(),
        updatedBy,
      };
      await client.set(roomRoundPath(code), record);
      return record;
    },
    watchRound(onRound) {
      return client.on(roomRoundPath(code), (raw) => {
        onRound(parseRoomRound(raw));
      });
    },
    async publishThrow(draft, at) {
      const id = makeThrowId(nowMs(), random);
      const stamp = at ?? options.now();
      const record = roomThrowRecord(draft, stamp);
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
