import { describe, expect, test } from "vitest";
import { hasDogleg, holeLengthM } from "@/content/courses/geometry";
import { JARVA_FRONT9, jarvaMandoHoles, jarvaParTotal } from "@/content/courses/jarva-front9";

describe("Järva Front9", () => {
  test("har nio par-3-hål med UDisc-längder", () => {
    expect(JARVA_FRONT9.holes).toHaveLength(9);
    expect(jarvaParTotal()).toBe(27);
    for (const hole of JARVA_FRONT9.holes) {
      expect(hole.par).toBe(3);
      expect(hole.lengthM).toBeGreaterThan(50);
      expect(hole.lengthM).toBe(holeLengthM(hole.tee, hole.basket, JARVA_FRONT9.pxPerMeter));
    }
  });

  test("flera hål har dogleg-fairway (inte bara rak +x)", () => {
    const doglegs = JARVA_FRONT9.holes.filter((hole) => hasDogleg(hole.fairway));
    expect(doglegs.length).toBeGreaterThanOrEqual(5);
    const notOnlyEast = JARVA_FRONT9.holes.some(
      (hole) => hole.basket.x <= hole.tee.x || Math.abs(hole.basket.y - hole.tee.y) > 40,
    );
    expect(notOnlyEast).toBe(true);
  });

  test("hål 8 har mandoträd (klubbens designprinciper)", () => {
    expect(jarvaMandoHoles()).toEqual([8]);
    const eight = JARVA_FRONT9.holes.find((hole) => hole.number === 8)!;
    expect(eight.trees.some((tree) => tree.mando === "right")).toBe(true);
  });

  test("gångstig finns till nästa tee utom på hål 9", () => {
    for (const hole of JARVA_FRONT9.holes.slice(0, 8)) {
      expect(hole.pathToNext.length).toBeGreaterThan(0);
    }
    expect(JARVA_FRONT9.holes[8]?.pathToNext).toEqual([]);
  });

  test("källa är angiven utan att påstå OSM-kopiering", () => {
    expect(JARVA_FRONT9.source.toLowerCase()).toContain("udisc");
    expect(JARVA_FRONT9.source.toLowerCase()).toContain("original");
  });
});
