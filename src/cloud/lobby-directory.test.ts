import { expect, test } from "vitest";
import { LobbyDirectory, readDirectory } from "./lobby-directory";
import { createMemoryRtdb } from "./memory-rtdb";
import { createRtdbLobbyBackend, roomFromSnapshot } from "./lobby-rtdb";
import { createLobbyState, enterRoom } from "@/game/sim/lobby";
import { roomPath } from "./rtdb-paths";

test("spelare syns även i fulla grupper, bara lediga grupper går att välja", () => {
  const player = { name: "Ada", course: "practice", code: "ABCD", size: 2 };
  const data = readDirectory({
    host: player, guest: { ...player, name: "Bo", size: 0 },
    full: { ...player, name: "Kim", code: "FULL", size: 4 },
    waiting: { ...player, name: "Liv", code: "", size: 0 },
  });
  expect(data.players).toHaveLength(4);
  expect(data.groups).toEqual([player]);
});

test("lämna, koppla ned och försök starta med gammal redo-status", async () => {
  const db = createMemoryRtdb();
  const backend = createRtdbLobbyBackend(db, () => "now");
  const code = "TEST";
  const path = roomPath(code);
  const host = await backend.create({ code, hostUid: "a", hostName: "Ada", courseId: "practice" });
  const dir = new LobbyDirectory(db, () => {});
  dir.sync(enterRoom(createLobbyState("Ada", "a"), host));
  await Promise.resolve();
  expect(readDirectory(await db.get("pixdisc/lobby")).groups).toHaveLength(1);
  const guest = await backend.join({ code, uid: "b", playerName: "Bo" });
  if ("error" in guest) throw new Error(guest.error);
  const ready = { ready: true, courseId: host.courseId };
  await db.set(path + "/clubPresence", { a: ready, b: ready });
  const stale = roomFromSnapshot(code, await db.get(path), "a")!;
  await db.set(path + "/clubPresence/b", null);
  await expect(backend.patch({ ...stale, status: "playing" }, true)).rejects.toThrow();
  expect(await db.get(path + "/meta/status")).toBe("lobby");
  await backend.leave!(guest.room, "b");
  expect(await db.get(path + "/seats/b")).toBeNull();
  await db.flushDisconnect();
  expect(readDirectory(await db.get("pixdisc/lobby")).players).toEqual([]);
  expect(roomFromSnapshot(code, await db.get(path), "a")).toBeNull();
});
