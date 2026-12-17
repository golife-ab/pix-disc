import { describe, expect, test } from "vitest";
import type { RoomThrow } from "@/cloud/room-throw";
import { classifyRemoteThrow, takePendingForHole } from "@/game/sim/pending-throws";

function throwAt(
  id: string,
  holeIndex: number,
  uid: string,
  at: string,
): RoomThrow {
  return {
    id,
    uid,
    holeIndex,
    x: 0,
    y: 0,
    aimDegrees: 90,
    hyzer: 0,
    nose: 0,
    power: 50,
    discId: "mid",
    at,
  };
}

describe("pending-throws", () => {
  test("classifies apply / pending / skip", () => {
    expect(classifyRemoteThrow(throwAt("a", 0, "u2", "t"), 0, "u1")).toBe("apply");
    expect(classifyRemoteThrow(throwAt("b", 1, "u2", "t"), 0, "u1")).toBe("pending");
    expect(classifyRemoteThrow(throwAt("c", 0, "u2", "t"), 1, "u1")).toBe("skip");
    expect(classifyRemoteThrow(throwAt("d", 0, "u1", "t"), 0, "u1")).toBe("skip");
  });

  test("takePendingForHole returns ready sorted by at then id", () => {
    const pending = [
      throwAt("b", 1, "u2", "t2"),
      throwAt("a", 1, "u3", "t1"),
      throwAt("c", 2, "u2", "t3"),
    ];
    const { ready, rest } = takePendingForHole(pending, 1);
    expect(ready.map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(rest.map((entry) => entry.id)).toEqual(["c"]);
  });
});
