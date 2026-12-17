import { describe, expect, test } from "vitest";
import { createMemoryRtdb } from "@/cloud/memory-rtdb";
import { createRtdbLobbyBackend } from "@/cloud/lobby-rtdb";
import { roomMetaPath, roomThrowsPath } from "@/cloud/rtdb-paths";
import { createRoundSync, newThrowsSince } from "@/cloud/round-sync";
import { parseRoomThrow } from "@/cloud/room-throw";

describe("round-sync", () => {
  test("host markPlaying flips meta status so joiner can enter", async () => {
    const client = createMemoryRtdb();
    const lobby = createRtdbLobbyBackend(client, () => "t0");
    await lobby.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "PLAY",
    });
    const sync = createRoundSync(client, "PLAY", { now: () => "t1" });
    const meta = (await client.get(roomMetaPath("PLAY"))) as Record<string, unknown>;
    expect(meta.status).toBe("lobby");
    await sync.markPlaying(meta);
    const next = (await client.get(roomMetaPath("PLAY"))) as Record<string, unknown>;
    expect(next.status).toBe("playing");
    expect(next.courseId).toBe("practice");
  });

  test("publishThrow appends under throws and watch sees it", async () => {
    const client = createMemoryRtdb();
    const lobby = createRtdbLobbyBackend(client, () => "t0");
    await lobby.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "KAST",
    });
    await lobby.join({ code: "KAST", uid: "u2", playerName: "Kim" });

    const seen: string[] = [];
    const hostSync = createRoundSync(client, "KAST", {
      now: () => "2026-12-17T18:00:00.000Z",
      nowMs: () => 1,
      random: () => 0.5,
    });
    const stop = hostSync.watchThrows((throws) => {
      seen.push(throws.map((entry) => entry.id).join(","));
    });
    expect(seen.at(-1)).toBe("");

    const published = await hostSync.publishThrow({
      uid: "u1",
      holeIndex: 0,
      x: 100,
      y: 200,
      aimDegrees: 90,
      hyzer: 0.2,
      nose: -0.1,
      power: 80,
      discId: "fairway",
    });
    expect(published.id).toBeTruthy();
    expect(seen.at(-1)).toContain(published.id);

    const guestSync = createRoundSync(client, "KAST", { now: () => "t" });
    let guestThrows = 0;
    const stopGuest = guestSync.watchThrows((throws) => {
      guestThrows = throws.length;
      expect(throws[0]?.uid).toBe("u1");
      expect(throws[0]?.power).toBe(80);
      expect(throws[0]?.discId).toBe("fairway");
    });
    expect(guestThrows).toBe(1);

    const raw = await client.get(`${roomThrowsPath("KAST")}/${published.id}`);
    expect(parseRoomThrow(published.id, raw)?.nose).toBe(-0.1);

    stop();
    stopGuest();
  });

  test("newThrowsSince skips already applied ids", () => {
    const throws = [
      {
        id: "a",
        uid: "u1",
        holeIndex: 0,
        x: 0,
        y: 0,
        aimDegrees: 0,
        hyzer: 0,
        nose: 0,
        power: 50,
        discId: "mid" as const,
        at: "t",
      },
      {
        id: "b",
        uid: "u2",
        holeIndex: 0,
        x: 1,
        y: 1,
        aimDegrees: 10,
        hyzer: 0,
        nose: 0,
        power: 60,
        discId: "putter" as const,
        at: "t",
      },
    ];
    expect(newThrowsSince(new Set(["a"]), throws).map((entry) => entry.id)).toEqual(["b"]);
  });
});
