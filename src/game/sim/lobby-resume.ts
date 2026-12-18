import type { LobbyBackend, LobbyRoom, LobbyState } from "@/game/sim/lobby";
import { enterRoom, leaveToHome } from "@/game/sim/lobby";

/**
 * How LobbyScene should open after leaving the course / resultattavla.
 * Set on the Phaser registry as `lobbyResume` before `scene.start("lobby")`.
 */
export type LobbyResume =
  | { type: "home" }
  | { type: "room"; code: string };

export function lobbyResumeHome(): LobbyResume {
  return { type: "home" };
}

export function lobbyResumeRoom(code: string): LobbyResume {
  return { type: "room", code: code.trim().toUpperCase() };
}

/**
 * Re-enter a friends room after a finished round.
 * Resets status to lobby so the host can STARTA again.
 */
export async function applyLobbyResume(
  state: LobbyState,
  resume: LobbyResume | null | undefined,
  backend: LobbyBackend,
): Promise<LobbyState> {
  if (!resume || resume.type === "home") {
    return leaveToHome(state);
  }

  const joined = await backend.join({
    code: resume.code,
    uid: state.playerUid,
    playerName: state.playerName,
  });
  if ("error" in joined) {
    return { ...leaveToHome(state), joinError: joined.error };
  }

  let room: LobbyRoom = { ...joined.room, status: "lobby" };
  try {
    if (room.host) room = await backend.patch(room);
  } catch {
    // Soft-fail: still show the room even if status patch fails.
  }
  return enterRoom({ ...state, joinError: null }, room);
}
