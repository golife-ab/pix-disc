import type { LobbyNetwork, RoomStatus } from "@/game/sim/lobby";

/**
 * Player-facing lobby / cloud / room status copy (Swedish).
 * Avoid opaque tech labels like "FIREBASE RUM".
 */

/** Shared online room (Realtime Database). */
export const LOBBY_LABEL_ONLINE = "ONLINE RUM";

/** Dev/local Map — only this browser tab; friends cannot join. */
export const LOBBY_LABEL_LOCAL = "BARA DENNA FLIK";

/** Production without Firebase — create/join must refuse. */
export const LOBBY_LABEL_NO_CLOUD = "ONLINE SAKNAS";

export function roomStatusLabel(status: RoomStatus): string {
  switch (status) {
    case "lobby":
      return "VÄNTAR I RUMMET";
    case "playing":
      return "SPELAR NU";
    default: {
      const _exhaustive: never = status;
      throw new Error(`Okänd rumstatus: ${_exhaustive}`);
    }
  }
}

export function roomNetworkStatusLabel(network: LobbyNetwork): string {
  switch (network) {
    case "rtdb":
      return "ONLINE";
    case "local":
      return "BARA DENNA FLIK";
    default: {
      const _exhaustive: never = network;
      throw new Error(`Okänt nät: ${_exhaustive}`);
    }
  }
}
