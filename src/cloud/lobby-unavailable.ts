import type { LobbyBackend } from "@/game/sim/lobby";

/**
 * Prod misconfig stub — never holds tab-local rooms.
 * create throws; join/patch/watch refuse so friends cannot play fiction online.
 */
export function createUnavailableLobbyBackend(): LobbyBackend {
  return {
    kind: "local",
    async create() {
      throw new Error("ONLINE SAKNAS");
    },
    async join() {
      return { error: "ONLINE SAKNAS" };
    },
    async patch(room) {
      return room;
    },
    watch(_code, _youUid, _onRoom) {
      return () => {};
    },
  };
}
