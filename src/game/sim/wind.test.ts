import { describe, expect, test } from "vitest";
import { clampWind, NO_WIND, windFpDelta, WIND_FP_PER_UNIT, WIND_MAX } from "@/game/sim/wind";

describe("wind", () => {
  test("NO_WIND ger noll delta", () => {
    expect(windFpDelta(NO_WIND)).toEqual({ x: 0, y: 0 });
  });

  test("clampar till ±WIND_MAX och avrundar", () => {
    expect(clampWind({ x: 99, y: -99 })).toEqual({ x: WIND_MAX, y: -WIND_MAX });
    expect(clampWind({ x: 2.6, y: -1.4 })).toEqual({ x: 3, y: -1 });
  });

  test("enheten skalar till FP-delta", () => {
    expect(windFpDelta({ x: 4, y: -2 })).toEqual({
      x: 4 * WIND_FP_PER_UNIT,
      y: -2 * WIND_FP_PER_UNIT,
    });
  });
});
