import { describe, expect, test } from "vitest";
import { isFirebaseConfigured, readFirebaseWebConfig } from "@/cloud/config";
import { lobbyNetworkLabel } from "@/cloud/lobby";
import { createLocalLobbyBackend } from "@/cloud/lobby-local";
import { createUnavailableLobbyBackend } from "@/cloud/lobby-unavailable";
import { createMemoryRtdb } from "@/cloud/memory-rtdb";
import { hostRecord, lobbyRoomToRecord, recordToLobbyRoom } from "@/cloud/room-record";
import { roomPath, roomThrowsPath } from "@/cloud/rtdb-paths";
import { PIXDISC_RTDB_RULES } from "@/cloud/rtdb-rules";
import { createRtdbLobbyBackend, joinRtdbRoom, roomFromSnapshot } from "@/cloud/lobby-rtdb";
import { confirmLobby, createLobbyState, setLobbyCursor } from "@/game/sim/lobby";
import {
  LOBBY_LABEL_LOCAL,
  LOBBY_LABEL_NO_CLOUD,
  LOBBY_LABEL_ONLINE,
} from "@/game/sim/lobby-status";

describe("firebase-lobby", () => {
  test("utan env är Firebase av och backend lokal", () => {
    expect(readFirebaseWebConfig({})).toBeNull();
    expect(isFirebaseConfigured({})).toBe(false);
    expect(lobbyNetworkLabel({}, {})).toBe(LOBBY_LABEL_LOCAL);
    expect(
      lobbyNetworkLabel(
        {
          NEXT_PUBLIC_FIREBASE_API_KEY: "k",
          NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "pixdisc-golife.firebaseapp.com",
          NEXT_PUBLIC_FIREBASE_PROJECT_ID: "pixdisc-golife",
          NEXT_PUBLIC_FIREBASE_APP_ID: "1:1:web:abc",
          NEXT_PUBLIC_FIREBASE_DATABASE_URL: "https://pixdisc-golife-default-rtdb.firebaseio.com",
        },
        { VERCEL_ENV: "production" },
      ),
    ).toBe(LOBBY_LABEL_ONLINE);
    expect(LOBBY_LABEL_ONLINE).not.toMatch(/FIREBASE/i);
  });

  test("prod utan Firebase visar ONLINE SAKNAS aldrig BARA DENNA FLIK", () => {
    expect(lobbyNetworkLabel({}, { VERCEL_ENV: "production" })).toBe(LOBBY_LABEL_NO_CLOUD);
    expect(lobbyNetworkLabel({}, { NEXT_PUBLIC_VERCEL_ENV: "production" })).toBe(
      LOBBY_LABEL_NO_CLOUD,
    );
    expect(lobbyNetworkLabel({}, { VERCEL_ENV: "preview" })).toBe(LOBBY_LABEL_LOCAL);
  });

  test("unavailable backend vägrar skapa/gå med (prod-misconfig)", async () => {
    const backend = createUnavailableLobbyBackend();
    await expect(
      backend.create({
        hostUid: "u1",
        hostName: "Anton",
        courseId: "practice",
        code: "ABCD",
      }),
    ).rejects.toThrow("ONLINE SAKNAS");
    expect(await backend.join({ code: "ABCD", uid: "u2", playerName: "Kim" })).toEqual({
      error: "ONLINE SAKNAS",
    });

    const created = await confirmLobby(
      setLobbyCursor(createLobbyState("Anton", "u1"), 1),
      () => 0.1,
      backend,
    );
    expect(created.type).toBe("stay");
    expect(created.state.joinError).toBe("ONLINE SAKNAS");
    expect(created.state.room).toBeNull();
  });

  test("RTDB-post mappar till vänrum", () => {
    const record = hostRecord({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "K7PM",
      now: "2026-12-17T00:00:00.000Z",
    });
    const room = recordToLobbyRoom("K7PM", record, "u1", "rtdb");
    expect(room.visibility).toBe("friends");
    expect(room.host).toBe(true);
    expect(lobbyRoomToRecord(room, "t").seats.u1?.name).toBe("Anton");
    expect(roomPath("K7PM")).toBe("pixdisc/rooms/K7PM");
    expect(roomThrowsPath("K7PM")).toContain("throws");
    expect(PIXDISC_RTDB_RULES.rules.pixdisc.rooms.$code.seats.$uid[".write"]).toContain("auth.uid");
    expect(PIXDISC_RTDB_RULES.rules.pixdisc.rooms.$code.round[".write"]).toContain("holeIndex");
  });

  test("RTDB-adapter skapar och släpper in vän", async () => {
    const client = createMemoryRtdb();
    const backend = createRtdbLobbyBackend(client, () => "t");
    const created = await backend.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "jarva-front9",
      code: "K7PM",
    });
    expect(created.network).toBe("rtdb");
    const joined = await joinRtdbRoom(client, {
      code: "K7PM",
      uid: "u2",
      playerName: "Kim",
      now: "t",
    });
    expect("room" in joined).toBe(true);
    if ("room" in joined) {
      expect(joined.room.seats[1]?.uid).toBe("u2");
      expect(joined.room.host).toBe(false);
    }
    const missing = await joinRtdbRoom(client, {
      code: "XXXX",
      uid: "u3",
      playerName: "Bo",
      now: "t",
    });
    expect("error" in missing && missing.error).toBe("INGET RUM");
  });

  test("värd ser gäst via watch när säte skrivs", async () => {
    const client = createMemoryRtdb();
    const backend = createRtdbLobbyBackend(client, () => "t");
    await backend.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "XXBV",
    });

    const seats: string[] = [];
    const stop = backend.watch("XXBV", "u1", (room) => {
      seats.push(room.seats.map((seat) => (seat.empty ? "LEDIG" : seat.name)).join("+"));
    });

    expect(seats.at(-1)).toBe("Anton+LEDIG+LEDIG+LEDIG");

    const joined = await backend.join({ code: "XXBV", uid: "u2", playerName: "Kim" });
    expect("room" in joined).toBe(true);
    expect(seats.at(-1)).toBe("Anton+Kim+LEDIG+LEDIG");

    const raw = await client.get(roomPath("XXBV"));
    const snap = roomFromSnapshot("XXBV", raw, "u1");
    expect(snap?.seats[1]?.uid).toBe("u2");
    expect(snap?.code).toBe("XXBV");

    stop();
  });

  test("lokal watch uppdaterar värd när vän går med", async () => {
    const backend = createLocalLobbyBackend();
    const hostRoom = await backend.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "ABCD",
    });
    expect(hostRoom.seats).toHaveLength(4);
    expect(hostRoom.seats[1]?.empty).toBe(true);

    const seen: string[] = [];
    const stop = backend.watch("ABCD", "u1", (room) => {
      seen.push(room.seats[1]?.empty ? "LEDIG" : (room.seats[1]?.name ?? "?"));
    });
    expect(seen.at(-1)).toBe("LEDIG");

    const joined = await backend.join({ code: "ABCD", uid: "u2", playerName: "Kim" });
    expect("error" in joined).toBe(false);
    expect(seen.at(-1)).toBe("Kim");

    stop();
  });

  test("RTDB-rum tar emot fyra spelare och femte nekas", async () => {
    const client = createMemoryRtdb();
    const backend = createRtdbLobbyBackend(client, () => "t");
    await backend.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "FULL",
    });
    for (const [uid, name] of [
      ["u2", "Kim"],
      ["u3", "Bo"],
      ["u4", "Liv"],
    ] as const) {
      const joined = await backend.join({ code: "FULL", uid, playerName: name });
      expect("room" in joined).toBe(true);
    }
    const raw = await client.get(roomPath("FULL"));
    const snap = roomFromSnapshot("FULL", raw, "u1");
    expect(snap?.seats.map((seat) => (seat.empty ? "LEDIG" : seat.name))).toEqual([
      "Anton",
      "Kim",
      "Bo",
      "Liv",
    ]);
    expect(snap?.seats.every((seat) => !seat.empty)).toBe(true);

    const denied = await backend.join({ code: "FULL", uid: "u5", playerName: "Eve" });
    expect(denied).toEqual({ error: "RUMMET ÄR FULLT" });
  });
});

test("namnbyte behåller säten, närvaro och kast, omstart ger tom kastlogg och gemensam ordning", async () => {
  const client = createMemoryRtdb();
  let tick = 0;
  const backend = createRtdbLobbyBackend(client, () => String(++tick));
  const code = "NEXT";
  const host = await backend.create({ code, hostUid: "a", hostName: "Ada", courseId: "practice" });
  const guest = await backend.join({ code, uid: "b", playerName: "Bo" });
  if ("error" in guest) throw new Error(guest.error);
  const path = roomPath(code);
  await client.set(path + "/presence/b", { x: 123 });
  await client.set(path + "/throws/1", { uid: "a" });
  await client.set(path + "/round", { holeIndex: 2 });
  await backend.patch({ ...host, courseId: "jarva-front9" });
  await backend.patch({ ...guest.room, seats: guest.room.seats.map(s => s.you ? { ...s, name: "Bea" } : s) });
  expect(await client.get(path + "/throws/1")).toEqual({ uid: "a" });
  expect(await client.get(path + "/seats/b/name")).toBe("Bea");
  expect(await client.get(path + "/meta/courseId")).toBe("jarva-front9");
  await client.set(path + "/clubPresence", {
    a: { ready: true, courseId: "jarva-front9" }, b: { ready: true, courseId: "jarva-front9" },
  });
  const latest = roomFromSnapshot(code, await client.get(path), "a")!;
  const started = await backend.patch({ ...latest, seats: [...latest.seats].reverse(), status: "playing" }, true);
  const other = roomFromSnapshot(code, await client.get(path), "b")!;
  expect(other.roundId).toBeTruthy();
  expect(other.roundId).toBe(started.roundId);
  expect(other.seats[0]?.uid).toBe("b");
  expect(await client.get(path + "/presence/b")).toEqual({ x: 123 });
  expect(await client.get(path + "/round")).toBeNull();
  expect(await client.get(path + "/throws")).toBeNull();
});
