import { describe, expect, test } from "vitest";
import { resolveCourseDef } from "@/content/courses/catalog";
import {
  JARVA_BACK18,
  jarvaBackHoleNumbers,
  jarvaBackParTotal,
} from "@/content/courses/jarva-back18";

describe("jarva-back18", () => {
  test("hål 10–27 som egen 18-hålsslinga", () => {
    expect(JARVA_BACK18.id).toBe("jarva-back18");
    expect(JARVA_BACK18.holes).toHaveLength(18);
    expect(jarvaBackHoleNumbers()).toEqual([
      10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27,
    ]);
    expect(jarvaBackParTotal()).toBeGreaterThanOrEqual(54);
    expect(JARVA_BACK18.holes.at(-1)?.pathToNext).toEqual([]);
    expect(resolveCourseDef("jarva-back18")).toBe(JARVA_BACK18);
  });
});
