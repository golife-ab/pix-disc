import { isFirebaseConfigured, publicFirebaseEnv } from "@/cloud/config";
import { recordToLobbyRoom, hostRecord, type RtdbRoomRecord } from "@/cloud/room-record";
import { roomPath, roomSeatPath } from "@/cloud/rtdb-paths";
import {
  sitInHostRoom,
  type CourseChoice,
  type LobbyBackend,
  type LobbyRoom,
} from "@/game/sim/lobby";

/**
 * Minimal RTDB surface the lobby needs. The Firebase JS SDK implements this
 * (Auth anonymous + Realtime Database on Spark).
 */
export type RtdbClient = {
  get(path: string): Promise<unknown>;
  set(path: string, value: unknown): Promise<void>;
  update(path: string, changes: Record<string, unknown>): Promise<void>;
  /** Subscribe to path; callback gets current value (null if missing). */
  on(path: string, cb: (value: unknown) => void): () => void;
  /** Clear path when the client disconnects (tab close / network drop). Optional for memory stubs. */
  onDisconnectClear?(path: string): Promise<void>;
};

export function createRtdbLobbyBackend(
  client: RtdbClient,
  now: () => string,
): LobbyBackend {
  return {
    kind: "rtdb",
    async create({ hostUid, hostName, courseId, code }) {
      const record = hostRecord({ hostUid, hostName, courseId, code, now: now() });
      await client.set(roomPath(code), record);
      return recordToLobbyRoom(code, record, hostUid, "rtdb");
    },
    async join(input) {
      return joinRtdbRoom(client, { ...input, now: now() });
    },
    async patch(room, startRound = false) {
      // A guest may change their own name, never the room or other seats.
      const own = room.seats.find(s => s.you && s.uid);
      if (!room.host) {
        if (own?.uid) await client.set(roomSeatPath(room.code, own.uid) + "/name", own.name);
        return room;
      }
      const host = room.seats.find(s => s.uid === room.hostUid);
      const changes: Record<string, unknown> = {
        "meta/courseId": room.courseId,
        "meta/guest": room.guest,
        "meta/status": room.status,
      };
      if (host) {
        changes["meta/hostName"] = host.name;
        changes[`seats/${room.hostUid}/name`] = host.name;
      }
      if (startRound && room.status === "playing") {
        // Publish the start and reset only the previous round in one RTDB write.
        room = { ...room, roundId: now() };
        changes["meta/roundId"] = room.roundId;
        changes["meta/order"] = room.seats.flatMap(s => s.uid && !s.empty && s.uid !== "hotseat-guest" ? [s.uid] : []);
        changes.throws = null;
        changes.round = null;
      }
      await client.update(roomPath(room.code), changes);
      return room;
    },
    watch(code, youUid, onRoom) {
      return client.on(roomPath(code), (raw) => {
        const room = roomFromSnapshot(code, raw, youUid);
        if (room) onRoom(room);
      });
    },
  };
}

export function roomFromSnapshot(
  code: string,
  raw: unknown,
  youUid: string,
): LobbyRoom | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as RtdbRoomRecord;
  if (!record.meta || record.meta.visibility !== "friends") return null;
  return recordToLobbyRoom(code, record, youUid, "rtdb");
}

export async function joinRtdbRoom(
  client: RtdbClient,
  input: { code: string; uid: string; playerName: string; now: string },
): Promise<{ room: LobbyRoom } | { error: string }> {
  const raw = await client.get(roomPath(input.code));
  if (!raw || typeof raw !== "object") return { error: "INGET RUM" };
  const record = raw as RtdbRoomRecord;
  if (!record.meta || record.meta.visibility !== "friends") return { error: "INGET RUM" };
  let room = recordToLobbyRoom(input.code, record, input.uid, "rtdb");
  if (!room.seats.some((seat) => seat.uid === input.uid)) {
    room = sitInHostRoom(room, input.playerName, input.uid);
    if (!room.seats.some((seat) => seat.uid === input.uid)) return { error: "RUMMET ÄR FULLT" };
    await client.set(roomSeatPath(input.code, input.uid), {
      name: input.playerName,
      ready: true,
      joinedAt: input.now,
    });
  }
  room = {
    ...room,
    host: input.uid === room.hostUid,
    seats: room.seats.map((seat) => ({ ...seat, you: seat.uid === input.uid })),
  };
  return { room };
}

export function rtdbLobbyAvailable(
  env: Record<string, string | undefined> = publicFirebaseEnv(),
): boolean {
  return isFirebaseConfigured(env);
}

/** Reserved: course picker still uses CourseChoice when the SDK is wired. */
export type RtdbCreateInput = {
  hostUid: string;
  hostName: string;
  courseId: CourseChoice;
  code: string;
};
