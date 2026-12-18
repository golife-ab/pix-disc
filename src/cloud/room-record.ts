import {
  asCourseChoice,
  MAX_ROOM_SEATS,
  padRoomSeats,
  type CourseChoice,
  type LobbyRoom,
  type RoomSeat,
  type RoomStatus,
} from "@/game/sim/lobby";

/** JSON stored at `pixdisc/rooms/{code}` in Realtime Database. */
export type RtdbRoomMeta = {
  listed?: boolean;
  roundId?: string;
  order?: string[];
  hostUid: string;
  hostName: string;
  courseId: CourseChoice;
  guest: boolean;
  visibility: "friends";
  status: RoomStatus;
  createdAt: string;
};

export type RtdbSeat = {
  name: string;
  ready: boolean;
  joinedAt: string;
};

export type RtdbRoomRecord = {
  clubPresence?: Record<string, { ready: boolean; courseId?: string }>;
  meta: RtdbRoomMeta;
  seats: Record<string, RtdbSeat>;
};

export function hostRecord(input: {
  hostUid: string;
  hostName: string;
  courseId: CourseChoice;
  code: string;
  now: string;
}): RtdbRoomRecord {
  return {
    meta: {
      hostUid: input.hostUid,
      hostName: input.hostName,
      courseId: input.courseId,
      guest: false,
      visibility: "friends",
      status: "lobby",
      listed: true,
      createdAt: input.now,
    },
    seats: {
      [input.hostUid]: { name: input.hostName, ready: false, joinedAt: input.now },
    },
  };
}

export function recordToLobbyRoom(
  code: string,
  record: RtdbRoomRecord,
  youUid: string,
  network: LobbyRoom["network"],
): LobbyRoom {
  const ready = (uid: string) => {
    const presence = record.clubPresence?.[uid];
    return presence?.ready === true && presence.courseId === record.meta.courseId;
  };
  const others = Object.entries(record.seats)
    .filter(([uid]) => uid !== record.meta.hostUid)
    .sort((a, b) => {
      const byJoined = a[1].joinedAt.localeCompare(b[1].joinedAt);
      return byJoined !== 0 ? byJoined : a[0].localeCompare(b[0]);
    });
  const seats: RoomSeat[] = [
    {
      uid: record.meta.hostUid,
      name: record.meta.hostName,
      ready: ready(record.meta.hostUid),
      you: youUid === record.meta.hostUid,
      empty: false,
    },
  ];
  for (const [uid, seat] of others) {
    if (seats.length >= MAX_ROOM_SEATS) break;
    seats.push({
      uid,
      name: seat.name,
      ready: ready(uid),
      you: youUid === uid,
      empty: false,
    });
  }
  if (Array.isArray(record.meta.order) && record.meta.status === "playing") {
    const order = record.meta.order;
    const rank = (s: RoomSeat) => {
      const index = order.indexOf(s.uid!);
      return index < 0 ? order.length : index;
    };
    seats.sort((a, b) => rank(a) - rank(b));
  }
  // Local hot-seat GÄST only when no online friends occupy the guest slot.
  if (record.meta.guest && others.length === 0 && seats.length < MAX_ROOM_SEATS) {
    seats.push({ uid: "hotseat-guest", name: "GÄST", ready: true, you: false, empty: false });
  }
  return {
    code,
    listed: record.meta.listed === true,
    roundId: record.meta.roundId,
    host: youUid === record.meta.hostUid,
    hostUid: record.meta.hostUid,
    courseId: asCourseChoice(record.meta.courseId),
    guest: record.meta.guest,
    visibility: "friends",
    status: record.meta.status === "playing" ? "playing" : "lobby",
    network,
    seats: padRoomSeats(seats),
  };
}

export function lobbyRoomToRecord(room: LobbyRoom, now: string): RtdbRoomRecord {
  const hostSeat = room.seats.find((seat) => seat.uid === room.hostUid) ?? room.seats[0]!;
  const seats: Record<string, RtdbSeat> = {};
  for (const seat of room.seats) {
    if (!seat.uid || seat.empty || seat.uid === "hotseat-guest") continue;
    seats[seat.uid] = { name: seat.name, ready: seat.ready, joinedAt: now };
  }
  return {
    meta: {
      hostUid: room.hostUid,
      hostName: hostSeat.name,
      courseId: room.courseId,
      guest: room.guest,
      visibility: "friends",
      status: room.status,
      createdAt: now,
    },
    seats,
  };
}

