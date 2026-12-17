import { describe, expect, test } from "vitest";
import { createMemoryRtdb } from "@/cloud/memory-rtdb";
import { createRtdbLobbyBackend } from "@/cloud/lobby-rtdb";
import { roomClubPresencePath } from "@/cloud/rtdb-paths";
import {
  clubPresenceFingerprint,
  remoteClubPresenceExcept,
} from "@/cloud/club-presence";
import { createClubPresenceSync } from "@/cloud/club-presence-sync";

describe("club-presence", () => {
  test("publish skriver clubPresence/uid med namn, väska och redo", async () => {
    const client = createMemoryRtdb();
    const lobby = createRtdbLobbyBackend(client, () => "t0");
    await lobby.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "CLUB",
    });
    await lobby.join({ code: "CLUB", uid: "u2", playerName: "Kim" });

    const seen: string[] = [];
    const hostSync = createClubPresenceSync(client, "CLUB", {
      now: () => "2026-12-17T22:00:00.000Z",
    });
    const stop = hostSync.watchPresence((seats) => {
      seen.push(
        seats.map((seat) => `${seat.uid}:${seat.name}:${seat.ready ? "R" : "-"}:${seat.bagSlots}`).join(","),
      );
    });

    await hostSync.publishPresence({
      uid: "u1",
      name: "Anton",
      x: 100,
      y: 200,
      pose: "front",
      facingLeft: false,
      frame: "idle",
      clothes: { hat: 1, hair: 0, shirt: 2, pants: 0, shoes: 0 },
      bagSlots: 5,
      ready: true,
    });
    expect(seen.at(-1)).toContain("u1:Anton:R:5");

    const guestSync = createClubPresenceSync(client, "CLUB", { now: () => "t" });
    await guestSync.publishPresence({
      uid: "u2",
      name: "Kim",
      x: 300,
      y: 220,
      pose: "side",
      facingLeft: true,
      frame: "stepA",
      clothes: { hat: 0, hair: 1, shirt: 1, pants: 1, shoes: 1 },
      bagSlots: 10,
      ready: false,
    });
    expect(seen.at(-1)).toContain("u2:Kim:-:10");

    const raw = await client.get(roomClubPresencePath("CLUB", "u2"));
    expect(raw).toMatchObject({ name: "Kim", bagSlots: 10, ready: false, shirt: 1 });

    const remotes = remoteClubPresenceExcept(
      [
        {
          uid: "u1",
          name: "Anton",
          x: 1,
          y: 1,
          pose: "front",
          facingLeft: false,
          frame: "idle",
          clothes: { hat: 0, hair: 0, shirt: 0, pants: 0, shoes: 0 },
          bagSlots: 5,
          ready: true,
          at: "t",
        },
        {
          uid: "u2",
          name: "Kim",
          x: 2,
          y: 2,
          pose: "front",
          facingLeft: false,
          frame: "idle",
          clothes: { hat: 0, hair: 0, shirt: 0, pants: 0, shoes: 0 },
          bagSlots: 5,
          ready: false,
          at: "t",
        },
      ],
      "u1",
    );
    expect(remotes.map((r) => r.uid)).toEqual(["u2"]);
    stop();
  });

  test("fingerprint inkluderar ready och namn", () => {
    const draft = {
      uid: "u1",
      name: "Ada",
      x: 10,
      y: 20,
      pose: "back" as const,
      facingLeft: false,
      frame: "stepA" as const,
      clothes: { hat: 0, hair: 0, shirt: 0, pants: 0, shoes: 0 },
      bagSlots: 5,
      ready: false,
    };
    expect(clubPresenceFingerprint(draft)).not.toBe(
      clubPresenceFingerprint({ ...draft, ready: true }),
    );
    expect(clubPresenceFingerprint(draft)).not.toBe(
      clubPresenceFingerprint({ ...draft, name: "Bo" }),
    );
  });
});
