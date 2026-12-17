import { describe, expect, test } from "vitest";
import { createMemoryRtdb } from "@/cloud/memory-rtdb";
import { createRtdbLobbyBackend } from "@/cloud/lobby-rtdb";
import { roomShopPresencePath } from "@/cloud/rtdb-paths";
import {
  parseShopPresenceMap,
  remoteShopPresenceExcept,
  shopPresenceFingerprint,
} from "@/cloud/shop-presence";
import { createShopPresenceSync } from "@/cloud/shop-presence-sync";

describe("shop-presence", () => {
  test("publish skriver shopPresence/uid och watch ser remotes", async () => {
    const client = createMemoryRtdb();
    const lobby = createRtdbLobbyBackend(client, () => "t0");
    await lobby.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "SHOP",
    });
    await lobby.join({ code: "SHOP", uid: "u2", playerName: "Kim" });

    const seen: string[] = [];
    const hostSync = createShopPresenceSync(client, "SHOP", {
      now: () => "2026-12-17T20:00:00.000Z",
    });
    const stop = hostSync.watchPresence((seats) => {
      seen.push(seats.map((seat) => `${seat.uid}:${Math.round(seat.x)}`).join(","));
    });
    expect(seen.at(-1)).toBe("");

    await hostSync.publishPresence({
      uid: "u1",
      x: 100,
      y: 200,
      pose: "front",
      facingLeft: false,
      frame: "idle",
      clothes: { hat: 1, hair: 0, shirt: 2, pants: 0, shoes: 0 },
    });
    expect(seen.at(-1)).toContain("u1:100");

    const guestSync = createShopPresenceSync(client, "SHOP", { now: () => "t" });
    await guestSync.publishPresence({
      uid: "u2",
      x: 300,
      y: 220,
      pose: "side",
      facingLeft: true,
      frame: "stepA",
      clothes: { hat: 0, hair: 1, shirt: 1, pants: 1, shoes: 1 },
    });
    expect(seen.at(-1)).toContain("u1:100");
    expect(seen.at(-1)).toContain("u2:300");

    const raw = await client.get(roomShopPresencePath("SHOP", "u2"));
    expect(raw).toMatchObject({ x: 300, facingLeft: true, shirt: 1 });

    stop();
  });

  test("fingerprint hoppar över oförändrad skrivning", async () => {
    const client = createMemoryRtdb();
    let writes = 0;
    const counting: typeof client = {
      ...client,
      async set(path, value) {
        writes += 1;
        return client.set(path, value);
      },
    };
    const sync = createShopPresenceSync(counting, "SKIP", { now: () => "t1" });
    const draft = {
      uid: "u1",
      x: 10,
      y: 20,
      pose: "back" as const,
      facingLeft: false,
      frame: "stepA" as const,
      clothes: { hat: 0, hair: 0, shirt: 0, pants: 0, shoes: 0 },
    };
    await sync.publishPresence(draft);
    await sync.publishPresence(draft);
    expect(writes).toBe(1);
    await sync.publishPresence({ ...draft, x: 11 });
    expect(writes).toBe(2);
    expect(shopPresenceFingerprint(draft)).not.toBe(shopPresenceFingerprint({ ...draft, x: 11 }));
  });

  test("publish armar onDisconnect clear", async () => {
    const client = createMemoryRtdb();
    const sync = createShopPresenceSync(client, "DROP", { now: () => "t1" });
    await sync.publishPresence({
      uid: "u1",
      x: 10,
      y: 20,
      pose: "front",
      facingLeft: false,
      frame: "idle",
      clothes: { hat: 0, hair: 0, shirt: 0, pants: 0, shoes: 0 },
    });
    expect(await client.get(roomShopPresencePath("DROP", "u1"))).toMatchObject({ x: 10 });
    await client.flushDisconnect();
    expect(await client.get(roomShopPresencePath("DROP", "u1"))).toBeNull();
  });

  test("remoteShopPresenceExcept droppar dig själv", () => {
    const seats = parseShopPresenceMap({
      u1: {
        x: 1,
        y: 2,
        pose: "front",
        facingLeft: false,
        frame: "idle",
        hat: 1,
        hair: 0,
        shirt: 0,
        pants: 0,
        shoes: 0,
        at: "t",
      },
      u2: {
        x: 3,
        y: 4,
        pose: "side",
        facingLeft: true,
        frame: "stepB",
        hat: 0,
        hair: 1,
        shirt: 1,
        pants: 1,
        shoes: 1,
        at: "t",
      },
    });
    expect(remoteShopPresenceExcept(seats, "u1").map((s) => s.uid)).toEqual(["u2"]);
  });
});
