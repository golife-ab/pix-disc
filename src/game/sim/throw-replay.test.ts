import { describe, expect, test } from "vitest";
import { FAIRWAY } from "@/content/discs";
import { simulateThrow } from "@/game/sim/flight";
import { canStartThrowReplay, captureThrowReplay } from "@/game/sim/throw-replay";

describe("throw-replay", () => {
  test("fångar flykt och tillåter omspelning i walk", () => {
    const input = {
      x: 0,
      y: 0,
      aimDegrees: 0,
      hyzer: 0,
      nose: 0,
      power: 70,
      disc: FAIRWAY,
      wind: { x: 0, y: 0 },
    };
    const flight = simulateThrow(input);
    const replay = captureThrowReplay(input, flight);
    expect(replay.flight.landing).toEqual(flight.landing);
    expect(
      canStartThrowReplay({ mode: "walk", hasReplay: true, discInFlight: false }),
    ).toBe(true);
    expect(
      canStartThrowReplay({ mode: "aim", hasReplay: true, discInFlight: false }),
    ).toBe(false);
  });
});
