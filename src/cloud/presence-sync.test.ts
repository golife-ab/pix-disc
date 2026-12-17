import { describe, expect, test } from "vitest";
import { createMemoryRtdb } from "@/cloud/memory-rtdb";
import { createRtdbLobbyBackend } from "@/cloud/lobby-rtdb";
import { createPresenceSync } from "@/cloud/presence-sync";
import { roomPresencePath } from "@/cloud/rtdb-paths";

describe("presence-sync", () => {
  test("publish writes under presence/uid and watch sees remotes", async () => {
    const client = createMemoryRtdb();
    const lobby = createRtdbLobbyBackend(client, () => "t0");
    await lobby.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "SEEN",
    });
    await lobby.join({ code: "SEEN", uid: "u2", playerName: "Kim" });

    const seen: string[] = [];
    const hostSync = createPresenceSync(client, "SEEN", { now: () => "2026-12-17T19:00:00.000Z" });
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
      holding: true,
      lieX: null,
      lieY: null,
      discInBasket: false,
    });
    expect(seen.at(-1)).toContain("u1:100");

    const guestSync = createPresenceSync(client, "SEEN", { now: () => "t" });
    await guestSync.publishPresence({
      uid: "u2",
      x: 500,
      y: 600,
      pose: "side",
      facingLeft: true,
      frame: "hold",
      clothes: { hat: 0, hair: 1, shirt: 1, pants: 1, shoes: 1 },
      holding: false,
      lieX: 520,
      lieY: 610,
      discInBasket: false,
    });
    expect(seen.at(-1)).toContain("u1:100");
    expect(seen.at(-1)).toContain("u2:500");

    const raw = await client.get(roomPresencePath("SEEN", "u2"));
    expect(raw).toMatchObject({
      x: 500,
      facingLeft: true,
      holding: false,
      lieX: 520,
      shirt: 1,
    });

    stop();
  });

  test("unchanged fingerprint skips a second write", async () => {
    const client = createMemoryRtdb();
    let writes = 0;
    const counting: typeof client = {
      ...client,
      async set(path, value) {
        writes += 1;
        return client.set(path, value);
      },
    };
    const sync = createPresenceSync(counting, "SKIP", { now: () => "t1" });
    const draft = {
      uid: "u1",
      x: 10,
      y: 20,
      pose: "back" as const,
      facingLeft: false,
      frame: "stepA" as const,
      clothes: { hat: 0, hair: 0, shirt: 0, pants: 0, shoes: 0 },
      holding: true,
      lieX: null,
      lieY: null,
      discInBasket: false,
    };
    await sync.publishPresence(draft);
    await sync.publishPresence(draft);
    expect(writes).toBe(1);
    await sync.publishPresence({ ...draft, x: 11 });
    expect(writes).toBe(2);
  });

  test("clearPresence removes uid so remotes drop the ghost", async () => {
    const client = createMemoryRtdb();
    const sync = createPresenceSync(client, "GONE", { now: () => "t" });
    const seen: number[] = [];
    const stop = sync.watchPresence((seats) => {
      seen.push(seats.length);
    });
    await sync.publishPresence({
      uid: "u1",
      x: 10,
      y: 20,
      pose: "front",
      facingLeft: false,
      frame: "idle",
      clothes: { hat: 0, hair: 0, shirt: 0, pants: 0, shoes: 0 },
      holding: true,
      lieX: null,
      lieY: null,
      discInBasket: false,
    });
    expect(seen.at(-1)).toBe(1);
    await sync.clearPresence("u1");
    expect(await client.get(roomPresencePath("GONE", "u1"))).toBeNull();
    expect(seen.at(-1)).toBe(0);
    stop();
  });
});
