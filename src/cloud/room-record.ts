import {
  asCourseChoice,
  type CourseChoice,
  type LobbyRoom,
  type RoomSeat,
  type RoomStatus,
} from "@/game/sim/lobby";

/** JSON stored at `pixdisc/rooms/{code}` in Realtime Database. */
export type RtdbRoomMeta = {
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
      createdAt: input.now,
    },
    seats: {
      [input.hostUid]: { name: input.hostName, ready: true, joinedAt: input.now },
    },
  };
}

export function recordToLobbyRoom(
  code: string,
  record: RtdbRoomRecord,
  youUid: string,
  network: LobbyRoom["network"],
): LobbyRoom {
  const hostSeat = record.seats[record.meta.hostUid];
  const other = Object.entries(record.seats).find(([uid]) => uid !== record.meta.hostUid);
  const seats: RoomSeat[] = [
    {
      uid: record.meta.hostUid,
      name: record.meta.hostName,
      ready: hostSeat?.ready ?? true,
      you: youUid === record.meta.hostUid,
      empty: false,
    },
    friendOrGuest(other, record.meta.guest, youUid),
  ];
  return {
    code,
    host: youUid === record.meta.hostUid,
    hostUid: record.meta.hostUid,
    courseId: asCourseChoice(record.meta.courseId),
    guest: record.meta.guest,
    visibility: "friends",
    status: record.meta.status === "playing" ? "playing" : "lobby",
    network,
    seats,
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

function friendOrGuest(
  other: [string, RtdbSeat] | undefined,
  guest: boolean,
  youUid: string,
): RoomSeat {
  if (other) {
    const [uid, seat] = other;
    return { uid, name: seat.name, ready: seat.ready, you: youUid === uid, empty: false };
  }
  if (guest) {
    return { uid: "hotseat-guest", name: "GÄST", ready: true, you: false, empty: false };
  }
  return { uid: null, name: "LEDIG", ready: false, you: false, empty: true };
}
