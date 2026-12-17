import {
  createHostRoom,
  sitInHostRoom,
  type LobbyBackend,
  type LobbyRoom,
} from "@/game/sim/lobby";

type RoomListener = (room: LobbyRoom) => void;

/** In-memory rooms for this tab. Same contract as the RTDB backend. */
export function createLocalLobbyBackend(): LobbyBackend {
  const rooms = new Map<string, LobbyRoom>();
  const listeners = new Map<string, Set<RoomListener>>();

  function notify(code: string) {
    const room = rooms.get(code);
    if (!room) return;
    const cbs = listeners.get(code);
    if (!cbs) return;
    for (const cb of [...cbs]) cb(room);
  }

  return {
    kind: "local",
    async create({ hostUid, hostName, courseId, code }) {
      const room = createHostRoom(hostName, hostUid, courseId, code, "local");
      rooms.set(room.code, stripYou(room));
      notify(room.code);
      return room;
    },
    async join({ code, uid, playerName }) {
      const existing = rooms.get(code);
      if (!existing) return { error: "INGET RUM" };
      const already = existing.seats.some((seat) => seat.uid === uid);
      const next = already ? existing : sitInHostRoom(existing, playerName, uid);
      if (!next.seats.some((seat) => seat.uid === uid)) return { error: "RUMMET ÄR FULLT" };
      rooms.set(code, stripYou(next));
      notify(code);
      return { room: markYou(next, uid) };
    },
    async patch(room) {
      rooms.set(room.code, stripYou(room));
      notify(room.code);
      return room;
    },
    watch(code, youUid, onRoom) {
      const listener: RoomListener = (room) => {
        onRoom(markYou(room, youUid));
      };
      let set = listeners.get(code);
      if (!set) {
        set = new Set();
        listeners.set(code, set);
      }
      set.add(listener);
      const current = rooms.get(code);
      if (current) listener(current);
      return () => {
        set!.delete(listener);
        if (set!.size === 0) listeners.delete(code);
      };
    },
  };
}

function stripYou(room: LobbyRoom): LobbyRoom {
  return {
    ...room,
    seats: room.seats.map((seat) => ({ ...seat, you: false })),
  };
}

function markYou(room: LobbyRoom, youUid: string): LobbyRoom {
  return {
    ...room,
    host: youUid === room.hostUid,
    seats: room.seats.map((seat) => ({ ...seat, you: seat.uid === youUid })),
  };
}
