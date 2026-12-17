import { describe, expect, test } from "vitest";
import {
  aimDegreesToward,
  fairwayPath,
  hasDogleg,
  holeLengthM,
  pointAtBearing,
} from "@/content/courses/geometry";

describe("course geometry", () => {
  test("aimDegreesToward pekar mot korgen", () => {
    expect(aimDegreesToward({ x: 0, y: 0 }, { x: 100, y: 0 })).toBe(0);
    expect(aimDegreesToward({ x: 0, y: 0 }, { x: 0, y: 100 })).toBe(90);
    expect(aimDegreesToward({ x: 0, y: 0 }, { x: -50, y: 0 })).toBe(180);
    expect(aimDegreesToward({ x: 0, y: 0 }, { x: 0, y: -40 })).toBe(270);
  });

  test("fairwayPath lägger tee och korg runt dogleg", () => {
    expect(
      fairwayPath({ x: 0, y: 0 }, { x: 100, y: 0 }, [{ x: 50, y: 20 }]),
    ).toEqual([
      { x: 0, y: 0 },
      { x: 50, y: 20 },
      { x: 100, y: 0 },
    ]);
    expect(fairwayPath({ x: 1, y: 2 }, { x: 3, y: 4 }, [])).toEqual([
      { x: 1, y: 2 },
      { x: 3, y: 4 },
    ]);
  });

  test("hasDogleg och holeLengthM", () => {
    expect(hasDogleg([])).toBe(false);
    expect(hasDogleg([{ x: 1, y: 1 }])).toBe(true);
    expect(holeLengthM({ x: 0, y: 0 }, { x: 400, y: 0 }, 4)).toBe(100);
  });

  test("pointAtBearing", () => {
    expect(pointAtBearing({ x: 10, y: 20 }, 25, 0, 4)).toEqual({ x: 110, y: 20 });
    expect(pointAtBearing({ x: 0, y: 0 }, 50, 90, 4)).toEqual({ x: 0, y: 200 });
  });
});
