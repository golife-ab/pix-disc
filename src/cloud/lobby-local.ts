import {
  createHostRoom,
  sitInHostRoom,
  type LobbyBackend,
  type LobbyRoom,
} from "@/game/sim/lobby";

/** In-memory rooms for this tab. Same contract as the RTDB backend. */
export function createLocalLobbyBackend(): LobbyBackend {
  const rooms = new Map<string, LobbyRoom>();
  return {
    kind: "local",
    async create({ hostUid, hostName, courseId, code }) {
      const room = createHostRoom(hostName, hostUid, courseId, code, "local");
      rooms.set(room.code, room);
      return room;
    },
    async join({ code, uid, playerName }) {
      const existing = rooms.get(code);
      if (!existing) return { error: "INGET RUM" };
      const already = existing.seats.some((seat) => seat.uid === uid);
      const next = already ? existing : sitInHostRoom(existing, playerName, uid);
      if (!next.seats.some((seat) => seat.uid === uid)) return { error: "RUMMET ÄR FULLT" };
      const marked: LobbyRoom = {
        ...next,
        host: uid === next.hostUid,
        seats: next.seats.map((seat) => ({ ...seat, you: seat.uid === uid })),
      };
      rooms.set(code, { ...marked, seats: marked.seats.map((seat) => ({ ...seat })) });
      return { room: marked };
    },
    async patch(room) {
      rooms.set(room.code, room);
      return room;
    },
  };
}
