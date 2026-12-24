import { describe, expect, test } from "vitest";
import {
  clampWind,
  NO_WIND,
  windFpDelta,
  windHudLabel,
  windStrength,
  windToward,
  WIND_FP_PER_UNIT,
  WIND_MAX,
} from "@/game/sim/wind";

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

  test("HUD visar styrka och väderstreck på svenska", () => {
    expect(windHudLabel(NO_WIND)).toBe("VIND STILLA");
    expect(windToward({ x: 4, y: 0 })).toBe("ÖSTER");
    expect(windToward({ x: 0, y: -3 })).toBe("NORR");
    expect(windToward({ x: 0, y: 3 })).toBe("SÖDER");
    expect(windToward({ x: -2, y: 0 })).toBe("VÄSTER");
    expect(windToward({ x: 3, y: -3 })).toBe("NORDÖST");
    expect(windStrength({ x: 3, y: -1 })).toBe(3);
    expect(windHudLabel({ x: 3, y: -1 })).toBe("VIND 3 MOT ÖSTER");
    expect(windHudLabel({ x: 3, y: -3 })).toBe("VIND 4 MOT NORDÖST");
  });
});
