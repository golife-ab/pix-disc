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
  transact?(path: string, change: (raw: unknown) => unknown): Promise<boolean>;
  get(path: string): Promise<unknown>;
  set(path: string, value: unknown): Promise<void>;
  update(path: string, changes: Record<string, unknown>): Promise<void>;
  /** Subscribe to path; callback gets current value (null if missing). */
  on(path: string, cb: (value: unknown) => void, onError?: () => void): () => void;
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
        const order = room.seats.flatMap(s => s.uid && !s.empty && s.uid !== "hotseat-guest" ? [s.uid] : []);
        const path = roomPath(room.code);
        // Retry against the live roster if a player joins or withdraws while starting.
        const start = (raw: unknown) => {
          const latest = roomFromSnapshot(room.code, raw, room.hostUid);
          const record = raw as RtdbRoomRecord;
          if (!latest?.host || latest.status !== "lobby" || latest.courseId !== room.courseId ||
              Object.keys(record.seats).length !== order.length ||
              latest.seats.some(s => !s.empty && (!s.ready || !s.uid || !order.includes(s.uid)))) return;
          return { ...record, throws: null, round: null, meta: {
            ...record.meta, roundId: room.roundId, order, status: "playing",
          } };
        };
        if (client.transact) {
          if (!await client.transact(path, start)) throw new Error("Gruppen ändrades");
        } else {
          const result = start(await client.get(path));
          if (!result) throw new Error("Gruppen ändrades");
          await client.set(path, result);
        }
        return room;
      }
      await client.update(roomPath(room.code), changes);
      return room;
    },
    async leave(room, uid) {
      await client.set(room.host ? roomPath(room.code) : roomSeatPath(room.code, uid), null);
    },
    watch(code, youUid, onRoom, onClosed) {
      return client.on(roomPath(code), (raw) => {
        const room = roomFromSnapshot(code, raw, youUid);
        if (room && room.seats.some(s => s.you)) onRoom(room);
        else {
          if (room && (raw as RtdbRoomRecord).seats[youUid]) void client.set(roomSeatPath(code, youUid), null).catch(() => undefined);
          onClosed?.();
        }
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
  if (!record.meta || !record.seats?.[record.meta.hostUid] || record.meta.visibility !== "friends") return null;
  return recordToLobbyRoom(code, record, youUid, "rtdb");
}

export async function joinRtdbRoom(
  client: RtdbClient,
  input: { code: string; uid: string; playerName: string; now: string },
): Promise<{ room: LobbyRoom } | { error: string }> {
  const raw = await client.get(roomPath(input.code));
  if (!raw || typeof raw !== "object") return { error: "INGET RUM" };
  const record = raw as RtdbRoomRecord;
  if (!record.meta || !record.seats?.[record.meta.hostUid] || record.meta.visibility !== "friends") return { error: "INGET RUM" };
  let room = recordToLobbyRoom(input.code, record, input.uid, "rtdb");
  if (!room.seats.some((seat) => seat.uid === input.uid)) {
    if (room.status === "playing") return { error: "RUNDAN PÅGÅR" };
    room = sitInHostRoom(room, input.playerName, input.uid);
    if (!room.seats.some((seat) => seat.uid === input.uid)) return { error: "RUMMET ÄR FULLT" };
    await client.set(roomSeatPath(input.code, input.uid), {
      name: input.playerName,
      ready: false,
      joinedAt: input.now,
    });
    // Concurrent attempts at the final seat must leave only one occupant.
    const joined = roomFromSnapshot(input.code, await client.get(roomPath(input.code)), input.uid);
    if (!joined?.seats.some(s => s.you)) {
      await client.set(roomSeatPath(input.code, input.uid), null);
      return { error: joined ? "RUMMET ÄR FULLT" : "INGET RUM" };
    }
    room = joined;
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
