import { describe, expect, test } from "vitest";
import { createMemoryRtdb } from "@/cloud/memory-rtdb";
import { createRtdbLobbyBackend } from "@/cloud/lobby-rtdb";
import { roomMetaPath, roomRoundPath, roomThrowsPath } from "@/cloud/rtdb-paths";
import { createRoundSync, newThrowsSince, parseRoomRound } from "@/cloud/round-sync";
import { discFromId, parseRoomThrow, roomThrowRecord } from "@/cloud/room-throw";
import { SHOP_DISCS } from "@/content/discs";
import { simulateThrow } from "@/game/sim/flight";
import { captureThrowReplay } from "@/game/sim/throw-replay";

describe("round-sync", () => {
  test.each(SHOP_DISCS)("köpt $id får samma flykt vid omspelning och hos gästen", (disc) => {
    const input = { x: 200, y: 0, aimDegrees: 12, hyzer: 0.1, nose: -0.08, power: 86, wind: { x: 1, y: 2 } };
    const local = { ...input, disc: disc.stats };
    const replay = captureThrowReplay(local, simulateThrow(local), disc.id);
    const record = roomThrowRecord({ ...input, uid: "u", holeIndex: 0, discId: disc.id }, "t");
    const remote = parseRoomThrow("r", record)!;
    expect(remote.discId).toBe(replay.discId);
    const flight = simulateThrow({ ...remote, disc: discFromId(remote.discId).stats, wind: input.wind });
    expect(flight).toEqual(replay.flight);
    expect(parseRoomThrow("r", { ...record, discId: "hat-gold" })).toBeNull();
  });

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

  test("publishHoleIndex + watchRound shares hole pointer", async () => {
    const client = createMemoryRtdb();
    const lobby = createRtdbLobbyBackend(client, () => "t0");
    await lobby.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "jarva-front9",
      code: "HOLE",
    });
    await lobby.join({ code: "HOLE", uid: "u2", playerName: "Kim" });

    const hostSync = createRoundSync(client, "HOLE", { now: () => "2026-12-17T22:00:00.000Z" });
    let seen: number | null = null;
    const stop = hostSync.watchRound((round) => {
      seen = round?.holeIndex ?? null;
    });
    expect(seen).toBeNull();

    const published = await hostSync.publishHoleIndex(2, "u2");
    expect(published.holeIndex).toBe(2);
    expect(published.updatedBy).toBe("u2");
    expect(seen).toBe(2);

    const raw = await client.get(roomRoundPath("HOLE"));
    expect(parseRoomRound(raw)?.holeIndex).toBe(2);
    stop();
  });

  test("publishThrow accepts shared at stamp", async () => {
    const client = createMemoryRtdb();
    const lobby = createRtdbLobbyBackend(client, () => "t0");
    await lobby.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "STAMP",
    });
    const sync = createRoundSync(client, "STAMP", {
      now: () => "fallback",
      nowMs: () => 2,
      random: () => 0.25,
    });
    const published = await sync.publishThrow(
      {
        uid: "u1",
        holeIndex: 0,
        x: 1,
        y: 2,
        aimDegrees: 45,
        hyzer: 0,
        nose: 0,
        power: 40,
        discId: "putter",
      },
      "2026-12-17T22:01:00.000Z",
    );
    expect(published.at).toBe("2026-12-17T22:01:00.000Z");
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
