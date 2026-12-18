import { describe, expect, test } from "vitest";
import { createLocalLobbyBackend } from "@/cloud/lobby-local";
import { createMemoryRtdb } from "@/cloud/memory-rtdb";
import { createRtdbLobbyBackend } from "@/cloud/lobby-rtdb";
import {
  confirmLobby,
  createHostRoom,
  createLobbyState,
  cycleJoinSlot,
  generateRoomCode,
  isRoomCode,
  launchFromRoom,
  launchSolo,
  MAX_ROOM_SEATS,
  moveLobbyCursor,
  normalizeRoomCode,
  onlineSeatsFromRoom,
  renameLobbyPlayer,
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

  test("hem: 1 öppnar Spela bana, 2 skapar vänrum", async () => {
    const backend = createLocalLobbyBackend();
    const start = createLobbyState("Anton", "u1");
    const playMenu = await confirmLobby(start, rng, backend);
    expect(playMenu.type).toBe("stay");
    if (playMenu.type !== "stay") return;
    expect(playMenu.state.screen).toBe("play");

    const launch = await confirmLobby(playMenu.state, rng, backend);
    expect(launch.type).toBe("launch");
    if (launch.type === "launch") expect(launch.launch).toEqual(launchSolo("practice"));

    const state = setLobbyCursor(start, 1);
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
    const host = await confirmLobby(setLobbyCursor(createLobbyState("Anton", "u1"), 1), rng, backend);
    if (host.type !== "stay" || !host.state.room) throw new Error("rum saknas");
    const code = host.state.room.code;
    let join = createLobbyState("Kim", "u2");
    join = setLobbyCursor(join, 2);
    join = (await confirmLobby(join, rng, backend)).state;
    for (const ch of code) join = typeJoinCode(join, ch);
    const seated = await confirmLobby(join, rng, backend);
    expect(seated.state.room?.seats.some((seat) => seat.uid === "u2")).toBe(true);
    expect(seated.state.room?.code).toBe(code);
    expect(launchFromRoom(seated.state.room!).guest).toBe(true);
    expect(launchFromRoom(seated.state.room!).roomCode).toBe(code);

    let miss = (await confirmLobby(setLobbyCursor(createLobbyState("Bo", "u3"), 2), rng, backend)).state;
    miss = typeJoinCode(miss, "ABCD");
    const denied = await confirmLobby(miss, rng, backend);
    expect(denied.state.joinError).toBe("INGET RUM");
  });

  test("värd behåller rumskod och ser gäst via watch", async () => {
    const backend = createLocalLobbyBackend();
    const created = await confirmLobby(setLobbyCursor(createLobbyState("Anton", "u1"), 1), rng, backend);
    if (created.type !== "stay" || !created.state.room) throw new Error("rum saknas");
    const code = created.state.room.code;

    let hostView = created.state.room;
    const stop = backend.watch(code, "u1", (room) => {
      hostView = room;
    });

    let join = createLobbyState("Kim", "u2");
    join = setLobbyCursor(join, 2);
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
    expect(moveLobbyCursor(start, -1).cursor).toBe(2);
  });

  test("RTDB-start: online launch + status playing så gäst följer med", async () => {
    const client = createMemoryRtdb();
    const backend = createRtdbLobbyBackend(client, () => "t");
    const created = await confirmLobby(
      setLobbyCursor(createLobbyState("Anton", "u1"), 1),
      rng,
      backend,
    );
    if (created.type !== "stay" || !created.state.room) throw new Error("rum saknas");
    const code = created.state.room.code;

    let hostRoom = created.state.room;
    let guestRoom = created.state.room;
    const stopHost = backend.watch(code, "u1", (room) => {
      hostRoom = room;
    });
    const stopGuest = backend.watch(code, "u2", (room) => {
      guestRoom = room;
    });

    let join = createLobbyState("Kim", "u2");
    join = setLobbyCursor(join, 2);
    join = (await confirmLobby(join, rng, backend)).state;
    for (const ch of code) join = typeJoinCode(join, ch);
    const seated = await confirmLobby(join, rng, backend);
    expect(seated.state.room?.seats[1]?.uid).toBe("u2");
    expect(hostRoom.seats[1]?.uid).toBe("u2");
    expect(hostRoom.host).toBe(true);

    const tryStart = () => confirmLobby({ ...created.state, room: hostRoom, cursor: 0 }, rng, backend);
    expect((await tryStart()).type).toBe("stay");
    const path = "pixdisc/rooms/" + code + "/clubPresence/";
    await client.set(path + "u1", { ready: true, courseId: hostRoom.courseId });
    expect((await tryStart()).type).toBe("stay");
    await client.set(path + "u2", { ready: true, courseId: hostRoom.courseId });
    const hostStart = await confirmLobby(
      { ...created.state, room: hostRoom, cursor: 0 },
      rng,
      backend,
    );
    expect(hostStart.type).toBe("launch");
    if (hostStart.type !== "launch") return;
    expect(hostStart.launch.online).toBe(true);
    expect(hostStart.launch.roomCode).toBe(code);
    expect(hostStart.launch.seats?.map((seat) => seat.uid)).toEqual(["u1", "u2"]);
    expect(hostStart.launch.youUid).toBe("u1");
    expect(hostStart.state.room?.status).toBe("playing");
    expect(guestRoom.status).toBe("playing");
    expect(launchFromRoom(guestRoom, "u2").online).toBe(true);
    expect(launchFromRoom(guestRoom, "u2").seats?.map((seat) => seat.name)).toEqual([
      "Anton",
      "Kim",
    ]);
    stopHost();
    stopGuest();
  });

  test("online-gäst kan inte starta före värd", async () => {
    const client = createMemoryRtdb();
    const backend = createRtdbLobbyBackend(client, () => "t");
    const created = await confirmLobby(
      setLobbyCursor(createLobbyState("Anton", "u1"), 1),
      rng,
      backend,
    );
    if (created.type !== "stay" || !created.state.room) throw new Error("rum saknas");
    const code = created.state.room.code;
    let join = createLobbyState("Kim", "u2");
    join = setLobbyCursor(join, 2);
    join = (await confirmLobby(join, rng, backend)).state;
    for (const ch of code) join = typeJoinCode(join, ch);
    const seated = await confirmLobby(join, rng, backend);
    const guestStart = await confirmLobby(
      { ...seated.state, cursor: 0 },
      rng,
      backend,
    );
    expect(guestStart.type).toBe("stay");
    expect(guestStart.state.room?.status).toBe("lobby");
  });

  test("renameLobbyPlayer uppdaterar namn och din sits", async () => {
    const backend = createLocalLobbyBackend();
    const created = await confirmLobby(setLobbyCursor(createLobbyState("Anton", "u1"), 1), rng, backend);
    if (created.type !== "stay" || !created.state.room) throw new Error("rum saknas");
    const renamed = renameLobbyPlayer(created.state, "Kim");
    expect(renamed.playerName).toBe("Kim");
    expect(renamed.room?.seats.find((seat) => seat.you)?.name).toBe("Kim");
  });

  test("värdrum har MAX_ROOM_SEATS platser (minst fyra)", () => {
    expect(MAX_ROOM_SEATS).toBeGreaterThanOrEqual(4);
    const room = createHostRoom("Anton", "u1", "practice", "K7PM");
    expect(room.seats).toHaveLength(MAX_ROOM_SEATS);
    expect(room.seats.filter((seat) => seat.empty)).toHaveLength(MAX_ROOM_SEATS - 1);
  });

  test("lokalt rum släpper in fyra spelare", async () => {
    const backend = createLocalLobbyBackend();
    const host = await backend.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "ABCD",
    });
    expect(host.seats).toHaveLength(MAX_ROOM_SEATS);
    for (const [uid, name] of [
      ["u2", "Kim"],
      ["u3", "Bo"],
      ["u4", "Liv"],
    ] as const) {
      const joined = await backend.join({ code: "ABCD", uid, playerName: name });
      expect("room" in joined).toBe(true);
    }
    const full = await backend.join({ code: "ABCD", uid: "u1", playerName: "Anton" });
    expect("room" in full).toBe(true);
    if (!("room" in full)) return;
    expect(full.room.seats.filter((seat) => !seat.empty)).toHaveLength(4);
    expect(onlineSeatsFromRoom(full.room).map((seat) => seat.name)).toEqual([
      "Anton",
      "Kim",
      "Bo",
      "Liv",
    ]);
    const denied = await backend.join({ code: "ABCD", uid: "u5", playerName: "Eve" });
    expect(denied).toEqual({ error: "RUMMET ÄR FULLT" });
  });
});
