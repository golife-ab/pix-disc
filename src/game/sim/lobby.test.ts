import { describe, expect, test } from "vitest";
import { createLocalLobbyBackend } from "@/cloud/lobby-local";
import {
  confirmLobby,
  createLobbyState,
  cycleJoinSlot,
  generateRoomCode,
  isRoomCode,
  launchFromRoom,
  launchSolo,
  moveLobbyCursor,
  normalizeRoomCode,
  setLobbyCursor,
  typeJoinCode,
} from "@/game/sim/lobby";

const rng = () => 0.1;

describe("lobby", () => {
  test("rumskod är fyra bokstäver utan I och O", () => {
    const code = generateRoomCode(() => 0);
    expect(code).toHaveLength(4);
    expect(isRoomCode(code)).toBe(true);
    expect(normalizeRoomCode("ab io")).toBe("AB");
  });

  test("hem: 1 startar övning, 3 skapar vänrum", async () => {
    const backend = createLocalLobbyBackend();
    const start = createLobbyState("Anton", "u1");
    const play = await confirmLobby(start, rng, backend);
    expect(play.type).toBe("launch");
    if (play.type === "launch") expect(play.launch).toEqual(launchSolo("practice"));

    const state = setLobbyCursor(start, 2);
    const created = await confirmLobby(state, rng, backend);
    expect(created.type).toBe("stay");
    if (created.type !== "stay") return;
    expect(created.state.screen).toBe("room");
    expect(created.state.room?.visibility).toBe("friends");
    expect(created.state.room?.network).toBe("local");
    expect(created.state.room?.seats[0]?.you).toBe(true);
  });

  test("gå med i eget rum, okänd kod nekas", async () => {
    const backend = createLocalLobbyBackend();
    const host = await confirmLobby(setLobbyCursor(createLobbyState("Anton", "u1"), 2), rng, backend);
    if (host.type !== "stay" || !host.state.room) throw new Error("rum saknas");
    const code = host.state.room.code;
    let join = createLobbyState("Kim", "u2");
    join = setLobbyCursor(join, 3);
    join = (await confirmLobby(join, rng, backend)).state;
    for (const ch of code) join = typeJoinCode(join, ch);
    const seated = await confirmLobby(join, rng, backend);
    expect(seated.state.room?.seats.some((seat) => seat.uid === "u2")).toBe(true);
    expect(seated.state.room?.code).toBe(code);
    expect(launchFromRoom(seated.state.room!).guest).toBe(true);
    expect(launchFromRoom(seated.state.room!).roomCode).toBe(code);

    let miss = (await confirmLobby(setLobbyCursor(createLobbyState("Bo", "u3"), 3), rng, backend)).state;
    miss = typeJoinCode(miss, "ABCD");
    const denied = await confirmLobby(miss, rng, backend);
    expect(denied.state.joinError).toBe("INGET RUM");
  });

  test("värd behåller rumskod och ser gäst via watch", async () => {
    const backend = createLocalLobbyBackend();
    const created = await confirmLobby(setLobbyCursor(createLobbyState("Anton", "u1"), 2), rng, backend);
    if (created.type !== "stay" || !created.state.room) throw new Error("rum saknas");
    const code = created.state.room.code;

    let hostView = created.state.room;
    const stop = backend.watch(code, "u1", (room) => {
      hostView = room;
    });

    let join = createLobbyState("Kim", "u2");
    join = setLobbyCursor(join, 3);
    join = (await confirmLobby(join, rng, backend)).state;
    for (const ch of code) join = typeJoinCode(join, ch);
    const seated = await confirmLobby(join, rng, backend);
    expect(seated.state.screen).toBe("room");
    expect(seated.state.room?.code).toBe(code);
    expect(hostView.seats[1]?.uid).toBe("u2");
    expect(hostView.seats[1]?.name).toBe("Kim");
    expect(hostView.code).toBe(code);
    stop();
  });

  test("klick på kodruta cyklar bokstav", () => {
    let state = createLobbyState("Anton", "u1");
    state = { ...state, screen: "join" };
    state = cycleJoinSlot(state, 0, 1);
    expect(state.joinCode[0]).toBe("A");
    state = cycleJoinSlot(state, 0, 1);
    expect(state.joinCode[0]).toBe("B");
  });

  test("pilar wrappar hemmenyn", () => {
    const start = createLobbyState("Anton", "u1");
    expect(moveLobbyCursor(start, -1).cursor).toBe(3);
  });
});
