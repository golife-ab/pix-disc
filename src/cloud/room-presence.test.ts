import { describe, expect, test } from "vitest";
import {
  parseRoomPresence,
  parseRoomPresenceMap,
  presenceFingerprint,
  remotePresenceExcept,
  roomPresenceRecord,
} from "@/cloud/room-presence";

const draft = {
  uid: "u2",
  x: 1200,
  y: 800,
  pose: "side" as const,
  facingLeft: true,
  frame: "hold" as const,
  clothes: { hat: 1, hair: 2, shirt: 3, pants: 0, shoes: 1 },
  holding: true,
  lieX: null as number | null,
  lieY: null as number | null,
  discInBasket: false,
};

describe("room-presence", () => {
  test("record flattens clothes and parse rebuilds nested look", () => {
    const record = roomPresenceRecord(draft, "t1");
    expect(record.hat).toBe(1);
    expect(record.shirt).toBe(3);
    expect(record.facingLeft).toBe(true);
    const parsed = parseRoomPresence("u2", record);
    expect(parsed).toEqual({
      uid: "u2",
      bagState: "worn", bagSlots: 5, discId: "fairway",
      x: 1200,
      y: 800,
      pose: "side",
      facingLeft: true,
      frame: "hold",
      clothes: { hat: 1, hair: 2, shirt: 3, pants: 0, shoes: 1 },
      holding: true,
      lieX: null,
      lieY: null,
      discInBasket: false,
      at: "t1",
    });
  });

  test("parse drops bad seats and sorts map by uid", () => {
    const seats = parseRoomPresenceMap({
      u2: roomPresenceRecord({ ...draft, uid: "u2" }, "t"),
      bad: { x: 1 },
      u1: roomPresenceRecord(
        {
          ...draft,
          uid: "u1",
          x: 10,
          holding: false,
          lieX: 40,
          lieY: 50,
          clothes: { hat: 0, hair: 0, shirt: 0, pants: 0, shoes: 0 },
        },
        "t",
      ),
    });
    expect(seats.map((seat) => seat.uid)).toEqual(["u1", "u2"]);
    expect(seats[0]?.lieX).toBe(40);
    expect(seats[0]?.holding).toBe(false);
  });

  test("fingerprint ignores at and rounds coords", () => {
    const a = presenceFingerprint(draft);
    const b = presenceFingerprint({ ...draft, x: 1200.4, y: 800.2 });
    const c = presenceFingerprint({ ...draft, frame: "idle" });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  test("remotePresenceExcept drops self", () => {
    const seats = parseRoomPresenceMap({
      u1: roomPresenceRecord({ ...draft, uid: "u1" }, "t"),
      u2: roomPresenceRecord({ ...draft, uid: "u2" }, "t"),
    });
    expect(remotePresenceExcept(seats, "u1").map((seat) => seat.uid)).toEqual(["u2"]);
    expect(remotePresenceExcept(seats, null)).toHaveLength(2);
  });
});


test("stillastående spelare visar väska och disc utan att röra sig", () => {
  const change = { ...draft, bagState: "open", bagSlots: 16, discId: "driver" } as const;
  expect(parseRoomPresence("u2", roomPresenceRecord(change, "t"))).toMatchObject(change);
  for (const patch of [{ bagState: "ground" }, { bagSlots: 10 }, { discId: "mid" }] as const) {
    expect(presenceFingerprint({ ...change, ...patch })).not.toBe(presenceFingerprint(change));
  }
});
