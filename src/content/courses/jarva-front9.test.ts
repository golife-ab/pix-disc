import { describe, expect, test } from "vitest";
import { JARVA_FRONT9, jarvaParTotal } from "@/content/courses/jarva-front9";

describe("Järva Front9", () => {
  test("har nio par-3-hål", () => {
    expect(JARVA_FRONT9.holes).toHaveLength(9);
    expect(jarvaParTotal()).toBe(27);
    for (const hole of JARVA_FRONT9.holes) {
      expect(hole.par).toBe(3);
      expect(hole.lengthM).toBeGreaterThan(50);
      expect(hole.basket.x).toBeGreaterThan(hole.tee.x);
    }
  });

  test("gångstig finns till nästa tee utom på hål 9", () => {
    for (const hole of JARVA_FRONT9.holes.slice(0, 8)) {
      expect(hole.pathToNext.length).toBeGreaterThan(0);
    }
    expect(JARVA_FRONT9.holes[8]?.pathToNext).toEqual([]);
  });

  test("källa är angiven", () => {
    expect(JARVA_FRONT9.source.toLowerCase()).toContain("udisc");
  });
});
