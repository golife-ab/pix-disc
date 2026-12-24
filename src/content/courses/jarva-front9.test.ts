import { describe, expect, test } from "vitest";
import { FAIRWAY } from "@/content/discs";
import { courseWind } from "@/content/courses/catalog";
import { hasDogleg, holeLengthM } from "@/content/courses/geometry";
import { JARVA_FRONT9, jarvaMandoHoles, jarvaParTotal } from "@/content/courses/jarva-front9";
import { simulateThrow } from "@/game/sim/flight";
import { NO_WIND } from "@/game/sim/wind";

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

  test("Front9 har vind som påverkar flykten på varje hål", () => {
    const wind = courseWind(JARVA_FRONT9);
    expect(wind).not.toEqual(NO_WIND);
    expect(Math.hypot(wind.x, wind.y)).toBeGreaterThan(0);
    const calm = simulateThrow({
      x: 0,
      y: 0,
      aimDegrees: 0,
      hyzer: 0,
      power: 80,
      disc: FAIRWAY,
      wind: NO_WIND,
    });
    const windy = simulateThrow({
      x: 0,
      y: 0,
      aimDegrees: 0,
      hyzer: 0,
      power: 80,
      disc: FAIRWAY,
      wind,
    });
    expect(windy.landing).not.toEqual(calm.landing);
    expect(JARVA_FRONT9.holes.every((hole) => hole.trees.length >= 6)).toBe(true);
  });
});
