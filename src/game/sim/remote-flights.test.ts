import { describe, expect, test } from "vitest";
import {
  flightHasLanded,
  flightSampleIndex,
  partitionRemoteFlights,
} from "@/game/sim/remote-flights";

describe("remote-flights", () => {
  test("sample index advances at 60 Hz and clamps to last sample", () => {
    const tick = 1000 / 60;
    expect(flightSampleIndex(1000, 1000, 10)).toBe(0);
    // Use whole ms so float division still crosses a tick (same formula as PracticeScene).
    expect(flightSampleIndex(1000, 1000 + Math.ceil(tick), 10)).toBe(1);
    expect(flightSampleIndex(1000, 1000 + Math.ceil(9 * tick), 10)).toBe(9);
    expect(flightSampleIndex(1000, 1000 + Math.ceil(20 * tick), 10)).toBe(9);
  });

  test("landed when index reaches last sample", () => {
    expect(flightHasLanded(0, 0, 3)).toBe(false);
    expect(flightHasLanded(0, Math.ceil((2 * 1000) / 60), 3)).toBe(true);
  });

  test("partition keeps several remotes airborne at once", () => {
    const flights = [
      { id: "a", startedAt: 0, sampleCount: 120 },
      { id: "b", startedAt: 50, sampleCount: 120 },
      { id: "c", startedAt: 0, sampleCount: 2 },
    ];
    const { airborne, landed } = partitionRemoteFlights(flights, Math.ceil(1000 / 60));
    expect(airborne.map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(landed.map((entry) => entry.id)).toEqual(["c"]);
  });
});
